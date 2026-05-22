import type { DesignComponent, DesignConnection } from "./types";

// ─── Template Interface ─────────────────────────────────────────────────────

export interface ArchitectureTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  scaleLevel: number;
  components: DesignComponent[];
  connections: DesignConnection[];
}

// ─── Helper ──────────────────────────────────────────────────────────────────

function c(
  id: string,
  type: string,
  label: string,
  x: number,
  y: number,
  config: DesignComponent["config"] = {}
): DesignComponent {
  return { id, type, label, config, positionX: x, positionY: y };
}

function conn(
  id: string,
  from: string,
  to: string,
  label: string,
  style: DesignConnection["style"] = "sync"
): DesignConnection {
  return { id, fromComponentId: from, toComponentId: to, label, style };
}

// ─── Netflix (Streaming, Level 5) ───────────────────────────────────────────
//
//  Tier layout:
//    Y=0    Client
//    Y=200  Edge (CDN)
//    Y=400  Gateway (API Gateway)
//    Y=600  Routing (Load Balancer)
//    Y=800  Service (API Server, Auth Service)
//    Y=1000 Processing (Cache, Search, Queue, Worker, Message Broker)
//    Y=1200 Data (Database, Object Storage, ML Service, Analytics DB)
//    Monitoring floats right at Y=800

const netflixComponents: DesignComponent[] = [
  // Y=0: Client tier
  c("nf-client",     "client",          "Client App",            500,    0),
  // Y=200: Edge tier
  c("nf-cdn",        "cdn",             "CDN (Edge Cache)",      250,  200),
  // Y=400: Gateway tier
  c("nf-apigw",      "api_gateway",     "API Gateway",           500,  400),
  // Y=600: Routing tier
  c("nf-lb",         "load_balancer",   "Load Balancer",         500,  600),
  // Y=800: Service tier
  c("nf-api",        "api_server",      "API Server",            500,  800, { instances: 4 }),
  c("nf-auth",       "auth_service",    "Auth Service",          800,  800),
  // Y=1000: Processing tier
  c("nf-cache",      "cache",           "Cache (Redis)",         200, 1000),
  c("nf-search",     "search_engine",   "Search Engine",         500, 1000, { notes: "Content search" }),
  c("nf-queue",      "queue",           "Job Queue",             750, 1000, { notes: "Transcoding jobs" }),
  c("nf-worker",     "worker",          "Worker (Transcoder)",  1000, 1000, { instances: 8 }),
  c("nf-broker",     "message_broker",  "Message Broker",        500, 1200),
  // Y=1400: Data tier
  c("nf-storage",    "object_storage",  "Object Storage (S3)",   200, 1400),
  c("nf-ml",         "ml_service",      "ML Service (Recs)",     500, 1400, { notes: "Recommendation engine" }),
  c("nf-analytics",  "analytics_db",    "Analytics DB",          800, 1400),
  // Monitoring: right side, service level
  c("nf-monitoring", "monitoring",      "Monitoring",           1100,  800),
];

const netflixConnections: DesignConnection[] = [
  conn("nfc-01", "nf-client",  "nf-cdn",       "",                "sync"),
  conn("nfc-02", "nf-client",  "nf-apigw",     "",                "sync"),
  conn("nfc-03", "nf-apigw",   "nf-lb",        "",                "sync"),
  conn("nfc-04", "nf-lb",      "nf-api",       "",                "sync"),
  conn("nfc-05", "nf-apigw",   "nf-auth",      "authenticate",    "sync"),
  conn("nfc-06", "nf-api",     "nf-cache",     "cache lookup",    "sync"),
  conn("nfc-07", "nf-api",     "nf-search",    "",                "sync"),
  conn("nfc-08", "nf-api",     "nf-queue",     "enqueue",         "async"),
  conn("nfc-09", "nf-queue",   "nf-worker",    "consume",         "async"),
  conn("nfc-10", "nf-worker",  "nf-storage",   "store transcoded","sync"),
  conn("nfc-11", "nf-storage", "nf-cdn",       "origin pull",     "sync"),
  conn("nfc-12", "nf-api",     "nf-broker",    "publish events",  "async"),
  conn("nfc-13", "nf-broker",  "nf-ml",        "",                "async"),
  conn("nfc-14", "nf-broker",  "nf-analytics", "stream",          "async"),
  conn("nfc-15", "nf-api",     "nf-monitoring","",                "async"),
];

