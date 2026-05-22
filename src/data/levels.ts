import type { ScaleLevel, Challenge } from "./types";

export const SCALE_LEVELS: ScaleLevel[] = [
  {
    id: "level-1",
    ordinal: 1,
    name: "Garage Stage",
    userCountLabel: "~100 users",
    description: "Just you and your first users. Single server handles everything.",
  },
  {
    id: "level-2",
    ordinal: 2,
    name: "Early Traction",
    userCountLabel: "~1K users",
    description: "Real users daily. Single server starts sweating. Split concerns.",
  },
  {
    id: "level-3",
    ordinal: 3,
    name: "Growth Mode",
    userCountLabel: "~10K users",
    description: "Horizontal scaling, caching, monitoring. Database is the bottleneck.",
  },
  {
    id: "level-4",
    ordinal: 4,
    name: "Scaling Hard",
    userCountLabel: "~100K users",
    description: "No single points of failure. Redundancy, auto-scaling, data strategy.",
  },
  {
    id: "level-5",
    ordinal: 5,
    name: "Planet Scale",
    userCountLabel: "~1M users",
    description: "Microservices, event streaming, multi-region. A different company.",
  },
];

export const CHALLENGES: Challenge[] = [
  // Level 1
  { id: "c1", scaleLevelId: "level-1", category: "architecture", questionText: "Where does your application code run? Draw it.", hint: "Start with a single box — a server or serverless function.", sortOrder: 0 },
  { id: "c2", scaleLevelId: "level-1", category: "database", questionText: "Where does your data live? What type of database and why?", hint: "SQL for structured relations, NoSQL for flexible documents.", sortOrder: 1 },
  { id: "c3", scaleLevelId: "level-1", category: "networking", questionText: "How does the client talk to your server?", hint: "REST? GraphQL? WebSocket? Each has trade-offs.", sortOrder: 2 },
  { id: "c4", scaleLevelId: "level-1", category: "storage", questionText: "If users upload files, where do those go?", hint: "Object storage (S3/R2) is almost always the answer.", sortOrder: 3 },

  // Level 2
  { id: "c5", scaleLevelId: "level-2", category: "reliability", questionText: "Your single server crashes at 3 AM. What happens to your users?", hint: "If one box dying kills your product, that's a single point of failure.", sortOrder: 4 },
  { id: "c6", scaleLevelId: "level-2", category: "scaling", questionText: "API response times are climbing. What do you check first?", hint: "Database queries without indexes are the #1 cause.", sortOrder: 5 },
  { id: "c7", scaleLevelId: "level-2", category: "architecture", questionText: "Should background work run in the same process as your API?", hint: "Splitting API from workers prevents one from starving the other.", sortOrder: 6 },
  { id: "c8", scaleLevelId: "level-2", category: "database", questionText: "Your database has 50 concurrent connections. Is that a problem?", hint: "Connection pooling (PgBouncer) prevents exhaustion.", sortOrder: 7 },

  // Level 3
  { id: "c9", scaleLevelId: "level-3", category: "caching", questionText: "Which data should you cache, and where?", hint: "Cache reads that are frequent + expensive + rarely change.", sortOrder: 8 },
  { id: "c10", scaleLevelId: "level-3", category: "scaling", questionText: "How do you run multiple copies of your API server?", hint: "Load balancer in front, stateless servers behind.", sortOrder: 9 },
  { id: "c11", scaleLevelId: "level-3", category: "database", questionText: "Reads are 10x writes. How do you handle this?", hint: "Read replicas handle read traffic, primary handles writes.", sortOrder: 10 },
  { id: "c12", scaleLevelId: "level-3", category: "observability", questionText: "Something is slow but you don't know what. How do you find out?", hint: "Logging, metrics, tracing — the three pillars of observability.", sortOrder: 11 },
  { id: "c13", scaleLevelId: "level-3", category: "storage", questionText: "Media delivery is slow for users far from your server. Fix it.", hint: "CDN caches content at edge locations worldwide.", sortOrder: 12 },

  // Level 4
  { id: "c14", scaleLevelId: "level-4", category: "reliability", questionText: "Your primary database goes down. What happens?", hint: "Automated failover to a standby replica.", sortOrder: 13 },
  { id: "c15", scaleLevelId: "level-4", category: "database", questionText: "Main table has 50M rows. Queries are slow even with indexes.", hint: "Partitioning, archiving old data, or a dedicated analytics DB.", sortOrder: 14 },
  { id: "c16", scaleLevelId: "level-4", category: "architecture", questionText: "Two services need to react when a user signs up. How?", hint: "Event bus / message broker — publish once, multiple consumers.", sortOrder: 15 },
  { id: "c17", scaleLevelId: "level-4", category: "scaling", questionText: "Traffic spikes 5x on launch day then drops. How do you handle it?", hint: "Auto-scaling based on CPU/queue depth.", sortOrder: 16 },
  { id: "c18", scaleLevelId: "level-4", category: "security", questionText: "How do services authenticate with each other?", hint: "Service mesh, mTLS, or API keys with rotation.", sortOrder: 17 },

  // Level 5
  { id: "c19", scaleLevelId: "level-5", category: "architecture", questionText: "Which parts of your monolith should become separate services?", hint: "Split on team boundaries and deploy cycles, not code size.", sortOrder: 18 },
  { id: "c20", scaleLevelId: "level-5", category: "database", questionText: "One database can't handle the write volume. What do you do?", hint: "Sharding — partition data across multiple DB instances.", sortOrder: 19 },
  { id: "c21", scaleLevelId: "level-5", category: "networking", questionText: "Users on different continents experience high latency. Fix it.", hint: "Multi-region deployment with data replication.", sortOrder: 20 },
  { id: "c22", scaleLevelId: "level-5", category: "reliability", questionText: "A bad deploy could affect 1M users. How do you prevent this?", hint: "Canary deploys, feature flags, circuit breakers.", sortOrder: 21 },
];

export function getChallengesForLevel(levelId: string): Challenge[] {
  return CHALLENGES.filter((c) => c.scaleLevelId === levelId).sort(
    (a, b) => a.sortOrder - b.sortOrder
  );
}
