/* ============================================================
   Spring Boot & Java — concepts with code
   ============================================================ */
window.JAVA_DATA = {
  track: 'java',
  label: 'Spring Boot & Java',
  topics: ['Core Java', 'Concurrency', 'Collections', 'Spring Core', 'Spring Boot', 'Spring MVC', 'Spring Data JPA', 'Spring Security', 'Testing', 'Microservices', 'Performance', 'Best Practices'],
  concepts: [
    {
      id: 'java-versions',
      topic: 'Core Java',
      title: 'Java 8–21 Key Features',
      q: 'What are the most important Java features from 8 to 21?',
      a: 'Java 8 (Lambdas, Streams, Optional, new Date/Time API), 11 (var for lambdas, HTTP Client), 17 LTS (sealed classes, pattern matching for instanceof, records), 21 LTS (virtual threads, pattern matching for switch, sequenced collections).',
      points: [
        '<strong>Java 8</strong>: Lambdas, Method refs, Stream API, Optional, java.time',
        '<strong>Java 11 LTS</strong>: var in lambdas, HttpClient, Files.readString',
        '<strong>Java 17 LTS</strong>: Records, sealed classes, switch expressions, pattern matching (instanceof)',
        '<strong>Java 21 LTS</strong>: Virtual threads (Project Loom), pattern matching for switch, sequenced collections',
        'Spring Boot 3.x requires Java 17+; Spring Boot 4.x targets Java 17/21'
      ],
      code: `// Record (Java 16+) — immutable carrier, auto getters/equals/hashCode
public record CustomerDto(UUID id, String name, String email) {}

// Pattern matching for instanceof (Java 16+)
if (obj instanceof String s && s.length() > 3) {
    System.out.println(s.toLowerCase());  // s is in scope
}

// Sealed class (Java 17+) — closed hierarchy
public sealed interface Shape permits Circle, Square {}
record Circle(double r) implements Shape {}
record Square(double s) implements Shape {}

// Pattern matching for switch (Java 21)
String describe(Shape sh) {
    return switch (sh) {
        case Circle c -> "circle r=" + c.r();
        case Square s -> "square s=" + s.s();
    };
}

// Virtual thread (Java 21) — cheap, millions possible
Thread.startVirtualThread(() -> doIoWork());`,
      complexity: 'Use <strong>records</strong> for DTOs/value objects · <strong>sealed</strong> for domain hierarchies · <strong>virtual threads</strong> for IO-heavy load',
      tip: 'Records are perfect for API DTOs — they replace Lombok @Value with a language feature.',
      followup: 'Know which LTS you target (8/11/17/21) and that Spring Boot 3 needs 17+.'
    },
    {
      id: 'collections',
      topic: 'Collections',
      title: 'Java Collections Framework Internals',
      q: 'Explain the main collections and how ArrayList vs LinkedList and HashMap work internally.',
      a: 'ArrayList is a resizable array (O(1) random access, O(n) insert at middle, amortized O(1) append). LinkedList is a doubly-linked list (O(n) access, O(1) insert/delete at known node). HashMap is an array of buckets with chaining, treeified at 8+ entries since Java 8.',
      points: [
        '<strong>ArrayList</strong>: backing array, grows by 1.5x, cache-friendly, default capacity 10',
        '<strong>LinkedList</strong>: doubly-linked, O(1) add/remove at ends, poor locality',
        '<strong>HashMap</strong>: buckets, treeify to red-black tree at threshold 8 (log n worst case)',
        '<strong>ConcurrentHashMap</strong>: thread-safe, segment/CS-based, no null keys',
        '<strong>TreeMap</strong>: red-black tree, O(log n), sorted keys'
      ],
      code: `// Fail-fast vs fail-safe iteration
List<Integer> list = new ArrayList<>(List.of(1, 2, 3));
for (int i : list) list.add(4); // ConcurrentModificationException (fail-fast)

CopyOnWriteArrayList<Integer> cow = new CopyOnWriteArrayList<>(List.of(1,2,3));
for (int i : cow) cow.add(4);   // OK (fail-safe, snapshot)

// Choose the right one
List<Integer> fastRandomAccess = new ArrayList<>();        // index heavy
Deque<Integer> stack = new ArrayDeque<>();                 // push/pop
Queue<Integer> queue = new ArrayDeque<>();                 // FIFO
Set<Integer> ordered = new LinkedHashSet<>();              // insertion order
NavigableSet<Integer> sorted = new TreeSet<>();            // sorted

// HashMap capacity & load factor
Map<String,Integer> m = new HashMap<>(64, 0.75f);          // initial cap, load factor`,
      complexity: 'ArrayList get <strong>O(1)</strong> · LinkedList get <strong>O(n)</strong> · HashMap put/get avg <strong>O(1)</strong>',
      tip: 'Almost always prefer ArrayList — the "LinkedList is faster for inserts" claim rarely holds due to traversal cost.',
      followup: 'Fail-fast iterators, initial capacity sizing, and why ConcurrentHashMap forbids nulls.'
    },
    {
      id: 'concurrency',
      topic: 'Concurrency',
      title: 'Concurrency: Threads, Locks, Executors',
      q: 'How do you write thread-safe Java? Compare synchronized, Lock, and atomics.',
      a: 'Thread safety via: immutability (best), atomic classes (lock-free), synchronized blocks (built-in monitor), explicit Lock (ReentrantReadWriteLock for read-heavy), concurrent collections, and the java.util.concurrent executors/thread pools.',
      points: [
        '<strong>Immutable objects</strong> are inherently thread-safe — prefer them',
        '<strong>synchronized</strong>: simple, reentrant, but no tryLock/timeout',
        '<strong>ReentrantLock</strong>: fair, tryLock, interruptible — more control',
        '<strong>AtomicInteger/Long/Adder</strong>: CAS-based, lock-free, great for counters',
        '<strong>ThreadPoolExecutor</strong> / <code>Executors.newFixedThreadPool</code> for task parallelism',
        'Java 21 virtual threads scale to millions of IO-bound tasks'
      ],
      code: `// 1. Atomic counter — lock-free, high throughput
private final AtomicLong counter = new AtomicLong();
public long next() { return counter.incrementAndGet(); }

// 2. ReentrantReadWriteLock — many readers, one writer
private final ReentrantReadWriteLock rwl = new ReentrantReadWriteLock();
public String read() {
    rwl.readLock().lock();
    try { return cache; } finally { rwl.readLock().unlock(); }
}
public void write(String v) {
    rwl.writeLock().lock();
    try { cache = v; } finally { rwl.writeLock().unlock(); }
}

// 3. Thread pool with bounded queue (production-safe)
ThreadPoolExecutor pool = new ThreadPoolExecutor(
    8, 16, 60L, TimeUnit.SECONDS,
    new LinkedBlockingQueue<>(1000),
    new ThreadPoolExecutor.CallerRunsPolicy());  // backpressure

// 4. CompletableFuture — async composition
CompletableFuture<Integer> f = CompletableFuture
    .supplyAsync(() -> fetchPrice("AAPL"), pool)
    .thenApply(p -> p * 2)
    .exceptionally(ex -> -1);`,
      complexity: 'synchronized: contention overhead · Atomics: CAS retries under high contention · Virtual threads: ~minimal overhead per task',
      tip: 'Never use <code>Executors.newCachedThreadPool()</code> in production — unbounded threads can OOM. Use a sized ThreadPoolExecutor.',
      followup: 'happens-before / volatile semantics, CompletableFuture composition, structured concurrency (Java 21).'
    },
    {
      id: 'streams',
      topic: 'Core Java',
      title: 'Stream API & Functional Programming',
      q: 'Explain the Stream API, lazy evaluation, and common pitfalls.',
      a: 'Streams pipeline operations on collections: source → intermediate (lazy: filter, map, sorted) → terminal (eager: collect, reduce, count). Intermediate ops are lazy — nothing runs until a terminal triggers them. Parallel streams use the common ForkJoinPool.',
      points: [
        '<strong>Lazy</strong> intermediate ops; <strong>eager</strong> terminal ops',
        'Avoid side effects in lambdas and stateful ops in parallel streams',
        '<code>collect(Collectors.toMap())</code> throws on duplicate keys unless you provide a merge fn',
        'Parallel streams help only for CPU-heavy work on large data; default pool is shared',
        'Use <code>IntStream/LongStream</code> for primitives to avoid boxing'
      ],
      code: `// Group transactions by currency and sum amounts
Map<String, Integer> totals = transactions.stream()
    .collect(Collectors.groupingBy(
        Tx::currency,
        Collectors.summingInt(Tx::amount)));

// Build a lookup map with a merge function for duplicates
Map<Long, Employee> byId = employees.stream()
    .collect(Collectors.toMap(
        Employee::id,
        Function.identity(),
        (a, b) -> a));              // keep existing on collision

// Lazy: nothing prints until count() runs
Stream<Integer> s = Stream.of(1,2,3)
    .peek(x -> System.out.println("peek " + x))
    .filter(x -> x > 1);
System.out.println("before terminal");
s.count();   // prints peek for 2,3 only — and AFTER "before terminal"

// Primitive stream avoids autoboxing
int sum = IntStream.rangeClosed(1, 100).sum();   // 5050, no Integer boxing`,
      complexity: 'Stream pipelines are <strong>O(n)</strong> per op; parallel can use all cores but adds overhead — benchmark, don\'t guess.',
      tip: 'Streams should be side-effect free. For-loops still win for simple counting or indexed access.',
      followup: 'Be ready to explain why <code>parallelStream()</code> can hurt performance and how to collect to an immutable list.'
    },
    {
      id: 'spring-ioc',
      topic: 'Spring Core',
      title: 'Spring IoC Container & Dependency Injection',
      q: 'How does Spring\'s IoC container work, and constructor vs field injection?',
      a: 'The ApplicationContext manages beans (objects Spring creates and wires). It does dependency injection so classes receive collaborators instead of creating them. Constructor injection is recommended — it makes dependencies immutable, explicit, and easy to test. Field injection (@Autowired on a field) hides dependencies and makes testing harder.',
      points: [
        '<strong>Bean</strong>: an object managed by Spring\'s container',
        '<strong>Constructor injection</strong>: recommended — final fields, testable, no hidden deps',
        '<strong>Field injection</strong>: discouraged — hides deps, can\'t be final',
        '<strong>Scopes</strong>: singleton (default), prototype, request, session',
        '<strong>@ComponentScan</strong> discovers @Component/@Service/@Repository/@Controller',
        '<strong>@Configuration + @Bean</strong> for programmatic bean definitions'
      ],
      code: `// RECOMMENDED — constructor injection (final, testable)
@Service
public class TransferService {
    private final AccountRepository accounts;
    private final AuditLogger audit;

    // single constructor → @Autowired optional
    public TransferService(AccountRepository accounts, AuditLogger audit) {
        this.accounts = accounts;
        this.audit = audit;
    }
}

// Programmatic bean definition
@Configuration
public class AppConfig {
    @Bean
    @Profile("prod")
    public PaymentGateway gateway(Props props) {
        return new StripeGateway(props.getKey());
    }
}

// Circular dependency is a code smell — refactor, e.g. use events
// Spring Boot 2.6+ disables circular references by default.`,
      complexity: 'Startup cost: component scan + bean creation. Optimize with <strong>spring-context-indexer</strong> or bean lazy-init.',
      tip: 'If you can\'t unit-test a class without Spring, you probably used field injection.',
      followup: 'Bean lifecycle (init/destroy callbacks), @PostConstruct, profiles, conditions, and how to break circular deps.'
    },
    {
      id: 'spring-boot-autoconfig',
      topic: 'Spring Boot',
      title: 'Spring Boot Auto-Configuration & Starters',
      q: 'How does Spring Boot auto-configuration work?',
      a: '@SpringBootApplication = @Configuration + @EnableAutoConfiguration + @ComponentScan. Auto-configuration loads via spring.factories / AutoConfiguration.imports and is conditional: @ConditionalOnClass, @ConditionalOnMissingBean, etc. It backs off when you define your own bean. Starters bundle dependencies for a capability (web, data-jpa, security).',
      points: [
        '<strong>@EnableAutoConfiguration</strong>: triggers auto-config classes',
        '<strong>Conditions</strong>: @ConditionalOnClass / OnMissingBean / OnProperty — back off gracefully',
        '<strong>Starters</strong>: opinionated dependency bundles (spring-boot-starter-web)',
        '<strong>application.yml</strong>: externalized config; @ConfigurationProperties binds typed props',
        'Run <code>--debug</code> to see the auto-config decision report (positive/negative matches)'
      ],
      code: `@SpringBootApplication
public class App { public static void main(String[] a){ SpringApplication.run(App.class,a);} }

// Typed config properties
@ConfigurationProperties(prefix = "payment")
public record PaymentProps(String merchantId, String apiKey, int timeoutMs) {}
// build.gradle: annotationProcessor 'org.springframework.boot:spring-boot-configuration-processor'

// A custom auto-configuration
@AutoConfiguration
@ConditionalOnClass(PaymentGateway.class)
@EnableConfigurationProperties(PaymentProps.class)
public class PaymentAutoConfig {
    @Bean
    @ConditionalOnMissingBean
    public PaymentGateway gateway(PaymentProps p) {
        return new PaymentGateway(p.merchantId(), p.apiKey());
    }
}
# resources/META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports
com.bank.config.PaymentAutoConfig`,
      complexity: 'Auto-config runs at startup; narrow scans + lazy beans reduce cold-start time (important for functions/GraalVM).',
      tip: 'Define your own @Bean to override any auto-config — <code>@ConditionalOnMissingBean</code> makes Spring step aside.',
      followup: 'How to write a starter, externalize config per environment, and use profiles + Spring Cloud Config.'
    },
    {
      id: 'spring-mvc',
      topic: 'Spring MVC',
      title: 'REST Controllers, Validation & Exception Handling',
      q: 'How do you build a robust REST endpoint in Spring Boot?',
      a: '@RestController + @GetMapping/@PostMapping, use DTOs (records), validate with @Valid + Bean Validation annotations, and centralize error handling with @RestControllerAdvice + ProblemDetail (RFC 9457). Return ResponseEntity for status control.',
      points: [
        '<strong>@RestController</strong> = @Controller + @ResponseBody (JSON by default via Jackson)',
        '<strong>DTOs</strong> (records) decouple API from domain entities',
        '<strong>@Valid</strong> + Bean Validation: @NotNull, @NotBlank, @Email, @Size, @Min/@Max',
        '<strong>@RestControllerAdvice</strong> maps exceptions to HTTP responses consistently',
        'Use <strong>ProblemDetail</strong> (Spring 6) for RFC 9457 error bodies',
        'Version APIs via URL (/v1/) or Accept header; document with springdoc-openapi'
      ],
      code: `@RestController
@RequestMapping("/api/v1/transfers")
class TransferController {
    private final TransferService service;
    TransferController(TransferService s){ this.service = s; }

    @PostMapping
    public ResponseEntity<TransferResponse> create(@Valid @RequestBody TransferRequest req) {
        var resp = service.execute(req);
        return ResponseEntity.created(URI.create("/api/v1/transfers/" + resp.id()))
                            .body(resp);
    }
}

public record TransferRequest(
    @NotBlank String fromIban,
    @NotBlank String toIban,
    @Positive @DecimalMin("0.01") BigDecimal amount,
    @Size(max = 140) String reference) {}

// Centralized, consistent error handling
@RestControllerAdvice
class ApiExceptionHandler {
    @ExceptionHandler(MethodArgumentNotValidException.class)
    ProblemDetail onValidation(MethodArgumentNotValidException e) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Validation failed");
        pd.setProperty("errors", e.getFieldErrors().stream()
            .map(f -> Map.of("field", f.getField(), "message", f.getDefaultMessage()))
            .toList());
        return pd;
    }
}`,
      complexity: 'Per-request: filter chain → DispatcherServlet → handler → serialization. Keep handlers thin; put logic in services.',
      tip: 'Never expose JPA entities directly — use DTOs. Entities leak internal structure and risk lazy-loading exceptions.',
      followup: 'Content negotiation, idempotency keys for POSTs, pagination/sorting, async with @Async/DeferredResult.'
    },
    {
      id: 'spring-jpa',
      topic: 'Spring Data JPA',
      title: 'Spring Data JPA, Hibernate & N+1 Problem',
      q: 'How does Spring Data JPA work and how do you avoid the N+1 query problem?',
      a: 'Spring Data JPA provides repositories from interfaces (method names → queries, @Query for JPQL). Underneath, Hibernate maps objects to tables. The N+1 problem: lazy associations fire one query per parent when accessed in a loop. Fix with JOIN FETCH (or EntityGraph) and DTO projections.',
      points: [
        '<strong>Repository</strong> interfaces → Spring generates implementations at runtime',
        '<strong>Method naming</strong>: findByXxx, countByXxx, existsByXxx',
        '<strong>@Query</strong> for JPQL/native; prefer JPQL to stay portable',
        '<strong>N+1</strong>: lazy associations loaded per-entity in a loop → 1 + N queries',
        'Fix: JOIN FETCH, @EntityGraph, or DTO projection via constructor expression',
        '<strong>OSIV</strong> (Open Session In View) is on by default — disable in APIs'
      ],
      code: `public interface OrderRepository extends JpaRepository<Order, Long> {

    // Derived query
    List<Order> findByCustomerIdAndStatus(Long customerId, Status status);

    // JPQL with JOIN FETCH to kill N+1
    @Query("SELECT DISTINCT o FROM Order o JOIN FETCH o.items WHERE o.customer.id = :id")
    List<Order> findWithItems(@Param("id") Long customerId);

    // DTO projection — avoids loading full entities
    @Query("SELECT new com.bank.dto.OrderSummary(o.id, o.total, o.status) FROM Order o WHERE o.customer.id = :id")
    List<OrderSummary> summariesFor(@Param("id") Long customerId);
}

// application.yml — disable Open-Session-In-View for clean APIs
// spring.jpa.open-in-view: false

@Entity
public class Order {
    @Id @GeneratedValue private Long id;
    @ManyToOne(fetch = FetchType.LAZY) private Customer customer;
    @OneToMany(mappedBy = "order", fetch = FetchType.LAZY)
    private List<OrderItem> items = new ArrayList<>();
}`,
      complexity: 'Derived queries fine for simple cases · @Query for joins · batch fetching (<code>default_batch_fetch_size</code>) reduces round-trips',
      tip: 'If you see one SELECT then dozens more in logs, it\'s N+1. Add JOIN FETCH or an EntityGraph.',
      followup: 'DTO projections, locking (optimistic @Version / pessimistic), pagination, auditing, and transactions.'
    },
    {
      id: 'transactions',
      topic: 'Spring Data JPA',
      title: 'Transactions: @Transactional, Propagation, Isolation',
      q: 'How does @Transactional work, and what are the propagation and isolation levels?',
      a: '@Transactional wraps a method in a DB transaction using AOP proxying. Key pitfalls: self-invocation bypasses the proxy (no transaction); only public methods are proxied; checked exceptions don\'t trigger rollback by default (only RuntimeException). Propagation controls whether to join or start a new tx; isolation controls visibility of other tx data.',
      points: [
        '<strong>REQUIRED</strong> (default): join existing tx or start a new one',
        '<strong>REQUIRES_NEW</strong>: always suspend existing, start a fresh tx (for audit logs)',
        '<strong>NESTED</strong>: savepoint-based nested tx',
        'Isolation: READ_UNCOMMITTED < READ_COMMITTED < REPEATABLE_READ < SERIALIZABLE',
        'Higher isolation = stronger consistency but more locking/less concurrency',
        '<strong>Rollback</strong>: only on unchecked exceptions by default; use rollbackFor/​noRollbackFor'
      ],
      code: `@Service
public class TransferService {
    private final AccountRepo repo;
    private final AuditService audit;

    @Transactional(rollbackFor = Exception.class)   // roll back on checked too
    public void transfer(String from, String to, BigDecimal amount) {
        debit(from, amount);
        if (somethingWrong) throw new BusinessException("..."); // triggers rollback
        credit(to, amount);
        audit.log(from, to, amount);   // if audit is @Transactional(REQUIRES_NEW),
                                        // it commits independently even if outer fails
    }

    // PITFALL: self-invocation bypasses the proxy → no new transaction!
    public void outer() { this.inner(); }       // inner()'s @Transactional IGNORED
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void inner() { ... }
    // Fix: inject the bean (self-reference) or move inner to another bean.
}

// Read-only optimization for queries
@Transactional(readOnly = true)
public List<Account> findAllByCustomer(Long id) { return repo.findByCustomerId(id); }`,
      complexity: 'REQUIRES_NEW + many small txs = high commit overhead. Long transactions hold locks and hurt throughput.',
      tip: 'Three classic traps: self-invocation, non-public methods, and checked exceptions not rolling back.',
      followup: 'Optimistic vs pessimistic locking, distributed transactions (Saga, outbox pattern), and why 2PC is rare.'
    },
    {
      id: 'spring-security',
      topic: 'Spring Security',
      title: 'Spring Security: Auth Flows & OAuth2',
      q: 'How does Spring Security work, and how do you secure a REST API?',
      a: 'Spring Security is a chain of filters (FilterChainProxy). A request passes through filters (security headers, CSRF, auth) before reaching your controller. For stateless APIs: disable CSRF, use JWT or OAuth2 resource server, and authorize requests via SecurityFilterChain. Authentication = who you are; Authorization = what you can do.',
      points: [
        '<strong>Filter chain</strong>: each request goes through ordered filters before controllers',
        '<strong>Stateless API</strong>: disable CSRF, sessionCreationPolicy = STATELESS, use JWT or OAuth2',
        '<strong>JWT</strong>: signed token carries claims; validate signature + expiry server-side',
        '<strong>OAuth2 Resource Server</strong>: validates JWT from an Authorization Server (Keycloak)',
        '<strong>Method security</strong>: @PreAuthorize("hasRole(\'ADMIN\')") (Spring Security 6)',
        'Store secrets in a vault / config server, never in code or plain env vars'
      ],
      code: `@Configuration
@EnableWebSecurity
@EnableMethodSecurity   // enables @PreAuthorize/@PostAuthorize
public class SecurityConfig {

    @Bean
    SecurityFilterChain api(HttpSecurity http, JwtDecoder decoder) throws Exception {
        http
          .csrf(csrf -> csrf.disable())
          .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
          .authorizeHttpRequests(a -> a
              .requestMatchers("/auth/**", "/actuator/health").permitAll()
              .requestMatchers("/admin/**").hasRole("ADMIN")
              .anyRequest().authenticated())
          .oauth2ResourceServer(o -> o.jwt(j -> j.decoder(decoder)));
        return http.build();
    }

    // Method-level authorization
    @Service
    public class AccountService {
        @PreAuthorize("hasRole('CUSTOMER') and @accountAuth.isOwner(#id, authentication)")
        public AccountDto getAccount(Long id) { ... }

        @PreAuthorize("hasRole('TELLER')")
        public void postTransaction(...) { ... }
    }
}`,
      complexity: 'Every request traverses the filter chain — keep it lean. JWT decode cost is per-request; cache JWKS.',
      tip: 'CSRF protection is for cookie-based browsers. For token (Bearer) APIs, disable it — tokens aren\'t sent automatically.',
      followup: 'Keycloak integration, password hashing (BCrypt), refresh tokens, and scope vs role authorities.'
    },
    {
      id: 'testing',
      topic: 'Testing',
      title: 'Testing: Unit, Slice & Integration Tests',
      q: 'What are the testing layers in Spring Boot, and when do you use each?',
      a: 'Unit tests (JUnit + Mockito, no Spring) for pure logic. Slice tests (@WebMvcTest, @DataJpaTest) load only part of the context. @SpringBootTest loads the full context for integration tests. Use Testcontainers for real DB/Kafka. Aim for the pyramid: many fast unit tests, fewer slow integration tests.',
      points: [
        '<strong>Unit</strong>: JUnit 5 + Mockito, no Spring context — fast, isolated',
        '<strong>@WebMvcTest</strong>: loads MVC slice + MockMvc, mocks services',
        '<strong>@DataJpaTest</strong>: JPA slice + test DB (H2 by default)',
        '<strong>@SpringBootTest</strong>: full context; combine with @AutoConfigureMockMvc',
        '<strong>Testcontainers</strong>: real Postgres/Kafka in Docker — production-faithful',
        'AssertJ for fluent assertions; avoid testing private methods directly'
      ],
      code: `// 1. Pure unit test with Mockito
@ExtendWith(MockitoExtension.class)
class TransferServiceTest {
    @Mock AccountRepo repo;
    @InjectMocks TransferService service;

    @Test
    void throws_when_insufficient_funds() {
        when(repo.balance("A")).thenReturn(BigDecimal.TEN);
        assertThatThrownBy(() -> service.transfer("A", "B", new BigDecimal("100")))
            .isInstanceOf(InsufficientFundsException.class);
        verify(repo, never()).credit(anyString(), any());
    }
}

// 2. Web slice test — controller only, fast
@WebMvcTest(TransferController.class)
class TransferControllerTest {
    @Autowired MockMvc mvc;
    @MockBean TransferService service;

    @Test
    void rejects_negative_amount() throws Exception {
        mvc.perform(post("/api/v1/transfers").contentType(APPLICATION_JSON)
                .content("""{"fromIban":"A","toIban":"B","amount":-5}"""))
           .andExpect(status().isBadRequest());
    }
}

// 3. Integration with Testcontainers
@SpringBootTest
@Testcontainers
class AccountRepoIT {
    @Container static PostgreSQLContainer<?> pg = new PostgreSQLContainer<>("postgres:16");
    @DynamicPropertySource static void props(DynamicPropertyRegistry r) {
        r.add("spring.datasource.url", pg::getJdbcUrl);
    }
    @Autowired AccountRepo repo;
    @Test void saves_and_finds() { ... }
}`,
      complexity: 'Unit: ms · Slice: ~1–3s · @SpringBootTest: 5–15s · Testcontainers: +container startup. Optimize build accordingly.',
      tip: 'Testing private methods is a smell — extract to a collaborator. Mock collaborators, not values.',
      followup: 'Test coverage tools (JaCoCo), mutation testing (PIT), contract testing (Pact) for microservices.'
    },
    {
      id: 'microservices',
      topic: 'Microservices',
      title: 'Microservices Patterns & Spring Cloud',
      q: 'What core patterns do you need for microservices, and what does Spring Cloud provide?',
      a: 'Service discovery (Eureka/Consul), config (Spring Cloud Config), API gateway (Spring Cloud Gateway), circuit breaker (Resilience4j), distributed tracing (Micrometer Tracing + Zipkin), event-driven communication (Kafka), and the Saga / Outbox patterns for distributed transactions.',
      points: [
        '<strong>Service discovery</strong>: services register and find each other dynamically (Eureka)',
        '<strong>API Gateway</strong>: single entry point — routing, auth, rate limiting (Spring Cloud Gateway)',
        '<strong>Circuit breaker</strong>: fail fast, fallback (Resilience4j replaces Hystrix)',
        '<strong>Outbox pattern</strong>: write to DB + outbox table atomically; relay to Kafka',
        '<strong>Saga</strong>: choreography (events) or orchestration (Camunda) for multi-step business flows',
        '<strong>Idempotency</strong>: dedupe by idempotency key for retries'
      ],
      code: `// Circuit breaker with Resilience4j
@Service
public class PaymentClient {
    private final RestTemplate http;

    @CircuitBreaker(name = "payments", fallbackMethod = "fallback")
    @TimeLimiter(name = "payments")
    public CompletableFuture<Receipt> charge(Payment p) {
        return CompletableFuture.supplyAsync(() -> http.postForObject("/charge", p, Receipt.class));
    }
    CompletableFuture<Receipt> fallback(Payment p, Throwable t) {
        return CompletableFuture.completedFuture(Receipt.pending(p.id())); // queue for retry
    }
}

// Outbox pattern: atomically save entity + outbox event in ONE transaction
@Transactional
public void placeOrder(Order o) {
    orderRepo.save(o);
    outboxRepo.save(new OutboxEvent("OrderPlaced", toJson(o))); // same tx!
}
// A separate relay polls/WAL-reads outbox and publishes to Kafka, then marks sent.

// Kafka producer config idempotency
props.put(ProducerConfig.ENABLE_IDEMPOTENCE_CONFIG, true);
props.put(ProducerConfig.ACKS_CONFIG, "all");`,
      complexity: 'Distributed systems trade latency for resilience. Every hop can fail — design retries with backoff + circuit breakers.',
      tip: 'The Outbox pattern solves the dual-write problem (DB + Kafka) without 2PC. Highly relevant for banking.',
      followup: 'Event sourcing, CQRS, saga choreography vs orchestration (Camunda), and exactly-once semantics.'
    },
    {
      id: 'performance',
      topic: 'Performance',
      title: 'Performance: Profiling, Caching, DB Tuning',
      q: 'How do you find and fix performance bottlenecks in a Spring Boot app?',
      a: 'Measure first (Micrometer + Actuator + APM like Datadog/NewRelic). Common wins: DB query optimization (indexes, N+1), caching (Caffeine for local, Redis for distributed), async for IO, connection pool tuning (HikariCP), and reducing payload/serialization cost. Back it with a measured win of your own.',
      points: [
        '<strong>Measure</strong>: Actuator + Micrometer metrics, slow query logs, APM distributed tracing',
        '<strong>DB</strong>: indexes on filter/join columns, fix N+1, batch reads/writes, paginate large results',
        '<strong>Cache</strong>: Caffeine (in-process) / Redis (distributed) — @Cacheable, cache-aside',
        '<strong>Async</strong>: @Async for fire-and-forget IO, virtual threads for IO-heavy concurrency',
        '<strong>Pools</strong>: tune HikariCP (maximumPoolSize ~ CPU cores × 2 for DB-bound)',
        '<strong>JVM</strong>: pick GC (G1 default, ZGC for low-pause), size heap, watch GC logs'
      ],
      code: `// 1. Cache expensive calls — Caffeine by default in Spring Boot
@Service
public class FxRateService {
    @Cacheable(value = "fx", key = "#from + '-' + #to")   // skip if cached
    public BigDecimal rate(String from, String to) { return slowApi(from, to); }
    @CacheEvict(value = "fx", allEntries = true)
    public void refresh() {}
}

// 2. HikariCP tuning
# spring.datasource.hikari.maximum-pool-size: 20
# spring.datasource.hikari.minimum-idle: 10
# spring.datasource.hikari.connection-timeout: 30000

// 3. Expose metrics + slow query detection
// build.gradle: 'org.springframework.boot:spring-boot-starter-actuator',
//               'io.micrometer:micrometer-registry-prometheus'
# management.endpoints.web.exposure.include: health,info,metrics,prometheus
# management.metrics.distribution.percentiles-histogram.http.server.requests: true

// 4. Async IO with virtual threads (Spring Boot 3.2+)
# spring.threads.virtual.enabled: true   // Tomcat uses virtual threads → more concurrency

// 5. Async fire-and-forget
@Async
public CompletableFuture<Void> sendNotification(Long txId) { ... }`,
      complexity: 'Always profile before optimizing. The bottleneck is usually DB &lt; cache miss &lt; serialization &lt; GC &lt; lock contention.',
      tip: 'Tie answers to your wins: "I cut API latency by fixing N+1 queries and adding Caffeine caching", with your own number.',
      followup: 'Be ready to discuss GC (G1/ZGC), JVM tuning, and how to read a flame graph.'
    },
    {
      id: 'solid-best-practices',
      topic: 'Best Practices',
      title: 'Clean Code, SOLID & Production Readiness',
      q: 'What production-readiness practices do you follow in Spring Boot apps?',
      a: 'SOLID principles for design; layered architecture (controller → service → repository); immutable DTOs; structured logging (JSON, correlation IDs); health checks + metrics (Actuator); CI with tests + SonarQube (you hit 90% coverage); containerization (Docker); config externalization; graceful shutdown; and observability.',
      points: [
        '<strong>SOLID</strong>: SRP, O/C, LSP, ISP, DIP — guides decoupled, testable code',
        '<strong>Layered</strong>: Controller (HTTP) → Service (logic) → Repository (data)',
        '<strong>Structured logging</strong>: JSON + MDC correlation IDs for traceability',
        '<strong>Actuator</strong>: /health, /info, /metrics, /prometheus — essential in k8s',
        '<strong>Graceful shutdown</strong>: finish in-flight requests, drain connections',
        '<strong>CI/CD</strong>: tests, SonarQube quality gate, image build, deploy',
        '<strong>12-factor</strong>: config in env, logs to stdout, disposability'
      ],
      code: `// Structured logging with correlation id
@Component
class CorrelationFilter extends OncePerRequestFilter {
    @Override protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain c)
            throws ServletException, IOException {
        String cid = Optional.ofNullable(req.getHeader("X-Correlation-Id")).orElse(UUID.randomUUID().toString());
        MDC.put("correlationId", cid);
        res.setHeader("X-Correlation-Id", cid);
        try { c.doFilter(req, res); } finally { MDC.clear(); }
    }
}
// logback-spring.xml → JSON output with MDC fields (for ELK/Datadog)

# application.yml — production essentials
management:
  endpoints.web.exposure.include: health,info,metrics,prometheus
  endpoint.health.show-details: when-authorized
server:
  shutdown: graceful           # wait for in-flight requests
spring:
  lifecycle.timeout-per-shutdown-phase: 30s
  jpa.open-in-view: false

// Health indicator for a downstream
@Component
class PaymentHealthIndicator implements HealthIndicator {
    public Health health() {
        return gateway.isUp() ? Health.up().build() : Health.down().withDetail("error", "gateway down").build();
    }
}`,
      complexity: 'Production-readiness is non-functional: availability, observability, security, deployability — not just features.',
      tip: 'Anchor to your resume: "I enforced a coverage bar with SonarQube quality gates in CI/CD."',
      followup: 'SonarQube quality gates, blue/green or canary deploys, and runbooks for on-call.'
    }
  ]
};
