/* ============================================================
   System Design — core concepts + classic design problems
   ============================================================ */
window.SYSDESIGN_DATA = {
  track: 'sysdesign',
  label: 'System Design',
  topics: ['Fundamentals', 'Scaling', 'Databases', 'Caching', 'Messaging', 'Microservices', 'Reliability', 'API Design', 'Case Studies'],
  concepts: [
    {
      id: 'sd-cap',
      topic: 'Fundamentals',
      title: 'CAP Theorem & PACELC',
      q: 'What is the CAP theorem, and how does it affect distributed system design?',
      a: 'CAP says a distributed system can guarantee at most two of: Consistency, Availability, Partition tolerance. Since network partitions (P) are unavoidable in real networks, the real choice is C vs A during a partition. PACELC extends this: in case of partition choose C or A (PA/PC); else (no partition) choose L (latency) or C (EL/EC).',
      points: [
        '<strong>Consistency</strong>: every read returns the latest write or an error',
        '<strong>Availability</strong>: every request gets a non-error response (no guarantee it\'s newest)',
        '<strong>Partition tolerance</strong>: the system keeps operating despite network splits',
        '<strong>CP</strong> systems (e.g. HBase, MongoDB): reject writes during partition to stay consistent',
        '<strong>AP</strong> systems (e.g. Cassandra, DynamoDB): accept writes, reconcile later (eventual consistency)',
        'Network partitions WILL happen — so "CA" is a myth in distributed systems'
      ],
      code: `// Illustrating the choice at the application level
// AP-style: accept writes on both sides of a partition, reconcile later
record VersionedValue(String value, long version, VectorClock clock) {}

Map<String, VersionedValue> store = new ConcurrentHashMap<>();

// Write: stamp with a logical clock, accept even if partitioned
void write(String key, String value, VectorClock clientClock) {
    VersionedValue current = store.get(key);
    VectorClock merged = clientClock.merge(current != null ? current.clock() : VectorClock.EMPTY);
    store.put(key, new VersionedValue(value, merged.next(nodeId), merged));
}

// Read-repair / async reconciliation resolves sibling versions (LWW, CRDT, or app merge)
List<VersionedValue> read(String key) {
    // may return conflicting siblings under concurrent writes
    return antiEntropy.gather(key);   // repair on read
}`,
      complexity: 'CAP is about <strong>guarantees during partitions</strong>. PACELC adds latency trade-offs when there\'s no partition.',
      tip: 'In interviews, say "partitions are inevitable, so I\'m choosing CP or AP based on the business need." Never claim CA.',
      followup: 'Discuss eventual consistency, read-repair, hinted handoff, and CRDTs for AP systems.'
    },
    {
      id: 'sd-load-balancing',
      topic: 'Scaling',
      title: 'Load Balancing Strategies',
      q: 'What are the main load balancing algorithms and where do you place load balancers?',
      a: 'A load balancer distributes traffic across multiple servers to improve throughput, availability, and fault tolerance. Algorithms: round-robin, least connections, IP-hash (sticky), least response time, weighted. Place LBs at multiple layers: global DNS/Anycast → edge (CDN) → app LB (L7, e.g. NGINX/ALB) → internal service LB. Always add health checks so dead instances are removed from rotation.',
      points: [
        '<strong>Round-robin</strong>: simple, even distribution — ignores server load',
        '<strong>Least connections</strong>: routes to the least busy server — better for variable work',
        '<strong>IP-hash</strong>: sticky sessions — same client hits same server (stateful)',
        '<strong>L4</strong> (TCP/UDP): fast, connection-based (HAProxy, NLB)',
        '<strong>L7</strong> (HTTP): smart, path/host/rule-based (NGINX, ALB)',
        'Health checks + circuit breakers remove unhealthy instances automatically'
      ],
      code: `// Conceptual: weighted round-robin with health checks
class WeightedBalancer {
    record Node(String host, int weight, boolean healthy) {}
    private final List<Node> nodes;
    private final AtomicInteger counter = new AtomicInteger();

    String next() {
        List<Node> healthy = nodes.stream().filter(Node::healthy).toList();
        if (healthy.isEmpty()) throw new NoHealthyNodeException();
        // expand by weight, pick by rotating index
        List<Node> weighted = healthy.stream()
            .flatMap(n -> Stream.generate(() -> n).limit(n.weight()))
            .toList();
        int idx = Math.floorMod(counter.getAndIncrement(), weighted.size());
        return weighted.get(idx).host();
    }
}
// In practice: use NGINX/Envoy/AWS ALB — don't roll your own for production.`,
      complexity: 'LB adds ~1ms hop but removes single points of failure. Stateless services scale horizontally behind an LB with no limit.',
      tip: 'Mention health checks + graceful drain on every LB answer. Without them, dead instances get traffic.',
      followup: 'Session affinity vs statelessness, blue-green/canary deploys behind a LB, and global vs regional LB.'
    },
    {
      id: 'sd-caching',
      topic: 'Caching',
      title: 'Caching: Strategies, Cache-Aside, Eviction & Thundering Herd',
      q: 'How do you design a caching layer, and what are the key pitfalls?',
      a: 'A cache stores frequently-read data closer to the app to cut latency and DB load. Patterns: cache-aside (lazy load), read-through, write-through, write-behind. Eviction: LRU (least recently used), LFU, TTL. Multi-level: browser → CDN → app (Caffeine) → distributed (Redis) → DB. Pitfalls: cache stampede (thundering herd), stale data, cache invalidation.',
      points: [
        '<strong>Cache-aside</strong>: app checks cache, on miss reads DB then writes cache — most common',
        '<strong>Write-through</strong>: write cache + DB together — consistent but higher write latency',
        '<strong>Write-behind</strong>: write cache, async persist to DB — fast but risk of data loss',
        '<strong>Eviction</strong>: LRU (default), LFU (skewed access), TTL (time-based)',
        '<strong>Thundering herd</strong>: many requests miss the same expired key at once → DB storm',
        '<strong>Fix stampede</strong>: per-key locks, jittered TTL, or "stale-while-revalidate"'
      ],
      code: `// Cache-aside with single-flight to prevent thundering herd
@Service
class ProductService {
    private final ProductRepo db;
    private final Cache<String, CompletableFuture<Product>> cache;
    private final locks = new ConcurrentHashMap<String, CompletableFuture<Product>>();

    Product get(String id) {
        Product cached = cache.getIfPresent(id);
        if (cached != null) return cached;           // cache hit
        // single-flight: one thread fetches, others wait on the same future
        var future = locks.computeIfAbsent(id, k -> supplyAsync(() -> {
            Product p = db.findById(k);              // cache miss → DB
            cache.put(k, CompletableFuture.completedFuture(p));
            return p;
        }));
        Product p = future.join();
        locks.remove(id);
        return p;
    }
}
// TTL with small random jitter (e.g. 60s ± 5s) avoids mass expiry → thundering herd.`,
      complexity: 'Cache hit: O(1) sub-ms. Cache miss: full DB cost. Hit ratio &gt; 90% is the goal; monitor it.',
      tip: 'Always set a TTL AND a max-size with LRU. Unbounded caches leak memory and serve stale data forever.',
      followup: 'Cache invalidation strategies (event-driven invalidation), CDN edge caching, and multi-region cache consistency.'
    },
    {
      id: 'sd-db-choices',
      topic: 'Databases',
      title: 'SQL vs NoSQL & When to Use Each',
      q: 'How do you choose between relational (SQL) and NoSQL databases?',
      a: 'SQL (PostgreSQL, MySQL): structured data, ACID transactions, strong consistency, complex joins, fixed schema. Best for financial/transactional systems. NoSQL: trades some consistency for scale/flexibility — document (MongoDB), wide-column (Cassandra), key-value (Redis/DynamoDB), graph (Neo4j). Choose by access pattern, consistency needs, and scale — not hype.',
      points: [
        '<strong>Relational</strong>: ACID, joins, normalized, strong consistency — accounts, payments, ERP',
        '<strong>Document</strong> (MongoDB): flexible schema, nested data — catalogs, content, profiles',
        '<strong>Wide-column</strong> (Cassandra): massive writes, time-series, AP — logs, events, IoT',
        '<strong>Key-value</strong> (Redis/DynamoDB): sub-ms lookups — sessions, counters, shopping carts',
        '<strong>Graph</strong> (Neo4j): relationships-first — social, recommendation, fraud rings',
        'Many systems use <strong>polyglot persistence</strong>: SQL for transactions + Redis for cache + ES for search'
      ],
      code: `// Polyglot persistence in a banking app — each store fits its access pattern
@Service
class AccountService {
    private final AccountRepository sql;        // PostgreSQL — ACID balances & transfers
    private final RedisTemplate<String, Account> redis;  // cache hot accounts
    private final ElasticsearchOperations es;   // full-text search on transactions

    @Transactional
    public void transfer(String from, String to, BigDecimal amount) {
        // 1. Strong-consistency write in SQL (double-entry, atomic)
        sql.debit(from, amount); sql.credit(to, amount);
        // 2. Invalidate cache (or event-driven)
        redis.delete(from); redis.delete(to);
        // 3. Async index to Elasticsearch for search (via outbox → consumer)
        events.publish(new TransferIndexed(from, to, amount));
    }
    public SearchResult search(String query) { return es.search(query); }  // fast text search
}`,
      complexity: 'SQL scales reads via replicas + writes via sharding (hard). NoSQL (Cassandra/Dynamo) scales writes linearly by design.',
      tip: 'Banking = SQL (you NEED ACID). Logs/events = Cassandra. Search = Elasticsearch. Don\'t force one DB to do everything.',
      followup: 'Sharding, replication (sync vs async), and the trade-offs of BASE (eventual consistency) vs ACID.'
    },
    {
      id: 'sd-sharding',
      topic: 'Scaling',
      title: 'Database Sharding & Partitioning',
      q: 'What is database sharding, and how do you pick a shard key?',
      a: 'Sharding splits a large database across multiple servers (shards) to scale writes and storage beyond one machine. Horizontal partitioning by a shard key. The shard key is critical: it must distribute data evenly and route queries without fan-out. Common strategies: range, hash, geographic, directory-based. Pitfalls: hot shards, cross-shard joins, resharding.',
      points: [
        '<strong>Range sharding</strong>: by key ranges (e.g. date) — fast range queries, hot-spot risk',
        '<strong>Hash sharding</strong>: hash(key) % N — even distribution, bad for range queries',
        '<strong>Directory</strong>: lookup service maps key → shard — flexible, but the directory is a bottleneck/SPoF',
        '<strong>Consistent hashing</strong>: minimizes data movement when adding/removing shards',
        'Pick a shard key with <strong>high cardinality</strong> and that matches your query patterns',
        'Avoid: cross-shard transactions, monotonically increasing keys (hot shard)'
      ],
      code: `// Consistent hashing — add/remove shards with minimal key migration
class ConsistentHash {
    private final TreeMap<Integer, String> ring = new TreeMap<>();
    private final int VNODES = 200;   // virtual nodes for even distribution

    void addShard(String shard) {
        for (int i = 0; i < VNODES; i++) {
            int hash = hash(shard + "#" + i);
            ring.put(hash, shard);
        }
    }
    void removeShard(String shard) {
        ring.values().removeIf(s -> s.equals(shard));
    }
    String shardFor(String key) {
        if (ring.isEmpty()) throw new IllegalStateException();
        int hash = hash(key);
        // clockwise: first node with hash >= key hash (wrap around)
        Map.Entry<Integer, String> e = ring.ceilingEntry(hash);
        return (e != null ? e : ring.firstEntry()).getValue();
    }
    int hash(String s) { return Math.abs(s.hashCode()); }
}
// Adding a shard only moves ~1/N of keys — critical at scale.`,
      complexity: 'Sharding scales writes linearly but makes <strong>cross-shard queries/transactions</strong> hard. Design access patterns around single-shard reads.',
      tip: 'Sharding is a one-way door — hard to undo. Exhaust replicas, read-optimization, and vertical scaling first.',
      followup: 'Vitess/Cassandra auto-sharding, resharding, and how to handle joins across shards (denormalize or aggregate).'
    },
    {
      id: 'sd-messaging',
      topic: 'Messaging',
      title: 'Message Queues, Kafka & Event-Driven Architecture',
      q: 'How do Kafka and message queues work, and why use event-driven architecture?',
      a: 'A message broker decouples producers from consumers, enabling async processing, buffering against load spikes, and reliable delivery. Kafka is a distributed append-only log partitioned for scale; RabbitMQ is a classic queue with rich routing. Event-driven architecture: services publish domain events; consumers react independently. Enables loose coupling, replay, and fan-out — but introduces eventual consistency and the dual-write problem (solved by the outbox pattern).',
      points: [
        '<strong>Kafka</strong>: partitioned append-only log, consumers track their own offset, replayable',
        '<strong>RabbitMQ</strong>: classic AMQP queue, rich routing/exchanges, ack/retry semantics',
        '<strong>Partition key</strong>: routes related events to the same partition for ordering',
        '<strong>Consumer group</strong>: parallel consumers split partitions; one consumer per partition',
        '<strong>At-least-once</strong> is common; <strong>exactly-once</strong> needs idempotent consumers',
        '<strong>Outbox pattern</strong>: write DB + event atomically; a relay publishes to Kafka'
      ],
      code: `// Kafka producer (idempotent) + consumer (at-least-once, idempotent handler)
// Producer
Properties p = new Properties();
p.put(ProducerConfig.BOOTSTRAP_SERVERS_CONFIG, "kafka:9092");
p.put(ProducerConfig.ENABLE_IDEMPOTENCE_CONFIG, "true");   // no duplicates on retry
p.put(ProducerConfig.ACKS_CONFIG, "all");                   // wait for all ISR replicas
try (var producer = new KafkaProducer<String, String>(p)) {
    // key = accountId → same account always goes to same partition (ordering)
    producer.send(new ProducerRecord<>("transfers", accountId, json(event)));
}

// Consumer
@KafkaListener(topics = "transfers", groupId = "ledger")
public void onTransfer(TransferEvent e) {
    if (processed.contains(e.idempotencyKey())) return;   // dedupe (at-least-once)
    ledger.apply(e);                                       // idempotent
    processed.add(e.idempotencyKey());
}`,
      complexity: 'Kafka throughput: millions/sec. Latency: ~5–20ms. Partition count limits parallelism — size early but not too high.',
      tip: 'Always design consumers to be idempotent — at-least-once delivery + idempotent handler = effectively exactly-once.',
      followup: 'Outbox pattern, schema evolution (Avro/Protobuf), dead-letter queues, and exactly-once semantics.'
    },
    {
      id: 'sd-microservices',
      topic: 'Microservices',
      title: 'Microservices Patterns: Trade-offs & When to Split',
      q: 'What are the core microservices patterns, and when should you NOT use microservices?',
      a: 'Microservices split a system into independently deployable services organized by business capability. Benefits: independent scaling, deployment, and team ownership. Costs: distributed-system complexity, network latency, operational overhead, data consistency challenges. Patterns: API gateway, service discovery, circuit breaker, saga, CQRS, event sourcing. Rule of thumb: start monolithic, extract services only when there\'s a real scaling/org need.',
      points: [
        '<strong>API Gateway</strong>: single entry — routing, auth, rate limiting, aggregation',
        '<strong>Service discovery</strong>: services find each other dynamically (Eureka, Consul, k8s DNS)',
        '<strong>Circuit breaker</strong>: fail fast + fallback (Resilience4j) — prevents cascading failures',
        '<strong>Saga</strong>: distributed transaction via choreography (events) or orchestration (Camunda)',
        '<strong>CQRS</strong>: separate read & write models — optimize each independently',
        '<strong>Don\'t</strong> start with microservices: monolith-first, split on real boundaries (DDD bounded contexts)'
      ],
      code: `// Saga choreography — each service reacts to events, no central coordinator
// Order Service
@Transactional
public void place(Order o) {
    orders.save(o);
    outbox.save(new OutboxEvent("OrderPlaced", json(o)));   // same tx as order
}
// Payment Service reacts
@KafkaListener(topics = "OrderPlaced")
void onOrderPlaced(OrderPlaced e) {
    try { payment.charge(e); events.publish("PaymentApproved", e.id()); }
    catch (Exception ex) { events.publish("PaymentFailed", e.id()); }   // triggers compensation
}
// Inventory Service reacts, then Shipping... each step has a compensating action
@KafkaListener(topics = "PaymentFailed")
void compensate(String orderId) { orders.cancel(orderId); refund.ifPaid(orderId); }

// Circuit breaker protecting a downstream call
@CircuitBreaker(name = "inventory", fallbackMethod = "stockFromCache")
public boolean inStock(String sku) { return inventoryClient.check(sku); }
public boolean stockFromCache(String sku, Throwable t) { return cache.getStock(sku); }`,
      complexity: 'Microservices add network hops + operational complexity. Monolith-to-microservices is a one-way, expensive migration — justify it.',
      tip: 'Services should own their data (no shared database). Shared DB = distributed monolith, the worst of both worlds.',
      followup: 'Domain-Driven Design (bounded contexts), Strangler Fig migration, and service mesh (Istio).'
    },
    {
      id: 'sd-rate-limiting',
      topic: 'API Design',
      title: 'Rate Limiting & API Gateways',
      q: 'How do you implement rate limiting, and what are the common algorithms?',
      a: 'Rate limiting caps how many requests a client can make in a time window — protecting services from abuse, spikes, and noisy neighbors. Algorithms: fixed window, sliding window, token bucket, leaky bucket. Enforced at the API gateway or a middleware. Distributed rate limiting needs a shared store (Redis) with atomic operations. Combine with quotas, throttling, and circuit breakers.',
      points: [
        '<strong>Fixed window</strong>: count per time window — simple, bursts at window edges',
        '<strong>Sliding window</strong>: weighted count across current + previous window — smoother',
        '<strong>Token bucket</strong>: tokens refill at a rate; each request consumes one — allows bursts up to bucket size',
        '<strong>Leaky bucket</strong>: requests leak out at fixed rate — smooths traffic to steady output',
        '<strong>Distributed</strong>: use Redis atomic INCR/Lua script or a Redis Cell module',
        'Return HTTP 429 with <code>Retry-After</code> header and rate-limit headers (X-RateLimit-*)'
      ],
      code: `// Token bucket in Redis (atomic Lua) — works across multiple API instances
// KEYS[1] = bucket key, ARGV = [capacity, refillRate, now, cost]
String LUA = """
  local key = KEYS[1]
  local capacity = tonumber(ARGV[1])
  local rate = tonumber(ARGV[2])       -- tokens per second
  local now = tonumber(ARGV[3])
  local cost = tonumber(ARGV[4])
  local bucket = redis.call('HMGET', key, 'tokens', 'ts')
  local tokens = tonumber(bucket[1]) or capacity
  local ts = tonumber(bucket[2]) or now
  tokens = math.min(capacity, tokens + (now - ts) * rate)   -- refill
  local allowed = 0
  if tokens >= cost then tokens = tokens - cost; allowed = 1 end
  redis.call('HMSET', key, 'tokens', tokens, 'ts', now)
  redis.call('EXPIRE', key, math.ceil(capacity / rate) + 10)
  return allowed
  """;
boolean allow(String clientId) {
    Long r = redis.eval(LUA, List.of("rl:" + clientId),
        List.of("100", "10", String.valueOf(nowSec()), "1"));
    return r != null && r == 1;   // 100 burst, 10/sec refill
}`,
      complexity: 'Redis-backed limiting: O(1) per request, ~1ms. Local (Caffeine) limit: sub-ms but per-instance only.',
      tip: 'Use 429 Too Many Requests with a <code>Retry-After</code> header, not 500. Distinguish per-user, per-IP, and global limits.',
      followup: 'Quotas vs rate limits, fair queuing, and handling distributed clock skew.'
    },
    {
      id: 'sd-reliability',
      topic: 'Reliability',
      title: 'High Availability: Replication, Failover & Redundancy',
      q: 'How do you design a highly available system with minimal downtime?',
      a: 'Availability = uptime. Achieve it through redundancy (no single point of failure), replication, failover, and graceful degradation. Measure in "nines" (99.9% = ~8.7h downtime/year; 99.99% = ~52min). Multi-AZ for hardware/zone failures; multi-region for disaster recovery. Active-active is better than active-passive but harder. Always design for failure: health checks, circuit breakers, bulkheads, and tested failover.',
      points: [
        '<strong>Redundancy</strong>: multiple instances of every stateless service behind a LB',
        '<strong>Replication</strong>: DB replicas (sync for strong consistency, async for lower latency)',
        '<strong>Failover</strong>: automatic switch to standby on health-check failure',
        '<strong>Multi-AZ</strong>: survives data-center failure; <strong>multi-region</strong>: survives region outage',
        '<strong>Active-active</strong> vs <strong>active-passive</strong>:前者 better utilization, harder consistency',
        '99.95% = ~22 min/month downtime. Every "9" costs ~10x more.',
      ],
      code: `// Health check endpoint for k8s/load balancers (Spring Boot Actuator)
@Component
public class ReadinessIndicator implements HealthIndicator {
    private final DbProbe db; private final KafkaProbe kafka;
    @Override
    public Health health() {
        int down = 0; var details = new LinkedHashMap<String, Object>();
        if (!db.ping())      { details.put("db", "DOWN");    down++; }
        if (!kafka.ping())   { details.put("kafka", "DOWN"); down++; }
        // Liveness: is the app running? Readiness: can it serve traffic?
        return down == 0 ? Health.up().withDetails(details).build()
                         : Health.outOfService().withDetails(details).build();
    }
}
# k8s: livenessProbe restarts, readinessProbe removes from Service endpoints
# livenessProbe:  http-get /actuator/health/liveness
# readinessProbe: http-get /actuator/health/readiness
# Always test failover with chaos engineering (e.g. kill a pod/zone).`,
      complexity: 'Each "9" of availability ~10x cost. Define your SLO first (e.g. 99.9%), then engineer to meet it cost-effectively.',
      tip: 'Untested failover is no failover. Run game days / chaos engineering to prove your HA actually works.',
      followup: 'RTO/RPO for DR, chaos engineering, and the trade-off between strong consistency and availability.'
    },
    {
      id: 'sd-cdn',
      topic: 'Scaling',
      title: 'CDNs & Edge Computing',
      q: 'How does a CDN work, and when does edge computing help?',
      a: 'A Content Delivery Network (CDN) caches content at edge locations close to users, reducing latency and origin load. Static assets (images, JS/CSS) are obvious candidates; dynamic content can be accelerated via edge logic, routing, and TLS termination. Edge computing (Cloudflare Workers, Lambda@Edge) runs code near users for personalization, A/B tests, and auth checks with single-digit-ms latency. Invalidation via cache headers, purge APIs, or versioned URLs.',
      points: [
        '<strong>CDN</strong>: caches at PoPs near users — cuts latency from ~100ms to ~20ms globally',
        '<strong>Static assets</strong>: cache long (Cache-Control: max-age=31536000, immutable) with versioned URLs',
        '<strong>Dynamic</strong>: route/TLS optimization, or cache with careful Vary/Cache-Control',
        '<strong>Edge compute</strong>: run logic at the edge (auth, A/B, redirects) — sub-10ms',
        '<strong>Invalidation</strong>: versioned URLs (best), Cache-Control, or purge API (last resort)',
        'CDN absorbs DDoS and reduces origin traffic 80–95%'
      ],
      code: `# Cache headers for static, hashed assets (Vite/webpack output) — perfect CDN caching
# assets/logo.a3f9c2.png  →  Cache-Control: public, max-age=31536000, immutable
# index.html              →  Cache-Control: no-cache (must revalidate to get new asset hashes)

# NGINX: serve static, send to app for the rest, cache at CDN edge
location /assets/ {
    expires 1y;
    add_header Cache-Control "public, immutable";
    access_log off;
}
location /api/ {
    proxy_pass http://app;          # never cache dynamic API by default
    add_header Cache-Control "no-store";
}

# Edge: Cloudflare Worker — short-circuit auth/personalization at the edge
export default {
    async fetch(req, env) {
        const geo = req.cf.country;            // edge knows user location
        if (BLOCKED.has(geo)) return new Response("Blocked", { status: 403 });
        return fetch(req);                       // else fetch from origin
    }
};`,
      complexity: 'CDN hit: ~5–20ms at nearest PoP. Cache invalidation is the hard part — prefer immutable, versioned assets.',
      tip: 'Use content-hashed filenames (logo.a3f9c2.png) + long cache + short-cache index.html. Invalidation becomes "just deploy."',
      followup: 'Multi-CDN strategy, cache poisoning, and when edge compute replaces a backend call entirely.'
    },
    {
      id: 'sd-observability',
      topic: 'Reliability',
      title: 'Observability: Metrics, Logs, Traces',
      q: 'What are the three pillars of observability, and how do you instrument a service?',
      a: 'Observability = understanding system behavior from the outside. The three pillars: metrics (numeric time-series — latency, error rate, throughput), logs (discrete events with context), and distributed traces (a request\'s path across services). Together they let you detect, diagnose, and resolve incidents. Instrument with OpenTelemetry; emit with Micrometer; collect with Prometheus/Datadog; query with Grafana.',
      points: [
        '<strong>Metrics</strong>: RED (Rate, Errors, Duration) and USE (Utilization, Saturation, Errors)',
        '<strong>Logs</strong>: structured (JSON), with correlation IDs, levels, and no secrets',
        '<strong>Traces</strong>: spans across services show where time is spent (distributed tracing)',
        '<strong>SLI/SLO/SLA</strong>: objective metrics (e.g. 99% of requests &lt; 200ms) drive alerting',
        'Use <strong>OpenTelemetry</strong> as the vendor-neutral standard for all three',
        'Alert on symptoms (error rate, latency) not causes (CPU, disk) — fewer false alarms'
      ],
      code: `// Spring Boot + Micrometer: instrument a handler with metrics + tracing
@RestController
class PaymentController {
    private final MeterRegistry meters;     // Prometheus/Datadog
    private final Tracer tracer;             // OpenTelemetry

    @PostMapping("/pay")
    public Receipt pay(@RequestBody Payment p) {
        Timer.Sample sample = Timer.start(meters);
        try {
            Receipt r = service.charge(p);
            meters.counter("payments.total", "status", "ok").increment();
            return r;
        } catch (Exception e) {
            meters.counter("payments.total", "status", "error").increment();
            throw e;
        } finally {
            sample.stop(meters.timer("payments.duration"));
        }
    }
}
# application.yml
# management.endpoints.web.exposure.include: health,metrics,prometheus
# management.tracing.sampling.probability: 1.0   (lower in prod)
# RED dashboard: Rate (req/s), Errors (5xx %), Duration (p95/p99 latency)`,
      complexity: 'Sampling matters at scale: 100% traces in dev/staging, 5–10% in prod (keep 100% of errors).',
      tip: 'Define SLOs (e.g. 99% of /pay &lt; 200ms over 28 days) and alert on <strong>burn rate</strong>, not raw thresholds.',
      followup: 'OpenTelemetry, service mesh observability (Istio), and error-budget-based release gating.'
    },
    {
      id: 'sd-case-url-shortener',
      topic: 'Case Studies',
      title: 'Design a URL Shortener (bit.ly)',
      q: 'How would you design a URL shortener like bit.ly or TinyURL?',
      a: 'Classic interview problem. Core: given a long URL, return a short code; given the short code, redirect to the long URL. Key decisions: ID generation (base62 of a counter or hash), storage (key-value: short → long), redirection (HTTP 301/302), analytics, and scaling (cache hot links, shard by code). Walk through: clarify requirements → estimate scale → API → data model → high-level design → deep-dive on the hard part (ID generation).',
      points: [
        '<strong>Functional</strong>: shorten(longURL) → shortCode; redirect(shortCode) → longURL',
        '<strong>Non-functional</strong>: short, fast redirect (low latency), highly available, predictable',
        '<strong>ID generation</strong>: auto-increment counter → base62 encode, OR MD5(longURL) truncated',
        '<strong>Storage</strong>: NoSQL key-value (DynamoDB) or SQL (shortCode PK, longURL, created, user)',
        '<strong>Cache</strong>: Redis for hot shortCodes (90%+ hit ratio) — sub-ms redirects',
        '<strong>Estimate</strong>: 100M new URLs/month, 10:1 read:write → ~3.5K writes/s, 35K reads/s'
      ],
      code: `// Base62 encoding of an auto-increment counter → short, collision-free codes
class UrlShortener {
    private static final String ALPHABET =
        "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";  // 62 chars
    private final CounterService counter;     // distributed monotonic ID (e.g. Snowflake)
    private final UrlStore store;             // shortCode -> longURL
    private final Cache<String, String> cache;

    String shorten(String longUrl) {
        long id = counter.nextId();                       // globally unique
        String code = base62(id);                          // 7 chars for ~3.5 trillion IDs
        store.save(code, longUrl);
        return "https://s.io/" + code;
    }
    String resolve(String code) {
        return cache.get(code, k -> store.find(k));        // cache-aside
    }
    String base62(long id) {
        StringBuilder sb = new StringBuilder();
        do { sb.insert(0, ALPHABET.charAt((int)(id % 62))); id /= 62; } while (id > 0);
        return sb.toString();
    }
}
// Redirect: HTTP 301 (cacheable, less load) or 302 (track analytics, more control).`,
      complexity: 'Storage: ~500 bytes/URL × 100M/mo → ~50GB/mo (small). Throughput solved with cache + LB + sharding. ID gen is the crux.',
      tip: 'Use a counter + base62 (deterministic, no collisions) over hashing (needs collision check). Snowflake for distributed ID gen.',
      followup: 'Custom aliases, expiry, analytics, abuse prevention, and what if the same long URL is shortened twice (dedupe vs not).'
    },
    {
      id: 'sd-case-twitter',
      topic: 'Case Studies',
      title: 'Design Twitter / News Feed',
      q: 'How would you design a social media news feed like Twitter?',
      a: 'The crux is generating each user\'s personalized, time-ordered feed efficiently. Two approaches: (1) Pull — read all followees\' recent tweets on demand; (2) Push (fan-out-on-write) — when a user tweets, push to all followers\' pre-computed feed caches. Hybrid is best: push for normal users, pull for celebrities with millions of followers. Cache aggressively; rank/score for relevance.',
      points: [
        '<strong>Write</strong>: tweet → store + fan-out to followers\' feed lists (Redis sorted sets by time)',
        '<strong>Read</strong>: just read the user\'s pre-computed feed (fast, cached)',
        '<strong>Push</strong> (fan-out-on-write): great for normal users, expensive for celebrities',
        '<strong>Pull</strong> (fan-out-on-read): lazy, better for celebrities (millions of followers)',
        '<strong>Hybrid</strong>: push for most, pull for celebrities + followees not in cache',
        'Cache 99% of reads; pre-compute feeds asynchronously; rank by engagement/relevance if needed'
      ],
      code: `// Fan-out-on-write (push) for a tweet
@Service
class TweetService {
    private final TimelineStore timelines;   // userId -> sorted set of tweetIds (Redis ZSET)
    private final TweetStore tweets;          // tweetId -> tweet content
    private final FollowStore follows;        // userId -> set of follower ids

    public void postTweet(Tweet t) {
        tweets.save(t);
        List<Long> followers = follows.followersOf(t.authorId());
        // Async fan-out: push tweetId onto each follower's timeline (ZADD by timestamp)
        for (Long follower : followers) {
            timelines.push(follower, t.id(), t.timestamp());
            timelines.trim(follower, 1000);              // keep last 1000 per user
        }
        // Celebrities (followers > 100k) skip fan-out — pulled on read instead
        if (followers.size() > 100_000) return;
    }
    public List<Tweet> getFeed(long userId) {
        List<Long> ids = timelines.top(userId, 50);       // O(log N) from Redis ZSET
        List<Tweet> feed = tweets.batchGet(ids);
        // Merge in celebrity tweets via pull, then re-sort by time/score
        return ranking.mergeAndSort(feed, pullCelebrityTweets(userId));
    }
}`,
      complexity: 'Storage: tweet + fan-out copies. A tweet by a 30M-follower celeb = 30M writes → switch them to pull. Hot-path must be &lt; 100ms.',
      tip: 'The celebrity problem is the key insight interviewers want. Say "hybrid: push normal, pull celebrities."',
      followup: 'Timeline ranking (ML), eventual consistency for global ordering, and handling deleted tweets across caches.'
    },
    {
      id: 'sd-case-rate-limited-api',
      topic: 'Case Studies',
      title: 'Design a Rate-Limited Web Crawler or API',
      q: 'How would you design a distributed web crawler that respects rate limits?',
      a: 'A distributed crawler fetches pages across many workers while respecting per-domain politeness (rate limits), avoiding duplicates, and scaling horizontally. Components: URL frontier (queue, prioritized, deduped), DNS cache, fetcher workers (respect robots.txt + per-domain rate limit), storage (raw HTML + parsed content), and a scheduler coordinating workers. Key challenges: politeness (per-domain rate limit), freshness (re-crawl), and avoiding infinite loops.',
      points: [
        '<strong>URL frontier</strong>: priority queue + per-domain queues for politeness',
        '<strong>Dedup</strong>: URL normalization + Bloom filter / content hash to skip seen pages',
        '<strong>Politeness</strong>: per-domain rate limit (e.g. 1 req/sec/domain) + robots.txt',
        '<strong>Workers</strong>: stateless fetchers scale horizontally behind a work queue (Kafka)',
        '<strong>Storage</strong>: object store (S3) for raw HTML + index/search DB (Elasticsearch)',
        '<strong>Freshness</strong>: prioritize and re-crawl high-churn pages'
      ],
      code: `// Per-domain politeness using a frontier with domain-keyed queues
class Crawler {
    private final Map<String, Deque<URL>> frontierPerDomain = new ConcurrentHashMap<>();
    private final Map<String, Long> lastFetchMs = new ConcurrentHashMap<>();
    private final Set<String> seen = Collections.newSetFromMap(new ConcurrentHashMap<>());
    private static final long PER_DOMAIN_DELAY_MS = 1000;   // politeness

    void schedule(URL url) {
        String normalized = normalize(url);                 // strip fragments, lowercase host
        if (!seen.add(normalized)) return;                  // dedupe
        frontierPerDomain.computeIfAbsent(url.getHost(), k -> new ConcurrentLinkedDeque<>()).add(url);
    }

    void fetchLoop() {
        while (true) {
            for (var entry : frontierPerDomain.entrySet()) {
                String domain = entry.getKey();
                long last = lastFetchMs.getOrDefault(domain, 0L);
                if (System.currentTimeMillis() - last < PER_DOMAIN_DELAY_MS) continue;  // rate limit
                URL url = entry.getValue().poll();
                if (url == null) continue;
                lastFetchMs.put(domain, System.currentTimeMillis());
                supplyAsync(() -> fetchAndParse(url));      // async fetch + extract links
            }
        }
    }
}`,
      complexity: 'Politeness throttles throughput per domain. Scale by adding domains and workers; frontier dedup keeps work bounded.',
      tip: 'Per-domain rate limiting is the core constraint. Mention robots.txt, URL normalization, and a Bloom filter for dedup.',
      followup: 'Prioritization (PageRank, freshness), handling JavaScript-rendered pages, and politeness at scale.'
    }
  ]
};
