/* ============================================================
   SQL & Database Interview Questions — with SQL code blocks
   The cardEl passes code through codeBlock(); hljs auto-detects SQL.
   ============================================================ */
window.SQL_DATA = {
  track: 'sql',
  label: 'SQL & Database',
  topics: ['Joins', 'Aggregations', 'Window Functions', 'Subqueries', 'Indexing', 'Schema', 'Classic Problems', 'Transactions'],
  concepts: [
    {
      id: 'sql-joins',
      topic: 'Joins',
      title: 'JOINs: INNER, LEFT, RIGHT, FULL, CROSS',
      q: 'Explain the different types of SQL JOINs.',
      a: 'A JOIN combines rows from two tables based on a related column. INNER JOIN returns only matching rows in BOTH tables. LEFT JOIN returns all left rows + matches (NULLs where no match). RIGHT JOIN mirrors LEFT. FULL OUTER JOIN returns everything from both. CROSS JOIN is the Cartesian product (every left × every right). Joins are THE most common SQL interview topic — know them cold.',
      points: [
        '<strong>INNER JOIN</strong>: only rows that match in both tables',
        '<strong>LEFT JOIN</strong>: ALL left rows + matching right rows (NULL if no match)',
        '<strong>RIGHT JOIN</strong>: ALL right rows + matching left rows (rarely used; rewrite as LEFT)',
        '<strong>FULL OUTER JOIN</strong>: everything from both; NULLs where unmatched',
        '<strong>CROSS JOIN</strong>: Cartesian product — every row × every row (careful: huge results)',
        '<strong>SELF JOIN</strong>: join a table to itself (e.g. employee → manager)'
      ],
      code: `-- Customers and their orders
SELECT c.name, o.order_date, o.total
FROM customers c
INNER JOIN orders o ON c.id = o.customer_id;     -- only customers WITH orders

-- LEFT JOIN: ALL customers, even those with no orders (NULLs for order cols)
SELECT c.name, o.order_date
FROM customers c
LEFT JOIN orders o ON c.id = o.customer_id;      -- every customer, NULL if no order

-- SELF JOIN: find employees and their managers
SELECT e.name AS employee, m.name AS manager
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.id;`,
      complexity: 'INNER/LEFT are O(n) with a hash join or O(n log n) with a merge join. CROSS JOIN is O(n×m) — avoid on big tables.',
      tip: 'In interviews, always clarify which rows you want (matching only? all from one side?). Then pick the join.',
      followup: 'Be ready for: "What\'s the difference between LEFT JOIN and INNER JOIN?" and "When would you use a SELF JOIN?"'
    },
    {
      id: 'sql-groupby-having',
      topic: 'Aggregations',
      title: 'GROUP BY, HAVING & Aggregations',
      q: 'How do GROUP BY and HAVING differ from WHERE?',
      a: 'WHERE filters rows BEFORE grouping; HAVING filters groups AFTER aggregation. GROUP BY groups rows sharing a key so you can aggregate (COUNT, SUM, AVG, MIN, MAX) per group. Order of execution: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY. A classic: "find customers who spent more than $1000".',
      points: [
        '<strong>WHERE</strong>: filters individual rows, BEFORE grouping (can\'t use aggregates)',
        '<strong>HAVING</strong>: filters groups, AFTER aggregation (can use SUM, COUNT, etc.)',
        '<strong>GROUP BY</strong>: groups rows by key for aggregation',
        'Aggregates: <code>COUNT, SUM, AVG, MIN, MAX</code>',
        'Order: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT',
        'Non-aggregated SELECT columns MUST appear in GROUP BY (most SQL dialects)'
      ],
      code: `-- Find customers who spent more than $1000 (classic GROUP BY + HAVING)
SELECT customer_id, SUM(total) AS total_spent, COUNT(*) AS order_count
FROM orders
WHERE status = 'COMPLETED'                 -- filter rows BEFORE grouping
GROUP BY customer_id                        -- group by customer
HAVING SUM(total) > 1000                    -- filter GROUPS after aggregation
ORDER BY total_spent DESC;

-- Average order value per category
SELECT category, AVG(total) AS avg_order, COUNT(*) AS num_orders
FROM orders
GROUP BY category
HAVING COUNT(*) > 10                        -- only categories with 10+ orders
ORDER BY avg_order DESC;`,
      complexity: 'GROUP BY is typically O(n log n) (sort-based) or O(n) (hash-based). Add an index on the group key for speed.',
      tip: 'Memorize the execution order. The #1 mistake: putting an aggregate in WHERE instead of HAVING.',
      followup: 'Common follow-up: "What if you want the top customer per country?" → that needs a window function (see next card).'
    },
    {
      id: 'sql-window-functions',
      topic: 'Window Functions',
      title: 'Window Functions: ROW_NUMBER, RANK, LAG, SUM OVER',
      q: 'What are window functions, and what problems do they solve?',
      a: 'Window functions perform a calculation across a set of rows (a "window") WITHOUT collapsing them like GROUP BY does. They\'re the key to ranking, running totals, "top N per group", and comparing rows. Key functions: ROW_NUMBER (unique rank), RANK (ties share rank, gaps), DENSE_RANK (ties share rank, no gaps), LAG/LEAD (previous/next row), SUM/AVG OVER (running totals). Essential for modern SQL interviews.',
      points: [
        '<strong>ROW_NUMBER()</strong>: unique sequential number per row within a partition',
        '<strong>RANK()</strong>: ties share rank, next rank skips (1,1,3)',
        '<strong>DENSE_RANK()</strong>: ties share rank, no skip (1,1,2)',
        '<strong>LAG()/LEAD()</strong>: access previous/next row\'s value',
        '<strong>SUM(col) OVER(...)</strong>: running total or moving average',
        '<code>PARTITION BY</code> defines the group; <code>ORDER BY</code> defines the sequence within it'
      ],
      code: `-- Top 1 product by sales IN EACH CATEGORY (the classic "greatest-n-per-group")
SELECT category, product, total_sales
FROM (
    SELECT category, product, SUM(amount) AS total_sales,
           ROW_NUMBER() OVER (PARTITION BY category ORDER BY SUM(amount) DESC) AS rn
    FROM sales
    GROUP BY category, product
) ranked
WHERE rn = 1;

-- Running total of deposits by day
SELECT transaction_date,
       amount,
       SUM(amount) OVER (ORDER BY transaction_date) AS running_total
FROM transactions
WHERE type = 'DEPOSIT';

-- Compare each salary to the previous one (month-over-month)
SELECT month, revenue,
       LAG(revenue) OVER (ORDER BY month) AS prev_month,
       revenue - LAG(revenue) OVER (ORDER BY month) AS mom_change
FROM monthly_revenue;`,
      complexity: 'Window functions are O(n log n) (sort within partition). Indexing the PARTITION BY + ORDER BY columns helps.',
      tip: 'Window functions are the #1 differentiator in SQL interviews. If you can write "top N per group" fluently, you\'re ahead of most candidates.',
      followup: 'Practise: "top 3 earners per department", "consecutive increasing days", "percentage of category total".'
    },
    {
      id: 'sql-second-highest',
      topic: 'Classic Problems',
      title: 'Find the Nth Highest Salary',
      q: 'How do you find the 2nd (or Nth) highest salary in SQL?',
      a: 'A classic interview question with multiple valid solutions. The cleanest modern approach uses DENSE_RANK() in a subquery (handles ties correctly and generalizes to Nth). Other approaches: LIMIT OFFSET (MySQL), or a correlated subquery with MAX. Always clarify: if two people tie for highest, is the "2nd highest" the same value or the next distinct value? DENSE_RANK handles ties.',
      points: [
        'Always <strong>clarify ties</strong>: 2nd highest distinct value, or 2nd person?',
        '<strong>DENSE_RANK()</strong> handles ties and generalizes to Nth — best approach',
        '<strong>LIMIT/OFFSET</strong> (MySQL/Postgres): simple but dialect-specific',
        '<strong>Correlated subquery</strong>: <code>MAX(salary) WHERE salary &lt; MAX(salary)</code>',
        'NULL handling: if no 2nd highest exists, return NULL (or whatever the interviewer wants)'
      ],
      code: `-- BEST: DENSE_RANK — finds 2nd highest DISTINCT salary (handles ties, generalizes to Nth)
SELECT salary AS SecondHighest
FROM (
    SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS rnk
    FROM employees
) ranked
WHERE rnk = 2
LIMIT 1;   -- in case of duplicates in the source

-- Alternative: correlated subquery (max salary that's LESS than the overall max)
SELECT MAX(salary) AS SecondHighest
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);

-- Alternative: MySQL/Postgres LIMIT OFFSET (2nd row after sorting distinct descending)
SELECT DISTINCT salary
FROM employees
ORDER BY salary DESC
OFFSET 1 ROWS FETCH NEXT 1 ROWS ONLY;   -- OFFSET 1 = skip the highest`,
      complexity: 'All approaches are O(n log n) due to sorting. An index on salary makes it O(log n) lookups.',
      tip: 'Walk through 2 approaches (DENSE_RANK + correlated subquery) to show depth. Mention how each handles ties.',
      followup: 'Variants: Nth highest department salary, highest in each department, or find employees earning more than their manager.'
    },
    {
      id: 'sql-duplicates',
      topic: 'Classic Problems',
      title: 'Find & Delete Duplicate Records',
      q: 'How do you find and remove duplicate rows in SQL?',
      a: 'To FIND duplicates: GROUP BY the key columns, HAVING COUNT(*) > 1, or use ROW_NUMBER() to flag them. To DELETE duplicates while keeping one: use ROW_NUMBER() in a CTE and delete where the row number > 1 (keep the first). Always identify duplicates by a meaningful key (email, order_id), not the whole row.',
      points: [
        '<strong>Find</strong>: GROUP BY key + <code>HAVING COUNT(*) &gt; 1</code>',
        '<strong>Find with detail</strong>: ROW_NUMBER() OVER (PARTITION BY key) — ranks dupes',
        '<strong>Delete, keep one</strong>: CTE with ROW_NUMBER, delete where rn &gt; 1',
        'Define "duplicate" by a <strong>business key</strong> (email), not all columns',
        'ALWAYS run the SELECT first to preview before DELETE'
      ],
      code: `-- FIND duplicates by email
SELECT email, COUNT(*) AS dupes
FROM users
GROUP BY email
HAVING COUNT(*) > 1;

-- DELETE duplicates, keep the one with the smallest id (oldest)
WITH ranked AS (
    SELECT id, email,
           ROW_NUMBER() OVER (PARTITION BY email ORDER BY id ASC) AS rn
    FROM users
)
DELETE FROM users
WHERE id IN (SELECT id FROM ranked WHERE rn > 1);
-- (MySQL: DELETE FROM users WHERE id IN (SELECT id FROM (... ) t WHERE rn > 1))

-- Preview FIRST (always!): show the rows you're about to delete
SELECT * FROM (
    SELECT *, ROW_NUMBER() OVER (PARTITION BY email ORDER BY id) AS rn FROM users
) t WHERE rn > 1;`,
      complexity: 'ROW_NUMBER over a partition is O(n log n). An index on the duplicate-key column speeds the partition.',
      tip: 'In an interview, ALWAYS say "I\'d preview with SELECT before deleting" — shows production discipline.',
      followup: 'Variants: dedupe but keep the most recently updated row (ORDER BY updated_at DESC).'
    },
    {
      id: 'sql-indexing',
      topic: 'Indexing',
      title: 'Indexes: B-Tree, Composite, When NOT to Index',
      q: 'How do database indexes work, and when do they hurt?',
      a: 'An index is a sorted data structure (usually a B-tree) that lets the DB find rows fast without scanning the whole table. Indexes speed up WHERE, JOIN, ORDER BY, and GROUP BY but slow down writes (INSERT/UPDATE/DELETE must update the index). Use them on columns you filter/join/sort by. Avoid: low-cardinality columns (gender), write-heavy tables with too many indexes, and small tables. Use EXPLAIN to verify.',
      points: [
        '<strong>B-tree index</strong>: default, good for equality and range (<, >, BETWEEN)',
        '<strong>Composite index</strong>: multi-column; order matters (leftmost prefix rule)',
        '<strong>Unique index</strong>: enforces uniqueness + speeds lookups',
        '<strong>Hash index</strong>: fast equality but no range queries',
        '<strong>Write cost</strong>: each index slows INSERT/UPDATE/DELETE — don\'t over-index',
        'Use <code>EXPLAIN</code> / <code>EXPLAIN ANALYZE</code> to see if an index is used'
      ],
      code: `-- Create a B-tree index on a frequently-filtered column
CREATE INDEX idx_orders_customer_id ON orders(customer_id);

-- Composite index: order matters! (leftmost prefix rule)
-- This index helps WHERE customer_id=? AND status=?, and WHERE customer_id=?
-- but NOT WHERE status=? alone
CREATE INDEX idx_orders_cust_status ON orders(customer_id, status);

-- Partial index: only index rows that match a condition (saves space + write cost)
CREATE INDEX idx_orders_active ON orders(customer_id) WHERE status = 'ACTIVE';

-- ALWAYS verify the query planner uses your index:
EXPLAIN ANALYZE
SELECT * FROM orders WHERE customer_id = 42;   -- look for "Index Scan", not "Seq Scan"

-- When indexes HURT: high-write tables with many indexes,
-- low-cardinality columns (gender, boolean), tiny tables.`,
      complexity: 'Index lookup: O(log n). Write cost: +1 tree update per index. A table with 5 indexes writes 6 places per INSERT.',
      tip: 'Tie it to a real win: "I used EXPLAIN ANALYZE to find full table scans and added composite indexes, and the query went from 12s to 1.8s."',
      followup: 'Covering indexes (index-only scans), index-only scans, over-indexing, and the leftmost-prefix rule for composite indexes.'
    },
    {
      id: 'sql-acid',
      topic: 'Transactions',
      title: 'ACID Properties & Isolation Levels',
      q: 'What are ACID properties, and what do the isolation levels do?',
      a: 'ACID = Atomicity (all-or-nothing), Consistency (valid state), Isolation (concurrent txns don\'t interfere), Durability (committed = permanent). Isolation has levels: READ UNCOMMITTED (dirty reads), READ COMMITTED (Postgres default, no dirty reads), REPEATABLE READ (MySQL default, no non-repeatable reads), SERIALIZABLE (no phantom reads, full isolation, slowest). Higher isolation = safer but less concurrent.',
      points: [
        '<strong>A — Atomicity</strong>: all statements succeed or all roll back',
        '<strong>C — Consistency</strong>: transaction moves DB from one valid state to another',
        '<strong>I — Isolation</strong>: concurrent transactions don\'t interfere (levels below)',
        '<strong>D — Durability</strong>: committed data survives crashes',
        'READ COMMITTED (default): no dirty reads; possible non-repeatable reads',
        'REPEATABLE READ (MySQL default): no non-repeatable reads; possible phantoms',
        'SERIALIZABLE: full isolation, behaves as if transactions ran one at a time'
      ],
      code: `-- A bank transfer MUST be atomic — debit + credit both succeed or both roll back
BEGIN;
  UPDATE accounts SET balance = balance - 100 WHERE id = 1;   -- debit Alice
  UPDATE accounts SET balance = balance + 100 WHERE id = 2;   -- credit Bob
  -- If anything fails here, BOTH updates roll back (Atomicity)
COMMIT;   -- or ROLLBACK; on error

-- Set isolation level (before the transaction begins)
SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
BEGIN;
  SELECT balance FROM accounts WHERE id = 1;   -- sees committed data only
COMMIT;

-- Optimistic locking with a version column (prevents lost updates without heavy locks)
UPDATE accounts
SET balance = balance - 100, version = version + 1
WHERE id = 1 AND version = 5;   -- 0 rows affected = someone else changed it → retry`,
      complexity: 'Higher isolation = more locking = less concurrency. SERIALIZABLE can drastically reduce throughput; use only when needed.',
      tip: 'Banking = ACID is non-negotiable. Say: "Transfers MUST be atomic — I use @Transactional with proper isolation and optimistic locking."',
      followup: 'Dirty/non-repeatable/phantom reads, optimistic vs pessimistic locking, and why SERIALIZABLE is rarely used in practice.'
    },
    {
      id: 'sql-consecutive',
      topic: 'Window Functions',
      title: 'Find Consecutive Days (Gaps-and-Islands)',
      q: 'How do you find users who logged in 3+ consecutive days?',
      a: 'This is the classic "gaps and islands" problem. The trick: subtract a row number from the date — consecutive dates produce the same group value (because date and row_number both increment by 1). Then GROUP BY that value and count. It\'s a window-function showcase that interviewers love.',
      points: [
        'The trick: <code>date - ROW_NUMBER() OVER (ORDER BY date)</code> groups consecutive dates',
        'Consecutive dates share the same "island" value; gaps create new islands',
        'Then GROUP BY the island, COUNT, and filter (HAVING COUNT &gt;= 3)',
        'Generalizes to: consecutive increasing values, sessions, streaks',
        'A "hard" SQL question that becomes easy once you know the pattern'
      ],
      code: `-- Find users who logged in 3+ CONSECUTIVE days
WITH logins AS (
    SELECT DISTINCT user_id, login_date::date AS d   -- dedupe same-day logins
    FROM user_activity
),
islands AS (
    SELECT user_id, d,
           d - (ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY d)) * INTERVAL '1 day' AS grp
    FROM logins
)
SELECT user_id, MIN(d) AS streak_start, MAX(d) AS streak_end, COUNT(*) AS streak_days
FROM islands
GROUP BY user_id, grp
HAVING COUNT(*) >= 3
ORDER BY streak_days DESC;

-- Why it works: for consecutive dates, both the date AND row_number increase by 1,
-- so their difference stays CONSTANT. A gap makes the difference jump — new group.`,
      complexity: 'O(n log n) for the window sort. Deduping with DISTINCT first keeps the row count down.',
      tip: 'This is THE question that separates strong SQL candidates. Learn the pattern once and it applies to dozens of "streak" problems.',
      followup: 'Variants: consecutive increasing sales, sessions with a 30-min gap threshold, longest winning streak.'
    },
    {
      id: 'sql-schema-design',
      topic: 'Schema',
      title: 'Schema Design: Normalization & Banking Example',
      q: 'How do you design a schema for a banking system?',
      a: 'Design entities (customers, accounts, transactions), normalize to 3NF (no redundant data), choose primary keys (use surrogate IDs), define foreign keys for integrity, add indexes on lookup columns, and consider audit columns (created_at, updated_at). For banking specifically: never store just a balance — store immutable transactions and derive the balance (append-only ledger). Use CHECK constraints and DECIMAL (never FLOAT) for money.',
      points: [
        '<strong>Normalize to 3NF</strong>: one fact in one place (avoid anomalies)',
        'Use <strong>surrogate keys</strong> (UUID/BIGSERIAL) not natural keys',
        '<strong>Foreign keys</strong> enforce referential integrity',
        'Money = <code>DECIMAL(19,4)</code>, NEVER <code>FLOAT</code> (rounding errors)',
        'Append-only ledger: store transactions, <strong>derive</strong> balance (never UPDATE it)',
        'Audit columns: <code>created_at, updated_at, created_by</code> on every table',
        'CHECK constraints enforce business rules at the DB level'
      ],
      code: `-- Normalized schema for a simple banking system
CREATE TABLE customers (
    id          BIGSERIAL PRIMARY KEY,
    email       VARCHAR(255) UNIQUE NOT NULL,
    full_name   VARCHAR(255) NOT NULL,
    created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE accounts (
    id          BIGSERIAL PRIMARY KEY,
    customer_id BIGINT NOT NULL REFERENCES customers(id),
    iban        VARCHAR(34) UNIQUE NOT NULL,
    currency    CHAR(3) NOT NULL DEFAULT 'EUR',
    -- balance is DERIVED from transactions, not stored (append-only ledger)
    created_at  TIMESTAMPTZ DEFAULT now(),
    CHECK (currency IN ('EUR', 'USD', 'GBP', 'TND'))
);

CREATE TABLE transactions (
    id            BIGSERIAL PRIMARY KEY,
    account_id    BIGINT NOT NULL REFERENCES accounts(id),
    type          VARCHAR(20) NOT NULL,     -- DEBIT or CREDIT
    amount        DECIMAL(19,4) NOT NULL,   -- NEVER FLOAT for money
    reference     VARCHAR(140),
    balance_after DECIMAL(19,4),            -- snapshot for fast reads
    created_at    TIMESTAMPTZ DEFAULT now(),
    CHECK (amount > 0),
    CHECK (type IN ('DEBIT', 'CREDIT'))
);

CREATE INDEX idx_tx_account_date ON transactions(account_id, created_at DESC);

-- Derive current balance from the ledger (or cache balance_after of the latest row)
SELECT
    COALESCE(SUM(CASE WHEN type='CREDIT' THEN amount ELSE -amount END), 0) AS balance
FROM transactions
WHERE account_id = 42;`,
      complexity: 'Append-only ledger = strong audit + no lost updates. Balance is derived/cached, never mutated.',
      tip: 'Saying "I\'d use an append-only ledger and derive the balance" instantly signals banking expertise. Money = DECIMAL, always.',
      followup: 'Indexing strategy, partitioning transactions by date, read replicas for reporting, and when to denormalize for read performance.'
    },
    {
      id: 'sql-cte-subquery',
      topic: 'Subqueries',
      title: 'CTEs vs Subqueries vs Correlated Subqueries',
      q: 'What are the different subquery types, and when do you use a CTE?',
      a: 'A subquery is a query inside a query. A CTE (WITH clause) is a named, readable subquery — preferred for complex queries because it reads top-to-bottom and can be recursive. A correlated subquery references the outer query (runs per-row, can be slow). Use CTEs for readability and recursion; use correlated subqueries sparingly (often replaceable by a JOIN or window function).',
      points: [
        '<strong>CTE</strong> (<code>WITH</code>): named, readable, reusable within the query — top-down flow',
        '<strong>Recursive CTE</strong>: for hierarchies (org chart, category tree)',
        '<strong>Correlated subquery</strong>: depends on the outer row — runs per-row (slow)',
        '<strong>Non-correlated</strong>: runs once, independent of outer query',
        'CTEs are often inlined by the optimizer — no perf cost, just readability',
        'Prefer CTE + JOIN or window function over correlated subqueries for performance'
      ],
      code: `-- CTE: readable, top-down. Find high-value customers and their order count.
WITH high_value AS (
    SELECT customer_id, SUM(total) AS lifetime_value
    FROM orders
    GROUP BY customer_id
    HAVING SUM(total) > 10000
)
SELECT c.name, h.lifetime_value, COUNT(o.id) AS orders
FROM high_value h
JOIN customers c ON c.id = h.customer_id
JOIN orders o ON o.customer_id = h.customer_id
GROUP BY c.name, h.lifetime_value;

-- RECURSIVE CTE: org chart — find all direct and indirect reports of manager #1
WITH RECURSIVE org AS (
    SELECT id, name, manager_id, 1 AS depth
    FROM employees
    WHERE id = 1                       -- anchor: the root
    UNION ALL
    SELECT e.id, e.name, e.manager_id, org.depth + 1
    FROM employees e
    JOIN org ON e.manager_id = org.id  -- recurse: reports of current level
)
SELECT * FROM org ORDER BY depth;

-- Correlated subquery (runs per employee — often replaceable by a JOIN):
SELECT name, salary
FROM employees e
WHERE salary > (SELECT AVG(salary) FROM employees WHERE department_id = e.department_id);
-- Better: rewrite using a window function or a JOIN on a grouped CTE.`,
      complexity: 'CTEs are typically inlined (same perf as a subquery). Correlated subqueries can be O(n²) — replace with JOINs.',
      tip: 'Use CTEs for readability and recursion. Mention "recursive CTE for hierarchies" — interviewers love it.',
      followup: 'Common table expressions vs derived tables, materialized CTEs (rare), and the performance of correlated subqueries.'
    },
    {
      id: 'sql-explain',
      topic: 'Indexing',
      title: 'Reading EXPLAIN (Query Plans)',
      q: 'How do you read an EXPLAIN plan to debug slow queries?',
      a: 'EXPLAIN shows the query plan the DB will use; EXPLAIN ANALYZE actually runs it and shows real timing. Key things to look for: Sequential/Seq Scan on a large table (means no useful index — bad), Index Scan (good), Index Only Scan (best — covering index), Nestloop Join on big tables (slow), and high cost estimates. The goal: turn expensive Seq Scans into Index Scans with the right indexes.',
      points: [
        '<strong>Seq Scan</strong>: full table scan — bad on big tables, fine on small',
        '<strong>Index Scan</strong>: uses an index — good',
        '<strong>Index Only Scan</strong>: all data from the index — best (covering index)',
        '<strong>Hash Join / Merge Join</strong>: efficient join strategies',
        '<strong>Nested Loop</strong>: ok for small inputs, slow for large',
        'Look at the <strong>cost</strong> and <strong>rows</strong> estimates; EXPLAIN ANALYZE shows actual time'
      ],
      code: `-- Before adding an index: see the problem
EXPLAIN ANALYZE
SELECT * FROM orders WHERE customer_id = 42;
-- Output: "Seq Scan on orders (cost=0.00..15432.00 rows=5 actual time=850ms)"
-- ^^^ BAD: scans ALL 10M rows to find 5. Add an index.

-- Add the index
CREATE INDEX idx_orders_customer ON orders(customer_id);

-- After: re-run the plan
EXPLAIN ANALYZE
SELECT * FROM orders WHERE customer_id = 42;
-- Output: "Index Scan using idx_orders_customer (cost=0.42..8.44 rows=5 actual time=0.8ms)"
-- ^^^ GOOD: index lookup, 1000x faster.

-- Covering index: if SELECT only needs indexed columns → Index Only Scan
CREATE INDEX idx_orders_cust_status_total ON orders(customer_id, status, total);
EXPLAIN ANALYZE
SELECT status, total FROM orders WHERE customer_id = 42;
-- "Index Only Scan" — doesn't even touch the table. Fastest possible.`,
      complexity: 'EXPLAIN ANALYZE is your #1 debugging tool for slow queries. Tie it to a query you made faster, with the before and after times.',
      tip: 'In interviews, say "I\'d start with EXPLAIN ANALYZE to find the Seq Scan, then add a composite index", and back it with a time you did exactly that.',
      followup: 'Common pitfalls: function on indexed column prevents index use (WHERE LOWER(x) = ...), implicit type casts, and stale statistics.'
    },
    {
      id: 'sql-deadlock',
      topic: 'Transactions',
      title: 'Deadlocks & Lost Updates',
      q: 'What are deadlocks and lost updates, and how do you prevent them?',
      a: 'A deadlock: two transactions each hold a lock the other needs — neither can proceed, the DB kills one. A lost update: two transactions read the same value, both modify it, the second overwrites the first. Prevent deadlocks by locking resources in a consistent order; prevent lost updates with optimistic locking (a version column) or SELECT FOR UPDATE (pessimistic). Banking must handle both correctly.',
      points: [
        '<strong>Deadlock</strong>: T1 locks A waiting for B; T2 locks B waiting for A → DB aborts one',
        '<strong>Prevent deadlocks</strong>: always lock resources in a <strong>consistent order</strong>',
        '<strong>Lost update</strong>: T1 &amp; T2 both read balance=100, both write 90 — one update vanishes',
        '<strong>Optimistic locking</strong>: version column; <code>UPDATE ... WHERE version = ?</code>; retry on 0 rows',
        '<strong>Pessimistic</strong>: <code>SELECT ... FOR UPDATE</code> locks the row until commit',
        'Keep transactions SHORT to reduce lock contention and deadlock risk'
      ],
      code: `-- OPTIMISTIC LOCKING (best for low contention, banking web apps)
-- 1. Read the row + its version
SELECT balance, version FROM accounts WHERE id = 1;   -- balance=100, version=5

-- 2. On update, include the version in the WHERE clause
UPDATE accounts
SET balance = balance - 50, version = version + 1
WHERE id = 1 AND version = 5;
-- If 0 rows affected → someone else changed it → reload and retry (optimistic retry loop)

-- PESSIMISTIC LOCKING (for high contention, short critical sections)
BEGIN;
SELECT balance FROM accounts WHERE id = 1 FOR UPDATE;  -- locks the row
-- ... compute ...
UPDATE accounts SET balance = balance - 50 WHERE id = 1;
COMMIT;   -- lock released

-- PREVENT DEADLOCKS: always lock accounts in a consistent order (e.g. by id ASC)
-- Transfer from account 1 to account 2:
BEGIN;
  UPDATE accounts SET balance = balance - 100 WHERE id = LEAST(1, 2);  -- lock smaller id first
  UPDATE accounts SET balance = balance + 100 WHERE id = GREATEST(1, 2);
COMMIT;
-- Both transfers now lock in the same order → no deadlock.`,
      complexity: 'Optimistic: 0 locks, but retry cost on contention. Pessimistic: locks reduce concurrency. Pick by contention level.',
      tip: 'For transfers, locking accounts in a consistent order (by ID) is the classic deadlock-prevention trick. Mention it.',
      followup: 'Isolation levels and their effect on locks, lock escalation, and idempotent retries with jittered backoff.'
    }
  ]
};
