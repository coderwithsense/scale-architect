// ─── Simulation Engine ──────────────────────────────────────────────────────
// Rules-based engine that validates an architecture diagram against system
// design best practices at each scale level.

import type { DesignComponent, DesignConnection } from "@/data/types";
import { SCALE_LEVELS } from "@/data/levels";

// ─── Public types ───────────────────────────────────────────────────────────

export interface SimulationIssue {
  id: string;
  severity: "critical" | "warning" | "info";
  category:
    | "spof"
    | "bottleneck"
    | "missing"
    | "wrong-pattern"
    | "orphan"
    | "security"
    | "scalability";
  title: string;
  description: string;
  suggestion: string;
  affectedNodeIds: string[];
  affectedEdgeIds: string[];
}

export interface SimulationResult {
  score: number; // 0–100
  grade: "A" | "B" | "C" | "D" | "F";
  issues: SimulationIssue[];
  passedChecks: string[];
  userCount: string; // "10,000" etc
  timestamp: number;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

/** All component types the catalog defines (plus forward-looking ones). */
type ComponentType = DesignComponent["type"];

function byType(components: DesignComponent[], ...types: string[]) {
  return components.filter((c) => types.includes(c.type));
}

function hasType(components: DesignComponent[], ...types: string[]) {
  return components.some((c) => types.includes(c.type));
}

function countType(components: DesignComponent[], ...types: string[]) {
  return components.filter((c) => types.includes(c.type)).length;
}

/** True when a component's type matches ANY of the supplied strings. */
function isType(c: DesignComponent, ...types: string[]) {
  return types.includes(c.type);
}

/** All database-like types. */
const DB_TYPES = ["database", "nosql_database"] as const;
const SERVER_TYPES = ["api_server"] as const;
const ALL_SERVICE_TYPES = [
  "api_server",
  "worker",
  "api_gateway",
  "search_engine",
] as const;

interface AdjacencyData {
  /** Map from component id → set of ids it connects TO (outgoing). */
  outgoing: Map<string, Set<string>>;
  /** Map from component id → set of ids connecting TO it (incoming). */
  incoming: Map<string, Set<string>>;
  /** Quick edge lookup: "fromId→toId" → edge id. */
  edgeIndex: Map<string, string>;
  /** All connection ids originating from a component. */
  edgesFrom: Map<string, string[]>;
  /** All connection ids targeting a component. */
  edgesTo: Map<string, string[]>;
}

function buildAdjacency(
  connections: DesignConnection[],
): AdjacencyData {
  const outgoing = new Map<string, Set<string>>();
  const incoming = new Map<string, Set<string>>();
  const edgeIndex = new Map<string, string>();
  const edgesFrom = new Map<string, string[]>();
  const edgesTo = new Map<string, string[]>();

  for (const conn of connections) {
    // outgoing
    if (!outgoing.has(conn.fromComponentId))
      outgoing.set(conn.fromComponentId, new Set());
    outgoing.get(conn.fromComponentId)!.add(conn.toComponentId);

    // incoming
    if (!incoming.has(conn.toComponentId))
      incoming.set(conn.toComponentId, new Set());
    incoming.get(conn.toComponentId)!.add(conn.fromComponentId);

    // edge index
    edgeIndex.set(`${conn.fromComponentId}→${conn.toComponentId}`, conn.id);

    // edges by source / target
    if (!edgesFrom.has(conn.fromComponentId))
      edgesFrom.set(conn.fromComponentId, []);
    edgesFrom.get(conn.fromComponentId)!.push(conn.id);

    if (!edgesTo.has(conn.toComponentId))
      edgesTo.set(conn.toComponentId, []);
    edgesTo.get(conn.toComponentId)!.push(conn.id);
  }

  return { outgoing, incoming, edgeIndex, edgesFrom, edgesTo };
}

function edgeBetween(
  adj: AdjacencyData,
  fromId: string,
  toId: string,
): string | undefined {
  return adj.edgeIndex.get(`${fromId}→${toId}`);
}

function connected(adj: AdjacencyData, a: string, b: string): boolean {
  return (
    (adj.outgoing.get(a)?.has(b) ?? false) ||
    (adj.outgoing.get(b)?.has(a) ?? false)
  );
}

/** Return edges between two specific components (either direction). */
function edgesBetween(
  adj: AdjacencyData,
  a: string,
  b: string,
): string[] {
  const result: string[] = [];
  const ab = edgeBetween(adj, a, b);
  if (ab) result.push(ab);
  const ba = edgeBetween(adj, b, a);
  if (ba) result.push(ba);
  return result;
}

/** All components directly downstream of `id`. */
function downstreamOf(
  adj: AdjacencyData,
  id: string,
): string[] {
  const set = adj.outgoing.get(id);
  return set ? Array.from(set) : [];
}

/** All components that send traffic TO `id`. */
function upstreamOf(
  adj: AdjacencyData,
  id: string,
): string[] {
  const set = adj.incoming.get(id);
  return set ? Array.from(set) : [];
}

// Unique issue id counter
let _issueSeq = 0;
function nextIssueId(): string {
  return `sim-${++_issueSeq}`;
}

// ─── Main function ──────────────────────────────────────────────────────────

export function runSimulation(
  components: DesignComponent[],
  connections: DesignConnection[],
  scaleLevel: number,
): SimulationResult {
  // Reset sequence per run so ids are deterministic within a single call.
  _issueSeq = 0;

  const issues: SimulationIssue[] = [];
  const passedChecks: string[] = [];
  const level = scaleLevel; // alias for brevity

  const adj = buildAdjacency(connections);
  const compById = new Map(components.map((c) => [c.id, c]));

  // Shorthand push
  const issue = (
    severity: SimulationIssue["severity"],
    category: SimulationIssue["category"],
    title: string,
    description: string,
    suggestion: string,
    affectedNodeIds: string[] = [],
    affectedEdgeIds: string[] = [],
  ) => {
    issues.push({
      id: nextIssueId(),
      severity,
      category,
      title,
      description,
      suggestion,
      affectedNodeIds,
      affectedEdgeIds,
    });
  };

  // ── Derived collections ─────────────────────────────────────────────────

  const clients = byType(components, "client");
  const apiServers = byType(components, "api_server");
  const loadBalancers = byType(components, "load_balancer");
  const databases = byType(components, ...DB_TYPES);
  const caches = byType(components, "cache");
  const cdns = byType(components, "cdn");
  const queues = byType(components, "queue");
  const workers = byType(components, "worker");
  const objectStorages = byType(components, "object_storage");
  const messageBrokers = byType(components, "message_broker");
  const apiGateways = byType(components, "api_gateway");
  const monitors = byType(
    components,
    "monitoring",
    "monitor",
    "observability",
    "logging",
    "metrics",
  );
  const firewalls = byType(components, "firewall", "waf", "web_application_firewall");
  const rateLimiters = byType(components, "rate_limiter", "rate_limiting");
  const authServices = byType(
    components,
    "auth_service",
    "auth",
    "authentication",
    "identity",
  );
  const containerOrch = byType(
    components,
    "container_orchestrator",
    "kubernetes",
    "k8s",
    "ecs",
    "nomad",
  );
  const serviceMeshes = byType(
    components,
    "service_mesh",
    "istio",
    "linkerd",
    "envoy",
  );

  // ═════════════════════════════════════════════════════════════════════════
  // SPOF Checks
  // ═════════════════════════════════════════════════════════════════════════

  // SPOF-1: Only 1 API server with no load balancer at level >= 2
  if (level >= 2 && apiServers.length === 1 && loadBalancers.length === 0) {
    issue(
      level >= 3 ? "critical" : "warning",
      "spof",
      "Single API server is a single point of failure",
      `At ${SCALE_LEVELS[level - 1]?.userCountLabel ?? level + " users"}, a single API server means any crash, deploy, or hardware failure takes your entire product offline. There is no redundancy.`,
      "Add a second API server behind a load balancer. This lets you deploy with zero downtime and survive individual instance failures.",
      apiServers.map((c) => c.id),
    );
  } else if (level >= 2 && apiServers.length > 1 && loadBalancers.length > 0) {
    passedChecks.push(
      "Good: Multiple API servers behind a load balancer provide redundancy.",
    );
  }

  // SPOF-2: Only 1 database instance at level >= 3
  if (level >= 3 && databases.length === 1) {
    const db = databases[0];
    const instances = db.config.instances ?? 1;
    if (instances <= 1) {
      issue(
        "critical",
        "spof",
        "Single database is a single point of failure",
        "Your database is the most critical stateful component. A single instance means a disk failure, OOM, or bad migration can cause data loss or extended downtime.",
        "Add a read replica or standby instance for automatic failover. Most managed databases (RDS, Cloud SQL) offer this with a single toggle.",
        [db.id],
      );
    }
  } else if (databases.length > 1) {
    passedChecks.push(
      "Good: Multiple database instances provide data redundancy and failover capability.",
    );
  }

  // SPOF-3: No redundancy on any critical path component at level >= 4
  if (level >= 4) {
    for (const server of apiServers) {
      const instances = server.config.instances ?? 1;
      if (instances <= 1 && apiServers.length === 1) {
        issue(
          "warning",
          "spof",
          `API server "${server.label}" has no redundancy`,
          "At 100K+ users, every component on the critical request path needs at least 2 instances. A single API server instance is a SPOF even if you have a load balancer.",
          "Set instances to 2 or more, or add additional API server components. Use auto-scaling to handle traffic spikes.",
          [server.id],
        );
      }
    }
  }

  // SPOF-4: Single cache instance at level >= 4
  if (level >= 4 && caches.length === 1) {
    const cache = caches[0];
    const instances = cache.config.instances ?? 1;
    if (instances <= 1) {
      issue(
        "warning",
        "spof",
        "Single cache instance is a single point of failure",
        "At this scale your cache is likely absorbing significant read load. If it goes down, all that traffic hits your database directly — a thundering herd problem that can cascade into a full outage.",
        "Use Redis Cluster or Redis Sentinel for automatic failover. Even a simple primary-replica setup prevents cache-miss storms.",
        [cache.id],
      );
    }
  } else if (level >= 4 && caches.length > 1) {
    passedChecks.push("Good: Multiple cache instances provide cache redundancy.");
  }

  // ═════════════════════════════════════════════════════════════════════════
  // Bottleneck Checks
  // ═════════════════════════════════════════════════════════════════════════

  // BOTTLENECK-1: Database directly connected to client (no API server in between)
  for (const client of clients) {
    for (const db of databases) {
      const directEdges = edgesBetween(adj, client.id, db.id);
      if (directEdges.length > 0) {
        issue(
          "critical",
          "bottleneck",
          "Database directly connected to client",
          "The client is communicating directly with the database, bypassing any API layer. This is both a security risk (credentials in the client) and a bottleneck — there is no place to add caching, rate limiting, or request validation.",
          "Place an API server between the client and database. The API server handles authentication, authorization, input validation, and query optimization.",
          [client.id, db.id],
          directEdges,
        );
      }
    }
  }

  // BOTTLENECK-2: API server handling requests AND background jobs at level >= 2
  if (level >= 2 && apiServers.length > 0 && workers.length > 0) {
    for (const server of apiServers) {
      for (const worker of workers) {
        if (connected(adj, server.id, worker.id)) {
          // Check if the worker is connected to the API server directly (not through a queue)
          const workerQueues = queues.filter(
            (q) =>
              connected(adj, server.id, q.id) &&
              connected(adj, q.id, worker.id),
          );
          if (workerQueues.length === 0) {
            issue(
              "warning",
              "bottleneck",
              "API server directly connected to worker without a queue",
              `"${server.label}" is connected directly to "${worker.label}" without an intermediary queue. This couples the API server to background processing — if the worker is slow or crashes, it can block API responses.`,
              "Add a job queue (like Redis/BullMQ or SQS) between the API server and worker. The API enqueues jobs; the worker processes them independently.",
              [server.id, worker.id],
              edgesBetween(adj, server.id, worker.id),
            );
          }
        }
      }
    }
  }

  // BOTTLENECK-3: Single database handling both reads and writes at level >= 3
  if (level >= 3 && databases.length === 1) {
    const db = databases[0];
    // Check if there's any component labeled/configured as read_replica
    const hasReadReplica = components.some(
      (c) =>
        (isType(c, ...DB_TYPES) &&
          (c.label.toLowerCase().includes("replica") ||
            c.label.toLowerCase().includes("read") ||
            c.config.role === "read_replica" ||
            c.config.replica === true)) ||
        c.type === "read_replica",
    );
    if (!hasReadReplica) {
      issue(
        "warning",
        "bottleneck",
        "Single database handling all reads and writes",
        "At 10K+ users, read traffic typically exceeds write traffic by 10x or more. A single database handling both becomes a bottleneck — read queries compete with write locks, and you cannot scale reads independently.",
        "Add a read replica. Route read-heavy queries (product listings, search results, user profiles) to replicas and keep writes on the primary.",
        [db.id],
      );
    }
  } else if (databases.length > 1) {
    passedChecks.push(
      "Good: Multiple database instances allow you to separate read and write workloads.",
    );
  }

  // BOTTLENECK-4: No cache anywhere at level >= 3
  if (level >= 3 && caches.length === 0) {
    issue(
      "warning",
      "bottleneck",
      "No caching layer",
      "At 10K+ users, your database will be hit with repeated identical queries. Without a cache, every request results in a database round-trip, increasing latency and load.",
      "Add a Redis or Memcached cache. Start by caching your most frequently read, rarely changing data (user sessions, configuration, popular content listings).",
    );
  } else if (caches.length > 0) {
    passedChecks.push(
      "Good: A caching layer reduces database load and improves response times.",
    );
  }

  // BOTTLENECK-5: No CDN but has object storage serving to client at level >= 3
  if (level >= 3 && cdns.length === 0 && objectStorages.length > 0) {
    // Check if object storage is connected to a client (directly or through API server)
    const storageServingClients = objectStorages.filter((os) =>
      clients.some(
        (client) =>
          connected(adj, os.id, client.id) ||
          apiServers.some(
            (s) =>
              connected(adj, os.id, s.id) && connected(adj, s.id, client.id),
          ),
      ),
    );
    if (storageServingClients.length > 0) {
      issue(
        "warning",
        "bottleneck",
        "Object storage serving content without a CDN",
        "Users download files directly from object storage (or via your API server). Users far from your storage region experience high latency, and every request travels to your origin.",
        "Put a CDN (CloudFront, Cloudflare, Fastly) in front of your object storage. CDNs cache content at edge locations worldwide, reducing latency from seconds to milliseconds for repeat requests.",
        storageServingClients.map((c) => c.id),
      );
    }
  } else if (cdns.length > 0) {
    passedChecks.push(
      "Good: A CDN distributes static content closer to users, reducing latency.",
    );
  }

  // ═════════════════════════════════════════════════════════════════════════
  // Missing Component Checks
  // ═════════════════════════════════════════════════════════════════════════

  // MISSING-1: No database at all
  if (databases.length === 0) {
    issue(
      "critical",
      "missing",
      "No database in the architecture",
      "Every application needs persistent data storage. Without a database, user data, application state, and business records have nowhere to live — restarting a server loses everything.",
      "Add a SQL database (PostgreSQL, MySQL) for structured relational data, or a NoSQL database (MongoDB, DynamoDB) for flexible document-oriented storage.",
    );
  } else {
    passedChecks.push("Good: A database provides persistent data storage.");
  }

  // MISSING-2: No API server (critical at any level if client exists)
  if (clients.length > 0 && apiServers.length === 0 && apiGateways.length === 0) {
    issue(
      "critical",
      "missing",
      "No API server to handle client requests",
      "A client exists but has no API server or API gateway to communicate with. The client needs a backend to process requests, enforce business logic, and mediate access to data.",
      "Add an API server. This is where your business logic, authentication, authorization, and data access code runs.",
      clients.map((c) => c.id),
    );
  } else if (apiServers.length > 0) {
    passedChecks.push(
      "Good: An API server mediates between clients and backend services.",
    );
  }

  // MISSING-3: No load balancer at level >= 3 with multiple API servers
  if (level >= 3 && apiServers.length > 1 && loadBalancers.length === 0) {
    issue(
      "warning",
      "missing",
      "Multiple API servers but no load balancer",
      "You have multiple API servers but no load balancer to distribute traffic between them. Without a load balancer, clients cannot reach all servers, and there is no health-checking or failover.",
      "Add a load balancer (Nginx, HAProxy, ALB) in front of your API servers. Configure health checks so the LB routes traffic away from unhealthy instances automatically.",
      apiServers.map((c) => c.id),
    );
  } else if (loadBalancers.length > 0 && apiServers.length > 1) {
    passedChecks.push(
      "Good: A load balancer distributes traffic across multiple API servers.",
    );
  }

  // MISSING-4: No monitoring at level >= 3
  if (level >= 3 && monitors.length === 0) {
    issue(
      "warning",
      "missing",
      "No monitoring or observability",
      "At 10K+ users you need visibility into what your system is doing. Without monitoring, you will not know about errors, slow queries, or capacity problems until users complain.",
      "Add a monitoring stack: metrics (Prometheus/Datadog), logging (ELK/Loki), and tracing (Jaeger/Honeycomb). At a minimum, track error rates, latency percentiles, and resource utilization.",
    );
  } else if (monitors.length > 0) {
    passedChecks.push(
      "Good: Monitoring provides visibility into system health and performance.",
    );
  }

  // MISSING-5: No queue/worker for async processing at level >= 2
  if (level >= 2 && queues.length === 0 && workers.length === 0) {
    issue(
      level >= 3 ? "warning" : "info",
      "missing",
      "No async processing (queue + worker)",
      "At 1K+ users, certain operations (sending emails, processing uploads, generating reports) should not block API responses. Without a queue and worker, slow tasks delay every user request.",
      "Add a job queue (BullMQ, SQS, RabbitMQ) and a background worker. The API server enqueues work; the worker processes it asynchronously.",
    );
  } else if (queues.length > 0 && workers.length > 0) {
    passedChecks.push(
      "Good: Async processing via queues and workers decouples slow work from API responses.",
    );
  }

  // MISSING-6: No CDN at level >= 3
  if (level >= 3 && cdns.length === 0) {
    issue(
      "info",
      "missing",
      "No CDN for static content delivery",
      "A CDN caches static assets (images, JS, CSS) at edge locations near your users. Without one, every static asset request travels all the way to your origin server.",
      "Add a CDN (Cloudflare, CloudFront, Fastly). Even a free-tier CDN dramatically improves load times for global users.",
    );
  }

  // MISSING-7: No rate limiter at level >= 4
  if (level >= 4 && rateLimiters.length === 0 && apiGateways.length === 0) {
    issue(
      "warning",
      "missing",
      "No rate limiting",
      "At 100K+ users, your API is a target for abuse — scrapers, credential stuffing, or accidental client-side retry storms. Without rate limiting, a single bad actor can overwhelm your servers.",
      "Add rate limiting at the API gateway or load balancer level. Common approaches: token bucket per API key/IP, sliding window counters in Redis.",
    );
  } else if (rateLimiters.length > 0 || apiGateways.length > 0) {
    if (level >= 4) {
      passedChecks.push(
        "Good: Rate limiting (or an API gateway) protects against abuse and traffic spikes.",
      );
    }
  }

  // MISSING-8: No auth service at level >= 4
  if (
    level >= 4 &&
    authServices.length === 0 &&
    !components.some(
      (c) =>
        c.label.toLowerCase().includes("auth") ||
        c.label.toLowerCase().includes("identity"),
    )
  ) {
    issue(
      "info",
      "missing",
      "No dedicated auth service",
      "At scale, authentication and authorization logic is complex enough to warrant its own service. Embedding it in each API server leads to inconsistencies and makes security audits harder.",
      "Consider a dedicated auth service or identity provider (Auth0, Cognito, Keycloak). This centralizes token issuance, session management, and access control.",
    );
  }

  // MISSING-9: No message broker at level >= 5 with multiple services
  if (level >= 5) {
    const serviceCount = apiServers.length + workers.length;
    if (serviceCount >= 3 && messageBrokers.length === 0) {
      issue(
        "warning",
        "missing",
        "No message broker for service-to-service communication",
        "With multiple services, direct point-to-point communication creates tight coupling. Adding a new service means modifying every caller. Events get lost if a service is temporarily down.",
        "Add a message broker (Kafka, RabbitMQ, SNS/SQS). Services publish events; interested services subscribe. This decouples producers from consumers and enables event-driven architecture.",
      );
    } else if (messageBrokers.length > 0) {
      passedChecks.push(
        "Good: A message broker decouples services and enables event-driven communication.",
      );
    }
  }

  // MISSING-10: No API gateway at level >= 5
  if (level >= 5 && apiGateways.length === 0) {
    issue(
      "warning",
      "missing",
      "No API gateway for microservices",
      "With multiple backend services, clients need a single entry point. Without an API gateway, the client must know about each service's address and handle routing, auth, and retry logic itself.",
      "Add an API gateway (Kong, AWS API Gateway, Envoy). It handles routing, authentication, rate limiting, and protocol translation in one place.",
    );
  } else if (apiGateways.length > 0) {
    passedChecks.push(
      "Good: An API gateway provides a unified entry point for microservices.",
    );
  }

  // ═════════════════════════════════════════════════════════════════════════
  // Wrong Pattern Checks
  // ═════════════════════════════════════════════════════════════════════════

  // WRONG-1: Client directly connected to database (always critical — security risk)
  for (const client of clients) {
    for (const db of databases) {
      if (
        adj.outgoing.get(client.id)?.has(db.id) ||
        adj.outgoing.get(db.id)?.has(client.id)
      ) {
        issue(
          "critical",
          "wrong-pattern",
          "Client directly connected to database — security risk",
          `"${client.label}" has a direct connection to "${db.label}". This means database credentials must be embedded in the client, which is visible to anyone who inspects the app. Any user could read, modify, or delete data directly.`,
          "Never expose your database to clients. Always put an API server in between that enforces authentication, authorization, and input validation.",
          [client.id, db.id],
          edgesBetween(adj, client.id, db.id),
        );
      }
    }
  }

  // WRONG-2: Client directly connected to queue
  for (const client of clients) {
    for (const q of queues) {
      if (connected(adj, client.id, q.id)) {
        issue(
          "warning",
          "wrong-pattern",
          "Client directly connected to job queue",
          `"${client.label}" is connected directly to "${q.label}". Clients should not push jobs to a queue directly — there is no validation, authentication, or rate limiting on what gets queued.`,
          "Route job submissions through your API server. The API validates the request, authenticates the user, then enqueues the job on their behalf.",
          [client.id, q.id],
          edgesBetween(adj, client.id, q.id),
        );
      }
    }
  }

  // WRONG-3: Worker connected as target of client
  for (const client of clients) {
    for (const worker of workers) {
      if (adj.outgoing.get(client.id)?.has(worker.id)) {
        issue(
          "warning",
          "wrong-pattern",
          "Client sending traffic directly to a worker",
          `"${client.label}" sends traffic directly to "${worker.label}". Workers are designed to consume jobs from queues, not to serve client requests. This pattern bypasses your API layer and its protections.`,
          "Workers should pull jobs from a queue, not receive requests from clients. Have the client send requests to your API server, which enqueues work for the worker.",
          [client.id, worker.id],
          edgesBetween(adj, client.id, worker.id),
        );
      }
    }
  }

  // WRONG-4: Load balancer with only 1 downstream server
  for (const lb of loadBalancers) {
    const downstream = downstreamOf(adj, lb.id);
    const downstreamServers = downstream.filter((id) => {
      const c = compById.get(id);
      return c && isType(c, "api_server", "api_gateway");
    });
    if (downstreamServers.length === 1) {
      issue(
        "info",
        "wrong-pattern",
        "Load balancer with only one downstream server",
        `"${lb.label}" routes to only 1 server. A load balancer's purpose is to distribute traffic across multiple instances. With one backend, it adds latency and complexity without benefit.`,
        "Either add more API server instances behind the load balancer, or remove the load balancer until you need horizontal scaling.",
        [lb.id, ...downstreamServers],
        downstreamServers
          .map((id) => edgeBetween(adj, lb.id, id))
          .filter((e): e is string => e !== undefined),
      );
    } else if (downstreamServers.length > 1) {
      passedChecks.push(
        `Good: Load balancer "${lb.label}" distributes traffic to ${downstreamServers.length} servers.`,
      );
    }
  }

  // WRONG-5: Queue with no worker consuming from it
  for (const q of queues) {
    const downstream = downstreamOf(adj, q.id);
    const consumers = downstream.filter((id) => {
      const c = compById.get(id);
      return c && isType(c, "worker");
    });
    // Also check if a worker connects TO the queue (pull model)
    const pullers = upstreamOf(adj, q.id).filter((id) => {
      const c = compById.get(id);
      return c && isType(c, "worker");
    });
    // And check workers downstream of the queue via incoming edges
    const workerConsumers = workers.filter((w) => connected(adj, q.id, w.id));
    if (consumers.length === 0 && pullers.length === 0 && workerConsumers.length === 0) {
      issue(
        "warning",
        "wrong-pattern",
        "Queue with no worker consuming from it",
        `"${q.label}" has no worker connected to it. Jobs are being enqueued but nothing processes them — they will pile up indefinitely.`,
        "Add a background worker that consumes jobs from this queue. Connect the queue to the worker to show the consumption relationship.",
        [q.id],
      );
    } else {
      passedChecks.push(
        `Good: Queue "${q.label}" has workers consuming from it.`,
      );
    }
  }

  // WRONG-6: Worker with no queue feeding it
  for (const worker of workers) {
    const hasQueue = queues.some((q) => connected(adj, q.id, worker.id));
    const hasMessageBroker = messageBrokers.some((mb) =>
      connected(adj, mb.id, worker.id),
    );
    if (!hasQueue && !hasMessageBroker) {
      issue(
        "info",
        "wrong-pattern",
        "Worker with no queue or message broker feeding it",
        `"${worker.label}" is not connected to any queue or message broker. Without a work source, the worker has nothing to process. If it is receiving work via direct API calls, it should be an API server instead.`,
        "Connect a job queue or message broker to this worker. The queue provides backpressure, retry logic, and persistence for jobs.",
        [worker.id],
      );
    }
  }

  // WRONG-7: Message broker with only 1 subscriber
  for (const mb of messageBrokers) {
    const downstream = downstreamOf(adj, mb.id);
    const subscribers = downstream.filter((id) => {
      const c = compById.get(id);
      return c && !isType(c, "client"); // clients wouldn't subscribe to a broker
    });
    if (subscribers.length === 1) {
      issue(
        "info",
        "wrong-pattern",
        "Message broker with only 1 subscriber",
        `"${mb.label}" has only one subscriber. A message broker's value is fan-out — publishing once so multiple services can react. With one subscriber, a simple queue would suffice.`,
        "If only one service needs these messages, use a job queue instead. If more services will subscribe later, this is fine — just note the architecture intent.",
        [mb.id, ...subscribers],
      );
    } else if (subscribers.length > 1) {
      passedChecks.push(
        `Good: Message broker "${mb.label}" fans out to ${subscribers.length} subscribers.`,
      );
    }
  }

  // WRONG-8: Two databases connected to each other but neither is marked as read_replica
  for (let i = 0; i < databases.length; i++) {
    for (let j = i + 1; j < databases.length; j++) {
      const a = databases[i];
      const b = databases[j];
      if (connected(adj, a.id, b.id)) {
        const aIsReplica =
          a.label.toLowerCase().includes("replica") ||
          a.label.toLowerCase().includes("read") ||
          a.config.role === "read_replica" ||
          a.config.replica === true;
        const bIsReplica =
          b.label.toLowerCase().includes("replica") ||
          b.label.toLowerCase().includes("read") ||
          b.config.role === "read_replica" ||
          b.config.replica === true;
        if (!aIsReplica && !bIsReplica) {
          issue(
            "info",
            "wrong-pattern",
            "Two databases connected but neither marked as replica",
            `"${a.label}" and "${b.label}" are connected but neither is identified as a read replica. It is unclear what the relationship between them is — replication? synchronization? This ambiguity makes the architecture hard to reason about.`,
            "Label one as a read replica (e.g., 'DB Read Replica') or configure its role. If this is a multi-primary setup, add a note explaining the replication strategy.",
            [a.id, b.id],
            edgesBetween(adj, a.id, b.id),
          );
        } else {
          passedChecks.push(
            "Good: Database replication relationship is clearly identified.",
          );
        }
      }
    }
  }

  // WRONG-9: CDN not connected to any storage or server
  for (const cdn of cdns) {
    const allConnected = [
      ...downstreamOf(adj, cdn.id),
      ...upstreamOf(adj, cdn.id),
    ];
    const hasOrigin = allConnected.some((id) => {
      const c = compById.get(id);
      return (
        c &&
        isType(
          c,
          "object_storage",
          "api_server",
          "load_balancer",
          "api_gateway",
        )
      );
    });
    if (!hasOrigin) {
      issue(
        "info",
        "wrong-pattern",
        "CDN not connected to any origin",
        `"${cdn.label}" is not connected to any origin server or object storage. A CDN needs an origin to cache content from — without one, it has nothing to serve.`,
        "Connect the CDN to your object storage (for static files) or API server/load balancer (for dynamic content caching).",
        [cdn.id],
      );
    }
  }

  // ═════════════════════════════════════════════════════════════════════════
  // Orphan Checks
  // ═════════════════════════════════════════════════════════════════════════

  // ORPHAN-1: Any component with zero connections
  for (const comp of components) {
    const hasAnyConnection =
      (adj.outgoing.get(comp.id)?.size ?? 0) > 0 ||
      (adj.incoming.get(comp.id)?.size ?? 0) > 0;
    if (!hasAnyConnection) {
      issue(
        "warning",
        "orphan",
        `"${comp.label}" is not connected to anything`,
        `The "${comp.label}" component (${comp.type}) has no connections to any other component. It is isolated from the rest of the architecture and serves no purpose in its current state.`,
        "Connect this component to the relevant parts of your architecture, or remove it if it is not needed.",
        [comp.id],
      );
    }
  }

  // ORPHAN-2: Server/service that nothing sends traffic to
  for (const server of [...apiServers, ...workers]) {
    const incomingCount = adj.incoming.get(server.id)?.size ?? 0;
    const outgoingCount = adj.outgoing.get(server.id)?.size ?? 0;
    // Only flag if it has some connections (not caught by orphan-1) but nothing sends to it
    if (incomingCount === 0 && outgoingCount > 0) {
      // Workers are okay if they pull from queues (outgoing to queue)
      if (isType(server, "worker")) continue;
      issue(
        "info",
        "orphan",
        `Nothing sends traffic to "${server.label}"`,
        `"${server.label}" connects to other components but nothing routes traffic to it. It may be unreachable — no client, load balancer, or gateway points to it.`,
        "Ensure a load balancer, API gateway, or client is connected to this server so it receives traffic.",
        [server.id],
      );
    }
  }

  // ═════════════════════════════════════════════════════════════════════════
  // Security Checks
  // ═════════════════════════════════════════════════════════════════════════

  // SECURITY-1: No firewall/WAF at level >= 4
  if (level >= 4 && firewalls.length === 0) {
    // Also check if any component label suggests a WAF
    const hasWafByLabel = components.some(
      (c) =>
        c.label.toLowerCase().includes("waf") ||
        c.label.toLowerCase().includes("firewall"),
    );
    if (!hasWafByLabel) {
      issue(
        "info",
        "security",
        "No firewall or WAF",
        "At 100K+ users, your public endpoints are targets for attacks — SQL injection, XSS, DDoS, bot abuse. A Web Application Firewall (WAF) filters malicious traffic before it reaches your servers.",
        "Add a WAF (AWS WAF, Cloudflare WAF) in front of your load balancer or CDN. It provides automated protection against common attack patterns.",
      );
    }
  }

  // SECURITY-2: Client directly accessing internal services at level >= 4
  if (level >= 4 && apiGateways.length === 0) {
    for (const client of clients) {
      const directServices = downstreamOf(adj, client.id).filter((id) => {
        const c = compById.get(id);
        return c && isType(c, ...ALL_SERVICE_TYPES) && !isType(c, "api_gateway");
      });
      if (directServices.length > 1) {
        issue(
          "warning",
          "security",
          "Client directly accessing multiple internal services",
          "At this scale, clients should not communicate with multiple backend services directly. This exposes your internal service topology, complicates authentication, and makes it impossible to enforce consistent security policies.",
          "Add an API gateway as the single entry point. The gateway handles auth, routing, and rate limiting — internal services remain hidden from clients.",
          [
            client.id,
            ...directServices,
          ],
        );
      }
    }
  }

  // SECURITY-3: No auth service but multiple user-facing endpoints at level >= 3
  if (level >= 3) {
    const userFacingEndpoints = apiServers.filter((s) =>
      clients.some(
        (c) =>
          adj.outgoing.get(c.id)?.has(s.id) ??
          loadBalancers.some(
            (lb) =>
              (adj.outgoing.get(c.id)?.has(lb.id) ?? false) &&
              (adj.outgoing.get(lb.id)?.has(s.id) ?? false),
          ),
      ),
    );
    if (
      userFacingEndpoints.length > 1 &&
      authServices.length === 0 &&
      !components.some(
        (c) =>
          c.label.toLowerCase().includes("auth") ||
          c.label.toLowerCase().includes("identity"),
      )
    ) {
      issue(
        "info",
        "security",
        "Multiple user-facing endpoints but no auth service",
        "You have multiple API servers receiving user traffic but no centralized authentication. Each server must implement its own auth logic, leading to inconsistencies and potential security gaps.",
        "Add a centralized auth service or use an API gateway with built-in authentication. This ensures consistent token validation, session management, and access control.",
        userFacingEndpoints.map((s) => s.id),
      );
    }
  }

  // ═════════════════════════════════════════════════════════════════════════
  // Scalability Checks
  // ═════════════════════════════════════════════════════════════════════════

  // SCALABILITY-1: At level 4+, check if component configs have instances > 1
  if (level >= 4) {
    for (const server of apiServers) {
      const instances = server.config.instances ?? 1;
      if (instances <= 1 && apiServers.length <= 1) {
        issue(
          "warning",
          "scalability",
          `"${server.label}" configured with only ${instances} instance(s)`,
          "At 100K+ users, a single API server instance cannot handle the traffic. Even with vertical scaling, you will hit CPU/memory limits. You also lose the ability to deploy without downtime.",
          "Configure at least 2-3 instances and put them behind a load balancer. Use auto-scaling to add more instances during traffic spikes.",
          [server.id],
        );
      }
    }
    for (const worker of workers) {
      const instances = worker.config.instances ?? 1;
      if (instances <= 1) {
        issue(
          "info",
          "scalability",
          `Worker "${worker.label}" has only ${instances} instance(s)`,
          "At 100K+ users, background job volume grows significantly. A single worker instance may not be able to keep up, causing job queues to back up.",
          "Scale workers based on queue depth. Configure at least 2 instances for redundancy, and use auto-scaling tied to queue length metrics.",
          [worker.id],
        );
      }
    }
  }

  // SCALABILITY-2: At level 5, should have container orchestrator
  if (level >= 5 && containerOrch.length === 0) {
    const hasOrchByLabel = components.some(
      (c) =>
        c.label.toLowerCase().includes("kubernetes") ||
        c.label.toLowerCase().includes("k8s") ||
        c.label.toLowerCase().includes("ecs") ||
        c.label.toLowerCase().includes("orchestrat"),
    );
    if (!hasOrchByLabel) {
      issue(
        "info",
        "scalability",
        "No container orchestration at planet scale",
        "At 1M users with multiple services, manually managing deployments, scaling, and health checks is unsustainable. Container orchestration automates rolling deploys, auto-scaling, self-healing, and resource allocation.",
        "Add container orchestration (Kubernetes, ECS, Nomad). This handles deployment, scaling, and resilience for all your services from a single control plane.",
      );
    }
  }

  // SCALABILITY-3: At level 5, should have service mesh or API gateway
  if (level >= 5) {
    const serviceCount = apiServers.length + workers.length;
    if (
      serviceCount >= 3 &&
      serviceMeshes.length === 0 &&
      apiGateways.length === 0
    ) {
      const hasMeshByLabel = components.some(
        (c) =>
          c.label.toLowerCase().includes("mesh") ||
          c.label.toLowerCase().includes("istio") ||
          c.label.toLowerCase().includes("envoy"),
      );
      if (!hasMeshByLabel) {
        issue(
          "info",
          "scalability",
          "No service mesh or API gateway for service-to-service communication",
          "With multiple services, you need consistent handling of retries, timeouts, circuit breaking, mutual TLS, and observability across all service-to-service calls. Without this, each service team reinvents these patterns inconsistently.",
          "Add an API gateway for north-south traffic (client to services) and consider a service mesh (Istio, Linkerd) for east-west traffic (service to service). These provide consistent security, observability, and resilience.",
        );
      }
    }
  }

  // ═════════════════════════════════════════════════════════════════════════
  // Scoring
  // ═════════════════════════════════════════════════════════════════════════

  let score = 100;
  for (const iss of issues) {
    switch (iss.severity) {
      case "critical":
        score -= 15;
        break;
      case "warning":
        score -= 7;
        break;
      case "info":
        score -= 2;
        break;
    }
  }
  score = Math.max(0, score);

  const grade: SimulationResult["grade"] =
    score >= 90
      ? "A"
      : score >= 75
        ? "B"
        : score >= 60
          ? "C"
          : score >= 40
            ? "D"
            : "F";

  const levelData = SCALE_LEVELS[scaleLevel - 1];
  const userCount = levelData?.userCountLabel ?? `Level ${scaleLevel}`;

  return {
    score,
    grade,
    issues,
    passedChecks,
    userCount,
    timestamp: Date.now(),
  };
}
