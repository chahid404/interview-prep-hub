/* ============================================================
   Quiz — multiple choice across all tracks
   ============================================================ */
window.QUIZ = {
  meta: { total: 24, perQuestionSec: 45, passPct: 70 },
  questions: [
    // ---- DSA ----
    {
      track: 'dsa', q: 'What is the time complexity of accessing an element by index in an ArrayList?',
      options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
      answer: 0,
      explain: 'ArrayList is backed by an array — index access is O(1) direct memory address calculation.'
    },
    {
      track: 'dsa', q: 'Binary search on a sorted array of 1,024 elements does at most how many comparisons?',
      options: ['10', '512', '1024', '100'],
      answer: 0,
      explain: 'log₂(1024) = 10. Binary search halves the search space each step → O(log n).'
    },
    {
      track: 'dsa', q: 'Which data structure gives O(1) average insert and lookup by key?',
      options: ['Sorted array', 'HashMap', 'Binary search tree', 'Linked list'],
      answer: 1,
      explain: 'HashMap averages O(1) get/put via hashing (worst case O(log n) with treeified buckets in Java 8+).'
    },
    {
      track: 'dsa', q: 'What is the worst-case time complexity of quicksort?',
      options: ['O(n log n)', 'O(n)', 'O(n²)', 'O(log n)'],
      answer: 2,
      explain: 'O(n²) when the pivot is consistently the smallest/largest (e.g. already-sorted input with naive pivot). Average is O(n log n).'
    },
    {
      track: 'dsa', q: 'Which traversal of a BST produces elements in ascending sorted order?',
      options: ['Preorder', 'Inorder', 'Postorder', 'Level-order'],
      answer: 1,
      explain: 'Inorder (left → root → right) of a BST yields ascending order.'
    },
    {
      track: 'dsa', q: 'Finding the K-th largest element is best solved with which approach?',
      options: ['Full sort then index (O(n log n))', 'Min-heap of size K (O(n log k))', 'Binary search', 'BFS'],
      answer: 1,
      explain: 'A min-heap of size K keeps the K largest seen so far: O(n log k) time, O(k) space — better than sorting when k << n.'
    },
    {
      track: 'dsa', q: 'The "valid parentheses" problem is best solved with a...',
      options: ['Queue', 'Stack', 'Heap', 'Trie'],
      answer: 1,
      explain: 'A stack matches the most recent opening bracket — LIFO mirrors nesting.'
    },
    {
      track: 'dsa', q: 'Dynamic programming requires which two properties?',
      options: ['Greedy choice + sorted input', 'Optimal substructure + overlapping subproblems', 'Divide + conquer', 'Random access + hashing'],
      answer: 1,
      explain: 'Optimal substructure (optimal solution uses sub-solutions) AND overlapping subproblems (cache them to avoid recomputation).'
    },

    // ---- Java / Spring ----
    {
      track: 'java', q: 'Which should you use to represent money in Java?',
      options: ['double', 'float', 'BigDecimal with explicit scale', 'int cents'],
      answer: 2,
      explain: 'BigDecimal with explicit scale + RoundingMode gives exact decimal math. double/float have binary rounding errors. (int cents is acceptable for single-currency integer-cent apps.)'
    },
    {
      track: 'java', q: 'Which is the recommended form of dependency injection in Spring?',
      options: ['Field injection (@Autowired on field)', 'Constructor injection', 'Setter injection', 'Static injection'],
      answer: 1,
      explain: 'Constructor injection: final fields, explicit deps, testable without Spring, no hidden dependencies.'
    },
    {
      track: 'java', q: 'The three classic @Transactional pitfalls are?',
      options: ['Self-invocation, non-public methods, checked exceptions not rolling back', 'Too many beans, lazy init, profiles', 'Missing @Id, wrong dialect, no driver', 'JIT, GC, classloading'],
      answer: 0,
      explain: 'Self-invocation bypasses the proxy; only public methods are proxied; only unchecked exceptions roll back by default (use rollbackFor).'
    },
    {
      track: 'java', q: 'The N+1 query problem in JPA is best fixed with?',
      options: ['@Transient', 'JOIN FETCH or @EntityGraph', 'open-in-view=true', 'A bigger connection pool'],
      answer: 1,
      explain: 'JOIN FETCH (or @EntityGraph) loads the association in one query, avoiding 1 + N round-trips.'
    },
    {
      track: 'java', q: 'For a stateless JWT REST API you should...',
      options: ['Enable CSRF, use sessions', 'Disable CSRF, set sessionCreationPolicy=STATELESS', 'Use basic auth only', 'Store tokens in cookies'],
      answer: 1,
      explain: 'CSRF protects cookie-based auth; Bearer tokens aren\'t auto-sent so CSRF is irrelevant. Sessions must be stateless.'
    },
    {
      track: 'java', q: 'Which Spring Boot annotation loads ONLY the web slice (fast tests)?',
      options: ['@SpringBootTest', '@DataJpaTest', '@WebMvcTest', '@EnableAutoConfiguration'],
      answer: 2,
      explain: '@WebMvcTest loads the MVC slice + MockMvc and mocks services — fast controller tests.'
    },
    {
      track: 'java', q: 'Why avoid Executors.newCachedThreadPool() in production?',
      options: ['It is too slow', 'It creates unbounded threads → OOM risk', 'It blocks the caller', 'It does not support priorities'],
      answer: 1,
      explain: 'Unbounded threads — a flood of tasks spawns unlimited threads. Use a sized ThreadPoolExecutor with a bounded queue + CallerRunsPolicy.'
    },
    {
      track: 'java', q: 'In a record (Java 16+), which is NOT auto-generated?',
      options: ['equals()', 'hashCode()', 'toString()', 'setter methods'],
      answer: 3,
      explain: 'Records are immutable — there are no setters. Getters, equals, hashCode, toString, and the canonical constructor are auto-generated.'
    },

    // ---- Banking & Finance ----
    {
      track: 'banking', q: 'In double-entry bookkeeping, the sum of all entries must always equal?',
      options: ['The bank\'s profit', 'Total deposits', 'Zero', 'Total loans'],
      answer: 2,
      explain: 'Debits = Credits, so the ledger always sums to zero. The accounting equation: Assets = Liabilities + Equity.'
    },
    {
      track: 'banking', q: 'From a bank\'s perspective, a customer deposit is a...?',
      options: ['Asset', 'Liability', 'Equity', 'Expense'],
      answer: 1,
      explain: 'A liability — the bank owes that money to the customer and must return it on demand.'
    },
    {
      track: 'banking', q: 'Which payment rail is best for instant retail euro transfers within SEPA?',
      options: ['SWIFT', 'SCT Inst (SEPA Instant)', 'RTGS (TARGET2)', 'Cheque'],
      answer: 1,
      explain: 'SCT Inst (SEPA Instant Credit Transfer) settles retail euro payments in under 10 seconds, 24/7.'
    },
    {
      track: 'banking', q: 'What does an idempotency key prevent in payments?',
      options: ['SQL injection', 'Double-charging on retries', 'Currency conversion', 'Slow queries'],
      answer: 1,
      explain: 'On a retry (network blip), the server replays the stored result instead of re-executing — preventing duplicate charges.'
    },
    {
      track: 'banking', q: 'In the card 4-party model, the bank that issued the card to the consumer is the?',
      options: ['Acquirer', 'Issuer', 'Scheme', 'Processor'],
      answer: 1,
      explain: 'The Issuer issues the card to the cardholder and pays the merchant. The Acquirer is the merchant\'s bank.'
    },
    {
      track: 'banking', q: 'Expected Loss (credit risk) = ?',
      options: ['APR × tenure', 'PD × LGD × EAD', 'Assets − Liabilities', 'LCR / NSFR'],
      answer: 1,
      explain: 'EL = Probability of Default × Loss Given Default × Exposure At Default.'
    },
    {
      track: 'banking', q: '"Structuring" (smurfing) in AML refers to?',
      options: ['Structuring a database schema', 'Breaking transactions to avoid reporting thresholds', 'Structuring teams', 'Structuring a loan'],
      answer: 1,
      explain: 'Splitting a large deposit into smaller ones just under the reporting threshold (e.g. €10k) to evade detection — a key AML red flag.'
    },
    {
      track: 'banking', q: 'Under PSD2, a PISP is authorized to?',
      options: ['Read account balances', 'Initiate payments on the user\'s behalf (with consent)', 'Issue credit cards', 'Set interest rates'],
      answer: 1,
      explain: 'PISP = Payment Initiation Service Provider. AISP reads accounts. Both require customer consent and Strong Customer Authentication.'
    }
  ]
};
