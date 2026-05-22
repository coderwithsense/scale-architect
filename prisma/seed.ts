import { PrismaClient } from "../src/generated/prisma";

const prisma = new PrismaClient();

async function main() {
  // ─── Scale Levels ──────────────────────────────────────────────────────────

  const levels = await Promise.all([
    prisma.scaleLevel.upsert({
      where: { ordinal: 1 },
      update: {},
      create: {
        ordinal: 1,
        name: "Garage Stage",
        userCountLabel: "~100 users",
        description:
          "Just you and your first users. A single server handles everything. Focus on getting the product right, not the infrastructure.",
      },
    }),
    prisma.scaleLevel.upsert({
      where: { ordinal: 2 },
      update: {},
      create: {
        ordinal: 2,
        name: "Early Traction",
        userCountLabel: "~1,000 users",
        description:
          "Real users are showing up daily. Your single server starts sweating. Time to split concerns and think about what fails first.",
      },
    }),
    prisma.scaleLevel.upsert({
      where: { ordinal: 3 },
      update: {},
      create: {
        ordinal: 3,
        name: "Growth Mode",
        userCountLabel: "~10,000 users",
        description:
          "You need horizontal scaling, caching, and proper monitoring. The database is your bottleneck. Every decision has cost implications.",
      },
    }),
    prisma.scaleLevel.upsert({
      where: { ordinal: 4 },
      update: {},
      create: {
        ordinal: 4,
        name: "Scaling Hard",
        userCountLabel: "~100,000 users",
        description:
          "Single points of failure are unacceptable. You need redundancy, auto-scaling, and a proper data strategy. Outages cost real money.",
      },
    }),
    prisma.scaleLevel.upsert({
      where: { ordinal: 5 },
      update: {},
      create: {
        ordinal: 5,
        name: "Planet Scale",
        userCountLabel: "~1,000,000 users",
        description:
          "Microservices, event streaming, multi-region, dedicated teams per service. This is a different company, not just a bigger server.",
      },
    }),
  ]);

  // ─── Challenges ────────────────────────────────────────────────────────────

  const challengeData = [
    // Level 1 — Garage Stage
    { levelOrd: 1, category: "architecture", q: "Where does your application code run? Draw it.", hint: "Start with a single box — a server or serverless function." },
    { levelOrd: 1, category: "database", q: "Where does your data live? What type of database and why?", hint: "SQL for structured relations, NoSQL for flexible documents." },
    { levelOrd: 1, category: "networking", q: "How does the client talk to your server?", hint: "REST? GraphQL? WebSocket? Each has trade-offs." },
    { levelOrd: 1, category: "storage", q: "If users upload files, where do those go?", hint: "Object storage (S3/R2) is almost always the answer." },

    // Level 2 — Early Traction
    { levelOrd: 2, category: "reliability", q: "Your single server crashes at 3 AM. What happens to your users?", hint: "If one box dying kills your product, that's a single point of failure." },
    { levelOrd: 2, category: "scaling", q: "API response times are climbing. What do you check first?", hint: "Database queries without indexes are the #1 cause." },
    { levelOrd: 2, category: "architecture", q: "Should background work (emails, processing) run in the same process as your API?", hint: "Splitting API from workers prevents one from starving the other." },
    { levelOrd: 2, category: "database", q: "Your database has 50 concurrent connections. Is that a problem?", hint: "Connection pooling (PgBouncer) prevents exhaustion." },

    // Level 3 — Growth Mode
    { levelOrd: 3, category: "caching", q: "Which data should you cache, and where?", hint: "Cache reads that are frequent + expensive + rarely change." },
    { levelOrd: 3, category: "scaling", q: "How do you run multiple copies of your API server?", hint: "Load balancer in front, stateless servers behind." },
    { levelOrd: 3, category: "database", q: "Reads are 10x writes. How do you handle this?", hint: "Read replicas handle read traffic, primary handles writes." },
    { levelOrd: 3, category: "observability", q: "Something is slow but you don't know what. How do you find out?", hint: "Logging, metrics, and tracing — the three pillars of observability." },
    { levelOrd: 3, category: "storage", q: "Video/image delivery is slow for users far from your server. Fix it.", hint: "CDN caches content at edge locations worldwide." },

    // Level 4 — Scaling Hard
    { levelOrd: 4, category: "reliability", q: "Your primary database goes down. What happens?", hint: "Automated failover to a standby replica." },
    { levelOrd: 4, category: "database", q: "Your main table has 50 million rows. Queries are slow even with indexes.", hint: "Partitioning, archiving old data, or a dedicated analytics DB." },
    { levelOrd: 4, category: "architecture", q: "Two services need to react when a user signs up. How?", hint: "Event bus / message broker — publish once, multiple consumers." },
    { levelOrd: 4, category: "scaling", q: "Traffic spikes 5x on launch day, then drops. How do you handle it without wasting money?", hint: "Auto-scaling based on CPU/queue depth." },
    { levelOrd: 4, category: "security", q: "How do services authenticate with each other?", hint: "Service mesh, mTLS, or API keys with rotation." },

    // Level 5 — Planet Scale
    { levelOrd: 5, category: "architecture", q: "Which parts of your monolith should become separate services? Why?", hint: "Split on team boundaries and independent deploy cycles, not code size." },
    { levelOrd: 5, category: "database", q: "One database can't handle the write volume. What do you do?", hint: "Sharding — partition data across multiple database instances." },
    { levelOrd: 5, category: "networking", q: "Users on different continents experience high latency. Fix it.", hint: "Multi-region deployment with data replication." },
    { levelOrd: 5, category: "reliability", q: "A single bad deploy could affect 1M users. How do you prevent this?", hint: "Canary deploys, feature flags, circuit breakers." },
    { levelOrd: 5, category: "scaling", q: "Your system processes 50,000 events per second. BullMQ can't keep up. What replaces it?", hint: "Kafka or similar distributed event streaming platform." },
  ];

  for (const c of challengeData) {
    const level = levels.find((l) => l.ordinal === c.levelOrd);
    if (!level) continue;
    await prisma.challenge.create({
      data: {
        scaleLevelId: level.id,
        category: c.category,
        questionText: c.q,
        hint: c.hint,
        sortOrder: challengeData.indexOf(c),
      },
    });
  }

  // ─── Component Catalog ─────────────────────────────────────────────────────

  const catalog = [
    {
      type: "api_server",
      name: "API Server",
      description: "Handles HTTP requests from clients. Your main application logic.",
      typicalUseCases: "REST/GraphQL endpoints, authentication, request validation",
      scaleNotes: { "100": "Single instance", "1000": "Consider splitting API from workers", "10000": "Multiple instances behind load balancer", "100000": "Auto-scaling group", "1000000": "Microservices" },
    },
    {
      type: "database",
      name: "SQL Database",
      description: "Relational database for structured data with ACID transactions.",
      typicalUseCases: "User data, orders, transactions, anything with relations",
      scaleNotes: { "100": "Single instance", "1000": "Add indexes, connection pooling", "10000": "Read replicas", "100000": "Partition large tables", "1000000": "Shard by tenant/user" },
    },
    {
      type: "nosql_database",
      name: "NoSQL Database",
      description: "Document or key-value store for flexible schemas and high throughput.",
      typicalUseCases: "User profiles, product catalogs, session data, real-time features",
      scaleNotes: { "100": "Single instance", "10000": "Replica sets", "1000000": "Built-in sharding (MongoDB, DynamoDB)" },
    },
    {
      type: "cache",
      name: "Cache (Redis/Memcached)",
      description: "In-memory data store for sub-millisecond reads.",
      typicalUseCases: "Session storage, API response caching, rate limiting, leaderboards",
      scaleNotes: { "1000": "Single Redis instance", "10000": "Redis with persistence", "100000": "Redis Cluster", "1000000": "Multi-layer caching (local + distributed)" },
    },
    {
      type: "queue",
      name: "Job Queue",
      description: "Asynchronous task processing. Decouple slow work from API responses.",
      typicalUseCases: "Email sending, video processing, image resizing, data pipelines",
      scaleNotes: { "100": "BullMQ + Redis", "10000": "Dedicated worker instances", "100000": "Queue per job type with priority", "1000000": "Kafka or SQS for high throughput" },
    },
    {
      type: "load_balancer",
      name: "Load Balancer",
      description: "Distributes incoming requests across multiple server instances.",
      typicalUseCases: "Required when running 2+ API instances",
      scaleNotes: { "10000": "Application LB (ALB/Nginx)", "100000": "Global LB with health checks", "1000000": "Multi-region with DNS-based routing" },
    },
    {
      type: "cdn",
      name: "CDN",
      description: "Content Delivery Network. Caches static assets at edge locations worldwide.",
      typicalUseCases: "Images, videos, JS/CSS bundles, any static content",
      scaleNotes: { "1000": "CloudFlare free tier", "10000": "Custom cache rules", "1000000": "Multi-CDN strategy" },
    },
    {
      type: "object_storage",
      name: "Object Storage (S3/R2)",
      description: "Scalable file storage for user uploads, media, backups.",
      typicalUseCases: "Images, videos, documents, database backups",
      scaleNotes: { "100": "Single bucket", "10000": "Lifecycle policies for cost", "1000000": "Multi-region replication" },
    },
    {
      type: "message_broker",
      name: "Message Broker (Kafka/RabbitMQ)",
      description: "Pub/sub messaging between services. One event, many consumers.",
      typicalUseCases: "Service-to-service communication, event sourcing, analytics pipelines",
      scaleNotes: { "10000": "RabbitMQ for simple fan-out", "100000": "Kafka for high throughput", "1000000": "Partitioned topics, consumer groups" },
    },
    {
      type: "search_engine",
      name: "Search Engine (Elasticsearch)",
      description: "Full-text search and analytics over large datasets.",
      typicalUseCases: "Product search, log aggregation, autocomplete",
      scaleNotes: { "10000": "Single node", "100000": "Cluster with sharding", "1000000": "Dedicated search infra" },
    },
    {
      type: "api_gateway",
      name: "API Gateway",
      description: "Single entry point for all client requests. Handles auth, rate limiting, routing.",
      typicalUseCases: "Microservice routing, API key management, request transformation",
      scaleNotes: { "100000": "Kong or AWS API Gateway", "1000000": "Per-service rate limits, circuit breaking" },
    },
    {
      type: "worker",
      name: "Background Worker",
      description: "Dedicated process that consumes jobs from a queue.",
      typicalUseCases: "Video processing, PDF generation, data imports, AI inference",
      scaleNotes: { "100": "Same process as API", "1000": "Separate process", "10000": "Scaled independently from API" },
    },
    {
      type: "client",
      name: "Client App",
      description: "The user-facing application — web browser, mobile app, or desktop.",
      typicalUseCases: "Starting point of every architecture diagram",
      scaleNotes: {},
    },
  ];

  for (const c of catalog) {
    await prisma.componentCatalog.upsert({
      where: { type: c.type },
      update: {},
      create: c,
    });
  }

  console.log("Seed complete: 5 levels, 22 challenges, 13 component types");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