// ─── Uber (Ride-sharing, Level 4) ───────────────────────────────────────────
//
//  Tier layout:
//    Y=0    Client
//    Y=400  Gateway (API Gateway)
//    Y=600  Routing (Load Balancer)
//    Y=800  Service (API Server, Auth Service)
//    Y=1000 Processing (Cache, Queue, Worker, Notification Service)
//    Y=1200 Data (Database, Message Broker, Analytics DB)
//    Monitoring floats right at Y=800

const uberComponents: DesignComponent[] = [
  // Y=0: Client tier
  c("ub-client",     "client",               "Client App",            500,    0),
  // Y=400: Gateway tier
  c("ub-apigw",      "api_gateway",          "API Gateway",           500,  400),
  // Y=600: Routing tier
  c("ub-lb",         "load_balancer",        "Load Balancer",         500,  600),
  // Y=800: Service tier
  c("ub-api",        "api_server",           "API Server",            500,  800, { instances: 3 }),
  c("ub-auth",       "auth_service",         "Auth Service",          800,  800),
  // Y=1000: Processing tier
  c("ub-cache",      "cache",               "Cache (Redis)",          200, 1000, { notes: "Driver locations, surge pricing" }),
  c("ub-queue",      "queue",               "Job Queue",              500, 1000, { notes: "Matching, pricing" }),
  c("ub-worker",     "worker",              "Worker (Matching)",      750, 1000, { instances: 4 }),
  c("ub-notif",      "notification_service", "Notification Service",  750, 1200),
  // Y=1200: Data tier
  c("ub-db",         "database",            "SQL Database",           200, 1200, { notes: "Rides, users, payments" }),
  c("ub-broker",     "message_broker",      "Message Broker",         500, 1200, { notes: "Real-time location events" }),
  c("ub-analytics",  "analytics_db",        "Analytics DB",           500, 1400),
  // Monitoring: right side
  c("ub-monitoring", "monitoring",          "Monitoring",            1050,  800),
];

const uberConnections: DesignConnection[] = [
  conn("ubc-01", "ub-client",  "ub-apigw",     "",                "sync"),
  conn("ubc-02", "ub-apigw",   "ub-lb",        "",                "sync"),
  conn("ubc-03", "ub-lb",      "ub-api",       "",                "sync"),
  conn("ubc-04", "ub-apigw",   "ub-auth",      "authenticate",    "sync"),
  conn("ubc-05", "ub-api",     "ub-cache",     "location lookup", "sync"),
  conn("ubc-06", "ub-api",     "ub-queue",     "enqueue",         "async"),
  conn("ubc-07", "ub-queue",   "ub-worker",    "consume",         "async"),
  conn("ubc-08", "ub-worker",  "ub-notif",     "push",            "async"),
  conn("ubc-09", "ub-api",     "ub-db",        "",                "sync"),
  conn("ubc-10", "ub-api",     "ub-broker",    "publish events",  "async"),
  conn("ubc-11", "ub-broker",  "ub-analytics", "stream",          "async"),
  conn("ubc-12", "ub-api",     "ub-monitoring","",                "async"),
];

// ─── WhatsApp (Messaging, Level 4) ──────────────────────────────────────────
//
//  Tier layout:
//    Y=0    Client
//    Y=400  Gateway (Load Balancer)
//    Y=600  Service (API Server)
//    Y=800  Processing (Cache, Queue, Worker)
//    Y=1000 Data (Database, Object Storage, Notification Service)
//    Monitoring floats right at Y=600

