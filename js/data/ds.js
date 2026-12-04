/* ============================================================
   Data Structures — arrays, lists, stacks, trees, graphs, hashing, heaps, tries
   (split from the original DSA track; structures-focused)
   ============================================================ */
window.DS_DATA = {
  track: 'ds',
  label: 'Data Structures',
  topics: ['Arrays', 'Strings', 'Linked Lists', 'Stacks & Queues', 'Hashing', 'Trees', 'Heaps', 'Graphs', 'Tries', 'Disjoint Set'],
  concepts: [
    {
      id: 'ds-arrays',
      topic: 'Arrays',
      title: 'Arrays: Manipulation & In-place Operations',
      q: 'How are arrays stored, and what makes in-place array operations efficient?',
      a: 'An array stores elements in contiguous memory, giving O(1) random access by index. This locality makes it cache-friendly. Common interview operations: reverse (two pointers from ends), rotate (3-reverse trick), dedupe in-place (read/write pointers), and prefix-sum. The key skill is doing things IN-PLACE (O(1) extra space) using two pointers.',
      points: [
        '<strong>Contiguous memory</strong> → O(1) index access, cache-friendly',
        '<strong>Fixed vs dynamic</strong>: Java ArrayList grows by ~1.5x when full (amortized O(1) append)',
        '<strong>Reverse</strong>: two pointers swapping from ends inward — O(n), O(1)',
        '<strong>Rotate</strong>: 3-reverse trick (reverse all, reverse first k, reverse rest) — O(n), O(1)',
        '<strong>Dedupe sorted</strong>: read/write pointers — O(n), O(1)',
        '<strong>Prefix sum</strong>: precompute cumulative sums for O(1) range-sum queries'
      ],
      code: `// Reverse an array in place — O(n), O(1)
void reverse(int[] a) {
    for (int l = 0, r = a.length - 1; l < r; l++, r--) {
        int t = a[l]; a[l] = a[r]; a[r] = t;
    }
}

// Rotate right by k — three reverses, O(n), O(1) space
void rotate(int[] a, int k) {
    int n = a.length;
    k %= n;                         // handle k > n
    reverseRange(a, 0, n - 1);      // whole
    reverseRange(a, 0, k - 1);      // first k
    reverseRange(a, k, n - 1);      // rest
}

// Dedupe a SORTED array in place → returns new length
int removeDuplicates(int[] a) {
    int write = 1;                  // write pointer
    for (int read = 1; read < a.length; read++) {
        if (a[read] != a[read - 1]) a[write++] = a[read];
    }
    return write;
}

// Prefix sum → O(1) range-sum queries after O(n) build
int[] prefix = new int[n + 1];
for (int i = 0; i < n; i++) prefix[i + 1] = prefix[i] + a[i];
int rangeSum(int l, int r) { return prefix[r + 1] - prefix[l]; }   // sum a[l..r]`,
      complexity: 'Access O(1) · Insert/delete at end amortized O(1), at middle O(n) · Reverse/rotate/dedupe: O(n) time',
      tip: 'When asked to operate on an array with O(1) extra space, think: two pointers (read/write) or in-place reversal.',
      followup: 'Sparse arrays, jagged arrays, and when ArrayList resizing cost matters (pre-size it if you know the bound).'
    },
    {
      id: 'ds-strings',
      topic: 'Strings',
      title: 'Strings: Manipulation, Building & StringBuilder',
      q: 'Why is string concatenation in a loop slow, and how do you handle string problems efficiently?',
      a: 'Strings in Java are IMMUTABLE — every "+" creates a new String and copies all characters. Concatenating N times in a loop is O(n²). Use StringBuilder (mutable, amortized O(1) append) for building strings. For string problems: two pointers (palindrome, reverse), sliding window (longest substring), and character frequency arrays (anagram). Know char arithmetic (c - \'a\') for O(1) int-mapped arrays.',
      points: [
        'Java Strings are <strong>immutable</strong> — "+" in a loop is O(n²)',
        '<strong>StringBuilder</strong>: mutable, amortized O(1) append — use it to build strings',
        '<strong>Two pointers</strong>: palindrome check, reverse words',
        '<strong>char arithmetic</strong>: <code>c - \'a\'</code> maps a-z to 0-25 for a 26-int frequency array',
        '<strong>Char arrays</strong> for mutation; convert via <code>toCharArray()</code> / <code>new String(arr)</code>',
      ],
      code: `// BAD: O(n^2) — each += copies the whole string so far
String bad = "";
for (char c : chars) bad += c;       // quadratic!

// GOOD: O(n) — StringBuilder is mutable
StringBuilder sb = new StringBuilder();
for (char c : chars) sb.append(c);
String good = sb.toString();

// Reverse words in a sentence: split, reverse each, rejoin
String reverseWords(String s) {
    String[] words = s.trim().split("\\\\s+");
    StringBuilder out = new StringBuilder();
    for (int i = words.length - 1; i >= 0; i--) {
        if (out.length() > 0) out.append(' ');
        out.append(words[i]);
    }
    return out.toString();
}

// Character frequency for anagram — O(n), O(1) space (26 ints)
boolean isAnagram(String s, String t) {
    if (s.length() != t.length()) return false;
    int[] count = new int[26];
    for (int i = 0; i < s.length(); i++) {
        count[s.charAt(i) - 'a']++;
        count[t.charAt(i) - 'a']--;
    }
    for (int c : count) if (c != 0) return false;
    return true;
}`,
      complexity: 'StringBuilder append: amortized O(1). String concat in loop: O(n²). Char-frequency: O(n) time, O(1) space.',
      tip: 'See a loop with string building? Reach for StringBuilder immediately. It\'s the #1 Java string gotcha.',
      followup: 'String pooling/interning, why equals() not ==, and StringBuffer vs StringBuilder (thread safety).'
    },
    {
      id: 'ds-linked-lists',
      topic: 'Linked Lists',
      title: 'Linked Lists: Reversal, Cycle Detection & Merge',
      q: 'What are the key linked list operations and patterns?',
      a: 'A linked list trades O(n) random access for O(1) insert/delete at known nodes. Core operations: reverse (three pointers), cycle detection (Floyd\'s tortoise & hare — slow/fast pointers meet), find the merge point of two lists, merge two sorted lists (dummy head + two pointers), and find the middle (slow/fast). Singly vs doubly: doubly allows O(1) deletion given a node but needs extra memory.',
      points: [
        '<strong>Reverse</strong>: prev/curr/next pointers — O(n), O(1)',
        '<strong>Cycle detection</strong>: Floyd\'s slow+fast pointers; if they meet, there\'s a cycle',
        '<strong>Find cycle start</strong>: after meeting, reset one pointer to head; advance both — they meet at the start',
        '<strong>Middle</strong>: slow/fast pointers; slow is at middle when fast hits the end',
        '<strong>Merge two sorted</strong>: dummy head + two pointers, pick the smaller',
        '<strong>N-th from end</strong>: advance fast by n, then move both until fast is null'
      ],
      code: `class ListNode { int val; ListNode next; ListNode(int v){val=v;} }

// Reverse — O(n), O(1)
ListNode reverse(ListNode head) {
    ListNode prev = null, curr = head;
    while (curr != null) {
        ListNode next = curr.next;
        curr.next = prev;
        prev = curr; curr = next;
    }
    return prev;
}

// Floyd's cycle detection — O(n), O(1)
boolean hasCycle(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next; fast = fast.next.next;
        if (slow == fast) return true;     // they meet → cycle
    }
    return false;
}

// Find the START of the cycle (after detecting with slow==fast)
ListNode cycleStart(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next; fast = fast.next.next;
        if (slow == fast) {                 // met
            slow = head;                    // reset one to head
            while (slow != fast) { slow = slow.next; fast = fast.next; }
            return slow;                    // cycle start
        }
    }
    return null;
}

// Merge two sorted lists — dummy head simplifies edge cases
ListNode merge(ListNode a, ListNode b) {
    ListNode dummy = new ListNode(0), tail = dummy;
    while (a != null && b != null) {
        tail.next = (a.val <= b.val) ? a : b;
        if (a.val <= b.val) a = a.next; else b = b.next;
        tail = tail.next;
    }
    tail.next = (a != null) ? a : b;        // attach the rest
    return dummy.next;
}`,
      complexity: 'All above: O(n) time, O(1) space. Random access is O(n) — that\'s the trade-off vs arrays.',
      tip: 'A DUMMY head node removes edge-case handling for "is this the first node?" in merge/insert problems.',
      followup: 'Doubly linked lists, reverse in k-groups, copy a list with random pointers, LRU cache (doubly + HashMap).'
    },
    {
      id: 'ds-stacks-queues',
      topic: 'Stacks & Queues',
      title: 'Stacks, Queues & Monotonic Stack',
      q: 'When do you use a stack vs a queue, and what is a monotonic stack?',
      a: 'Stack (LIFO) for nested/matching structures: parentheses, expression evaluation, undo, DFS, monotonic-stack problems. Queue (FIFO) for BFS, scheduling, buffering. A monotonic stack maintains elements in sorted order to efficiently find the "next greater/smaller element" in O(n). Use ArrayDeque in Java for both (faster than Stack/LinkedList).',
      points: [
        '<strong>Stack (LIFO)</strong>: parentheses, undo, DFS, monotonic stack, expression eval',
        '<strong>Queue (FIFO)</strong>: BFS, scheduling, producer-consumer buffering',
        '<strong>Monotonic stack</strong>: find next greater/smaller element in O(n)',
        'Java: use <strong>ArrayDeque</strong> for both — faster than legacy Stack/LinkedList',
        '<strong>Deque</strong>: double-ended — supports push/pop at both ends (sliding window max)',
      ],
      code: `// Valid parentheses — O(n)
boolean isValid(String s) {
    Map<Character,Character> match = Map.of(')','(', '}','{', ']','[');
    Deque<Character> st = new ArrayDeque<>();
    for (char c : s.toCharArray()) {
        if (match.containsValue(c)) st.push(c);                  // opener
        else if (st.isEmpty() || st.pop() != match.get(c)) return false;  // closer
    }
    return st.isEmpty();
}

// Monotonic stack: next greater element for each index — O(n)
int[] nextGreater(int[] nums) {
    int[] res = new int[nums.length];
    Arrays.fill(res, -1);
    Deque<Integer> st = new ArrayDeque<>();     // indices, values decreasing
    for (int i = 0; i < nums.length; i++) {
        while (!st.isEmpty() && nums[st.peek()] < nums[i])
            res[st.pop()] = nums[i];            // found a greater for these
        st.push(i);
    }
    return res;
}

// Sliding-window maximum using a monotonic deque — O(n)
int[] maxSlidingWindow(int[] nums, int k) {
    int n = nums.length;
    int[] res = new int[n - k + 1];
    Deque<Integer> dq = new ArrayDeque<>();     // indices, values decreasing
    for (int i = 0; i < n; i++) {
        while (!dq.isEmpty() && dq.peekFirst() <= i - k) dq.pollFirst();  // out of window
        while (!dq.isEmpty() && nums[dq.peekLast()] <= nums[i]) dq.pollLast(); // smaller → drop
        dq.addLast(i);
        if (i >= k - 1) res[i - k + 1] = nums[dq.peekFirst()];  // max at front
    }
    return res;
}`,
      complexity: 'Valid parens / next greater / sliding max: all O(n) time with a stack/deque. The monotonic trick avoids the O(n²) brute force.',
      tip: 'See "next greater/smaller", "daily temperatures", or "largest rectangle"? That\'s a monotonic stack — memorize the template.',
      followup: 'Min stack (auxiliary stack tracking the min), evaluate reverse Polish notation, implement a queue with two stacks.'
    },
    {
      id: 'ds-hashing',
      topic: 'Hashing',
      title: 'Hash Tables: HashMap Internals & Collision Handling',
      q: 'How does a hash table work internally, and how are collisions handled?',
      a: 'A hash table maps keys to buckets via a hash function. On collision (two keys → same bucket), Java HashMap uses chaining (a linked list per bucket, treeified to a red-black tree at 8+ entries since Java 8). Average get/put is O(1); worst case O(log n) (treeified) or O(n) (Java 7). Resizing: when load factor (default 0.75) is exceeded, the table doubles and rehashes — amortized O(1). For a key to work, equals() and hashCode() must be consistent.',
      points: [
        '<strong>Hash function</strong> distributes keys uniformly across buckets',
        '<strong>Collision resolution</strong>: chaining (Java) or open addressing (linear probing)',
        'Java HashMap: chains → <strong>red-black tree</strong> at 8+ entries (log n worst case)',
        '<strong>Load factor</strong> (0.75) triggers resize/rehash — amortized O(1)',
        '<strong>equals/hashCode contract</strong>: equal objects MUST have equal hash codes',
        '<strong>ConcurrentHashMap</strong>: thread-safe, no null keys/values'
      ],
      code: `// Two Sum — the canonical HashMap problem, O(n)
int[] twoSum(int[] nums, int target) {
    Map<Integer, Integer> seen = new HashMap<>();   // value → index
    for (int i = 0; i < nums.length; i++) {
        int complement = target - nums[i];
        if (seen.containsKey(complement)) return new int[]{seen.get(complement), i};
        seen.put(nums[i], i);
    }
    return new int[]{};
}

// Why equals/hashCode matter: a custom map key
class Person {
    String name;
    public boolean equals(Object o) { return o instanceof Person p && p.name.equals(name); }
    public int hashCode() { return name == null ? 0 : name.hashCode(); }
    // Rule: if a.equals(b) then a.hashCode() == b.hashCode(). Breaking this breaks HashMap.
}

// Pre-size a HashMap to avoid resizing: capacity = expected / loadFactor + 1
Map<String, Integer> sized = new HashMap<>((int)(10_000 / 0.75f) + 1);`,
      complexity: 'Average O(1) get/put. Worst: O(log n) (Java 8+ treeified) / O(n) (Java 7). Resize is amortized O(1) per insert.',
      tip: 'If asked "find duplicates / pairs / counts / two-sum", a HashMap is step 1. Know the equals/hashCode contract cold.',
      followup: 'Why ConcurrentHashMap forbids nulls (read ambiguity), open addressing vs chaining, and consistent hashing (distributed caching).'
    },
    {
      id: 'ds-trees',
      topic: 'Trees',
      title: 'Binary Trees, BST & Traversals',
      q: 'What are the tree traversals, and how does a BST work?',
      a: 'A binary tree node has left/right children. Traversals: inorder (left-root-right → sorted for a BST), preorder (root-first → copy/serialize), postorder (root-last → delete/evaluate), level-order (BFS via queue). A BST keeps left < root < right, giving O(log n) search/insert when balanced — but O(n) when skewed. For balanced trees (AVL, Red-Black), self-balancing guarantees O(log n). Recursive DFS is natural for trees; iterative uses an explicit stack.',
      points: [
        '<strong>DFS</strong>: inorder (sorted for BST), preorder (serialize), postorder (delete/eval)',
        '<strong>BFS</strong>: level-order using a queue',
        '<strong>BST</strong>: left &lt; root &lt; right → O(log n) when balanced, O(n) skewed',
        '<strong>Balanced trees</strong> (AVL, Red-Black): self-balance → guaranteed O(log n)',
        'Java <strong>TreeMap</strong>: red-black tree, sorted keys, O(log n) ops',
        'Recursive DFS is natural; iterative DFS uses an explicit stack (avoids stack overflow on deep trees)'
      ],
      code: `class TreeNode { int val; TreeNode left, right; TreeNode(int v){val=v;} }

// Inorder (recursive) → sorted order for a BST
void inorder(TreeNode r, List<Integer> out) {
    if (r == null) return;
    inorder(r.left, out);
    out.add(r.val);
    inorder(r.right, out);
}

// Level-order (BFS) using a queue
List<List<Integer>> levelOrder(TreeNode root) {
    List<List<Integer>> res = new ArrayList<>();
    if (root == null) return res;
    Queue<TreeNode> q = new ArrayDeque<>(List.of(root));
    while (!q.isEmpty()) {
        int size = q.size();
        List<Integer> level = new ArrayList<>();
        for (int i = 0; i < size; i++) {
            TreeNode n = q.poll();
            level.add(n.val);
            if (n.left != null) q.add(n.left);
            if (n.right != null) q.add(n.right);
        }
        res.add(level);
    }
    return res;
}

// BST search — O(log n) balanced, O(n) skewed
TreeNode searchBST(TreeNode root, int val) {
    while (root != null && root.val != val)
        root = val < root.val ? root.left : root.right;
    return root;
}

// Lowest Common Ancestor in a BST — O(log n)
TreeNode lcaBST(TreeNode root, TreeNode p, TreeNode q) {
    while (root != null) {
        if (p.val < root.val && q.val < root.val) root = root.left;
        else if (p.val > root.val && q.val > root.val) root = root.right;
        else return root;     // split point = LCA
    }
    return null;
}`,
      complexity: 'Search/insert: O(log n) balanced, O(n) skewed. Traversal: O(n). Balancing (AVL/RB) guarantees O(log n).',
      tip: 'Always confirm whether a tree is a BST before using its ordering. For a general binary tree, LCA needs recursion (not the BST trick).',
      followup: 'Validate a BST (track min/max range), serialize/deserialize, invert/mirror a tree, diameter, max depth.'
    },
    {
      id: 'ds-heaps',
      topic: 'Heaps',
      title: 'Heaps / Priority Queues & Top-K',
      q: 'How does a binary heap work, and how do you solve Top-K problems?',
      a: 'A binary heap is a complete binary tree stored in an array where each parent is ≤ (min-heap) or ≥ (max-heap) its children. Peek is O(1); insert and extract are O(log n); build-heap from an array is O(n). Java PriorityQueue is a min-heap by default. For "top K largest", keep a min-heap of size K — push and pop when size > K; the heap holds the K largest seen. O(n log k) time, O(k) space.',
      points: [
        '<strong>Min-heap</strong>: parent ≤ children (root is min). Max-heap: opposite',
        '<strong>Peek O(1)</strong>, insert/extract <strong>O(log n)</strong>, build-heap <strong>O(n)</strong>',
        'Stored in an array: children of i are 2i+1, 2i+2; parent is (i-1)/2',
        'Java <code>PriorityQueue</code> = min-heap; max-heap via <code>Collections.reverseOrder()</code>',
        '<strong>Top K largest</strong> → min-heap of size K; <strong>Top K smallest</strong> → max-heap of size K',
        'Also: merge K sorted lists, find median in a stream (two heaps)'
      ],
      code: `// K-th largest element — min-heap of size K, O(n log k)
int findKthLargest(int[] nums, int k) {
    PriorityQueue<Integer> minHeap = new PriorityQueue<>();
    for (int n : nums) {
        minHeap.offer(n);
        if (minHeap.size() > k) minHeap.poll();   // drop the smallest of the K+1
    }
    return minHeap.peek();                         // k-th largest
}

// Top K frequent elements — heap keyed by frequency
int[] topKFrequent(int[] nums, int k) {
    Map<Integer, Integer> freq = new HashMap<>();
    for (int n : nums) freq.merge(n, 1, Integer::sum);
    PriorityQueue<Integer> pq = new PriorityQueue<>(Comparator.comparingInt(freq::get));
    for (int key : freq.keySet()) {
        pq.offer(key);
        if (pq.size() > k) pq.poll();
    }
    return pq.stream().mapToInt(i -> i).toArray();
}

// Median of a data stream — two heaps
class MedianFinder {
    PriorityQueue<Integer> left = new PriorityQueue<>(Collections.reverseOrder()); // max-heap (smaller half)
    PriorityQueue<Integer> right = new PriorityQueue<>();                          // min-heap (larger half)
    void add(int n) {
        left.offer(n);
        right.offer(left.poll());        // balance
        if (right.size() > left.size()) left.offer(right.poll());
    }
    double median() {
        return left.size() > right.size() ? left.peek() : (left.peek() + right.peek()) / 2.0;
    }
}`,
      complexity: 'Top-K: O(n log k) time, O(k) space — better than full sort O(n log n) when k << n. Median stream: O(log n) per add.',
      tip: 'When a problem says "K-th largest/smallest", "top K", or "running median", reach for a heap.',
      followup: 'Merge K sorted lists, sliding window maximum (deque is better than heap here), and heapify vs offer loop.'
    },
    {
      id: 'ds-graphs',
      topic: 'Graphs',
      title: 'Graphs: Representation & Traversal',
      q: 'How do you represent a graph, and when do you use BFS vs DFS?',
      a: 'A graph is nodes (vertices) + edges. Represent as an adjacency list (Map<Node, List<Node>> — best for sparse graphs) or adjacency matrix (2D array — O(1) edge check but O(V²) space). BFS (queue) explores level-by-level → finds the shortest path in an UNWEIGHTED graph. DFS (stack/recursion) goes deep → connectivity, cycle detection, topological sort. Always track visited to avoid infinite loops.',
      points: [
        '<strong>Adjacency list</strong>: O(V+E) space — best for sparse graphs (most real graphs)',
        '<strong>Adjacency matrix</strong>: O(V²) space, O(1) edge check — dense graphs only',
        '<strong>BFS</strong> (queue): shortest path in unweighted graphs, level order',
        '<strong>DFS</strong> (recursion/stack): connectivity, cycles, topological sort, flood fill',
        'Always track <strong>visited</strong> to handle cycles',
        '<strong>Directed vs undirected</strong> affects cycle detection and connected components'
      ],
      code: `// Adjacency list representation
Map<Integer, List<Integer>> graph = new HashMap<>();
void addEdge(int u, int v) { graph.computeIfAbsent(u, k -> new ArrayList<>()).add(v); }

// BFS — shortest path in an unweighted graph, O(V + E)
int bfs(Map<Integer, List<Integer>> g, int start, int target) {
    Deque<Integer> q = new ArrayDeque<>(List.of(start));
    Set<Integer> seen = new HashSet<>(Set.of(start));
    int dist = 0;
    while (!q.isEmpty()) {
        for (int sz = q.size(); sz > 0; sz--) {
            int u = q.poll();
            if (u == target) return dist;
            for (int v : g.getOrDefault(u, List.of())) if (seen.add(v)) q.add(v);
        }
        dist++;
    }
    return -1;
}

// DFS (recursive) — connectivity, cycle detection
void dfs(Map<Integer, List<Integer>> g, int u, Set<Integer> seen) {
    if (!seen.add(u)) return;
    for (int v : g.getOrDefault(u, List.of())) dfs(g, v, seen);
}

// Number of islands (grid flood fill) — classic DFS/BFS on a matrix
int numIslands(char[][] grid) {
    int count = 0;
    for (int r = 0; r < grid.length; r++)
        for (int c = 0; c < grid[0].length; c++)
            if (grid[r][c] == '1') { dfs(grid, r, c); count++; }
    return count;
}
void dfs(char[][] g, int r, int c) {
    if (r < 0 || c < 0 || r >= g.length || c >= g[0].length || g[r][c] != '1') return;
    g[r][c] = '0';                                  // mark visited (sink the island)
    dfs(g, r+1, c); dfs(g, r-1, c); dfs(g, r, c+1); dfs(g, r, c-1);
}`,
      complexity: 'Both BFS and DFS: O(V + E) time, O(V) space. Matrix flood-fill: O(rows × cols).',
      tip: 'Shortest path in unweighted → BFS. Weighted → Dijkstra. "Is there a path / is it connected" → DFS.',
      followup: 'Dijkstra (weighted shortest path), A* (heuristic), topological sort (DAG), connected components.'
    },
    {
      id: 'ds-trie',
      topic: 'Tries',
      title: 'Tries (Prefix Trees)',
      q: 'What is a trie, and what problems does it solve?',
      a: 'A trie is a tree where each path from the root spells a string. Shared prefixes share nodes. Operations (insert, search, startsWith) are O(L) where L is the word length — independent of how many words are stored. Perfect for: autocomplete, spell-check, IP routing, dictionary word search, and "word break"/"word search II" problems. The classic trade-off vs a HashSet: a trie finds PREFIXES efficiently, which a hash set cannot.',
      points: [
        'Shared prefixes share nodes → efficient prefix operations',
        '<strong>Insert/search/startsWith</strong>: O(L) where L = word length',
        'Use for: autocomplete, spell-check, dictionary, prefix matching',
        'Solves "word break", "word search II", "longest common prefix" cleanly',
        'Memory cost: each node has a children map (26 for lowercase letters)',
        'A <strong>HashSet can\'t do prefix queries</strong> — that\'s the trie\'s superpower'
      ],
      code: `class Trie {
    private final Node root = new Node();

    static class Node {
        Map<Character, Node> children = new HashMap<>();
        boolean isWord;
    }

    void insert(String word) {
        Node n = root;
        for (char c : word.toCharArray()) n = n.children.computeIfAbsent(c, k -> new Node());
        n.isWord = true;
    }

    boolean search(String word) { return nodeFor(word) != null && nodeFor(word).isWord; }

    boolean startsWith(String prefix) { return nodeFor(prefix) != null; }

    private Node nodeFor(String s) {
        Node n = root;
        for (char c : s.toCharArray()) { n = n.children.get(c); if (n == null) return null; }
        return n;
    }
}
// Insert "cat", "car", "card":
//   root → c → a → t(isWord)
//                → r(isWord) → d(isWord)
// "startsWith("ca")" → true; "search("car")" → true; "search("ca")" → false.`,
      complexity: 'Insert/search/startsWith: O(L) time. Space: O(N × L) worst case (no shared prefixes), much less with shared prefixes.',
      tip: 'See "prefix", "autocomplete", "dictionary of words", or "word break"? That\'s a trie. A HashSet can\'t match prefixes.',
      followup: 'Compressed trie (radix tree), ternary search trie, and using tries with DFS for "Word Search II".'
    },
    {
      id: 'ds-union-find',
      topic: 'Disjoint Set',
      title: 'Union-Find (Disjoint Set Union)',
      q: 'What is Union-Find, and what problems does it solve?',
      a: 'Union-Find tracks elements partitioned into disjoint sets, supporting two operations: find (which set is X in?) and union (merge two sets). With path compression (flatten the tree on find) and union by rank (attach smaller tree under larger), both ops are effectively O(α(n)) ≈ O(1) — near-constant. Perfect for: connected components, Kruskal\'s MST, detecting cycles in an undirected graph, and "accounts merge"-type problems.',
      points: [
        '<strong>find(x)</strong>: the root/representative of x\'s set',
        '<strong>union(x, y)</strong>: merge x\'s and y\'s sets',
        '<strong>Path compression</strong>: on find, point each node straight to the root → flattens',
        '<strong>Union by rank/size</strong>: attach the smaller tree under the larger → balanced',
        'Combined: O(α(n)) ≈ <strong>O(1)</strong> amortized per op',
        'Use for: connected components, cycle detection, Kruskal\'s MST, "redundant connection"'
      ],
      code: `class UnionFind {
    private int[] parent, rank;
    UnionFind(int n) {
        parent = new int[n]; rank = new int[n];
        for (int i = 0; i < n; i++) parent[i] = i;   // each is its own set
    }
    // find with PATH COMPRESSION
    int find(int x) {
        if (parent[x] != x) parent[x] = find(parent[x]);   // flatten
        return parent[x];
    }
    // union by RANK
    boolean union(int x, int y) {
        int rx = find(x), ry = find(y);
        if (rx == ry) return false;            // already same set (cycle!)
        if (rank[rx] < rank[ry]) { int t = rx; rx = ry; ry = t; }
        parent[ry] = rx;                       // attach smaller under larger
        if (rank[rx] == rank[ry]) rank[rx]++;
        return true;
    }
}

// Detect a cycle in an undirected graph: if union(u,v) returns false, the edge makes a cycle.
// Number of connected components: count nodes where find(i) == i.`,
      complexity: 'find/union: O(α(n)) amortized ≈ O(1). Building from N edges: O(N α(n)). Near-constant for any practical n.',
      tip: 'See "connected components", "redundant connection", or "merge accounts by shared email"? Union-Find is the tool.',
      followup: 'Kruskal\'s minimum spanning tree, dynamic connectivity, and why union by rank + path compression together give O(α).'
    },
    {
      id: 'ds-queue-deque',
      topic: 'Stacks & Queues',
      title: 'Deque, Circular Queue & Implementations',
      q: 'What is a deque, and how do you implement a queue with stacks?',
      q: 'What is a deque and how do you implement a queue using stacks?',
      a: 'A deque (double-ended queue) supports add/remove at BOTH ends in O(1) — use ArrayDeque in Java (not LinkedList). A circular queue uses a fixed array with modular index arithmetic (i = (i+1) % capacity) to reuse freed slots without shifting. Classic interview: implement a FIFO queue using two stacks — an "input" stack for push and an "output" stack for pop; when output is empty, move all from input. Amortized O(1) per op.',
      points: [
        '<strong>Deque</strong>: add/remove at both ends in O(1) — use ArrayDeque',
        '<strong>Circular queue</strong>: fixed array + <code>(i+1) % capacity</code> index math',
        '<strong>Queue via 2 stacks</strong>: input + output; move when output empty → amortized O(1)',
        '<strong>Stack via 2 queues</strong>: push costly or pop costly — know one approach',
        'Java: prefer ArrayDeque over Stack (synchronized, slow) and LinkedList (node overhead)',
      ],
      code: `// Queue using two stacks — amortized O(1) per op
class MyQueue {
    Deque<Integer> in = new ArrayDeque<>(), out = new ArrayDeque<>();
    void push(int x) { in.push(x); }
    int pop() { shift(); return out.pop(); }
    int peek() { shift(); return out.peek(); }
    boolean empty() { return in.isEmpty() && out.isEmpty(); }
    private void shift() {
        if (out.isEmpty()) while (!in.isEmpty()) out.push(in.pop());  // reverse once
    }
}

// Circular queue with a fixed array
class CircularQueue {
    int[] a; int front = 0, rear = -1, size = 0, cap;
    CircularQueue(int k) { a = new int[k]; cap = k; }
    boolean enQueue(int v) {
        if (size == cap) return false;
        rear = (rear + 1) % cap;
        a[rear] = v; size++;
        return true;
    }
    boolean deQueue() {
        if (size == 0) return false;
        front = (front + 1) % cap; size--;
        return true;
    }
    int front() { return size == 0 ? -1 : a[front]; }
}`,
      complexity: 'ArrayDeque ops: O(1). 2-stack queue: amortized O(1) (each element moved at most once). Circular queue: O(1) all ops.',
      tip: 'Never use java.util.Stack (it\'s synchronized and slow) or LinkedList for a deque — ArrayDeque wins on both.',
      followup: 'Implement a stack with queues, design a bounded buffer (BlockingQueue), and the sliding-window maximum with a deque.'
    },
    {
      id: 'ds-segment-tree',
      topic: 'Arrays',
      title: 'Segment Trees & Binary Indexed Trees (Fenwick)',
      q: 'What is a segment tree, and when do you need range queries with updates?',
      a: 'A segment tree supports range queries (sum, min, max) AND point updates both in O(log n). Build it once in O(n); each internal node stores the aggregate of a segment. A Fenwick tree (BIT) is a lighter-weight alternative for prefix sums with updates — same O(log n) but lower constant factor and less memory. Use either when you have many interleaved range queries and point updates (naive is O(n) per query or update).',
      points: [
        '<strong>Segment tree</strong>: range query + point update both O(log n)',
        'Each node stores the aggregate (sum/min/max) of a segment of the array',
        '<strong>Fenwick tree (BIT)</strong>: lighter, for prefix sums + updates — O(log n)',
        'Build: O(n). Query/update: O(log n). Space: O(2n).',
        'Use when naive O(n) per query/update is too slow (many interleaved ops)',
        'Range-update + range-query needs a lazy-propagation segment tree'
      ],
      code: `// Segment tree for range-sum + point update, O(log n) each
class SegTree {
    int n; long[] tree;
    SegTree(int[] a) {
        n = a.length;
        tree = new long[2 * n];                       // iterative segment tree
        for (int i = 0; i < n; i++) tree[n + i] = a[i];
        for (int i = n - 1; i > 0; i--) tree[i] = tree[2*i] + tree[2*i+1];
    }
    void update(int i, int val) {                     // point update
        for (tree[i += n] = val; i > 1; i >>= 1) tree[i>>1] = tree[i] + tree[i^1];
    }
    long query(int l, int r) {                        // sum on [l, r)
        long res = 0;
        for (l += n, r += n; l < r; l >>= 1, r >>= 1) {
            if ((l & 1) == 1) res += tree[l++];
            if ((r & 1) == 1) res += tree[--r];
        }
        return res;
    }
}

// Fenwick tree (BIT) for prefix sums + point update — lighter than segment tree
class Fenwick {
    int n; int[] bit;
    Fenwick(int n) { this.n = n; bit = new int[n + 1]; }
    void update(int i, int delta) { for (; i <= n; i += i & -i) bit[i] += delta; }
    int prefix(int i) { int s = 0; for (; i > 0; i -= i & -i) s += bit[i]; return s; }
    int range(int l, int r) { return prefix(r) - prefix(l - 1); }
}`,
      complexity: 'Segment tree / Fenwick: build O(n), query O(log n), update O(log n). Fenwick has the smaller constant and footprint.',
      tip: 'If you only need PREFIX sums with point updates, Fenwick is simpler and faster than a segment tree. Use segment trees for min/max or range-updates.',
      followup: 'Lazy propagation (range updates), 2D segment trees, and the merge-sort-based inversion count.'
    }
  ]
};
