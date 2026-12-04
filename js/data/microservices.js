/* ============================================================
   Microservices Architecture — patterns, trade-offs, production
   ============================================================ */
window.MICROSERVICES_DATA = {
  track: 'microservices',
  label: 'Microservices',
  topics: ['Fundamentals', 'Communication', 'Data', 'Resilience', 'Deployment', 'Patterns', 'Trade-offs'],
  concepts: [
    {
      id: 'ms-fundamentals',
      topic: 'Fundamentals',
      title: 'Microservices: What, Why & When NOT',
      q: 'What are microservices, and when should you NOT use them?',
      a: 'Microservices split a system into small, independently deployable services organized around business capabilities (bounded contexts), each owning its own data. Benefits: independent scaling/deployment, technology flexibility, team autonomy, fault isolation. Costs: distributed-system complexity, network latency, data-consistency challenges, operational overhead (observability, CI/CD). Rule of thumb: start with a modular monolith, extract services only when there\'s real scaling or organizational pressure — microservices optimize for team velocity at huge scale, not for small teams.',
      points: [
        'Small services, each around a <strong>business capability</strong> (bounded context)',
        'Each service <strong>owns its data</strong> (no shared database) — the defining trait',
        '<strong>Independently deployable</strong> → smaller, safer releases',
        '<strong>Benefits</strong>: scaling, fault isolation, team autonomy, tech flexibility',
        '<strong>Costs</strong>: network complexity, eventual consistency, ops/observability overhead',
        '<strong>Monolith-first</strong>: extract services on real boundaries, not prematurely'
      ],
      code: `// BAD: a "microservice" that shares a database → it's a distributed monolith
// (worst of both worlds: network calls + tight coupling)
@Service
class OrderService {
    @Autowired JdbcTemplate sharedDb;   // shared DB → hidden coupling, can't evolve independently
}

// GOOD: each service owns its data, communicates via API/events
@Service
class OrderService {
    private final OrderRepository ownDb;          // private to this service
    private final InventoryClient inventory;      // call inventory's API
    private final EventPublisher events;          // or publish events
    // Inventory, Payment, Shipping each have their OWN database.
}`,
      complexity: 'Microservices add a network hop + ops cost per service. Justify each split with real scaling or team-velocity pressure.',
      tip: 'The killer answer: "I\'d start modular-monolith and extract services only when a bounded context needs independent scaling or team ownership."',
      followup: 'Domain-Driven Design (bounded contexts), the Strangler Fig migration, and Conway\'s Law.'
    },
    {
      id: 'ms-api-gateway',
      topic: 'Communication',
      title: 'API Gateway & Backend for Frontend (BFF)',
      q: 'What is an API Gateway, and how does it differ from a BFF?',
      a: 'An API Gateway is the single entry point for external clients — it handles routing, auth, rate limiting, request aggregation, and protocol translation, shielding internal services. A Backend-for-Frontend (BFF) is a specialized gateway PER client type (web, mobile, partner) that aggregates exactly what that client needs — avoiding over/under-fetching. Use a gateway for cross-cutting concerns; use BFFs when different clients need very different aggregations. Examples: Spring Cloud Gateway, Kong, NGINX, AWS API Gateway.',
      points: [
        '<strong>API Gateway</strong>: single entry — routing, auth, rate limiting, aggregation',
        '<strong>BFF</strong>: one gateway per client (web/mobile) tailored to its data needs',
        'Shields internal services from the outside world (security, simplification)',
        '<strong>Aggregation</strong>: one client call fans out to many services → fewer round-trips',
        'Gateway is a potential bottleneck/SPoF — make it stateless + horizontally scalable',
        'Examples: Spring Cloud Gateway, Kong, NGINX, AWS API Gateway'
      ],
      code: `// Spring Cloud Gateway: route + auth + rate limit, declaratively
spring:
  cloud:
    gateway:
      routes:
        - id: payments
          uri: lb://payment-service           # load-balanced via service discovery
          predicates:
            - Path=/api/payments/**
          filters:
            - name: Retry                      # resilience: retry on failure
              args: { retries: 3 }
            - name: RequestRateLimiter         # rate limit per IP
              args: { redis-rate-limiter.replenishRate: 10, redis-rate-limiter.burstCapacity: 20 }
            - JwtAuthentication                # custom: validate JWT before forwarding

// BFF: a thin aggregation layer for the mobile client
@RestController
@RequestMapping("/mobile")
class MobileBff {
    @GetMapping("/dashboard/{userId}")
    Dashboard mobileDashboard(@PathVariable Long id) {
        // Fan out to services, return ONLY what the mobile app needs (one call)
        return new Dashboard(
            userClient.summary(id),             // parallel
            accountClient.balances(id),         // parallel
            recentTxClient.top(id, 5));         // parallel — not the full history
    }
}`,
      complexity: 'Gateway adds ~1-3ms per request but removes N client-to-service calls. Keep it stateless to scale horizontally.',
      tip: 'Distinguish "API Gateway" (cross-cutting) from "BFF" (per-client aggregation). Mention both to show depth.',
      followup: 'Gateway SPoF mitigation, request aggregation patterns, and when to skip the gateway (service-to-service calls).'
    },
    {
      id: 'ms-service-discovery',
      topic: 'Communication',
      title: 'Service Discovery & Communication',
      q: 'How do microservices find and call each other?',
      a: 'In a dynamic environment (containers, autoscaling), service instances come and go — you can\'t hardcode addresses. Service discovery: a registry (Eureka, Consul, k8s DNS) tracks live instances; clients query it to find a healthy instance (client-side) or route via a load balancer (server-side). In Kubernetes, the Service resource + DNS handles this natively. For calls, prefer REST/HTTP for external, gRPC for internal (typed, fast, bidirectional). Use circuit breakers + retries on every call.',
      points: [
        '<strong>Service registry</strong>: Eureka, Consul, or k8s DNS — tracks live instances',
        '<strong>Client-side discovery</strong>: client queries the registry, picks an instance (Spring Cloud LoadBalancer)',
        '<strong>Server-side discovery</strong>: a LB (Envoy, ALB) sits in front, client calls the LB',
        '<strong>REST/HTTP</strong>: ubiquitous, simple, for external APIs',
        '<strong>gRPC</strong>: typed (Protobuf), fast, bidirectional streaming — great for internal',
        'Always add circuit breaker + retry + timeout on every remote call'
      ],
      code: `// Spring Cloud: client-side discovery + load balancing (no hardcoded URLs)
// In k8s you'd just call http://payment-service/... and DNS + Service handle it

@Configuration
class RestConfig {
    @Bean
    @LoadBalanced                              // resolves "payment-service" via registry
    RestTemplate restTemplate() { return new RestTemplate(); }
}

@Service
class OrderService {
    @Autowired @LoadBalanced RestTemplate http;
    public Receipt charge(Payment p) {
        // "payment-service" is resolved to a live instance by the registry/LB
        return http.postForObject("http://payment-service/charge", p, Receipt.class);
    }
}

// gRPC for internal, typed, fast calls
// payment.proto: service PaymentService { rpc Charge(PaymentRequest) returns (Receipt); }
// Generated stub:
PaymentServiceBlockingStub stub = PaymentService.newBlockingStub(channel);
Receipt receipt = stub.charge(PaymentRequest.newBuilder().setAmount(amount).build());
// Always wrap with a circuit breaker + timeout:
Receipt r = circuitBreaker.run(() -> stub.withDeadlineAfter(2, SECONDS).charge(req));`,
      complexity: 'Discovery adds a registry lookup (cached, ~ms). gRPC is ~5-10x faster than REST/JSON for internal calls.',
      tip: 'Mention k8s native DNS+Service as the modern default, and gRPC for internal typed calls — shows current practice.',
      followup: 'Service mesh (Istio/Linkerd) moving discovery/circuit-breaking to a sidecar, and mTLS for service-to-service auth.'
    },
    {
      id: 'ms-cqrs-es',
      topic: 'Data',
      title: 'CQRS & Event Sourcing',
      q: 'What are CQRS and Event Sourcing, and when do you use them?',
      a: 'CQRS (Command Query Responsibility Segregation): separate the write model (commands, optimized for validation/business rules) from the read model (queries, optimized for whatever the UI needs). Event Sourcing: store the system\'s state as an append-only log of domain events; rebuild state by replaying them. They pair well: events are the source of truth, projections build read models. Use for complex domains, audit trails, temporal queries. Beware: huge complexity — only for genuine needs, not by default.',
      points: [
        '<strong>CQRS</strong>: separate write (command) model from read (query) model',
        '<strong>Event Sourcing</strong>: store events (the truth); current state is a projection',
        'Read models (projections) are <strong>eventually consistent</strong>, optimized for queries',
        'Benefits: audit log, temporal queries ("balance on date X"), decoupled read/write scaling',
        'Costs: complexity, eventual consistency, event schema evolution, rebuild infrastructure',
        'Banking fit: a ledger of transactions IS event sourcing — the balance is a projection'
      ],
      code: `// Event Sourcing: append-only events; rebuild Account state by replaying
sealed interface AccountEvent permits AccountOpened, Deposited, Withdrew {}
record AccountOpened(UUID id, String owner) implements AccountEvent {}
record Deposited(UUID id, BigDecimal amount, Instant at) implements AccountEvent {}
record Withdrew(UUID id, BigDecimal amount, Instant at) implements AccountEvent {}

// 1. Append events (the source of truth) — never mutate state directly
@Transactional
public void deposit(UUID accountId, BigDecimal amount) {
    eventStore.append(accountId, new Deposited(accountId, amount, now()));
}

// 2. Rebuild current state by replaying (the aggregate)
AccountState replay(UUID id) {
    AccountState s = AccountState.empty();
    for (AccountEvent e : eventStore.load(id)) { s = s.apply(e); }   // fold over events
    return s;   // e.g. balance = sum of deposits - sum of withdrawals
}

// 3. CQRS: a separate read projection optimized for "recent transactions" queries
@EventHandler
void on(Deposited e) { readStore.save(new TransactionView(e.id(), e.amount(), e.at(), "DEPOSIT")); }
// The UI queries readStore (fast, denormalized), not the event store.`,
      complexity: 'Replaying all events is O(n). Snapshotting (periodic state save) keeps aggregate rebuild fast. Projections are eventually consistent.',
      tip: 'Banking is the canonical fit: "a ledger of transactions is event sourcing — the balance is a projection." Say this.',
      followup: 'Snapshotting, idempotent projections, event versioning, and when CQRS is overkill.'
    },
    {
      id: 'ms-resilience',
      topic: 'Resilience',
      title: 'Circuit Breaker, Bulkhead, Retry & Timeout',
      q: 'How do you make a microservices system resilient to failures?',
      a: 'A failure in one service cascades if every caller waits and retries — you get threads exhausted and a full outage. Resilience patterns: (1) Timeout — never wait forever; (2) Retry with exponential backoff + jitter — for transient failures; (3) Circuit Breaker — stop calling a failing service, fail fast with a fallback (Resilience4j); (4) Bulkhead — isolate resources per service so one slow service can\'t exhaust all your threads; (5) Idempotent operations — so retries are safe. In Java/Spring, Resilience4j is the standard.',
      points: [
        '<strong>Timeout</strong>: every remote call needs one — never wait forever',
        '<strong>Retry + backoff + jitter</strong>: for transient failures, with a max attempts cap',
        '<strong>Circuit Breaker</strong>: open after N failures → fail fast + fallback → half-open to probe',
        '<strong>Bulkhead</strong>: separate thread pools/semaphores per dependency → isolation',
        '<strong>Fallback</strong>: degraded response (cache, default) instead of an error',
        'Make operations <strong>idempotent</strong> so retries are safe'
      ],
      code: `// Resilience4j: circuit breaker + retry + timeout + bulkhead, declaratively
@Service
class PaymentClient {
    @CircuitBreaker(name = "payment", fallbackMethod = "fallback")   // fail fast on repeated errors
    @Retry(name = "payment")                                          // retry transient failures
    @TimeLimiter(name = "payment")                                    // never wait forever
    @Bulkhead(name = "payment")                                       // isolate thread pool
    public CompletableFuture<Receipt> charge(Payment p) {
        return CompletableFuture.supplyAsync(() -> http.post(p), paymentPool);
    }
    // Fallback: degrade gracefully instead of erroring
    CompletableFuture<Receipt> fallback(Payment p, Throwable t) {
        queueForLaterRetry(p);                                        // store + retry async
        return CompletableFuture.completedFuture(Receipt.pending(p.id()));
    }
}
// resilience4j config in application.yml:
// circuit breaker: failureRateThreshold=50, waitDurationInOpenState=30s, slidingWindowSize=10
// retry: maxAttempts=3, waitDuration=500ms (exponential backoff + jitter)
// timeout: 2s
// bulkhead: maxConcurrentCalls=20`,
      complexity: 'Circuit breaker trades availability for responsiveness — failing fast prevents cascading failures and thread exhaustion.',
      tip: 'The phrase to use: "fail fast, degrade gracefully, isolate resources" — that\'s the resilience trinity.',
      followup: 'Cascading failures, the bulkhead pattern in thread pools, and chaos engineering to test resilience.'
    },
    {
      id: 'ms-saga-orchestration',
      topic: 'Patterns',
      title: 'Orchestrated vs Choreographed Sagas',
      q: 'Compare orchestration and choreography for multi-service workflows — which do you choose?',
      a: 'Choreography: each service reacts to events independently (no central brain) — simple to add participants, but the workflow is implicit and hard to debug/monitor. Orchestration: a central orchestrator (Camunda BPM, a state machine, or Temporal) drives each step and handles compensation — the workflow is explicit, observable, and easy to retry, but adds a central component. Use choreography for simple, decoupled flows; orchestration for complex, long-running, auditable workflows (banking onboarding, claims, money transfer).',
      points: [
        '<strong>Choreography</strong>: event-driven, decentralized, services react — simple, loosely coupled',
        '<strong>Orchestration</strong>: a central engine (Camunda/Temporal) commands steps — explicit, observable',
        '<strong>Choreography pros</strong>: no central dependency, easy to add services',
        '<strong>Choreography cons</strong>: flow is implicit, hard to debug/audit',
        '<strong>Orchestration pros</strong>: explicit workflow, easy retries, compensation, monitoring',
        '<strong>Orchestration cons</strong>: central component, more moving parts',
      ],
      code: `// ORCHESTRATION with Camunda BPMN (a common BPMN engine) — the flow is explicit
// A money transfer: validate → debit → credit → notify, with compensations

@Service
@ProcessEngineDependent
class TransferOrchestrator {
    // BPMN defines the flow visually; each task is a Java delegate
    public void onTransferRequested(TransferRequested e) {
        runtime.startProcessInstanceByKey("moneyTransfer",
            Map.of("transferId", e.id(), "from", e.from(), "to", e.to(), "amount", e.amount()));
    }
}
// Camunda handles: step order, retries, compensation (rollback), state persistence,
// timeouts, and observability (you see exactly where each transfer is in the flow).

// CHOREOGRAPHY: no orchestrator — pure event reactions
@KafkaListener(topics = "TransferRequested")
void validate(TransferRequested e) { validate(e); events.publish("Validated", e); }
@KafkaListener(topics = "Validated")
void debit(Validated e)            { debit(e);    events.publish("Debited", e); }
@KafkaListener(topics = "Debited")
void credit(Debited e)             { credit(e);   events.publish("Credited", e); }
// Simpler to start, but "where is transfer X?" requires correlating logs across services.`,
      complexity: 'Orchestration: a central engine (Camunda) adds ops but gives observability + reliability. Choreography: distributed but harder to track.',
      tip: 'If you have used Camunda, lead with "I\'d orchestrate complex workflows with Camunda; simple flows with event choreography."',
      followup: 'Long-running sagas (days/weeks), idempotent saga steps, and Temporal/Camunda vs lightweight state machines.'
    },
    {
      id: 'ms-observability',
      topic: 'Deployment',
      title: 'Distributed Observability & Tracing',
      q: 'How do you debug a request that spans 8 microservices?',
      a: 'You need distributed tracing: a single correlation ID propagates through every service and hop, and each span (unit of work) is recorded with timing. Tools: OpenTelemetry (the standard) + Jaeger/Zipkin (tracing), Prometheus + Grafana (metrics), Loki/ELK (structured logs). The "three pillars": metrics (alert on symptoms — error rate, latency), logs (context for debugging), traces (the request\'s path and time breakdown). Without distributed tracing, a multi-service incident is nearly impossible to diagnose.',
      points: [
        '<strong>Distributed tracing</strong>: one correlation ID across all services (OpenTelemetry)',
        '<strong>Metrics</strong>: RED (Rate, Errors, Duration) — alert on symptoms',
        '<strong>Logs</strong>: structured (JSON), with the correlation ID for search',
        '<strong>Traces = spans</strong>: each service call is a span; the trace shows the full path + timing',
        '<strong>OpenTelemetry</strong>: vendor-neutral standard for all three pillars',
        'Tools: Jaeger/Zipkin (traces), Prometheus/Grafana (metrics), ELK/Loki (logs)'
      ],
      code: `// OpenTelemetry: propagate a trace context across service boundaries automatically
// Spring Boot auto-configures it; you just need a correlation ID in logs.

// A filter stamps the trace ID into MDC so every log line is searchable
@Component
class TracingFilter extends OncePerRequestFilter {
    @Override protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain c)
            throws ServletException, IOException {
        String traceId = extractTraceId(req);   // from W3C traceparent header, or generate
        MDC.put("traceId", traceId);            // appears in every log line in this request
        res.setHeader("X-Trace-Id", traceId);
        try { c.doFilter(req, res); } finally { MDC.clear(); }
    }
}
// logback: include %X{traceId} → "2024-... traceId=abc123 Processing payment"
// In Jaeger, search traceId=abc123 → see the FULL path: gateway → auth → payment → ledger → notify,
// with the time spent in each span. The slow span is your bottleneck.`,
      complexity: 'Tracing overhead: ~1-5% (sampling in prod — 100% for errors). The payoff: incidents resolve in minutes, not hours.',
      tip: 'The interview gold: "I\'d use OpenTelemetry with a correlation ID so a single trace shows every hop and the slow span."',
      followup: 'Sampling strategies, context propagation (W3C traceparent), and service-mesh observability (Istio).'
    },
    {
      id: 'ms-deployment',
      topic: 'Deployment',
      title: 'Containers, Orchestration & Deployment Strategies',
      q: 'How do you deploy microservices safely and repeatedly?',
      a: 'Each service is packaged as a container (Docker) — a portable, immutable artifact. Kubernetes orchestrates: scheduling, scaling, self-healing, rolling updates. Deploy strategies: Rolling (gradual, default), Blue-Green (two envs, instant switch + instant rollback), Canary (route a small % of traffic to the new version, monitor, ramp up). Pair with CI/CD (build → test → image → deploy), health checks (liveness/readiness probes), and feature flags to decouple deploy from release. Goal: small, frequent, boring deploys.',
      points: [
        '<strong>Containers</strong> (Docker): portable, immutable service artifacts',
        '<strong>Kubernetes</strong>: scheduling, scaling, self-healing, rolling updates',
        '<strong>Rolling</strong>: gradual replacement (k8s default)',
        '<strong>Blue-Green</strong>: two envs, instant switch + instant rollback',
        '<strong>Canary</strong>: small % traffic to new version, monitor, ramp up',
        '<strong>Health checks</strong>: liveness (restart) + readiness (route traffic) probes',
        '<strong>Feature flags</strong>: decouple deploy from release (dark launch)'
      ],
      code: `# Dockerfile for a Spring Boot service (layered for fast rebuilds)
FROM eclipse-temurin:21-jre AS builder
WORKDIR /app
COPY . .
RUN ./gradlew bootJar

FROM eclipse-temurin:21-jre
COPY --from=builder /app/build/libs/app.jar /app/app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]

# Kubernetes: Deployment + Service + probes + rolling update
apiVersion: apps/v1
kind: Deployment
metadata: { name: payment-service }
spec:
  replicas: 3
  strategy:
    type: RollingUpdate              # zero-downtime gradual replacement
    rollingUpdate: { maxUnavailable: 0, maxSurge: 1 }
  template:
    spec:
      containers:
        - name: payment
          image: registry/payment-service:v2.3.1
          livenessProbe:             { httpGet: { path: /actuator/health/liveness } }   # restart if dead
          readinessProbe:            { httpGet: { path: /actuator/health/readiness } }  # route traffic when ready
          resources:                 { requests: { cpu: 250m, memory: 512Mi } }`,
      complexity: 'Containers add ~50-100ms cold start. k8s rolling updates: zero downtime. Canary needs traffic-splitting (Istio/Flagger).',
      tip: 'Tie to your resume: "I deployed Spring Boot services as Docker images on Kubernetes with rolling updates and health checks."',
      followup: 'Service mesh (Istio) for mTLS + traffic shifting, Helm/Kustomize for config, and GitOps (ArgoCD).'
    },
    {
      id: 'ms-data-consistency',
      topic: 'Data',
      title: 'Data Consistency: Saga, Outbox & Eventual Consistency',
      q: 'How do you keep data consistent across microservices without 2PC?',
      a: 'Each service owns its database, so you can\'t use a distributed transaction (2PC is too slow/brittle). Instead: (1) Eventual consistency — accept temporary inconsistency, converge via events; (2) Saga — a chain of local transactions with compensations (not ACID, but reliable); (3) Outbox pattern — publish events reliably after a DB write (solves dual-write); (4) Idempotency + deduplication — because retries redeliver. For strong needs (a balance MUST be exact), keep that data in ONE service. The mindset: design for eventual consistency, compensate on failure, make everything idempotent.',
      points: [
        '<strong>No 2PC</strong> across services — too slow and brittle',
        '<strong>Eventual consistency</strong>: temporary inconsistency, converge via events',
        '<strong>Saga</strong>: local transactions + compensations (rollback by undoing)',
        '<strong>Outbox</strong>: reliable event publishing after a DB write',
        '<strong>Idempotency</strong>: every operation must be safe to retry',
        'Keep <strong>strongly-consistent</strong> data in ONE service (e.g. balance in the ledger service)'
      ],
      code: `// Reliable cross-service update: Outbox (DB + event atomic) + Saga (compensate on failure)
@Service
class TransferService {
    @Transactional
    public void debit(UUID from, BigDecimal amount) {
        accounts.debit(from, amount);                          // 1. local DB write
        outbox.save(new OutboxEvent("Debited", from, amount)); // 2. event in SAME tx (Outbox)
        // Relay publishes "Debited" → CreditService credits the destination.
        // If credit fails, the saga compensates: emit "DebitCompensated" → refund the source.
    }
}

// Idempotency: a redelivered event must not double-apply
@KafkaListener(topics = "Debited")
void onDebited(DebitedEvent e) {
    String key = "debit:" + e.transferId();
    if (applied.contains(key)) return;     // already applied → skip (dedupe)
    accounts.credit(e.to(), e.amount());
    applied.add(key);                       // record in the SAME tx as the credit
}`,
      complexity: 'Eventual consistency: milliseconds to seconds of lag. Idempotency keys make retries safe. Compensations add complexity but guarantee convergence.',
      tip: 'The banking-correct answer: "I keep the balance in one service for strong consistency; cross-service flows use sagas + outbox + idempotency."',
      followup: 'Why 2PC isn\'t used (blocking, coordinator failure), the CAP trade-off in practice, and reconciliation jobs.'
    },
    {
      id: 'ms-tradeoffs',
      topic: 'Trade-offs',
      title: 'Microservices vs Monolith: The Honest Trade-off',
      q: 'When are microservices worth it, and when is a monolith better?',
      a: 'Microservices optimize for organizational scale (many teams moving independently) and selective scaling (scale only the hot service). They cost: distributed-system complexity, network latency, operational overhead, harder debugging, and data-consistency challenges. A modular monolith is simpler, faster (no network), easier to test/debug, and fine up to a large size. Choose microservices when: multiple teams, genuine independent-scaling needs, or distinct deployment cadences. Choose monolith (modular!) when: small team, uncertain boundaries, or you value simplicity. You can always extract services later (Strangler Fig).',
      points: [
        '<strong>Microservices pros</strong>: team autonomy, selective scaling, fault isolation, tech diversity',
        '<strong>Microservices cons</strong>: network complexity, eventual consistency, ops/debugging overhead',
        '<strong>Modular monolith pros</strong>: simple, fast (no network), easy to test/debug, one deploy',
        '<strong>Modular monolith cons</strong>: harder to selectively scale, all-or-nothing deploy',
        '<strong>Monolith-first</strong>: start simple, extract on REAL boundaries (DDD bounded contexts)',
        '<strong>Strangler Fig</strong>: incrementally extract services from a monolith, safely'
      ],
      code: `// Modular monolith: separate modules (like microservices) in ONE deployable
// Each module has its own domain + tables, communicates via in-process events.
// Easy to extract a module into a service LATER when it needs independent scaling.

// com.bank.payments — owns payment tables, publishes PaymentCompleted
// com.bank.ledger    — owns ledger tables, listens to PaymentCompleted
// com.bank.notify    — owns notification tables, listens to PaymentCompleted
// In-process now (Spring ApplicationEventPublisher); later, swap to Kafka with NO domain change.

@Service
class PaymentModule {
    @Transactional
    public void complete(UUID id) {
        payments.markCompleted(id);
        events.publish(new PaymentCompleted(id));   // in-process now; Kafka later
    }
}
// Modulith library enforces module boundaries (no cross-module table access) →
// extraction to microservices becomes a mechanical refactor, not a rewrite.`,
      complexity: 'A monolith is O(1) network calls; microservices add O(services) hops. The latency + ops tax is real — justify each split.',
      tip: 'The senior answer: "I\'d start modular-monolith with clear bounded contexts, and extract a service only when it needs independent scaling or deployment."',
      followup: 'Spring Modulith for modular monoliths, the Strangler Fig migration pattern, and Conway\'s Law (architecture follows org structure).'
    }
  ]
};