const whatsappComponents: DesignComponent[] = [
  // Y=0: Client tier
  c("wa-client",     "client",               "Client App",           500,    0),
  // Y=400: Gateway tier (LB serves as entry)
  c("wa-lb",         "load_balancer",        "Load Balancer",        500,  400),
  // Y=600: Service tier
  c("wa-api",        "api_server",           "API Server",           500,  600, { instances: 3 }),
  // Y=800: Processing tier
  c("wa-cache",      "cache",               "Cache (Redis)",         250,  800, { notes: "Sessions, recent messages" }),
  c("wa-queue",      "queue",               "Job Queue",             500,  800, { notes: "Message delivery, media" }),
  c("wa-worker",     "worker",              "Worker",                750,  800, { instances: 4 }),
  // Y=1000: Data tier
  c("wa-db",         "database",            "SQL Database",          250, 1000, { notes: "Messages, users, groups" }),
  c("wa-storage",    "object_storage",      "Object Storage",        500, 1000, { notes: "Media files" }),
  c("wa-notif",      "notification_service","Notification Service",  750, 1000, { notes: "Push notifications" }),
  // Monitoring: right side
  c("wa-monitoring", "monitoring",          "Monitoring",           1000,  600),
];

const whatsappConnections: DesignConnection[] = [
  conn("wac-01", "wa-client",  "wa-lb",        "",               "sync"),
  conn("wac-02", "wa-lb",      "wa-api",       "",               "sync"),
  conn("wac-03", "wa-api",     "wa-cache",     "cache lookup",   "sync"),
  conn("wac-04", "wa-api",     "wa-queue",     "enqueue",        "async"),
  conn("wac-05", "wa-queue",   "wa-worker",    "consume",        "async"),
  conn("wac-06", "wa-api",     "wa-db",        "",               "sync"),
  conn("wac-07", "wa-worker",  "wa-storage",   "store media",    "sync"),
  conn("wac-08", "wa-worker",  "wa-notif",     "push",           "async"),
  conn("wac-09", "wa-api",     "wa-monitoring","",               "async"),
];

// ─── Twitter / X (Social, Level 5) ──────────────────────────────────────────
//
//  Tier layout:
//    Y=0    Client
//    Y=200  Edge (CDN)
//    Y=400  Gateway (API Gateway, Rate Limiter)
//    Y=600  Routing (Load Balancer)
//    Y=800  Service (API Server, Auth Service)
//    Y=1000 Processing (Cache, Search, Queue, Worker)
//    Y=1200 Data (Database, Message Broker)
//    Y=1400 Data (Object Storage, ML Service, Analytics DB)
//    Monitoring floats right at Y=800

const twitterComponents: DesignComponent[] = [
  // Y=0: Client tier
  c("tw-client",     "client",          "Client App",          500,    0),
  // Y=200: Edge tier
  c("tw-cdn",        "cdn",             "CDN",                 200,  200),
  // Y=400: Gateway tier
  c("tw-ratelimit",  "rate_limiter",    "Rate Limiter",        350,  400),
  c("tw-apigw",      "api_gateway",     "API Gateway",         600,  400),
  // Y=600: Routing tier
  c("tw-lb",         "load_balancer",   "Load Balancer",       500,  600),
  // Y=800: Service tier
  c("tw-api",        "api_server",      "API Server",          500,  800, { instances: 6 }),
  c("tw-auth",       "auth_service",    "Auth Service",        800,  800),
  // Y=1000: Processing tier
  c("tw-cache",      "cache",           "Cache (Redis)",       200, 1000, { notes: "Timeline cache, hot tweets" }),
  c("tw-search",     "search_engine",   "Search Engine",       450, 1000, { notes: "Tweet search, trending" }),
  c("tw-queue",      "queue",           "Job Queue",           700, 1000, { notes: "Fan-out timeline generation" }),
  c("tw-worker",     "worker",          "Worker (Fan-out)",    950, 1000, { instances: 8 }),
  // Y=1200: Data tier
  c("tw-db",         "database",        "SQL Database",        200, 1200, { notes: "Tweets, users, follows" }),
  c("tw-broker",     "message_broker",  "Message Broker",      500, 1200),
  // Y=1400: Data tier (deep)
  c("tw-storage",    "object_storage",  "Object Storage",      200, 1400, { notes: "Images, video" }),
  c("tw-ml",         "ml_service",      "ML Service",          500, 1400, { notes: "Recommendations, ad targeting" }),
  c("tw-analytics",  "analytics_db",    "Analytics DB",        800, 1400),
  // Monitoring: right side
  c("tw-monitoring", "monitoring",      "Monitoring",         1100,  800),
];

