/* ============================================================
   Message Brokers — Kafka, RabbitMQ, semantics, patterns
   ============================================================ */
window.MESSAGING_DATA = {
  track: 'messaging',
  label: 'Message Brokers',
  topics: ['Kafka', 'RabbitMQ', 'Semantics', 'Patterns', 'Comparison', 'Production'],
  concepts: [
    {
      id: 'mb-kafka-internals',
      topic: 'Kafka',
      title: 'Kafka Architecture: Topics, Partitions, Offsets',
      q: 'How is Kafka structured internally (topics, partitions, offsets, consumer groups)?',
      a: 'Kafka is an append-only, distributed commit log. A topic is a named stream, split into partitions (ordered, immutable sequences of records). Each record gets an offset (monotonic id) within its partition. Producers write to partition leaders; Kafka replicates to followers. Consumers in a group split partitions among themselves (one partition → one consumer per group), tracking their own offset. This design gives Kafka its huge throughput and horizontal scalability.',
      points: [
        '<strong>Topic</strong>: a named stream/log (e.g. "payments")',
        '<strong>Partition</strong>: an ordered, append-only sequence; the unit of parallelism',
        '<strong>Offset</strong>: a monotonic per-partition id for each record',
        '<strong>Partition key</strong>: hash(key) → partition, so same key is always ordered (e.g. per-account ordering)',
        '<strong>Replication</strong>: each partition has a leader + ISR followers; acks=all = wait for all in-sync replicas',
        '<strong>Consumer group</strong>: members split partitions; rebalance on join/leave'
      ],
      code: `// Producer: write to a topic, keyed by accountId for per-account ordering
Properties p = new Properties();
p.put(ProducerConfig.BOOTSTRAP_SERVERS_CONFIG, "kafka:9092");
p.put(ProducerConfig.KEY_SERIALIZER_CLASS_CONFIG, StringSerializer.class.getName());
p.put(ProducerConfig.VALUE_SERIALIZER_CLASS_CONFIG, StringSerializer.class.getName());
p.put(ProducerConfig.ACKS_CONFIG, "all");                 // wait for all ISR replicas (no data loss)
p.put(ProducerConfig.ENABLE_IDEMPOTENCE_CONFIG, "true");  // no duplicates on retry

try (KafkaProducer<String, String> producer = new KafkaProducer<>(p)) {
    // same accountId → always the same partition → events for that account stay in order
    producer.send(new ProducerRecord<>("payments", accountId, json(event)));
}

// Consumer: part of a group, auto-commits offset
@KafkaListener(topics = "payments", groupId = "ledger-writer")
public void onPayment(String raw, Acknowledgment ack) {
    ledger.write(parse(raw));
    ack.acknowledge();   // commit offset AFTER successful processing (at-least-once)
}`,
      complexity: 'Write: O(1) append to a partition log. Throughput scales with partition count. Replication adds 1 round-trip for acks=all.',
      tip: 'Mention partition key for ordering ("events for the same account stay ordered") and acks=all + idempotent producer for no data loss — interviewers love this.',
      followup: 'How partition count limits consumer parallelism (one consumer per partition per group), and rebalancing strategies.'
    },
    {
      id: 'mb-delivery-semantics',
      topic: 'Semantics',
      title: 'Delivery Semantics: At-Most / At-Least / Exactly-Once',
      q: 'What are at-most-once, at-least-once, and exactly-once delivery, and how do you achieve each?',
      a: 'At-most-once: a message is delivered 0 or 1 times (may be lost) — ack before processing. At-least-once: delivered 1+ times (may be duplicated) — ack after processing; the common default. Exactly-once: delivered exactly 1 time — the hardest; requires idempotent consumers and/or transactional producer-consumer (Kafka transactions). In practice, at-least-once + idempotent consumers = effectively exactly-once, and is the most robust pattern.',
      points: [
        '<strong>At-most-once</strong>: ack before processing — fast, but messages can be LOST on crash',
        '<strong>At-least-once</strong>: ack after processing — safe from loss, but DUPLICATES possible on retry',
        '<strong>Exactly-once</strong>: no loss, no duplicates — requires idempotent consumers or transactions',
        '<strong>Practical EOO</strong>: at-least-once delivery + idempotent consumer (dedupe by idempotency key)',
        'Kafka transactions: consume-process-produce atomically across topics (EOS API)',
        'Choose based on business impact: payments NEED effectively-once; analytics tolerate at-least-once'
      ],
      code: `// PRACTICAL exactly-once: at-least-once delivery + IDEMPOTENT consumer
@KafkaListener(topics = "payments", groupId = "ledger")
public void onPayment(PaymentEvent e) {
    // 1. Dedupe by idempotency key (defends against redelivery)
    if (processedKeys.contains(e.idempotencyKey())) return;
    // 2. Apply the side effect (in the SAME DB transaction as recording the key)
    ledger.apply(e);                                   // debit/credit in a DB tx
    processedKeys.record(e.idempotencyKey());          // persist the key in the SAME tx
}

// KAFKA TRANSACTIONS (true EOS): consume → process → produce + commit offset, atomically
props.put(ProducerConfig.TRANSACTIONAL_ID_CONFIG, "ledger-tx-1");  // enables transactions
KafkaProducer<String, String> txProducer = new KafkaProducer<>(props);
txProducer.initTransactions();

txProducer.beginTransaction();
try {
    // read from input topic, process, write to output topic — all atomic
    txProducer.send(new ProducerRecord<>("ledger-events", key, value));
    consumer.commitSync();           // commit input offset within the SAME transaction
    txProducer.commitTransaction();
} catch (Exception e) {
    txProducer.abortTransaction();   // output + offset both rolled back → no dupes, no loss
}`,
      complexity: 'Idempotent consumer: O(1) dedupe lookup. Kafka transactions add ~2PC overhead (~10-20ms) — use only when truly needed.',
      tip: 'Say "at-least-once plus an idempotent consumer gives effectively-once" — that\'s the production-correct answer most teams use.',
      followup: 'Why "exactly-once" is controversial (network partitions), and the dual-write problem (solved by the Outbox pattern).'
    },
    {
      id: 'mb-rabbitmq',
      topic: 'RabbitMQ',
      title: 'RabbitMQ: Exchanges, Queues & Routing',
      q: 'How does RabbitMQ work, and how does it differ from Kafka?',
      a: 'RabbitMQ is a classic AMQP message broker: producers publish to an EXCHANGE, which routes messages to QUEUES based on bindings (routing key, headers, patterns). Consumers pull from queues with ack/nack semantics. Unlike Kafka (a durable log you replay), RabbitMQ deletes a message once acked — it\'s a work queue, not a log. Best for request/reply, task distribution, and complex routing. Use Kafka for event streams/high throughput; RabbitMQ for rich routing and classic task queues.',
      points: [
        '<strong>Exchange</strong>: receives messages, routes to queues (producers don\'t write to queues directly)',
        '<strong>Queue</strong>: FIFO buffer; message deleted after consumer acks',
        '<strong>Direct exchange</strong>: routes by exact routing key',
        '<strong>Topic exchange</strong>: routes by pattern (e.g. "payments.*.created")',
        '<strong>Fanout</strong>: broadcasts to all bound queues',
        '<strong>vs Kafka</strong>: RabbitMQ deletes on ack (work queue); Kafka keeps the log (replayable stream)'
      ],
      code: `// Spring AMQP: declare a topic exchange, bind queues, publish and consume
@Configuration
class RabbitConfig {
    @Bean TopicExchange payments() { return new TopicExchange("payments.events"); }
    @Bean Queue refunds()  { return new Queue("q.refunds"); }
    @Bean Queue archive()  { return new Queue("q.archive"); }

    // Route payments.refunds.* to the refunds queue; everything to archive
    @Bean Binding bindRefunds() {
        return BindingBuilder.bind(refunds()).to(payments()).with("payments.refunds.*");
    }
    @Bean Binding bindArchive() {
        return BindingBuilder.bind(archive()).to(payments()).with("payments.#");   // # = multi-word wildcard
    }
}

// Publish
rabbitTemplate.convertAndSend("payments.events", "payments.refunds.created", event);

// Consumer with manual ack (nack → requeue or dead-letter)
@RabbitListener(queues = "q.refunds")
public void onRefund(RefundEvent e, Channel channel, @Header(AmqpHeaders.DELIVERY_TAG) long tag)
        throws IOException {
    try {
        process(e);
        channel.basicAck(tag, false);          // success → message removed
    } catch (Exception ex) {
        channel.basicNack(tag, false, false);  // false = don't requeue → dead-letter queue
    }
}`,
      complexity: 'RabbitMQ: low latency (~1-5ms), great for request/reply and routing. Kafka: higher throughput, durable log, replay.',
      tip: 'Know the rule of thumb: RabbitMQ = smart routing, dumb queue (message gone after ack). Kafka = dumb routing (key→partition), smart log (replayable).',
      followup: 'Dead-letter queues, TTL, priority queues, and when to migrate from RabbitMQ to Kafka.'
    },
    {
      id: 'mb-outbox',
      topic: 'Patterns',
      title: 'Transactional Outbox Pattern',
      q: 'What is the dual-write problem, and how does the Outbox pattern solve it?',
      a: 'The dual-write problem: when you update a database AND publish a message, you can\'t do both atomically — if the DB commits but the broker publish fails (or vice versa), you get inconsistency. The Outbox pattern solves it: write your domain change AND an event row to an "outbox" table in the SAME database transaction (atomic, guaranteed). A separate relay (CDC like Debezium, or a poller) reads the outbox and publishes to Kafka, then marks rows as sent. Your DB is the single source of truth.',
      points: [
        '<strong>Dual-write</strong>: DB + broker can\'t be atomic → lost or ghost events on failure',
        '<strong>Outbox</strong>: write domain row + event row in ONE DB transaction (atomic)',
        '<strong>Relay</strong>: Debezium (CDC) or a poller reads outbox → publishes to Kafka',
        '<strong>Exactly-once</strong>: relay uses the event id as the Kafka key + idempotent consumers',
        'Solves: ghost updates (published but DB rolled back) and lost updates (DB committed but publish failed)',
        'Spring Modulith and多种 frameworks bake this in'
      ],
      code: `// Outbox: domain change + event in ONE transaction → guaranteed consistency
@Service
class OrderService {
    @Transactional
    public void place(Order order) {
        orders.save(order);                                    // 1. domain write
        outbox.save(new OutboxEvent(                           // 2. event row in SAME tx
            "OrderPlaced",
            order.id(),
            json(order),
            now()));
        // If the tx commits, BOTH succeed. If it rolls back, NEITHER happens.
        // No broker call here — the relay handles publishing.
    }
}

// Relay: Change Data Capture (Debezium) tails the outbox table's WAL and
// publishes each row to Kafka, then a sink marks it as sent.
// Or a simple poller:
@Scheduled(every = "1s")
void relay() {
    for (OutboxEvent e : outbox.findUnpublished(100)) {
        kafka.send("orders", e.aggregateId(), e.payload());   // publish
        outbox.markPublished(e.id());                         // flag as sent
    }
    // For exactly-once: use e.id() as a dedup key in the consumer too.`,
      complexity: 'Adds one extra table write per event. CDC (Debezium) is low-latency (~ms); polling adds a delay (seconds).',
      tip: 'The Outbox pattern is THE answer to "how do you publish an event reliably after a DB write?" in any interview.',
      followup: 'Debezium CDC internals (tailing the WAL/binlog), event ordering per aggregate, and outbox cleanup.'
    },
    {
      id: 'mb-saga',
      topic: 'Patterns',
      title: 'Saga Pattern for Distributed Transactions',
      q: 'How do you handle a transaction that spans multiple services (a distributed transaction)?',
      a: 'A saga is a sequence of local transactions, each in one service, with a compensating action for rollback (since you can\'t lock across services). Two flavors: choreography (each service publishes an event, the next reacts) — decentralized, simple, but hard to track; orchestration (a central orchestrator — like Camunda or a state machine — commands each step) — clearer flow, but adds a central component. ACID 2PC (two-phase commit) is almost never used in microservices — too slow and brittle.',
      points: [
        '<strong>Saga</strong>: a chain of local transactions, each with a compensating (undo) action',
        '<strong>Choreography</strong>: event-driven, services react independently — no central coordinator',
        '<strong>Orchestration</strong>: a central orchestrator (Camunda/state machine) drives the steps',
        '<strong>Compensation</strong>: if step N fails, run compensations for steps 1..N-1 in reverse',
        '<strong>2PC (two-phase commit)</strong>: avoided — too slow, blocking, single coordinator failure',
        'Choose: choreography for simple flows, orchestration for complex multi-step workflows'
      ],
      code: `// ORCHESTRATED saga (e.g. money transfer: reserve → debit → credit → notify)
// Each step implements execute() + compensate() (the undo)
interface SagaStep { void execute(SagaContext ctx); void compensate(SagaContext ctx); }

class TransferSaga {
    private final List<SagaStep> steps = List.of(
        new ReserveFunds(),   // execute: reserve; compensate: release
        new DebitAccount(),   // execute: debit;   compensate: reverse debit
        new CreditAccount(),  // execute: credit;  compensate: reverse credit
        new NotifyCustomer()  // execute: notify;  compensate: no-op
    );

    public void run(SagaContext ctx) {
        List<SagaStep> done = new ArrayList<>();
        try {
            for (SagaStep step : steps) { step.execute(ctx); done.add(step); }
        } catch (Exception e) {
            // Rollback: run compensations in REVERSE order
            Collections.reverse(done);
            done.forEach(step -> { try { step.compensate(ctx); } catch (Exception ignored) {} });
        }
    }
}

// CHOREOGRAPHY alternative: each service listens + emits, no orchestrator
// PaymentService emits PaymentApproved → InventoryService listens, reserves, emits Reserved
// → ShippingService listens, ships, emits Shipped. A failure emits PaymentFailed →
// OrderService compensates by cancelling the order.`,
      complexity: 'Sagas are eventually consistent, not ACID. Compensation logic can be complex; design steps to be idempotent.',
      tip: 'Banking interviews love sagas: "I\'d model the transfer as a saga with compensations — no distributed locks." Mention Camunda for orchestration.',
      followup: 'Idempotency in saga steps, handling a compensation that itself fails, and saga vs event-sourcing.'
    },
    {
      id: 'mb-dead-letter',
      topic: 'Production',
      title: 'Dead-Letter Queues, Retries & Backpressure',
      q: 'How do you handle failed messages and overload in a messaging system?',
      a: 'Three production essentials: (1) Retries with exponential backoff + jitter for transient failures; (2) a Dead-Letter Queue (DLQ) for messages that fail repeatedly — park them for inspection instead of blocking the queue; (3) backpressure — when consumers can\'t keep up, slow producers (request-response), buffer in a bounded queue, or shed load. Without these, a single poison message or a traffic spike can stall the whole pipeline.',
      points: [
        '<strong>Retry with backoff + jitter</strong>: exponential delay with randomness avoids thundering herds',
        '<strong>DLQ</strong>: after N retries, move to a dead-letter queue for manual inspection',
        '<strong>Backpressure</strong>: bounded queues, reject/throttle, or slow the producer',
        '<strong>Poison message</strong>: a message that always fails → DLQ it, don\'t retry forever',
        '<strong>Idempotency</strong>: retries redeliver — consumers MUST be idempotent',
        'Monitor: consumer lag (Kafka), queue depth (RabbitMQ), DLQ size'
      ],
      code: `// Spring Kafka: retry with backoff, then dead-letter
@RetryableTopic(                                  // automatic retry + DLQ
    attempts = "4",                               // 1 initial + 3 retries
    backoff = @Backoff(delay = 1000, multiplier = 2.0, random = 0.5),  // exp + jitter
    dltStrategy = DltStrategy.FAIL_ON_ERROR,      // send to DLQ after max attempts
    include = { TransientException.class }        // only retry transient errors
)
@KafkaListener(topics = "payments")
public void onPayment(PaymentEvent e) {
    process(e);   // throws TransientException → retried; other → straight to DLQ
}

@DltHandler
public void onDlq(PaymentEvent e) {
    // Manual handling: alert, persist for inspection, or replay later
    alertService.notifyOps("Poison message in DLQ: " + e.id());
    failedMessageStore.save(e);
}

// Backpressure on the producer side (bounded buffer → block or fail fast)
BoundedBuffer<Runnable> queue = new BoundedBuffer<>(1000);   // bounded!
if (!queue.offer(task, 100, MILLISECONDS)) {
    // Consumer too slow → reject ( CallerRunsPolicy / 503 ) instead of OOM
    metrics.incrementThrottled();
}`,
      complexity: 'Retries add latency to the failed path. DLQ keeps the main pipeline flowing. Bounded buffers trade latency for stability (no OOM).',
      tip: 'Always mention "retry + DLQ + idempotent consumer" as the triad for robust async processing — it shows production maturity.',
      followup: 'Consumer lag monitoring, poison-message detection, and replay strategies from a DLQ.'
    },
    {
      id: 'mb-comparison',
      topic: 'Comparison',
      title: 'Kafka vs RabbitMQ vs SQS — When to Use What',
      q: 'How do you choose between Kafka, RabbitMQ, and cloud queues like SQS?',
      a: 'Kafka: high-throughput event streaming, durable replayable log, pub-sub with multiple consumers replaying history — event-driven microservices, analytics, audit logs. RabbitMQ: rich routing (topic/fanout exchanges), low-latency request/reply, classic task distribution — order processing, work queues. SQS (AWS): fully managed, simple, scalable pull queues with DLQs — serverless decoupling. Redis Streams: lightweight, low-latency, in-process-ish. Match the tool to the access pattern.',
      points: [
        '<strong>Kafka</strong>: event streaming, replay, huge throughput, multiple independent consumers',
        '<strong>RabbitMQ</strong>: rich routing, request/reply, low-latency work queues, AMQP',
        '<strong>AWS SQS</strong>: managed, simple, pull-based, scales infinitely, built-in DLQ',
        '<strong>Redis Streams</strong>: lightweight, low-latency, good for small-to-medium workloads',
        '<strong>Pulsar</strong>: Kafka-like with separate compute/storage, geo-replication',
        'Rule: event stream/replay → Kafka; complex routing → RabbitMQ; managed/simple → SQS'
      ],
      code: `// Decision cheat-sheet
String choose(Requirement r) {
    if (r.needsReplay || r.throughputPerSec > 100_000 || r.manyIndependentConsumers)
        return "Kafka";          // durable log, replay, scale
    if (r.complexRouting || r.requestReply || r.priorityQueues)
        return "RabbitMQ";       // smart exchanges, low latency
    if (r.managedCloud && r.simple)
        return "SQS";            // no ops, auto-scaling, pay-per-use
    if (r.lowLatency && r.smallScale)
        return "Redis Streams";  // in-memory, millisecond, simple
    return "Kafka";              // safe default for event-driven microservices
}

// Banking example: Kafka for the transaction event log (replay, audit, many consumers)
// + RabbitMQ for a request/reply fraud-check (sync-ish over a queue)
// + SQS for decoupling a serverless email sender`,
      complexity: 'Kafka: more ops (brokers, ZK/KRaft) but highest throughput. RabbitMQ: lighter ops. SQS: zero ops, but vendor lock-in.',
      tip: 'In an interview, justify the choice by access pattern ("Kafka because we need replay + multiple consumers"), not hype.',
      followup: 'Managed Kafka (MSK, Confluent Cloud), Pulsar\'s unified queuing+streaming, and the cost of vendor lock-in.'
    },
    {
      id: 'mb-ordering',
      topic: 'Semantics',
      title: 'Message Ordering & Partition Parallelism',
      q: 'How do you guarantee message ordering at scale in Kafka?',
      a: 'Within ONE partition, Kafka guarantees order. Across partitions, there\'s no ordering guarantee. So to keep events for an entity ordered, route them to the SAME partition using a key (e.g. accountId). The trade-off: a partition is processed by one consumer in a group, so per-key ordering limits parallelism to the partition count. For high-cardinality keys this is fine; for hot keys (one account with huge volume), you may need to shard sub-keys or use a different strategy.',
      points: [
        '<strong>Order is guaranteed within a partition</strong>, never across partitions',
        'Route by a <strong>key</strong> (accountId) → all events for that key hit one partition → ordered',
        '<strong>Trade-off</strong>: one consumer per partition per group → per-key ordering caps parallelism',
        '<strong>Hot keys</strong> (one account, huge volume) can bottleneck a single partition',
        'More partitions = more parallelism, but more overhead (files, memory, rebalances)',
        'Compaction (log.cleanup.policy=compact) keeps the latest value per key (a changelog/KV store)'
      ],
      code: `// Per-account ordering: use accountId as the Kafka key
// hash(accountId) → fixed partition → all of that account's events stay in order
producer.send(new ProducerRecord<>("transfers", accountId, event));
// 1000 partitions → up to 1000 concurrent consumers in a group,
// each owning some partitions, processing them in order.

// HOT KEY mitigation: shard a busy account across sub-partitions
String key = accountId + "#" + (counter++ % 16);   // 16 sub-queues for one account
producer.send(new ProducerRecord<>("transfers", key, event));
// Trade-off: ordering now only within a sub-queue, not the whole account.
// Reassemble order at the consumer if needed (sequence numbers, timestamps).

// Log compaction: keep only the latest event per key (e.g. account balance)
// topic config: cleanup.policy=compact
// → acts like a key-value store / changelog; consumers can rebuild state from it.`,
      complexity: 'Per-key ordering limits throughput to one partition per key. Choose partition count to balance ordering vs parallelism.',
      tip: 'The key insight: "ordering within a partition, parallelism across partitions." Use the entity id as the key.',
      followup: 'Log compaction (KTables), exactly-once with ordering, and the sticky partitioner (KIP-794).'
    },
    {
      id: 'mb-schema',
      topic: 'Production',
      title: 'Schema Evolution & Compatibility (Avro/Protobuf)',
      q: 'How do you evolve message schemas in Kafka without breaking consumers?',
      a: 'In event-driven systems, producers and consumers evolve independently — a schema change can break consumers. Solve with a schema registry (Confluent) + a binary format (Avro, Protobuf, JSON Schema). Define compatibility rules: BACKWARD (new consumers read old data — add optional field, remove field), FORWARD (old consumers read new data), FULL (both). The registry rejects incompatible producer schemas at publish time. Plan changes to be backward-compatible (add optional fields, don\'t rename/retype).',
      points: [
        '<strong>Schema Registry</strong>: stores schemas, enforces compatibility on publish',
        '<strong>Avro/Protobuf</strong>: compact binary formats with schema evolution support',
        '<strong>BACKWARD compatible</strong>: new consumers read old data (add optional field, remove field)',
        '<strong>FORWARD compatible</strong>: old consumers read new data (add field with default, keep old fields)',
        '<strong>FULL compatible</strong>: both directions — the safest default',
        '<strong>Breaking changes</strong>: renaming/retype → new topic or a versioned schema',
      ],
      code: `// Avro schema in src/main/avro/Payment.avsc
{
  "type": "record",
  "name": "Payment",
  "fields": [
    { "name": "id", "type": "string" },
    { "name": "amount", "type": { "type": "bytes", "logicalType": "decimal", "precision": 19, "scale": 4 } },
    // Adding a field WITH a default → BACKWARD compatible (old data readable by new code)
    { "name": "currency", "type": "string", "default": "EUR" }
  ]
}
// Breaking (NOT allowed by registry by default):
//   - renaming "amount" → "value"
//   - changing amount's type
// For those: publish a NEW versioned topic (payments.v2) or a full migration.

// Spring Kafka + Avro: serialize with the Confluent registry
props.put(ProducerConfig.VALUE_SERIALIZER_CLASS_CONFIG, KafkaAvroSerializer.class);
props.put("schema.registry.url", "http://schema-registry:8081");
// The registry checks compatibility BEFORE the broker accepts the message.`,
      complexity: 'Schema registry adds one HTTP call on produce/consume (cached after first lookup). Avro is compact (~30% smaller than JSON).',
      tip: 'Saying "I\'d add new optional fields with defaults for backward compatibility, and use a schema registry" shows real event-driven maturity.',
      followup: 'Avro vs Protobuf vs JSON Schema, the single-writer principle, and multi-event vs single-event topics.'
    }
  ]
};
