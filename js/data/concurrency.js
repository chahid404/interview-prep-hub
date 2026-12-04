/* ============================================================
   Java Concurrency Deep-Dive — threads, locks, memory model, executors
   ============================================================ */
window.CONCURRENCY_DATA = {
  track: 'concurrency',
  label: 'Java Concurrency',
  topics: ['Threads', 'Synchronization', 'Locks', 'Memory Model', 'Executors', 'Problems', 'Java 21', 'Patterns'],
  concepts: [
    {
      id: 'cc-thread-lifecycle',
      topic: 'Threads',
      title: 'Thread Lifecycle & Thread Creation',
      q: 'What are the thread states, and how do you create a thread in Java?',
      a: 'A thread moves through states: NEW → RUNNABLE → (BLOCKED / WAITING / TIMED_WAITING) → TERMINATED. Three ways to create a thread: extend Thread, implement Runnable (preferred — separates task from execution), or use a Callable + ExecutorService (returns a result). In practice, never create raw threads in production — use an ExecutorService (thread pool) to avoid unbounded thread creation and OOM.',
      points: [
        'States: <strong>NEW → RUNNABLE → BLOCKED/WAITING/TIMED_WAITING → TERMINATED</strong>',
        '<strong>Extend Thread</strong>: discouraged — Java is single inheritance',
        '<strong>Implement Runnable</strong>: preferred — separates task from execution',
        '<strong>Callable&lt;V&gt;</strong>: like Runnable but returns a value and can throw checked exceptions',
        '<strong>NEVER</strong> call <code>run()</code> directly — it runs on the CURRENT thread. Call <code>start()</code>',
        'In production, always use an <strong>ExecutorService</strong> (thread pool), never raw <code>new Thread()</code>'
      ],
      code: `// 1. Runnable (preferred over extending Thread)
Runnable task = () -> System.out.println("Running on " + Thread.currentThread().getName());
Thread t = new Thread(task, "worker-1");
t.start();   // spawns a NEW thread → calls run()
// t.run();  // BUG: runs on the CURRENT thread, not a new one!

// 2. Callable — returns a value, can throw checked exceptions
Callable<Integer> work = () -> { Thread.sleep(1000); return 42; };

// 3. ExecutorService — the production way (managed thread pool)
ExecutorService pool = Executors.newFixedThreadPool(8);   // 8 reusable threads
Future<Integer> future = pool.submit(work);               // async, returns a Future
Integer result = future.get();                            // blocks until done (1s)
pool.shutdown();                                          // always shut down!

// Always handle InterruptedException (restores the interrupt flag)
try { Thread.sleep(1000); }
catch (InterruptedException e) { Thread.currentThread().interrupt(); return; }`,
      complexity: 'Thread creation: ~1MB stack + OS overhead. Pools reuse threads → amortized cost. Avoid creating millions of raw threads.',
      tip: 'The #1 beginner mistake: calling run() instead of start(). Always start() to spawn a real thread.',
      followup: 'Why pools beat raw threads (resource control), and how Java 21 virtual threads change this (cheap threads).'
    },
    {
      id: 'cc-synchronized',
      topic: 'Synchronization',
      title: 'synchronized Keyword & Intrinsic Locks',
      q: 'How does the synchronized keyword work, and what are its limitations?',
      a: 'Every Java object has an intrinsic lock (monitor). synchronized acquires it — only one thread can hold it at a time, serializing access to the protected code. It can be a synchronized method (locks the whole object, or the Class for static) or a synchronized block (locks a specific object — finer-grained, preferred). Limitations: no tryLock/timeout, not interruptible, can\'t be fair, and contention is expensive. Use ReentrantLock when you need more control.',
      points: [
        'Every object has an <strong>intrinsic lock (monitor)</strong>',
        '<strong>synchronized method</strong>: locks the whole object (coarse)',
        '<strong>synchronized block</strong>: locks a specific object — <strong>finer-grained, preferred</strong>',
        '<strong>Reentrant</strong>: a thread can re-acquire a lock it already holds (no self-deadlock)',
        '<strong>Limitations</strong>: no tryLock, no timeout, not interruptible, can\'t be fair',
        'Always lock on a <strong>private final</strong> object to avoid external interference'
      ],
      code: `public class Counter {
    private int count = 0;
    private final Object lock = new Object();   // private final lock object

    // BAD: synchronized method locks the whole instance (coarse)
    public synchronized void increment() { count++; }

    // BETTER: synchronized block on a private lock (finer-grained)
    public void incrementGood() {
        synchronized (lock) {
            count++;
        }
    }

    // BAD: locking on 'this' or a String (others can lock the same object → deadlock)
    public void incrementBad() {
        synchronized (this) { count++; }   // anyone can synchronize(this) on you
    }
}

// Reentrant: a synchronized method can call another synchronized method on the same object
class ReentrantExample {
    public synchronized void outer() { inner(); }   // re-acquires the same lock — OK
    public synchronized void inner() { /* ... */ }
}`,
      complexity: 'synchronized under contention: context switches + OS calls → ~microseconds per contended acquire. Uncontended: JVM-biased locking makes it near-free.',
      tip: 'Always lock on a private final object. Locking on `this` or a String lets external code accidentally deadlock you.',
      followup: 'Biased locking (deprecated in Java 15+), lock elision/coarsening, and when to switch from synchronized to ReentrantLock.'
    },
    {
      id: 'cc-volatile',
      topic: 'Memory Model',
      title: 'volatile & the happens-before Relationship',
      q: 'What does volatile do, and what is the Java Memory Model?',
      a: 'The JMM defines how threads interact through memory. Without synchronization, threads may see stale cached values (the compiler/CPU reorder instructions). volatile guarantees: (1) reads always go to main memory (no stale cache), and (2) a happens-before relationship — writes before a volatile write are visible to threads that see the volatile read. It\'s for visibility, NOT atomicity (count++ on a volatile int is still broken — use AtomicInteger).',
      points: [
        '<strong>Visibility</strong>: volatile reads always see the latest write (no CPU cache staleness)',
        '<strong>happens-before</strong>: a volatile write is visible to a subsequent volatile read',
        'volatile does <strong>NOT</strong> make compound actions atomic (count++ is 3 operations)',
        'Use for <strong>flags/status</strong>: <code>private volatile boolean running = true;</code>',
        'For atomic counters, use <strong>AtomicInteger</strong>, not volatile int',
        'The JMM allows instruction reordering unless synchronized/volatile/Final prevent it'
      ],
      code: `// volatile for a stop flag (visibility) — correct and idiomatic
class Worker implements Runnable {
    private volatile boolean running = true;   // visible to other threads immediately

    public void run() {
        while (running) {            // sees the latest value — no stale cache
            doWork();
        }
    }
    public void stop() { running = false; }   // the worker thread will see this
}

// WARNING: volatile does NOT make this atomic!
class BadCounter {
    private volatile int count = 0;
    public void increment() { count++; }   // BUG: count++ = read+add+write (3 steps)
    // Two threads can both read 5, both write 6 → lost update!
}

// CORRECT: AtomicInteger for atomic compound operations
class GoodCounter {
    private final AtomicInteger count = new AtomicInteger();
    public void increment() { count.incrementAndGet(); }   // atomic CAS, no lock
    public int get() { return count.get(); }
}`,
      complexity: 'volatile read/write: a memory fence (~nanoseconds, cheaper than a lock). AtomicInteger: CAS-based, lock-free, high throughput.',
      tip: 'Rule of thumb: volatile = visibility flag; AtomicInteger = atomic counter; synchronized/Lock = atomic compound logic.',
      followup: 'happens-before edges (synchronized, volatile, final, thread start/join), and why final fields are safe to publish.'
    },
    {
      id: 'cc-reentrantlock',
      topic: 'Locks',
      title: 'ReentrantLock vs synchronized & ReadWriteLock',
      q: 'When do you use ReentrantLock instead of synchronized?',
      a: 'ReentrantLock offers everything synchronized does plus: tryLock (non-blocking attempt), lockInterruptibly (give up if interrupted), timed lock attempts, fairness (queue ordering), and Condition variables for finer-grained waiting. Use it when you need these features. For read-heavy data, ReentrantReadWriteLock allows many concurrent readers but one writer. Always release in a finally block — unlike synchronized, forgetting to unlock deadlocks.',
      points: [
        '<strong>tryLock()</strong>: non-blocking — returns false if locked (synchronized can\'t do this)',
        '<strong>lockInterruptibly()</strong>: abandon the lock attempt if interrupted',
        '<strong>tryLock(timeout)</strong>: give up after N seconds — prevents deadlock',
        '<strong>fair lock</strong>: threads acquire in FIFO order (slower, but no starvation)',
        '<strong>Condition</strong>: multiple wait-sets per lock (vs one for synchronized wait/notify)',
        '<strong>MUST</strong> unlock in finally — no auto-release like synchronized'
      ],
      code: `ReentrantLock lock = new ReentrantLock();   // or new ReentrantLock(true) for fair

// tryLock — non-blocking attempt (impossible with synchronized)
if (lock.tryLock()) {
    try { /* got the lock without waiting */ }
    finally { lock.unlock(); }              // MUST unlock in finally!
} else {
    // lock held by someone else — do something else instead of blocking
}

// Timed lock — give up after 2 seconds (prevents waiting forever/deadlock)
if (lock.tryLock(2, TimeUnit.SECONDS)) {
    try { /* work */ } finally { lock.unlock(); }
} else { /* timed out — handle it */ }

// ReadWriteLock — many concurrent readers, exclusive writer (great for caches)
ReentrantReadWriteLock rwLock = new ReentrantReadWriteLock();
public Data read() {
    rwLock.readLock().lock();
    try { return cache; } finally { rwLock.readLock().unlock(); }   // many readers OK
}
public void write(Data d) {
    rwLock.writeLock().lock();
    try { cache = d; } finally { rwLock.writeLock().unlock(); }     // exclusive
}`,
      complexity: 'ReentrantLock contended: similar to synchronized. Uncontended: slightly more overhead. ReadWriteLock shines when reads >> writes.',
      tip: 'Use synchronized by default; reach for ReentrantLock only when you need tryLock, timeout, fairness, or multiple Conditions.',
      followup: 'StampedLock (optimistic reads, even faster than ReadWriteLock), fairness trade-offs, and lock ordering to prevent deadlocks.'
    },
    {
      id: 'cc-producer-consumer',
      topic: 'Problems',
      title: 'Producer-Consumer with BlockingQueue',
      q: 'How do you implement a thread-safe producer-consumer pattern?',
      a: 'The classic concurrency problem. The modern, clean solution: a BlockingQueue (e.g., LinkedBlockingQueue or ArrayBlockingQueue) — it handles all synchronization internally. Producers put(); consumers take() (blocks if empty). No manual wait/notify needed. For bounded queues, put() blocks when full (natural backpressure). This is the foundation of thread pools and async pipelines.',
      points: [
        '<strong>BlockingQueue</strong> handles all wait/notify internally — use it, don\'t hand-roll',
        '<strong>put()</strong>: blocks if the queue is full (backpressure)',
        '<strong>take()</strong>: blocks if empty (waits for data)',
        '<strong>offer(e, timeout)</strong> / <strong>poll(timeout)</strong>: non-blocking with a timeout',
        'Bounded queue = natural backpressure (producers slow down when consumers can\'t keep up)',
        'Foundation of thread pools (the queue holds pending tasks)'
      ],
      code: `// Modern producer-consumer — BlockingQueue does all the synchronization
BlockingQueue<Task> queue = new LinkedBlockingQueue<>(1000);   // bounded → backpressure

// PRODUCER
Runnable producer = () -> {
    try {
        while (running) {
            Task t = generateTask();
            queue.put(t);          // blocks if queue is full (backpressure)
        }
    } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
};

// CONSUMER
Runnable consumer = () -> {
    try {
        while (running) {
            Task t = queue.take();  // blocks if empty (waits for a producer)
            process(t);
        }
    } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
};

// Start N producers and M consumers on a pool
ExecutorService pool = Executors.newFixedThreadPool(8);
for (int i = 0; i < 2; i++) pool.submit(producer);
for (int i = 0; i < 6; i++) pool.submit(consumer);
// The queue buffers bursts; bounded size prevents OOM under sustained overload.`,
      complexity: 'BlockingQueue: O(1) put/take. Thread pool workers + queue = the core of every async Java server.',
      tip: 'Always use a BOUNDED queue in production — an unbounded queue hides overload until the JVM OOMs.',
      followup: 'PriorityBlockingQueue, SynchronousQueue (hand-off, no buffer), and how ThreadPoolExecutor uses a BlockingQueue internally.'
    },
    {
      id: 'cc-thread-pool',
      topic: 'Executors',
      title: 'ThreadPoolExecutor: Tuning & Backpressure',
      q: 'How do you configure a thread pool correctly for production?',
      a: 'Never use Executors.newCachedThreadPool (unbounded threads → OOM) or newFixedThreadPool (unbounded queue → OOM). Always construct ThreadPoolExecutor directly with: core pool size, max pool size, a BOUNDED work queue, and a rejection policy (CallerRunsPolicy gives backpressure). Size by task type: CPU-bound → ~Ncpu cores; IO-bound → higher (Ncpu × (1 + wait/compute)). The pool + bounded queue + rejection policy form a self-regulating system.',
      points: [
        '<strong>NEVER</strong> use <code>Executors.newCachedThreadPool()</code> (unbounded threads) or <code>newFixedThreadPool()</code> (unbounded queue) in production',
        'CPU-bound: pool size ≈ <strong>Ncpu</strong> (more threads just context-switch)',
        'IO-bound: pool size ≈ <strong>Ncpu × (1 + wait_time/compute_time)</strong> (higher)',
        'Always use a <strong>bounded queue</strong> (new ArrayBlockingQueue(capacity))',
        '<strong>CallerRunsPolicy</strong>: when full, the caller runs the task → natural backpressure',
        'Name your threads (ThreadFactory) for debugging — critical in production'
      ],
      code: `// PRODUCTION-GRADE thread pool — explicit, bounded, named, with backpressure
int cpuCores = Runtime.getRuntime().availableProcessors();
ThreadPoolExecutor pool = new ThreadPoolExecutor(
    cpuCores,                                   // corePoolSize
    cpuCores * 2,                               // maximumPoolSize (grows under load)
    60L, TimeUnit.SECONDS,                      // idle thread keep-alive
    new ArrayBlockingQueue<>(500),              // BOUNDED queue (prevents OOM)
    new ThreadFactoryBuilder().setNameFormat("worker-%d").build(),  // named threads
    new ThreadPoolExecutor.CallerRunsPolicy()   // when full → caller runs (backpressure)
);
// Flow: tasks fill the queue → then pool grows to maxPoolSize → then CallerRunsPolicy
// slows producers by making THEM do the work. Self-regulating.

// Common mistake: unbounded queue hides overload until OOM
// Executors.newFixedThreadPool(10) uses new LinkedBlockingQueue() — UNBOUNDED!
// A million tasks = a million queued Runnables in memory → OutOfMemoryError.

// Always shut down gracefully
pool.shutdown();                              // stop accepting, finish queued
pool.awaitTermination(30, TimeUnit.SECONDS);  // wait for tasks to finish`,
      complexity: 'Core threads always alive; extra threads created only when the queue is full; CallerRunsPolicy throttles producers.',
      tip: 'This is a senior-level answer. Saying "I\'d use a bounded queue + CallerRunsPolicy for backpressure" shows production hardening.',
      followup: 'ForkJoinPool (work-stealing for parallel streams), sizing formulas, and monitoring pool metrics (active count, queue size).'
    },
    {
      id: 'cc-completablefuture',
      topic: 'Patterns',
      title: 'CompletableFuture: Async Composition',
      q: 'How do you compose asynchronous operations with CompletableFuture?',
      a: 'CompletableFuture is Java\'s composable future — chain async operations without nested callbacks (callback hell). Key methods: supplyAsync (run on a pool), thenApply (transform), thenCompose (chain another future), thenCombine (merge two), exceptionally (recover), allOf/anyOf (wait for many/first). Always pass an explicit Executor — the default commonPool is shared and small. It\'s the backbone of non-blocking async services.',
      points: [
        '<strong>supplyAsync(supplier, executor)</strong>: run async on a pool, return a future',
        '<strong>thenApply(fn)</strong>: transform the result (map)',
        '<strong>thenCompose(fn)</strong>: chain another future (flatMap) — avoids Future&lt;Future&lt;T&gt;&gt;',
        '<strong>thenCombine(other, fn)</strong>: merge two independent futures',
        '<strong>exceptionally(fn)</strong>: recover from errors',
        '<strong>allOf / anyOf</strong>: wait for all / first to complete',
        'ALWAYS pass an explicit executor — the default ForkJoinPool.commonPool is shared'
      ],
      code: `ExecutorService pool = Executors.newFixedThreadPool(16);

// Compose: fetch user → fetch their orders → enrich with pricing → build response
CompletableFuture<Response> response = CompletableFuture
    .supplyAsync(() -> userRepo.findById(userId), pool)            // async DB call
    .thenCompose(user -> orderRepo.findByUserAsync(user.id(), pool)) // chain another future (flatMap)
    .thenCombine(
        CompletableFuture.supplyAsync(() -> priceService.currentPrices(), pool), // parallel
        (orders, prices) -> new Response(orders, prices)           // merge both results
    )
    .exceptionally(ex -> {                                         // recover on error
        log.error("Failed", ex);
        return Response.fallback();
    });

Response r = response.join();   // block for the final result (or return the future to caller)

// Fan-out: call 3 services in parallel, wait for ALL
CompletableFuture<User> uf = CompletableFuture.supplyAsync(() -> svc.getUser(id), pool);
CompletableFuture<Orders> of = CompletableFuture.supplyAsync(() -> svc.getOrders(id), pool);
CompletableFuture<Balance> bf = CompletableFuture.supplyAsync(() -> svc.getBalance(id), pool);
CompletableFuture.allOf(uf, of, bf).join();   // wait for all 3 (parallel!)
// all three ran concurrently → total time = max, not sum.`,
      complexity: 'Async composition overlaps IO → total latency = slowest call, not sum. Critical for fan-out API patterns.',
      tip: 'Never use the default executor (commonPool) for IO — it has few threads and is shared with parallelStream. Always pass your own pool.',
      followup: 'Structured concurrency (Java 21), timeout with orTimeout(), and when reactive (Reactor) beats CompletableFuture.'
    },
    {
      id: 'cc-deadlock',
      topic: 'Problems',
      title: 'Deadlocks: Causes, Detection & Prevention',
      q: 'What causes a deadlock, and how do you prevent it?',
      a: 'A deadlock needs four conditions (Coffman): mutual exclusion, hold-and-wait, no preemption, and circular wait. Break any to prevent it — most practically, break circular wait by always acquiring locks in a consistent global order. Detection: thread dumps (jstack), or ThreadMXBean#findDeadlockedThreads(). Prevention techniques: lock ordering, tryLock with timeout (gives up instead of waiting forever), and keeping lock scopes short. In the dining philosophers problem, this is THE classic demonstration.',
      points: [
        '<strong>4 Coffman conditions</strong>: mutual exclusion, hold-and-wait, no preemption, circular wait',
        '<strong>Break circular wait</strong>: acquire locks in a consistent global order (the practical fix)',
        '<strong>tryLock with timeout</strong>: give up instead of waiting forever → no deadlock',
        'Keep lock scopes <strong>short</strong>: less time holding = less chance of conflict',
        'Detection: <code>jstack</code> thread dump, or <code>ThreadMXBean.findDeadlockedThreads()</code>',
        'Avoid nested locks and holding a lock while calling unknown (callback) code'
      ],
      code: `// DEADLOCK: T1 locks A then B; T2 locks B then A → circular wait
Thread t1 = new Thread(() -> {
    synchronized (lockA) {
        sleep(10);
        synchronized (lockB) { /* T1 waits forever for lockB, held by T2 */ }
    }
});
Thread t2 = new Thread(() -> {
    synchronized (lockB) {
        sleep(10);
        synchronized (lockA) { /* T2 waits forever for lockA, held by T1 */ }
    }
});
// t1.start(); t2.start();  → DEADLOCK (detect with 'jstack <pid>')

// FIX 1: consistent lock ordering — always lock the lower id first
void transfer(Account a, Account b, BigDecimal amount) {
    Account first = a.id().compareTo(b.id()) < 0 ? a : b;   // order by id
    Account second = first == a ? b : a;
    synchronized (first) {
        synchronized (second) { /* both threads now lock in the same order → no cycle */ }
    }
}

// FIX 2: tryLock with timeout — give up instead of deadlocking
if (lockA.tryLock(1, TimeUnit.SECONDS)) {
    try {
        if (lockB.tryLock(1, TimeUnit.SECONDS)) {
            try { /* both acquired */ } finally { lockB.unlock(); }
        }
    } finally { lockA.unlock(); }
}`,
      complexity: 'Lock ordering: O(1), zero runtime cost. tryLock: adds a timer per attempt. Both eliminate deadlocks by design.',
      tip: 'The lock-ordering fix (always lock in a consistent order) is the textbook interview answer for preventing deadlocks.',
      followup: 'Livelock (threads keep retrying but make no progress), lock starvation, and the dining philosophers problem.'
    },
    {
      id: 'cc-concurrent-collections',
      topic: 'Executors',
      title: 'Concurrent Collections: ConcurrentHashMap, CopyOnWrite',
      q: 'Which thread-safe collection do you choose, and why?',
      a: 'The Collections.synchronizedXxx wrappers are coarse (lock the whole collection per operation) and slow. Prefer the java.util.concurrent collections: ConcurrentHashMap (lock-free reads, fine-grained writes, no null keys — the default thread-safe map), CopyOnWriteArrayList (snapshot reads, copy-on-write — great for read-heavy listener lists), ConcurrentLinkedQueue (lock-free non-blocking queue). Match the collection to the access pattern (read-heavy vs write-heavy).',
      points: [
        '<strong>ConcurrentHashMap</strong>: fine-grained locking, O(1) thread-safe ops, NO null keys/values',
        '<strong>CopyOnWriteArrayList</strong>: copies on every write — perfect for read-heavy, write-rare (listeners)',
        '<strong>ConcurrentLinkedQueue</strong>: lock-free non-blocking queue (unbounded)',
        '<strong>BlockingQueue</strong> variants: for producer-consumer (LinkedBlockingQueue, ArrayBlockingQueue)',
        '<strong>Avoid</strong> Collections.synchronizedMap/Hashtable — coarse locks, slow',
        'Fail-fast iterators (ArrayList, HashMap) throw ConcurrentModificationException on concurrent modification'
      ],
      code: `// ConcurrentHashMap — the default thread-safe map (fine-grained, fast)
ConcurrentMap<String, Integer> map = new ConcurrentHashMap<>();
map.put("a", 1);                    // thread-safe, no external lock
map.merge("a", 1, Integer::sum);    // atomic "increment or insert" — no race!

// computeIfAbsent is atomic — perfect for lazy, thread-safe caching
ConcurrentMap<String, ExpensiveObject> cache = new ConcurrentHashMap<>();
ExpensiveObject obj = cache.computeIfAbsent(key, k -> loadExpensive(k));
// only ONE thread computes per key; others wait for the result

// CopyOnWriteArrayList — reads are lock-free and snapshot-consistent
CopyOnWriteArrayList<EventListener> listeners = new CopyOnWriteArrayList<>();
// Iterating is safe even while another thread adds (you see a snapshot)
for (EventListener l : listeners) { l.onEvent(); }   // never throws CME
// BUT: every add() copies the whole array → only good for read-heavy, write-rare

// WRONG: Hashtable / synchronizedMap — coarse lock on EVERY operation
Map<String, Integer> bad = Collections.synchronizedMap(new HashMap<>());
// Every get() and put() locks the ENTIRE map → throughput killer under load.`,
      complexity: 'ConcurrentHashMap: ~same as HashMap under low contention, scales linearly under high contention. CopyOnWrite: O(n) writes, O(1) reads.',
      tip: 'Use ConcurrentHashMap by default for shared maps. computeIfAbsent is the atomic lazy-cache idiom — know it cold.',
      followup: 'Why ConcurrentHashMap forbids nulls (ambiguity in concurrent reads), striped locking internals, and when to use LongAdder over AtomicLong (high-contention counters).'
    },
    {
      id: 'cc-virtual-threads',
      topic: 'Java 21',
      title: 'Virtual Threads (Project Loom)',
      q: 'What are virtual threads, and how do they change Java concurrency?',
      a: 'Virtual threads (Java 21 LTS) are lightweight threads managed by the JVM, not the OS. You can create MILLIONS of them (vs ~thousands of platform threads) because they cost ~few KB and don\'t pin an OS thread. They shine for IO-bound, blocking work (HTTP calls, DB queries) — write simple blocking code, get async scalability. They\'re NOT for CPU-bound work (use platform threads or parallel streams). In Spring Boot 3.2+, enable with spring.threads.virtual.enabled=true.',
      points: [
        '<strong>Lightweight</strong>: ~few KB each; millions possible (vs ~1MB per platform thread)',
        'Managed by the JVM on a small carrier pool of OS threads',
        'Best for <strong>IO-bound, blocking work</strong> (HTTP, DB) — write blocking code, scale hugely',
        '<strong>NOT</strong> for CPU-bound work (still limited by cores)',
        'Use <code>Executors.newVirtualThreadPerTaskExecutor()</code> or <code>Thread.startVirtualThread()</code>',
        'Beware <strong>pinning</strong>: synchronized blocks + blocking IO can pin a carrier thread (use ReentrantLock instead)'
      ],
      code: `// Create millions of virtual threads for IO-bound work — cheap and scalable
try (ExecutorService vt = Executors.newVirtualThreadPerTaskExecutor()) {
    List<Future<String>> futures = new ArrayList<>();
    for (int i = 0; i < 100_000; i++) {
        final int id = i;
        futures.add(vt.submit(() -> fetchFromApi(id)));   // each is a virtual thread
    }
    for (Future<String> f : futures) { f.get(); }   // all ran concurrently on few carriers
}
// With platform threads this would OOM; virtual threads handle it fine.

// Or start a single virtual thread directly
Thread.startVirtualThread(() -> {
    var data = httpClient.send(req);   // BLOCKING call — but it yields the carrier, not an OS thread
    db.save(data);                     // also blocking — fine, carrier is free for others
});

// Spring Boot 3.2+ — Tomcat serves requests on virtual threads
# application.yml
spring.threads.virtual.enabled: true
// Each HTTP request runs on a virtual thread → millions of concurrent blocking requests possible

// CAUTION: synchronized + blocking IO can "pin" the carrier (defeats the purpose).
// Use ReentrantLock instead of synchronized inside virtual threads (Java 21).`,
      complexity: 'Virtual thread: ~few KB + unmounted during blocking IO. Platform thread: ~1MB stack + pinned OS thread. Order of magnitude cheaper.',
      tip: 'Virtual threads are the biggest Java concurrency shift in a decade. Say "they make blocking IO scalable without reactive complexity" — that\'s the key insight.',
      followup: 'Pinning (synchronized blocks pin carriers in Java 21, fixed in 24), structured concurrency, and when reactive programming is still needed.'
    }
  ]
};