const twitterConnections: DesignConnection[] = [
  conn("twc-01", "tw-client",    "tw-cdn",       "",               "sync"),
  conn("twc-02", "tw-client",    "tw-apigw",     "",               "sync"),
  conn("twc-03", "tw-apigw",     "tw-ratelimit", "rate check",     "sync"),
  conn("twc-04", "tw-ratelimit", "tw-lb",        "",               "sync"),
  conn("twc-05", "tw-lb",        "tw-api",       "",               "sync"),
  conn("twc-06", "tw-apigw",     "tw-auth",      "authenticate",   "sync"),
  conn("twc-07", "tw-api",       "tw-cache",     "cache lookup",   "sync"),
  conn("twc-08", "tw-api",       "tw-search",    "",               "sync"),
  conn("twc-09", "tw-api",       "tw-queue",     "enqueue",        "async"),
  conn("twc-10", "tw-queue",     "tw-worker",    "consume",        "async"),
  conn("twc-11", "tw-api",       "tw-db",        "",               "sync"),
  conn("twc-12", "tw-api",       "tw-broker",    "publish events", "async"),
  conn("twc-13", "tw-broker",    "tw-ml",        "",               "async"),
  conn("twc-14", "tw-broker",    "tw-analytics", "stream",         "async"),
  conn("twc-15", "tw-storage",   "tw-cdn",       "origin pull",    "sync"),
  conn("twc-16", "tw-api",       "tw-monitoring","",               "async"),
];

// ─── Export ──────────────────────────────────────────────────────────────────

export const ARCHITECTURE_TEMPLATES: ArchitectureTemplate[] = [
  {
    id: "tpl-netflix",
    name: "Netflix",
    description:
      "Video streaming platform with transcoding pipeline, recommendation engine, and global CDN delivery. Handles millions of concurrent streams with adaptive bitrate.",
    category: "streaming",
    difficulty: "advanced",
    scaleLevel: 5,
    components: netflixComponents,
    connections: netflixConnections,
  },
  {
    id: "tpl-uber",
    name: "Uber",
    description:
      "Ride-sharing platform with real-time driver matching, dynamic pricing, location tracking, and push notifications for both riders and drivers.",
    category: "ride-sharing",
    difficulty: "advanced",
    scaleLevel: 4,
    components: uberComponents,
    connections: uberConnections,
  },
  {
    id: "tpl-whatsapp",
    name: "WhatsApp",
    description:
      "End-to-end encrypted messaging with media sharing, group chats, and reliable message delivery even when recipients are offline.",
    category: "messaging",
    difficulty: "intermediate",
    scaleLevel: 4,
    components: whatsappComponents,
    connections: whatsappConnections,
  },
  {
    id: "tpl-twitter",
    name: "Twitter / X",
    description:
      "Social media platform with timeline fan-out, real-time search, trending topics, recommendation algorithms, and media delivery at massive scale.",
    category: "social",
    difficulty: "advanced",
    scaleLevel: 5,
    components: twitterComponents,
    connections: twitterConnections,
  },
];
