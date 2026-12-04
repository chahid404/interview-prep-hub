/* ============================================================
   Design Patterns — GoF patterns with Java implementations
   ============================================================ */
window.PATTERNS_DATA = {
  track: 'patterns',
  label: 'Design Patterns',
  topics: ['Creational', 'Structural', 'Behavioral', 'SOLID'],
  concepts: [
    {
      id: 'dp-principles',
      topic: 'SOLID',
      title: 'SOLID Principles',
      q: 'What are the SOLID design principles?',
      a: 'SOLID is a set of five principles for maintainable, extensible OOP: Single Responsibility (a class has one reason to change), Open/Closed (open for extension, closed for modification), Liskov Substitution (subtypes must be substitutable for base types), Interface Segregation (many specific interfaces beat one fat interface), Dependency Inversion (depend on abstractions, not concretions). Together they reduce coupling and ease testing/change.',
      points: [
        '<strong>S — Single Responsibility</strong>: one reason to change; don\'t mix concerns',
        '<strong>O — Open/Closed</strong>: extend behavior via new classes, not edits to existing ones',
        '<strong>L — Liskov Substitution</strong>: a subclass must honor the parent\'s contract (no stricter preconditions, no weaker postconditions)',
        '<strong>I — Interface Segregation</strong>: clients shouldn\'t depend on methods they don\'t use',
        '<strong>D — Dependency Inversion</strong>: depend on interfaces, inject via constructor',
        'These reduce coupling → easier testing, change, and parallel work'
      ],
      code: `// SRP: split a class that does too much
// BAD: one class parses, validates, AND saves a document
class BadDocumentManager { void parse(){} void validate(){} void save(){} }

// GOOD: separate responsibilities
class DocumentParser { Document parse(String raw) { ... } }
class DocumentValidator { void validate(Document d) { ... } }
class DocumentRepository { void save(Document d) { ... } }

// DIP + OCP: depend on abstractions; add new persistence without editing existing code
interface DocumentRepository { void save(Document d); }
class SqlDocumentRepository implements DocumentRepository { ... }
class MongoDocumentRepository implements DocumentRepository { ... }   // new — no edits to consumers

// ISP: small, focused interfaces
interface Readable { Document read(String id); }
interface Writable { void write(Document d); }
// A read-only view implements only Readable — not forced to implement write()`,
      complexity: 'SOLID is about <strong>directions of change</strong>: design so the most-likely changes require new code, not edits.',
      tip: 'Don\'t apply SOLID dogmatically — over-abstraction (premature interfaces) adds complexity. Apply when there\'s real change pressure.',
      followup: 'Composition over inheritance, the "rule of three" before abstracting, and how Spring\'s DI embodies DIP.'
    },
    {
      id: 'dp-singleton',
      topic: 'Creational',
      title: 'Singleton',
      q: 'What is the Singleton pattern, and how do you implement a thread-safe one in Java?',
      a: 'Singleton ensures a class has exactly one instance and provides a global access point. Use cases: configuration, connection pool, cache, logger. In Java, prefer the enum singleton (concise, thread-safe, serialization-safe) or double-checked locking with a volatile field. Beware: singletons are global state — they hurt testability and are often an anti-pattern when overused.',
      points: [
        'Ensures one instance + global access (<code>getInstance()</code>)',
        '<strong>Enum singleton</strong> is the cleanest, safest Java form (handles serialization + reflection)',
        '<strong>Double-checked locking</strong> needs a <code>volatile</code> field to be correct',
        'Common uses: config, logger, connection pool, cache',
        '<strong>Anti-pattern risk</strong>: global state hurts testing; inject dependencies instead when possible',
        'In Spring, a <code>@Bean</code> singleton is managed by the container — the modern way'
      ],
      code: `// 1. Enum singleton — BEST: thread-safe, serialization-safe, reflection-safe
public enum DbConfig {
    INSTANCE;
    private final Properties props = load();
    public Properties get() { return props; }
}
// Usage: DbConfig.INSTANCE.get()

// 2. Double-checked locking — classic, correct only with volatile
public class Logger {
    private static volatile Logger instance;   // volatile is MANDATORY
    private Logger() {}
    public static Logger getInstance() {
        if (instance == null) {                 // 1st check (no lock)
            synchronized (Logger.class) {
                if (instance == null) {          // 2nd check (under lock)
                    instance = new Logger();
                }
            }
        }
        return instance;
    }
}

// 3. Spring: just let the container manage it (preferred in Spring apps)
@Configuration
class AppConfig { @Bean public DbConfig dbConfig() { return new DbConfig(); } }   // singleton by default`,
      complexity: 'Enum: simplest. Double-checked: O(1) after init, no lock contention. Spring: container handles lifecycle.',
      tip: 'If you\'re using Spring, you almost never write a Singleton by hand — <code>@Component</code>/<code>@Bean</code> are singletons by default.',
      followup: 'Why enum beats private constructor (reflection/serialization), testing singletons, and the MonoState variant.'
    },
    {
      id: 'dp-factory',
      topic: 'Creational',
      title: 'Factory Method & Abstract Factory',
      q: 'How do Factory Method and Abstract Factory work, and when do you use them?',
      a: 'Factory Method defines an interface for creating an object but lets subclasses decide which class to instantiate — decoupling client code from concrete types. Abstract Factory creates families of related objects (e.g. a "dark theme" factory creating dark button + dark input). Use when creation logic is complex, depends on configuration, or when you want to isolate clients from concrete classes. Spring\'s BeanFactory and Java\'s List.of()/Calendar.getInstance() are factories.',
      points: [
        '<strong>Factory Method</strong>: one product, subclass picks the concrete class',
        '<strong>Abstract Factory</strong>: a family of related products (e.g. UI theme components)',
        'Decouples client from <code>new</code> — easier to swap/test/extend',
        'Common in libraries: <code>List.of()</code>, <code>Currency.getInstance()</code>, Spring <code>BeanFactory</code>',
        'Don\'t over-engineer: a simple static factory method often suffices'
      ],
      code: `// Factory Method — subclass decides which Notification to create
abstract class NotificationSender {
    // Factory method — implemented by subclasses
    protected abstract Notification createNotification(String msg);

    public void send(String to, String msg) {
        Notification n = createNotification(msg);   // decoupled from concrete class
        n.deliver(to);
    }
}
class EmailSender extends NotificationSender {
    protected Notification createNotification(String msg) { return new EmailNotification(msg); }
}
class SmsSender extends NotificationSender {
    protected Notification createNotification(String msg) { return new SmsNotification(msg); }
}

// Abstract Factory — a family of related UI components per theme
interface UIFactory { Button createButton(); Input createInput(); }
class DarkUIFactory implements UIFactory {
    public Button createButton() { return new DarkButton(); }
    public Input createInput()   { return new DarkInput(); }
}
class LightUIFactory implements UIFactory {
    public Button createButton() { return new LightButton(); }
    public Input createInput()   { return new LightInput(); }
}
// Client depends only on UIFactory — swaps themes by injecting a different factory`,
      complexity: 'Adds a layer of indirection. Worth it when creation logic is non-trivial or must vary independently of clients.',
      tip: 'In modern Java/Spring, a Factory Method or <code>@Bean</code> with a conditional usually replaces heavyweight Abstract Factory.',
      followup: 'Static factory method vs Factory Method vs Abstract Factory, and how DI reduces the need for factories.'
    },
    {
      id: 'dp-builder',
      topic: 'Creational',
      title: 'Builder',
      q: 'How does the Builder pattern work, and why use it for objects with many fields?',
      a: 'Builder separates construction of a complex object from its representation, letting you create objects step-by-step with a fluent API. Solves the "telescoping constructor" problem (too many constructor params) and is ideal for immutable objects with optional fields. Java 14+ records reduce the need, but the classic Builder is still everywhere (Lombok @Builder, Spring\'s UriComponentsBuilder, StringBuilder itself).',
      points: [
        'Solves <strong>telescoping constructors</strong> (2, 3, 5, 8-arg constructors)',
        'Ideal for <strong>immutable</strong> objects with many optional fields',
        '<strong>Fluent API</strong>: readable, ordered construction (<code>new Builder().a().b().build()</code>)',
        'Validates invariants in <code>build()</code> before creating the object',
        'Java 14+ <strong>records</strong> + compact constructors reduce the need for hand-written builders',
        'Examples: Lombok <code>@Builder</code>, <code>StringBuilder</code>, <code>UriComponentsBuilder</code>'
      ],
      code: `// Classic Builder for an immutable object with required + optional fields
public final class HttpRequest {
    private final String method, url;     // required
    private final Map<String, String> headers;  // optional
    private final String body;            // optional
    private final int timeoutMs;          // optional

    private HttpRequest(Builder b) {
        this.method = b.method; this.url = b.url;
        this.headers = Map.copyOf(b.headers); this.body = b.body; this.timeoutMs = b.timeoutMs;
    }
    public static Builder builder(String method, String url) { return new Builder(method, url); }

    public static final class Builder {
        private final String method, url;          // required — in constructor
        private Map<String, String> headers = new HashMap<>();
        private String body; private int timeoutMs = 30000;
        private Builder(String method, String url) { this.method = method; this.url = url; }
        public Builder header(String k, String v) { headers.put(k, v); return this; }
        public Builder body(String b) { this.body = b; return this; }
        public Builder timeout(int ms) { this.timeoutMs = ms; return this; }
        public HttpRequest build() {
            if (method == null || url == null) throw new IllegalStateException("method & url required");
            return new HttpRequest(this);
        }
    }
}
// Usage: HttpRequest.builder("POST", "/users").header("Auth", token).body(json).build();

// Modern Java: a record + a builder generated by Lombok @Builder is even less code.`,
      complexity: 'More code up front, but pays off for objects with 4+ optional fields or complex invariants.',
      tip: 'For simple DTOs, use a Java record. Use Builder when there are many optional fields, immutability, or build-time validation.',
      followup: 'Lombok @Builder, the "effective Java" builder, and director role in the full Builder pattern.'
    },
    {
      id: 'dp-prototype',
      topic: 'Creational',
      title: 'Prototype (Cloning)',
      q: 'What is the Prototype pattern, and how do you clone objects in Java?',
      a: 'Prototype creates new objects by cloning an existing instance (the prototype), instead of constructing from scratch. Useful when creation is expensive (heavy init) or when you want to copy a configured object. In Java, implement <code>Cloneable</code> + override <code>clone()</code> (shallow copy), or provide a copy constructor / <code>Copyable</code> interface for a deep copy. Beware: shallow vs deep copy of mutable fields is the classic pitfall.',
      points: [
        'Creates objects by <strong>cloning a prototype</strong> — avoids expensive construction',
        '<strong>Shallow copy</strong>: new object, but nested references point to the SAME objects',
        '<strong>Deep copy</strong>: recursively clones nested objects — safer for mutable state',
        'Java: <code>Cloneable</code> + <code>clone()</code> is broken (Bloch recommends against it)',
        'Prefer a <strong>copy constructor</strong> or a serialization-based deep copy',
        'Uses: prototype registries, restoring snapshots, avoiding repeated heavy init'
      ],
      code: `// PREFER a copy constructor / static copy method over the broken Cloneable
public class Graph implements Copyable<Graph> {
    private final List<Node> nodes;     // mutable nested objects

    public Graph(List<Node> nodes) { this.nodes = new ArrayList<>(nodes); }

    // Deep copy — clones nested objects too
    @Override
    public Graph copy() {
        List<Node> cloned = nodes.stream().map(Node::copy).toList();
        return new Graph(cloned);
    }
}
record Node(String id, List<Edge> edges) implements Copyable<Node> {
    public Node copy() { return new Node(id, edges.stream().map(Edge::new).toList()); }
}
interface Copyable<T> { T copy(); }

// Why avoid clone()? It\'s error-prone: no constructor call, shallow by default,
// awkward <code>Cloneable</code> marker interface, and hard to get deep copy right.
// Use records + copy methods, or serialize/deserialize for a generic deep copy.

// Prototype registry: cache pre-configured prototypes, clone on demand
class PrototypeRegistry {
    private final Map<String, Graph> templates = new HashMap<>();
    public void register(String key, Graph g) { templates.put(key, g); }
    public Graph create(String key) { return templates.get(key).copy(); }
}`,
      complexity: 'Shallow copy: O(1)-ish. Deep copy: O(n) where n is the object graph size. Pick based on mutability.',
      tip: 'Effective Java says: avoid <code>clone()</code>, use a copy constructor or factory. Cleaner, type-safe, and unambiguous.',
      followup: 'Immutable objects need no cloning (just share them). Deep copy via serialization. Records reduce the need.'
    },
    {
      id: 'dp-adapter',
      topic: 'Structural',
      title: 'Adapter (Wrapper)',
      q: 'What is the Adapter pattern, and when do you use it?',
      a: 'Adapter converts the interface of a class into another interface clients expect — letting incompatible classes work together. It wraps an "adaptee" and translates calls. Use it to integrate legacy code, third-party libraries, or unify different APIs behind a common interface. Real-world: java.io.InputStreamReader adapts an InputStream (bytes) to a Reader (chars); SLF4J adapts logging backends.',
      points: [
        'Makes an <strong>incompatible interface</strong> usable by a client',
        'Wraps the "adaptee" and translates method calls',
        'Use for <strong>legacy integration, third-party libs, anti-corruption layers</strong>',
        'Examples: <code>InputStreamReader</code>, <code>Arrays.asList()</code>, SLF4J, mappers',
        'Closely related to Facade (simplify a complex API) and Decorator (add behavior)'
      ],
      code: `// Our system expects this interface, but a third-party payment lib has a different API
interface PaymentProcessor { Receipt charge(String cardToken, BigDecimal amount); }

// Third-party lib (can't modify) — incompatible interface
class StripeGateway {
    public StripeResponse createCharge(StripeRequest req) { ... }   // different method + types
}

// Adapter makes StripeGateway conform to PaymentProcessor
class StripeAdapter implements PaymentProcessor {
    private final StripeGateway stripe;                    // adaptee
    public StripeAdapter(StripeGateway stripe) { this.stripe = stripe; }

    @Override
    public Receipt charge(String cardToken, BigDecimal amount) {
        // translate our interface → their interface
        StripeRequest req = new StripeRequest(cardToken, amount.multiply(100));
        StripeResponse resp = stripe.createCharge(req);
        return new Receipt(resp.getId(), resp.isSucceeded());   // translate back
    }
}
// Client uses only PaymentProcessor; swap StripeAdapter for PayPalAdapter with no code changes`,
      complexity: 'Adds one wrapper object per adaptee. Negligible runtime cost; big integration/decoupling win.',
      tip: 'In Spring, adapters are often <code>@Service</code> classes wrapping external clients behind a domain interface — an anti-corruption layer.',
      followup: 'Adapter vs Facade vs Decorator, class adapter (multiple inheritance) vs object adapter (composition).'
    },
    {
      id: 'dp-decorator',
      topic: 'Structural',
      title: 'Decorator',
      q: 'How does the Decorator pattern work? Give a real Java example.',
      a: 'Decorator attaches additional behavior to an object dynamically, without altering its class — by wrapping it in another object that implements the same interface and delegates. Classic example: java.io.InputStream — FileInputStream, BufferedInputStream, GzipInputStream stack to add buffering and decompression. Also: collections wrapping (<code>synchronizedList</code>, <code>unmodifiableList</code>). Alternative to subclassing when you want to compose behaviors.',
      points: [
        '<strong>Wraps</strong> an object, implements the same interface, delegates + adds behavior',
        'Composes behaviors at runtime — more flexible than deep inheritance hierarchies',
        'Classic Java: <code>InputStream</code> stack (<code>BufferedInputStream(new GZIPInputStream(...))</code>)',
        'Also: <code>Collections.synchronizedList</code>, <code>unmodifiableList</code>',
        'Each decorator has the same type, so they chain indefinitely'
      ],
      code: `// Decorator: add behavior to a Coffee without changing the base class
interface Coffee { BigDecimal cost(); String description(); }

class SimpleCoffee implements Coffee {
    public BigDecimal cost() { return BigDecimal.valueOf(2.00); }
    public String description() { return "Coffee"; }
}

// Abstract decorator holds a reference to the wrapped Coffee
abstract class CoffeeDecorator implements Coffee {
    protected final Coffee delegate;
    protected CoffeeDecorator(Coffee delegate) { this.delegate = delegate; }
}

class Milk extends CoffeeDecorator {
    public Milk(Coffee c) { super(c); }
    public BigDecimal cost() { return delegate.cost().add(BigDecimal.valueOf(0.50)); }
    public String description() { return delegate.description() + ", Milk"; }
}
class Whip extends CoffeeDecorator {
    public Whip(Coffee c) { super(c); }
    public BigDecimal cost() { return delegate.cost().add(BigDecimal.valueOf(0.30)); }
    public String description() { return delegate.description() + ", Whip"; }
}
// Compose: Coffee + Milk + Whip, dynamically
Coffee order = new Whip(new Milk(new SimpleCoffee()));   // "Coffee, Milk, Whip" = $2.80`,
      complexity: 'Each decorator adds one layer of delegation. Deep stacks can obscure the underlying object — keep layers shallow.',
      tip: 'Recognize Decorator by a constructor that takes the same interface it implements. Java I/O is the textbook case.',
      followup: 'Decorator vs Adapter (add behavior vs change interface), and how Spring uses it for transaction proxies.'
    },
    {
      id: 'dp-proxy',
      topic: 'Structural',
      title: 'Proxy',
      q: 'What is the Proxy pattern, and what kinds exist?',
      a: 'Proxy provides a surrogate or placeholder for another object to control access to it. Types: virtual (lazy creation — load heavy object on demand), remote (RPC stub — represents a remote object locally), protection (access control — checks permissions before delegating). Java examples: Spring AOP/transaction proxies, JPA lazy-loading proxies, <code>java.lang.reflect.Proxy</code> dynamic proxies. The proxy and real subject share an interface.',
      points: [
        '<strong>Virtual proxy</strong>: lazy-init heavy objects (JPA lazy entity, image loading)',
        '<strong>Remote proxy</strong>: local stub for a remote object (RMI, gRPC client stub)',
        '<strong>Protection proxy</strong>: access control / auth before delegating',
        '<strong>Smart proxy</strong>: adds caching, logging, metrics, reference counting',
        'Java: Spring <code>@Transactional</code> proxies, <code>java.lang.reflect.Proxy</code>, CGLIB',
        'Proxy + real subject share an interface — client can\'t tell the difference'
      ],
      code: `// Virtual proxy: load a large report only when first accessed (lazy)
interface Report { void display(); }

class HeavyReport implements Report {
    private final byte[] data;   // expensive to load (e.g. 50MB from DB)
    public HeavyReport(String id) { this.data = loadFromDb(id); }   // slow
    public void display() { /* render data */ }
}

class ReportProxy implements Report {
    private final String id;
    private HeavyReport real;     // created lazily
    public ReportProxy(String id) { this.id = id; }
    public void display() {
        if (real == null) real = new HeavyReport(id);   // lazy load on first use
        real.display();
    }
}
// Client: Report r = new ReportProxy("annual-2024");  // fast — no DB hit yet
//         r.display();   // NOW the heavy load happens

// Spring's @Transactional is a dynamic PROXY: it wraps your bean, starts a tx,
// delegates, commits/rolls back — all without your code knowing.
@Transactional   // Spring creates a proxy implementing TransferService's interface
public class TransferService { public void transfer(...) { ... } }`,
      complexity: 'Proxy adds one indirection (microseconds). Huge value: lazy loading, access control, cross-cutting concerns (AOP).',
      tip: 'Spring\'s entire AOP model (transactions, security, caching) is built on proxies. Self-invocation breaks it.',
      followup: 'JDK dynamic proxy (interface-based) vs CGLIB (subclass-based), and how Spring Boot chooses.'
    },
    {
      id: 'dp-facade',
      topic: 'Structural',
      title: 'Facade',
      q: 'What is the Facade pattern, and how does it differ from Adapter?',
      a: 'Facade provides a simplified, unified interface to a complex subsystem — hiding its internal complexity behind one easy-to-use front. Unlike Adapter (which converts ONE interface to another), Facade simplifies MANY interfaces into ONE and is usually optional (clients can still use subsystem classes directly). Real examples: a "CheckoutService" hiding inventory + payment + shipping + notification; Spring\'s JdbcTemplate hiding JDBC boilerplate; a REST controller hiding service complexity.',
      points: [
        '<strong>Simplifies</strong> a complex subsystem behind one clean interface',
        'Reduces coupling: clients depend on the Facade, not 10 subsystem classes',
        '<strong>Optional</strong> — unlike Adapter, the subsystem is still usable directly',
        'Examples: <code>JdbcTemplate</code>, <code>RestTemplate</code>, a "CheckoutService"',
        'Often combined with DI — the Facade orchestrates injected collaborators',
        'A Facade is a structural pattern, not a layer — keep business logic in services, not the facade'
      ],
      code: `// Facade: a single "OrderFacade" hides 5 subsystems from the client
// Without facade, a client must orchestrate 5 services + know their order + errors:
class WithoutFacade {
    void checkout(Cart cart, Payment p) {
        inventory.reserve(cart);          // 1
        PaymentResult pr = payments.charge(p);   // 2
        Order o = orders.create(cart, pr);       // 3
        shipping.schedule(o);                    // 4
        notifications.confirm(o);                // 5
        // client must know all 5 + handle partial failures → saga/compensation
    }
}

// Facade: one simple method, subsystem complexity hidden
@Service
public class OrderFacade {
    private final InventoryService inventory;
    private final PaymentService payments;
    private final OrderService orders;
    private final ShippingService shipping;
    private final NotificationService notifications;

    public OrderFacade(/* injected */) { /* ... */ }

    public OrderResult checkout(Cart cart, Payment p) {
        // all orchestration, error handling, and compensation hidden here
        return new OrderFlow(inventory, payments, orders, shipping, notifications).run(cart, p);
    }
}
// Client: orderFacade.checkout(cart, payment);   // one line`,
      complexity: 'Facade adds one indirection layer. If it becomes a "god object," split it — a facade should stay thin.',
      tip: 'A Facade should orchestrate, not contain logic. If your facade has hundreds of lines of business rules, refactor.',
      followup: 'Facade vs Adapter vs Mediator, "application service" as a facade, and API Gateway (microservices facade).'
    },
    {
      id: 'dp-observer',
      topic: 'Behavioral',
      title: 'Observer (Pub/Sub)',
      q: 'How does the Observer pattern work, and where is it used in Java/Spring?',
      a: 'Observer defines a one-to-many dependency: when one object (subject/observable) changes state, all its dependents (observers) are notified automatically. Powers event handling, pub/sub, MVC, reactive streams. In Java: <code>PropertyChangeListener</code>, <code>Flow.Subscriber</code> (reactive), Spring <code>ApplicationEventPublisher</code>, message brokers (Kafka/RabbitMQ at scale). Decouples the source of events from the reactors.',
      points: [
        '<strong>Subject</strong> maintains a list of <strong>Observers</strong>, notifies them on change',
        'Decouples event source from handlers — observers register/unregister independently',
        'Java: <code>PropertyChangeListener</code>, <code>Flow.Subscriber</code> (reactive streams)',
        'Spring: <code>@EventListener</code> + <code>ApplicationEventPublisher</code>',
        'At scale: Kafka/RabbitMQ — distributed pub/sub with persistence',
        'Beware: synchronous notification can cause cascading failures; use async + error isolation'
      ],
      code: `// Spring's event system — the modern, decoupled Observer
// 1. Domain event (a record is perfect)
public record OrderPlacedEvent(UUID orderId, UUID customerId, BigDecimal total) {}

// 2. Publisher (subject) — publishes without knowing who listens
@Service
public class OrderService {
    private final ApplicationEventPublisher events;
    public void placeOrder(Order o) {
        save(o);
        events.publishEvent(new OrderPlacedEvent(o.id(), o.customerId(), o.total()));
    }
}

// 3. Observers — independent, can be added/removed without touching OrderService
@Component
class InventoryHandler {
    @EventListener @Async
    public void on(OrderPlacedEvent e) { inventory.reserve(e.orderId()); }
}
@Component
class EmailHandler {
    @EventListener @Async
    public void on(OrderPlacedEvent e) { email.sendConfirmation(e.customerId()); }
}
@Component
class AnalyticsHandler {
    @EventListener @Async
    public void on(OrderPlacedEvent e) { analytics.track("order_placed", e.total()); }
}
// Add a 4th handler tomorrow — OrderService never changes. Open/Closed in action.`,
      complexity: 'Synchronous events run in the publisher\'s thread (risk: slow listener blocks). Use <code>@Async</code> + a pool.',
      tip: 'For cross-service events, use Kafka/Outbox, not in-process events. In-process events are for loose coupling within a service.',
      followup: 'Event-driven architecture, <code>@TransactionalEventListener</code> (fire after commit), and reactive streams (Flow/Project Reactor).'
    },
    {
      id: 'dp-strategy',
      topic: 'Behavioral',
      title: 'Strategy',
      q: 'What is the Strategy pattern, and how does modern Java make it concise?',
      q: 'What is the Strategy pattern?',
      a: 'Strategy defines a family of interchangeable algorithms, encapsulates each, and makes them swappable at runtime — letting a client pick behavior without changing its code. Classic use: sorting (<code>Comparator</code>), payment/discount rules, routing. Modern Java makes this trivial: lambdas + functional interfaces replace verbose class hierarchies; inject a <code>Function</code>/<code>Predicate</code>/<code>Consumer</code> instead of a strategy class.',
      points: [
        'Encapsulates <strong>interchangeable algorithms</strong> behind a common interface',
        'Client picks behavior at runtime — open/closed (add strategy = add class)',
        'Kills big <code>switch</code>/<code>if-else</code> chains over behavior',
        'Modern Java: <strong>lambdas</strong> make strategies a one-liner',
        'Examples: <code>Comparator</code>, <code>Function</code>, <code>Predicate</code>, Spring\'s <code>@Qualifier</code>',
        'Often combined with DI — inject the chosen strategy via constructor'
      ],
      code: `// Classic Strategy: a family of discount rules, swappable at runtime
interface DiscountStrategy { BigDecimal apply(Order order); }
class NoDiscount implements DiscountStrategy {
    public BigDecimal apply(Order o) { return BigDecimal.ZERO; }
}
class PercentageDiscount implements DiscountStrategy {
    private final BigDecimal pct;
    public PercentageDiscount(BigDecimal pct) { this.pct = pct; }
    public BigDecimal apply(Order o) { return o.subtotal().multiply(pct); }
}
// Context: depends on the abstraction, swaps strategy freely
class Checkout {
    private DiscountStrategy discount;
    public void setDiscount(DiscountStrategy d) { this.discount = d; }
    public BigDecimal total(Order o) { return o.subtotal().subtract(discount.apply(o)); }
}

// MODERN Java: a lambda replaces the whole strategy class
DiscountStrategy festive = order -> order.subtotal().multiply(BigDecimal.valueOf(0.15));
checkout.setDiscount(festive);
// Or inject a Map<String, DiscountStrategy> and pick by name:
Map<String, DiscountStrategy> strategies = Map.of(
    "none", o -> BigDecimal.ZERO,
    "blackFriday", o -> o.subtotal().multiply(BigDecimal.valueOf(0.30)),
    "loyal", o -> o.customerYears() > 5 ? o.subtotal().multiply(BigDecimal.valueOf(0.20)) : BigDecimal.ZERO
);`,
      complexity: 'Replaces O(n) branching with O(1) dispatch via the interface. The number of strategies is unlimited.',
      tip: 'Before writing a <code>switch</code> on a "type" field, ask: is this a Strategy? Often yes — replace with polymorphism.',
      followup: 'Strategy vs State (both swap behavior — State does it automatically vs Strategy by the client), and DI as Strategy injection.'
    },
    {
      id: 'dp-command',
      topic: 'Behavioral',
      title: 'Command',
      q: 'What is the Command pattern, and how does it enable undo/queuing?',
      a: 'Command encapsulates a request as an object — decoupling the sender from the receiver and letting you queue, log, undo/redo, or schedule requests. The command knows its receiver and the action to perform. Used in: GUI actions (cut/paste), job schedulers, transaction sagas (each step is a command with execute + compensate), and thread pools (<code>Runnable</code>/<code>Callable</code> are commands).',
      points: [
        'Encapsulates a <strong>request as an object</strong> (action + receiver)',
        'Enables <strong>queue, log, schedule, undo/redo</strong> — treat requests as data',
        'Java: <code>Runnable</code>, <code>Callable</code>, <code>Consumer</code> are command-like',
        'Perfect for <strong>undo</strong>: store a command history, call <code>undo()</code>',
        'In banking: a saga step is a command with <code>execute()</code> + <code>compensate()</code>',
      ],
      code: `// Command with undo — the classic GUI example
interface Command { void execute(); void undo(); }

class Light {
    public void turnOn() { System.out.println("ON"); }
    public void turnOff() { System.out.println("OFF"); }
}
class LightOnCommand implements Command {
    private final Light light;
    public LightOnCommand(Light l) { this.light = l; }
    public void execute() { light.turnOn(); }
    public void undo()    { light.turnOff(); }   // inverse action
}

// Invoker: queues commands, supports undo via a history stack
class RemoteControl {
    private final Deque<Command> history = new ArrayDeque<>();
    public void execute(Command c) { c.execute(); history.push(c); }
    public void undo() {
        Command last = history.poll();
        if (last != null) last.undo();
    }
}
// Usage: remote.execute(new LightOnCommand(livingRoomLight)); remote.undo();

// Saga compensation in banking — each step is a reversible Command
interface SagaStep { void execute(); void compensate(); }
class DebitAccount implements SagaStep { /* execute: debit, compensate: refund */ }
class CreditAccount implements SagaStep { /* execute: credit, compensate: reverse credit */ }`,
      complexity: 'One object per request — more memory than a method call, but enables queuing/undo/logging.',
      tip: 'Any time you need undo, replay, or job queues, reach for Command. <code>Runnable</code> is the minimal Java form.',
      followup: 'Macro commands (composite of commands), event sourcing (store commands/events as the source of truth).'
    },
    {
      id: 'dp-template',
      topic: 'Behavioral',
      title: 'Template Method',
      q: 'What is the Template Method pattern?',
      a: 'Template Method defines the skeleton of an algorithm in a base class, letting subclasses override individual steps without changing the structure. The base class has a final "template method" that calls abstract "primitive operations"; subclasses fill in the gaps. Classic in frameworks (you override hooks, the framework drives the flow): Spring\'s <code>JdbcTemplate</code>, <code>RestTemplate</code>, servlet <code>HttpServlet.doGet/doPost</code>, <code>AbstractList</code>. Defines "how the steps fit together" once; subclasses say "what each step does."',
      points: [
        'Base class defines the <strong>algorithm skeleton</strong> (final template method)',
        'Subclasses override <strong>specific steps</strong> (abstract primitives or hook methods)',
        'Frameworks use it heavily: "don\'t call us, we\'ll call you" (Hollywood Principle)',
        'Java: <code>HttpServlet.doGet()</code>, <code>JdbcTemplate</code>, <code>AbstractList</code>',
        'Modern alt: strategy/lambda composition, or default methods on interfaces',
      ],
      code: `// Template Method: the base class owns the algorithm structure
abstract class DataImporter {
    // Template method — final so subclasses can't break the flow
    public final void import(String path) {
        String raw = read(path);          // step 1 (abstract)
        var data = parse(raw);            // step 2 (abstract)
        if (shouldValidate()) validate(data);   // step 3 (hook, optional)
        save(data);                       // step 4 (concrete or overridable)
    }
    protected abstract String read(String path);
    protected abstract List<Record> parse(String raw);
    protected void validate(List<Record> r) { /* default: no-op hook */ }
    protected boolean shouldValidate() { return true; }   // hook
    protected void save(List<Record> r) { repository.saveAll(r); }
}

// Subclasses fill in the gaps — structure stays consistent
class CsvImporter extends DataImporter {
    protected String read(String path) { return Files.readString(Path.of(path)); }
    protected List<Record> parse(String raw) { return Csv.parse(raw); }
}
class JsonImporter extends DataImporter {
    protected String read(String path) { return httpClient.get(path); }
    protected List<Record> parse(String raw) { return new ObjectMapper().readValue(raw, new TypeReference<>() {}); }
    @Override protected boolean shouldValidate() { return false; }   // skip validation for JSON
}`,
      complexity: 'Inversion of control: the framework calls your code. Reduces duplication; centralizes the algorithm structure.',
      tip: 'Spring\'s JdbcTemplate/RestTemplate are Template Methods (with callbacks) — you provide the variation, it handles the boilerplate.',
      followup: 'Hooks vs abstract primitives, and how Java 8 default methods + lambdas sometimes replace classic Template Method.'
    },
    {
      id: 'dp-state',
      topic: 'Behavioral',
      title: 'State',
      q: 'How does the State pattern differ from Strategy?',
      a: 'State lets an object alter its behavior when its internal state changes — the object appears to change its class. Like a finite-state machine: each state is an object implementing the same interface, and the context delegates to the current state, switching it on transitions. Unlike Strategy (where the client picks the algorithm), State transitions happen internally based on the object\'s behavior. Perfect for order/payment/document lifecycles (INITIATED → AUTHORIZED → SETTLED).',
      points: [
        'Object\'s behavior changes with its <strong>internal state</strong> (looks like it changes class)',
        'Each state is a polymorphic object — context delegates + switches states on transitions',
        'Eliminates giant <code>switch(state)</code> blocks scattered across methods',
        '<strong>State vs Strategy</strong>: State transitions internally; Strategy is chosen by the client',
        'Perfect for <strong>lifecycles</strong>: order, payment, claim, document workflows',
        'In Spring: StateMachine library, or model transitions explicitly in the domain'
      ],
      code: `// State pattern for a payment lifecycle: PENDING → AUTHORIZED → SETTLED / FAILED
interface PaymentState {
    PaymentState authorize(PaymentContext ctx);
    PaymentState settle(PaymentContext ctx);
    PaymentState fail(PaymentContext ctx);
}
class Pending implements PaymentState {
    public PaymentState authorize(PaymentContext c) { c.reserveFunds(); return new Authorized(); }
    public PaymentState settle(PaymentContext c)   { throw new IllegalStateException(); }  // illegal transition
    public PaymentState fail(PaymentContext c)     { return new Failed(); }
}
class Authorized implements PaymentState {
    public PaymentState authorize(PaymentContext c) { throw new IllegalStateException(); }
    public PaymentState settle(PaymentContext c)   { c.captureFunds(); return new Settled(); }
    public PaymentState fail(PaymentContext c)     { c.releaseFunds(); return new Failed(); }
}
// Context holds current state, delegates calls to it
class PaymentContext {
    private PaymentState state = new Pending();
    public void authorize() { state = state.authorize(this); }   // transition
    public void settle()    { state = state.settle(this); }
    public void fail()      { state = state.fail(this); }
}
// Illegal transitions throw by design → state machine enforced by the type system.`,
      complexity: 'One state object at a time; transitions are O(1). Illegal transitions become impossible (encoded in the state classes).',
      tip: 'If you see <code>switch(state)</code> repeated in many methods, that\'s a State pattern waiting to happen.',
      followup: 'Spring StateMachine, finite-state machine libraries, and persisting state in a DB (state pattern + event sourcing).'
    },
    {
      id: 'dp-responsibility',
      topic: 'Behavioral',
      title: 'Chain of Responsibility',
      q: 'What is the Chain of Responsibility, and where is it used?',
      a: 'Chain of Responsibility passes a request along a chain of handlers, each deciding to handle it or pass it to the next. Decouples sender from receiver — the sender just fires the request, and any handler in the chain can act. Examples: servlet filter chains, Spring Security filter chain, logging (console → email → db), Java exception unwinding, support ticket escalation. Each handler knows only its successor.',
      points: [
        'A request flows along a <strong>chain of handlers</strong>; each handles or forwards',
        'Decouples sender from receiver — sender doesn\'t know who handles it',
        'Examples: <strong>servlet filters, Spring Security filters, logging, middleware</strong>',
        'Handlers can be reordered/added without changing clients',
        'Java: <code>Logger</code>, servlet <code>FilterChain</code>, <code>CompletableFuture.thenCompose</code>',
        'Beware: a request might reach the end unhandled — add a default/safety net'
      ],
      code: `// Chain of Responsibility: a support ticket flows through escalating handlers
abstract class SupportHandler {
    protected SupportHandler next;
    public SupportHandler setNext(SupportHandler n) { this.next = n; return n; }
    public void handle(Ticket t) {
        if (canHandle(t)) doHandle(t);
        else if (next != null) next.handle(t);
        else System.out.println("Unhandled: " + t);   // end of chain
    }
    protected abstract boolean canHandle(Ticket t);
    protected abstract void doHandle(Ticket t);
}
class FrontDesk extends SupportHandler { /* handles basic (password reset) */ }
class Tech extends SupportHandler { /* handles technical */ }
class Manager extends SupportHandler { /* handles escalations/refunds */ }

// Wire the chain once
SupportHandler chain = new FrontDesk();
chain.setNext(new Tech()).setNext(new Manager());
// Usage: chain.handle(ticket);   // flows until handled

// Spring Security is a Chain of Responsibility: SecurityFilterChain.
// A request passes through CsrfFilter, UsernamePasswordAuthFilter, AuthorizationFilter, ...
// each deciding to handle, continue, or reject. Order matters.`,
      complexity: 'O(n) in the worst case (request traverses the whole chain). Each handler is decoupled — easy to re-order.',
      tip: 'Servlet filters and Spring Security ARE Chain of Responsibility. Name-dropping them shows real framework understanding.',
      followup: 'Interceptors vs filters, middleware in web frameworks, and how to short-circuit vs propagate.'
    }
  ]
};
