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

// ─── Netflix ─────────────────────────────────────────────────────────────────

const netflixComponents: DesignComponent[] = [
  c("nf-client",       "client",             "Client App",               400,  40),
  c("nf-cdn",          "cdn",                "CDN (Edge Cache)",         100,  40),
  c("nf-apigw",        "api_gateway",        "API Gateway",              400, 180),
  c("nf-auth",         "auth_service",       "Auth Service",             150, 180),
  c("nf-lb",           "load_balancer",      "Load Balancer",            400, 320),
  c("nf-api",          "api_server",         "API Server",               400, 460, { instances: 4 }),
  c("nf-cache",        "cache",              "Cache (Redis)",            150, 460),
  c("nf-db",           "database",           "SQL Database",             150, 620, { notes: "User profiles, watch history" }),
  c("nf-search",       "search_engine",      "Search Engine",            650, 460, { notes: "Content search" }),
  c("nf-queue",        "queue",              "Job Queue",                400, 620, { notes: "Transcoding, recommendations" }),
  c("nf-worker",       "worker",             "Worker (Transcoder)",      400, 780, { instances: 8 }),
  c("nf-storage",      "object_storage",     "Object Storage (S3)",      150, 780),
  c("nf-broker",       "message_broker",     "Message Broker (Kafka)",   650, 620),
  c("nf-ml",           "ml_service",         "ML Service (Recs)",        900, 620, { notes: "Recommendation engine" }),
  c("nf-analytics",    "analytics_db",       "Analytics DB",             900, 780),
  c("nf-monitoring",   "monitoring",         "Monitoring",               650, 320),
];

const netflixConnections: DesignConnection[] = [
  conn("nfc-01", "nf-client",  "nf-cdn",       "cached video",         "sync"),
  conn("nfc-02", "nf-client",  "nf-apigw",     "API requests",         "sync"),
  conn("nfc-03", "nf-apigw",   "nf-auth",      "authenticate",         "sync"),
  conn("nfc-04", "nf-apigw",   "nf-lb",        "route",                "sync"),
  conn("nfc-05", "nf-lb",      "nf-api",       "distribute",           "sync"),
  conn("nfc-06", "nf-api",     "nf-cache",     "cache lookup",         "sync"),
  conn("nfc-07", "nf-api",     "nf-db",        "read/write",           "sync"),
  conn("nfc-08", "nf-api",     "nf-search",    "content search",       "sync"),
  conn("nfc-09", "nf-api",     "nf-queue",     "enqueue jobs",         "async"),
  conn("nfc-10", "nf-queue",   "nf-worker",    "consume",              "async"),
  conn("nfc-11", "nf-worker",  "nf-storage",   "store transcoded",     "sync"),
  conn("nfc-12", "nf-storage", "nf-cdn",       "origin pull",          "sync"),
  conn("nfc-13", "nf-api",     "nf-broker",    "publish events",       "async"),
  conn("nfc-14", "nf-broker",  "nf-ml",        "consume events",       "async"),
  conn("nfc-15", "nf-broker",  "nf-analytics", "stream analytics",     "async"),
  conn("nfc-16", "nf-api",     "nf-monitoring","metrics",              "async"),
];

// ─── Uber ────────────────────────────────────────────────────────────────────

const uberComponents: DesignComponent[] = [
  c("ub-client",       "client",             "Client App",               400,  40),
  c("ub-apigw",        "api_gateway",        "API Gateway",              400, 180),
  c("ub-lb",           "load_balancer",      "Load Balancer",            400, 320),
  c("ub-api",          "api_server",         "API Server",               400, 460, { instances: 3 }),
  c("ub-auth",         "auth_service",       "Auth Service",             150, 180),
  c("ub-db",           "database",           "SQL Database",             150, 460, { notes: "Rides, users, payments" }),
  c("ub-cache",        "cache",              "Cache (Redis)",            150, 620, { notes: "Driver locations, surge pricing" }),
  c("ub-queue",        "queue",              "Job Queue",                650, 460, { notes: "Matching, pricing" }),
  c("ub-worker",       "worker",             "Worker (Matching)",        650, 620, { instances: 4 }),
  c("ub-notif",        "notification_service","Notification Service",    400, 620, { notes: "Push to drivers/riders" }),
  c("ub-broker",       "message_broker",     "Message Broker",           650, 180, { notes: "Real-time location events" }),
  c("ub-analytics",    "analytics_db",       "Analytics DB",             900, 180),
  c("ub-monitoring",   "monitoring",         "Monitoring",               150, 320),
];

const uberConnections: DesignConnection[] = [
  conn("ubc-01", "ub-client",  "ub-apigw",     "API requests",         "sync"),
  conn("ubc-02", "ub-apigw",   "ub-auth",      "authenticate",         "sync"),
  conn("ubc-03", "ub-apigw",   "ub-lb",        "route",                "sync"),
  conn("ubc-04", "ub-lb",      "ub-api",       "distribute",           "sync"),
  conn("ubc-05", "ub-api",     "ub-db",        "read/write",           "sync"),
  conn("ubc-06", "ub-api",     "ub-cache",     "location lookup",      "sync"),
  conn("ubc-07", "ub-api",     "ub-queue",     "enqueue jobs",         "async"),
  conn("ubc-08", "ub-queue",   "ub-worker",    "consume",              "async"),
  conn("ubc-09", "ub-api",     "ub-notif",     "push notifications",   "async"),
  conn("ubc-10", "ub-api",     "ub-broker",    "publish location",     "async"),
  conn("ubc-11", "ub-broker",  "ub-analytics", "stream analytics",     "async"),
  conn("ubc-12", "ub-api",     "ub-monitoring","metrics",              "async"),
];

// ─── WhatsApp ────────────────────────────────────────────────────────────────

const whatsappComponents: DesignComponent[] = [
  c("wa-client",       "client",             "Client App",               400,  40),
  c("wa-lb",           "load_balancer",      "Load Balancer",            400, 180),
  c("wa-api",          "api_server",         "API Server",               400, 320, { instances: 3 }),
  c("wa-db",           "database",           "SQL Database",             150, 320, { notes: "Messages, users, groups" }),
  c("wa-cache",        "cache",              "Cache (Redis)",            150, 480, { notes: "Sessions, recent messages" }),
  c("wa-queue",        "queue",              "Job Queue",                650, 320, { notes: "Message delivery, media processing" }),
  c("wa-worker",       "worker",             "Worker",                   650, 480, { instances: 4 }),
  c("wa-storage",      "object_storage",     "Object Storage",           400, 640, { notes: "Media files" }),
  c("wa-notif",        "notification_service","Notification Service",    900, 480, { notes: "Push notifications" }),
  c("wa-monitoring",   "monitoring",         "Monitoring",               150, 180),
];

const whatsappConnections: DesignConnection[] = [
  conn("wac-01", "wa-client",  "wa-lb",        "connect",              "sync"),
  conn("wac-02", "wa-lb",      "wa-api",       "distribute",           "sync"),
  conn("wac-03", "wa-api",     "wa-db",        "read/write",           "sync"),
  conn("wac-04", "wa-api",     "wa-cache",     "session/cache",        "sync"),
  conn("wac-05", "wa-api",     "wa-queue",     "enqueue jobs",         "async"),
  conn("wac-06", "wa-queue",   "wa-worker",    "consume",              "async"),
  conn("wac-07", "wa-worker",  "wa-storage",   "store media",          "sync"),
  conn("wac-08", "wa-worker",  "wa-notif",     "push notification",    "async"),
  conn("wac-09", "wa-api",     "wa-monitoring","metrics",              "async"),
];

// ─── Twitter / X ─────────────────────────────────────────────────────────────

const twitterComponents: DesignComponent[] = [
  c("tw-client",       "client",             "Client App",               400,  40),
  c("tw-cdn",          "cdn",                "CDN",                      100,  40),
  c("tw-apigw",        "api_gateway",        "API Gateway",              400, 180),
  c("tw-auth",         "auth_service",       "Auth Service",             100, 180),
  c("tw-ratelimit",    "rate_limiter",        "Rate Limiter",            100, 320),
  c("tw-lb",           "load_balancer",      "Load Balancer",            400, 320),
  c("tw-api",          "api_server",         "API Server",               400, 460, { instances: 6 }),
  c("tw-cache",        "cache",              "Cache (Redis)",            150, 460, { notes: "Timeline cache, hot tweets" }),
  c("tw-db",           "database",           "SQL Database",             150, 620, { notes: "Tweets, users, follows" }),
  c("tw-search",       "search_engine",      "Search Engine",            650, 460, { notes: "Tweet search, trending" }),
  c("tw-queue",        "queue",              "Job Queue",                400, 620, { notes: "Fan-out timeline generation" }),
  c("tw-worker",       "worker",             "Worker (Fan-out)",         400, 780, { instances: 8 }),
  c("tw-broker",       "message_broker",     "Message Broker",           650, 620),
  c("tw-ml",           "ml_service",         "ML Service",               900, 620, { notes: "Recommendations, ad targeting" }),
  c("tw-analytics",    "analytics_db",       "Analytics DB",             900, 780),
  c("tw-storage",      "object_storage",     "Object Storage",           650, 780, { notes: "Images, video" }),
  c("tw-monitoring",   "monitoring",         "Monitoring",               900, 460),
];

const twitterConnections: DesignConnection[] = [
  conn("twc-01", "tw-client",  "tw-cdn",       "static assets",        "sync"),
  conn("twc-02", "tw-client",  "tw-apigw",     "API requests",         "sync"),
  conn("twc-03", "tw-apigw",   "tw-auth",      "authenticate",         "sync"),
  conn("twc-04", "tw-apigw",   "tw-ratelimit", "rate check",           "sync"),
  conn("twc-05", "tw-apigw",   "tw-lb",        "route",                "sync"),
  conn("twc-06", "tw-lb",      "tw-api",       "distribute",           "sync"),
  conn("twc-07", "tw-api",     "tw-cache",     "timeline cache",       "sync"),
  conn("twc-08", "tw-api",     "tw-db",        "read/write",           "sync"),
  conn("twc-09", "tw-api",     "tw-search",    "search/trending",      "sync"),
  conn("twc-10", "tw-api",     "tw-queue",     "enqueue fan-out",      "async"),
  conn("twc-11", "tw-queue",   "tw-worker",    "consume",              "async"),
  conn("twc-12", "tw-api",     "tw-broker",    "publish events",       "async"),
  conn("twc-13", "tw-broker",  "tw-ml",        "consume events",       "async"),
  conn("twc-14", "tw-broker",  "tw-analytics", "stream analytics",     "async"),
  conn("twc-15", "tw-storage", "tw-cdn",       "origin pull",          "sync"),
  conn("twc-16", "tw-api",     "tw-monitoring","metrics",              "async"),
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
