/* ============================================================
   Algorithms — complexity, searching, sorting, DP, greedy,
   patterns, backtracking, divide & conquer, graph algorithms
   (split from the original DSA track; algorithms-focused)
   ============================================================ */
window.ALGO_DATA = {
  track: 'algo',
  label: 'Algorithms',
  topics: ['Complexity', 'Searching', 'Sorting', 'Dynamic Programming', 'Greedy', 'Patterns', 'Backtracking', 'Divide & Conquer', 'Graph Algorithms'],
  concepts: [
    {
      id: 'algo-big-o',
      topic: 'Complexity',
      title: 'Big-O Notation & Complexity Analysis',
      q: 'What is Big-O notation and how do you analyze algorithm complexity?',
      a: 'Big-O describes the upper bound of an algorithm\'s growth rate as input size n → ∞, ignoring constants and lower-order terms. It answers: "how does runtime/memory scale?" Focus on the dominant term. Always state BOTH time and space complexity. Interviews usually ask for worst case.',
      points: [
        '<strong>Time complexity</strong>: operations vs input size',
        '<strong>Space complexity</strong>: extra memory vs input size',
        'Drop constants: O(2n) → O(n); drop lower terms: O(n² + n) → O(n²)',
        'Best / Average / Worst — interviews usually ask worst case',
        'Logarithmic (O(log n)) appears when you halve the problem each step (binary search)',
        'Master Theorem for recurrences: T(n) = a·T(n/b) + f(n)'
      ],
      code: `// Growth rates (fastest → slowest)
O(1)       // hash put/get, array index
O(log n)   // binary search, balanced BST ops
O(n)       // single loop, linear scan
O(n log n) // merge/heap sort, good sorts
O(n²)      // nested loops, bubble/insertion/selection sort
O(n³)      // naive matrix multiply
O(2^n)     // recursive Fibonacci, subsets
O(n!)      // permutations

// Analyze by counting nested loops / recursive calls
int sumPairs(int[] a) {           // O(n^2)
    int s = 0;
    for (int i = 0; i < a.length; i++)          // n
        for (int j = i+1; j < a.length; j++)    // ~n/2
            s += a[i] + a[j];
    return s;
}

// Logarithmic — halves each step
int count = 0;
for (int i = n; i > 0; i /= 2) count++;   // O(log n)

// Space: this recursion uses O(n) stack
int fib(int n) { return n <= 1 ? n : fib(n-1) + fib(n-2); }  // O(2^n) time, O(n) space`,
      complexity: 'Memorize the order: <strong>O(1) &lt; O(log n) &lt; O(n) &lt; O(n log n) &lt; O(n²) &lt; O(2ⁿ) &lt; O(n!)</strong>',
      tip: 'Always state complexity OUT LOUD after solving. Interviewers expect both time AND space. Count nested loops for time, recursion depth + structures for space.',
      followup: 'Amortized analysis (ArrayList append), Master Theorem for recurrences, and average vs worst case.'
    },
    {
      id: 'algo-binary-search',
      topic: 'Searching',
      title: 'Binary Search & Answer-on-the-Monotonic-Function',
      q: 'Implement binary search and its "search the answer" variant.',
      a: 'Binary search finds a target in a SORTED array in O(log n) by halving the search space. Use l + (r-l)/2 to avoid overflow. Beyond literal search, the powerful variant: "binary search the answer" — when the answer space is monotonic (if X works, X+1 works, or vice versa), binary search the smallest/largest valid answer. Examples: Koko eating bananas, ship packages, split-array largest sum.',
      points: [
        'Requires <strong>sorted</strong> input',
        'Use <code>l + (r - l) / 2</code> — never <code>(l + r) / 2</code> (overflow!)',
        '<strong>Lower bound</strong>: first index where arr[i] ≥ target',
        '<strong>Upper bound</strong>: first index where arr[i] > target',
        '<strong>Search the answer</strong>: if a condition is monotonic in the answer, binary search it',
        'Works on rotated sorted arrays (one half is always sorted)'
      ],
      code: `// Classic binary search — O(log n)
int binarySearch(int[] a, int target) {
    int l = 0, r = a.length - 1;
    while (l <= r) {
        int mid = l + (r - l) / 2;
        if (a[mid] == target) return mid;
        else if (a[mid] < target) l = mid + 1;
        else r = mid - 1;
    }
    return -1;
}

// Lower bound: first index with a[i] >= target (template: r = exclusive upper)
int lowerBound(int[] a, int target) {
    int l = 0, r = a.length;
    while (l < r) {
        int mid = l + (r - l) / 2;
        if (a[mid] < target) l = mid + 1; else r = mid;
    }
    return l;
}

// "Search the answer" — e.g. Koko eating bananas: min speed k to finish in H hours.
// canFinish(k) is MONOTONIC: if k works, k+1 also works → binary search the smallest k.
int minSpeed(int[] piles, int h) {
    int lo = 1, hi = 1_000_000_000;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (canFinish(piles, mid, h)) hi = mid; else lo = mid + 1;  // find smallest valid
    }
    return lo;
}`,
      complexity: 'Time O(log n), Space O(1). "Search the answer": O(log(range) × cost of the check).',
      tip: 'If you can phrase the problem as "find the smallest X such that condition(X) holds" and condition is monotonic → binary search X.',
      followup: 'Search in rotated sorted array, find peak element, median of two sorted arrays, and the "binary search on answer" template.'
    },
    {
      id: 'algo-sorting',
      topic: 'Sorting',
      title: 'Sorting Algorithms: Comparison, Trade-offs & Stability',
      q: 'Compare sorting algorithms and explain their complexities and stability.',
      a: 'Comparison sorts bottom out at O(n log n). Merge sort: stable, guaranteed O(n log n), needs O(n) space. Quick sort: in-place O(n log n) avg, O(n²) worst on sorted input (randomize pivot), not stable. Heap sort: in-place O(n log n), not stable. Insertion sort: O(n²) but O(n) best and great for small/nearly-sorted arrays. Java Arrays.sort uses dual-pivot quicksort (primitives) and TimSort (objects, stable). Stability matters when sorting by multiple keys.',
      points: [
        '<strong>Merge sort</strong>: stable, guaranteed O(n log n), O(n) space',
        '<strong>Quick sort</strong>: in-place, avg O(n log n), worst O(n²) — randomize pivot!',
        '<strong>Heap sort</strong>: in-place O(n log n), not stable',
        '<strong>Insertion sort</strong>: O(n²) but O(n) best — small/nearly-sorted arrays',
        '<strong>Counting/radix sort</strong>: O(n+k) non-comparison — integers in a known range',
        '<strong>Stability</strong>: equal keys keep their original order — matters for multi-key sorts'
      ],
      code: `// Merge sort — stable, O(n log n)
void mergeSort(int[] a, int l, int r) {
    if (l >= r) return;
    int m = (l + r) / 2;
    mergeSort(a, l, m); mergeSort(a, m + 1, r);
    merge(a, l, m, r);
}
void merge(int[] a, int l, int m, int r) {
    int[] L = Arrays.copyOfRange(a, l, m+1), R = Arrays.copyOfRange(a, m+1, r+1);
    for (int i = 0, j = 0, k = l; k <= r; k++)
        a[k] = (j >= R.length || (i < L.length && L[i] <= R[j])) ? L[i++] : R[j++];
}

// Quick sort (Lomuto partition) — avg O(n log n)
void quickSort(int[] a, int lo, int hi) {
    if (lo >= hi) return;
    int p = partition(a, lo, hi);
    quickSort(a, lo, p - 1); quickSort(a, p + 1, hi);
}
int partition(int[] a, int lo, int hi) {
    int pivot = a[hi], i = lo;
    for (int j = lo; j < hi; j++)
        if (a[j] < pivot) { swap(a, i, j); i++; }
    swap(a, i, hi); return i;
}

// Counting sort — O(n + k), great for small-range integers
void countingSort(int[] a, int maxVal) {
    int[] count = new int[maxVal + 1];
    for (int x : a) count[x]++;
    for (int i = 0, k = 0; i <= maxVal; i++) while (count[i]-- > 0) a[k++] = i;
}`,
      complexity: 'Merge/Quick/Heap: O(n log n) avg. Bubble/Insertion/Selection: O(n²). Counting/Radix: O(n+k) — beats the comparison bound for bounded integers.',
      tip: 'In real Java code, call Arrays.sort()/Collections.sort() — but know how each works and its stability. Quick sort worst-case is a favorite interview trap.',
      followup: 'Why randomized quicksort avoids O(n²), TimSort (exploits runs), and external sorting for huge files.'
    },
    {
      id: 'algo-dp',
      topic: 'Dynamic Programming',
      title: 'Dynamic Programming: State, Recurrence & Two Styles',
      q: 'How do you approach dynamic programming problems?',
      a: 'DP combines solutions to overlapping subproblems, caching to avoid recomputation. Two styles: top-down (memoization — recursion + cache, easy to write) and bottom-up (tabulation — iterative, often O(1) extra space). The 4-step method: (1) define the STATE clearly (what do dp[i] / dp[i][j] mean?), (2) find the RECURRENCE (how does dp[i] relate to earlier values?), (3) set BASE CASES, (4) choose the ORDER (so dependencies are computed first). Recognize DP by "max/min", "number of ways", "is it possible", overlapping subproblems.',
      points: [
        'Two properties: <strong>optimal substructure</strong> + <strong>overlapping subproblems</strong>',
        '<strong>Top-down</strong>: recursion + memo (HashMap or array) — intuitive',
        '<strong>Bottom-up</strong>: fill a table iteratively — often saves stack + space',
        'Steps: <strong>state → recurrence → base cases → order</strong>',
        'Space optimization: if dp[i] only needs dp[i-1] and dp[i-2], use O(1) variables',
        'Recognize DP: "max/min", "number of ways", "is it possible", overlapping subproblems'
      ],
      code: `// Fibonacci: naive O(2^n) → DP makes it O(n)
// Top-down memoization
int fib(int n) { return fib(n, new Integer[n + 1]); }
int fib(int n, Integer[] memo) {
    if (n <= 1) return n;
    if (memo[n] != null) return memo[n];
    return memo[n] = fib(n - 1, memo) + fib(n - 2, memo);
}

// Bottom-up, O(1) space
int fib(int n) {
    if (n <= 1) return n;
    int prev2 = 0, prev1 = 1;
    for (int i = 2; i <= n; i++) { int cur = prev1 + prev2; prev2 = prev1; prev1 = cur; }
    return prev1;
}

// Coin change (min coins to make amount) — classic DP
// state: dp[a] = min coins to make amount a
// recurrence: dp[a] = min(dp[a - coin] + 1) for each coin
int coinChange(int[] coins, int amount) {
    int[] dp = new int[amount + 1];
    Arrays.fill(dp, amount + 1);   // "infinity"
    dp[0] = 0;
    for (int a = 1; a <= amount; a++)
        for (int c : coins)
            if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);
    return dp[amount] > amount ? -1 : dp[amount];
}`,
      complexity: 'DP turns exponential recursion into polynomial: O(states × transitions). Coin change: O(amount × coins).',
      tip: 'Always define the state and recurrence OUT LOUD before coding. "dp[i] means X, and dp[i] = dp[i-1] + ...".',
      followup: 'Classic set: Climbing Stairs, House Robber, Longest Common Subsequence, 0/1 Knapsack, Longest Increasing Subsequence (O(n log n) binary search variant).'
    },
    {
      id: 'algo-dp-2d',
      topic: 'Dynamic Programming',
      title: '2D DP: LCS, Edit Distance, Knapsack',
      q: 'How do you solve 2D dynamic programming problems like LCS or edit distance?',
      a: '2D DP uses dp[i][j] where i and j index two sequences (or two capacities). The state represents the answer to a subproblem involving the first i of one input and the first j of another. Classic examples: Longest Common Subsequence (LCS), Edit Distance (Levenshtein), 0/1 Knapsack (items vs capacity). The recurrence compares the current elements and recurses. Build the table bottom-up; optimize space to O(min(m,n)) if dp[i] only needs dp[i-1].',
      points: [
        '<strong>dp[i][j]</strong> = answer for first i of A and first j of B',
        '<strong>LCS</strong>: if A[i]==B[j], dp[i][j] = dp[i-1][j-1]+1; else max(dp[i-1][j], dp[i][j-1])',
        '<strong>Edit distance</strong>: min of insert/delete/replace',
        '<strong>0/1 Knapsack</strong>: dp[i][w] = max(skip item, take item if it fits)',
        'Space optimization: if dp[i] only needs dp[i-1], use two 1D arrays → O(min(m,n))',
        'Reconstruct the answer by backtracking through the dp table'
      ],
      code: `// Longest Common Subsequence — O(m*n)
int longestCommonSubseq(String a, String b) {
    int m = a.length(), n = b.length();
    int[][] dp = new int[m + 1][n + 1];
    for (int i = 1; i <= m; i++)
        for (int j = 1; j <= n; j++)
            dp[i][j] = (a.charAt(i-1) == b.charAt(j-1))
                ? dp[i-1][j-1] + 1
                : Math.max(dp[i-1][j], dp[i][j-1]);
    return dp[m][n];
}

// Edit distance (Levenshtein) — insert/delete/replace
int editDistance(String a, String b) {
    int m = a.length(), n = b.length();
    int[][] dp = new int[m + 1][n + 1];
    for (int i = 0; i <= m; i++) dp[i][0] = i;          // delete all
    for (int j = 0; j <= n; j++) dp[0][j] = j;          // insert all
    for (int i = 1; i <= m; i++)
        for (int j = 1; j <= n; j++)
            dp[i][j] = (a.charAt(i-1) == b.charAt(j-1))
                ? dp[i-1][j-1]
                : 1 + Math.min(dp[i-1][j-1], Math.min(dp[i-1][j], dp[i][j-1]));  // replace/del/ins
    return dp[m][n];
}`,
      complexity: 'O(m × n) time and space. Space-optimizable to O(min(m,n)) when only the previous row is needed.',
      tip: 'For 2D string DP, draw the table and fill the first row/column (base cases) first — then the recurrence is clearer.',
      followup: 'Space optimization to 1D, reconstructing the actual subsequence/edits, and the 0/1 vs unbounded knapsack distinction.'
    },
    {
      id: 'algo-greedy',
      topic: 'Greedy',
      title: 'Greedy Algorithms & When They Work',
      q: 'What is the greedy approach, and how do you know if it\'s correct?',
      a: 'Greedy makes the locally-optimal choice at each step, hoping to reach a global optimum. It\'s fast (often O(n log n) for a sort + O(n) scan) but only correct when the problem has the "greedy-choice property" (a local optimum is part of a global one) and optimal substructure. Classic correct greedy: activity selection (earliest finish time), Huffman coding, Dijkstra, Kruskal/Prim MST. Beware: greedy fails on coin change with arbitrary denominations and 0/1 knapsack — prove correctness or it\'s a trap.',
      points: [
        'Make the locally-best choice at each step — fast, O(n log n) usually',
        '<strong>Correct when</strong>: greedy-choice property + optimal substructure',
        '<strong>Activity selection</strong>: pick earliest-finish-time first',
        '<strong>Huffman coding</strong>: merge two least-frequent first',
        '<strong>Dijkstra / Kruskal / Prim</strong>: greedy graph algorithms',
        '<strong>WARNING</strong>: greedy FAILS on 0/1 knapsack and arbitrary coin change — prove it!',
      ],
      code: `// Activity selection — pick max non-overlapping intervals (greedy: earliest finish)
int maxActivities(int[][] intervals) {
    Arrays.sort(intervals, Comparator.comparingInt(a -> a[1]));  // by finish time
    int count = 0, lastFinish = 0;
    for (int[] iv : intervals) {
        if (iv[0] >= lastFinish) { count++; lastFinish = iv[1]; }  // doesn't overlap → take it
    }
    return count;
}

// Jump game — greedy: track the farthest reachable
boolean canJump(int[] nums) {
    int farthest = 0;
    for (int i = 0; i < nums.length; i++) {
        if (i > farthest) return false;           // can't reach index i
        farthest = Math.max(farthest, i + nums[i]);
    }
    return true;
}

// Gas station — greedy: if total gas >= total cost, a start exists
int canCompleteCircuit(int[] gas, int[] cost) {
    int total = 0, tank = 0, start = 0;
    for (int i = 0; i < gas.length; i++) {
        int net = gas[i] - cost[i];
        total += net; tank += net;
        if (tank < 0) { start = i + 1; tank = 0; }   // reset: can't start before here
    }
    return total >= 0 ? start : -1;
}`,
      complexity: 'Greedy: typically O(n log n) for a sort + O(n) scan. Much faster than DP when correct.',
      tip: 'If unsure whether greedy is correct, try a DP first. Greedy is an optimization — only use it once you can justify correctness.',
      followup: 'Why greedy fails on 0/1 knapsack but works on fractional knapsack; exchange arguments for proving greedy correctness.'
    },
    {
      id: 'algo-two-pointer',
      topic: 'Patterns',
      title: 'Patterns: Two Pointers & Sliding Window',
      q: 'When and how do you use two pointers and sliding window?',
      a: 'Two pointers: iterate from different positions to reduce O(n²) to O(n). Variants: opposite ends (sorted two-sum, palindrome), fast & slow (cycle/middle), read/write (dedupe). Sliding window: maintain a window over the data, adding the new element and removing the old — converts O(n·k) brute force into O(n). Fixed window (size k) or variable window (expand/shrink on a condition). Signal words: "contiguous", "subarray", "substring", "window of size k".',
      points: [
        '<strong>Two pointers — opposite ends</strong>: sorted pair sum, palindrome (O(n), O(1))',
        '<strong>Two pointers — fast & slow</strong>: cycle detection, middle, nth-from-end',
        '<strong>Fixed sliding window</strong>: max sum of size k — add new, drop old',
        '<strong>Variable window</strong>: longest/shortest with condition (expand/shrink)',
        'Both convert O(n²) brute force into O(n)',
        'Signal: "contiguous", "subarray", "substring", "window of size k"'
      ],
      code: `// Two Sum on a SORTED array — opposite pointers, O(n), O(1)
int[] twoSumSorted(int[] nums, int target) {
    int l = 0, r = nums.length - 1;
    while (l < r) {
        int sum = nums[l] + nums[r];
        if (sum == target) return new int[]{l, r};
        else if (sum < target) l++; else r--;
    }
    return new int[]{-1, -1};
}

// Fixed sliding window — max sum of subarray of size k, O(n)
int maxSumK(int[] nums, int k) {
    int sum = 0;
    for (int i = 0; i < k; i++) sum += nums[i];     // first window
    int max = sum;
    for (int i = k; i < nums.length; i++) {
        sum += nums[i] - nums[i - k];               // slide: add new, drop old
        max = Math.max(max, sum);
    }
    return max;
}

// Variable window — longest substring without repeating chars
int longestUniqueSubstr(String s) {
    Map<Character, Integer> last = new HashMap<>();
    int left = 0, max = 0;
    for (int right = 0; right < s.length(); right++) {
        char c = s.charAt(right);
        if (last.containsKey(c)) left = Math.max(left, last.get(c) + 1);  // shrink past repeat
        last.put(c, right);
        max = Math.max(max, right - left + 1);
    }
    return max;
}`,
      complexity: 'Both: O(n) time. Sliding window: O(k) space for the map/set. Beats brute force O(n·k).',
      tip: 'Sorted input + pair sum → two pointers (saves the HashMap\'s O(n) space). "Contiguous/window of size k" → sliding window.',
      followup: '3Sum (sort + two-pointer per anchor), minimum window substring, longest substring with at most K distinct characters.'
    },
    {
      id: 'algo-backtracking',
      topic: 'Backtracking',
      title: 'Backtracking: Permutations, Subsets & Constraint Satisfaction',
      q: 'How does backtracking work, and what problems does it solve?',
      a: 'Backtracking is DFS over a decision tree: make a choice, recurse, then UNDO the choice. It generates all possibilities and prunes invalid branches. Template: choose → explore → un-choose. Use for: permutations, combinations, subsets, N-Queens, Sudoku, word search, generate parentheses. Time is usually exponential (n! for permutations, 2ⁿ for subsets) — acceptable when asked for ALL solutions. Always pass a NEW copy to results (mutating the same reference corrupts everything).',
      points: [
        '<strong>Template</strong>: choose → explore → un-choose',
        '<strong>Prune</strong> invalid branches early to cut the search space',
        'Exponential time (n!, 2ⁿ) — acceptable for "all solutions" problems',
        'Snapshot the current state when adding to results (deep copy)',
        'Sort input to handle duplicates with a skip condition',
        'Use for: permutations, combinations, subsets, N-Queens, Sudoku, word search'
      ],
      code: `// Subsets (the power set) — O(n * 2^n)
List<List<Integer>> subsets(int[] nums) {
    List<List<Integer>> res = new ArrayList<>();
    backtrack(nums, 0, new ArrayList<>(), res);
    return res;
}
void backtrack(int[] nums, int start, List<Integer> cur, List<List<Integer>> res) {
    res.add(new ArrayList<>(cur));                    // snapshot (deep copy!)
    for (int i = start; i < nums.length; i++) {
        cur.add(nums[i]);                             // choose
        backtrack(nums, i + 1, cur, res);             // explore
        cur.remove(cur.size() - 1);                   // un-choose
    }
}

// Permutations — O(n! * n)
List<List<Integer>> permute(int[] nums) {
    List<List<Integer>> res = new ArrayList<>();
    perm(nums, new boolean[nums.length], new ArrayList<>(), res);
    return res;
}
void perm(int[] nums, boolean[] used, List<Integer> cur, List<List<Integer>> res) {
    if (cur.size() == nums.length) { res.add(new ArrayList<>(cur)); return; }
    for (int i = 0; i < nums.length; i++) {
        if (used[i]) continue;
        used[i] = true; cur.add(nums[i]);             // choose
        perm(nums, used, cur, res);                   // explore
        cur.remove(cur.size() - 1); used[i] = false;  // un-choose
    }
}`,
      complexity: 'Permutations: O(n!). Subsets: O(2ⁿ × n). Combinations: O(C(n,k) × k). Space: O(n) recursion depth.',
      tip: 'The #1 bug: adding the SAME list reference to results. Always wrap in new ArrayList<>(cur) to snapshot.',
      followup: 'Combination Sum (with/without reuse), N-Queens, Sudoku solver, generate parentheses, word search.'
    },
    {
      id: 'algo-divide-conquer',
      topic: 'Divide & Conquer',
      title: 'Divide & Conquer & the Master Theorem',
      q: 'What is divide & conquer, and how do you analyze it?',
      a: 'Divide & conquer: split the problem into independent subproblems, solve each recursively, then combine the results. Examples: merge sort (split in half, sort each, merge), quick sort (partition, sort each side), binary search (halve and recurse on one side), closest pair of points. Analyze with the Master Theorem: T(n) = a·T(n/b) + f(n) — the number of subproblems (a), the shrink factor (1/b), and the combine cost (f) determine the complexity. The key difference from DP: subproblems are INDEPENDENT (no overlap), so no memoization needed.',
      points: [
        '<strong>Three steps</strong>: divide → conquer (recurse) → combine',
        'Subproblems are <strong>independent</strong> (unlike DP\'s overlapping subproblems)',
        'Merge/quick sort, binary search, closest pair — all divide & conquer',
        '<strong>Master Theorem</strong>: T(n) = a·T(n/b) + f(n)',
        'a = number of subproblems, b = shrink factor, f(n) = combine work',
        'Compare f(n) with n^(log_b a) to pick the case → gives the Big-O',
      ],
      code: `// Merge sort — the textbook divide & conquer
void mergeSort(int[] a, int l, int r) {
    if (l >= r) return;                  // base case (conquer)
    int m = (l + r) / 2;
    mergeSort(a, l, m);                  // divide: left half
    mergeSort(a, m + 1, r);              // divide: right half
    merge(a, l, m, r);                   // combine
}
// Recurrence: T(n) = 2·T(n/2) + O(n)  →  a=2, b=2, f(n)=n
// n^(log_2 2) = n^1 = n = f(n)  →  Case 2 → T(n) = O(n log n)

// Quick sort: T(n) = 2·T(n/2) + O(n) avg → O(n log n); worst T(n) = T(n-1) + O(n) → O(n^2)

// Binary search: T(n) = T(n/2) + O(1)  →  a=1, b=2, f(n)=1
// n^(log_2 1) = 1 = f(n) → Case 2 → T(n) = O(log n)

// Master Theorem cases (compare f(n) to n^(log_b a)):
//   Case 1: f grows polynomially slower → T(n) = Θ(n^(log_b a))
//   Case 2: f ≈ n^(log_b a)             → T(n) = Θ(n^(log_b a) · log n)
//   Case 3: f grows polynomially faster  → T(n) = Θ(f(n))`,
      complexity: 'Use the Master Theorem. Merge sort: O(n log n). Binary search: O(log n). Karatsuba multiply: O(n^1.585).',
      tip: 'Difference from DP: divide & conquer subproblems DON\'T overlap, so no caching. If subproblems overlap → it\'s DP.',
      followup: 'Karatsuba multiplication, Strassen matrix multiply, and converting a divide & conquer into DP when overlaps appear.'
    },
    {
      id: 'algo-graph-dijkstra',
      topic: 'Graph Algorithms',
      title: 'Dijkstra & Shortest Path Algorithms',
      q: 'How does Dijkstra work, and when do you use it vs BFS vs Bellman-Ford?',
      a: 'Dijkstra finds the shortest path in a WEIGHTED graph with NON-NEGATIVE weights, using a min-heap (greedy): always expand the closest unvisited node, relaxing its neighbors. O((V+E) log V) with a heap. BFS handles unweighted graphs (each edge = 1). Bellman-Ford handles NEGATIVE weights (and detects negative cycles) in O(VE). For all-pairs shortest paths, use Floyd-Warshall (O(V³)). A* adds a heuristic to Dijkstra for faster target-directed search (maps, games).',
      points: [
        '<strong>Dijkstra</strong>: weighted graph, NON-NEGATIVE weights, greedy + min-heap',
        'Time: O((V + E) log V) with a priority queue',
        '<strong>BFS</strong>: unweighted graphs (all edges equal) — simpler',
        '<strong>Bellman-Ford</strong>: handles NEGATIVE weights + detects negative cycles, O(VE)',
        '<strong>Floyd-Warshall</strong>: all-pairs shortest path, O(V³)',
        '<strong>A*</strong>: Dijkstra + heuristic → faster when you have a target',
      ],
      code: `// Dijkstra — shortest path in a weighted graph (non-negative weights)
// graph: node → list of (neighbor, weight)
Map<Integer, Integer> dijkstra(Map<Integer, List<int[]>> graph, int src) {
    Map<Integer, Integer> dist = new HashMap<>();
    dist.put(src, 0);
    PriorityQueue<int[]> pq = new PriorityQueue<>(Comparator.comparingInt(a -> a[1]));  // (node, dist)
    pq.offer(new int[]{src, 0});
    while (!pq.isEmpty()) {
        int[] cur = pq.poll();
        int u = cur[0], d = cur[1];
        if (d > dist.getOrDefault(u, Integer.MAX_VALUE)) continue;  // stale entry → skip
        for (int[] edge : graph.getOrDefault(u, List.of())) {
            int v = edge[0], w = edge[1];
            int nd = d + w;
            if (nd < dist.getOrDefault(v, Integer.MAX_VALUE)) {     // relax (found shorter)
                dist.put(v, nd);
                pq.offer(new int[]{v, nd});
            }
        }
    }
    return dist;
}
// The "skip stale entries" check is key — a node may be pushed multiple times with
// decreasing distances; only process it at its smallest known distance.`,
      complexity: 'Dijkstra: O((V+E) log V) with a binary heap. Bellman-Ford: O(VE). Floyd-Warshall: O(V³).',
      tip: 'Remember: non-negative weights → Dijkstra; negative weights → Bellman-Ford; unweighted → BFS.',
      followup: 'A* search (Dijkstra + heuristic), detecting negative cycles, and minimum spanning tree (Prim/Kruskal).'
    },
    {
      id: 'algo-topo-sort',
      topic: 'Graph Algorithms',
      title: 'Topological Sort & Cycle Detection (DAG)',
      q: 'What is topological sort, and how do you detect a cycle in a directed graph?',
      a: 'Topological sort orders the nodes of a Directed Acyclic Graph (DAG) so every edge points forward — the prerequisite order. Two methods: (1) DFS-based — post-order reversed; (2) Kahn\'s algorithm (BFS) — repeatedly remove nodes with in-degree 0. If you can\'t produce a full ordering (some nodes remain with non-zero in-degree), the graph has a CYCLE. Use cases: build systems, course schedules, task scheduling, compile order.',
      points: [
        '<strong>Topological sort</strong>: ordering where every edge points forward (DAG only)',
        '<strong>Kahn\'s algorithm</strong> (BFS): repeatedly remove in-degree-0 nodes',
        '<strong>DFS post-order</strong>: reverse the finishing order',
        'If topo sort can\'t include all nodes → the graph has a <strong>cycle</strong>',
        'Use for: build systems, course prerequisites, task scheduling',
        'A DAG must have at least one node with in-degree 0 (start point)',
      ],
      code: `// Kahn's algorithm (BFS) — also detects cycles
int[] topoSortKahn(Map<Integer, List<Integer>> graph, int n) {
    int[] indegree = new int[n];
    for (var edges : graph.values()) for (int v : edges) indegree[v]++;
    Deque<Integer> q = new ArrayDeque<>();
    for (int i = 0; i < n; i++) if (indegree[i] == 0) q.add(i);   // start: no prereqs
    int[] order = new int[n];
    int idx = 0;
    while (!q.isEmpty()) {
        int u = q.poll();
        order[idx++] = u;
        for (int v : graph.getOrDefault(u, List.of()))
            if (--indegree[v] == 0) q.add(v);                     // freed → enqueue
    }
    if (idx != n) throw new RuntimeException("Cycle detected!");  // not all included → cycle
    return order;
}

// DFS-based topo sort (post-order reversed)
void dfs(int u, Map<Integer, List<Integer>> g, boolean[] visited, boolean[] onPath,
         Deque<Integer> stack) {
    if (onPath[u]) throw new RuntimeException("Cycle");           // back edge → cycle
    if (visited[u]) return;
    visited[u] = true; onPath[u] = true;
    for (int v : g.getOrDefault(u, List.of())) dfs(v, g, visited, onPath, stack);
    onPath[u] = false;
    stack.push(u);                                                // post-order
}`,
      complexity: 'Both: O(V + E). Kahn\'s gives a cycle check "for free" (if idx != n).',
      tip: 'Topo sort is the go-to for "ordering with dependencies/prerequisites". Kahn\'s algorithm doubles as a cycle detector.',
      followup: 'Course schedule problems, detecting cycles via DFS coloring (white/gray/black), and longest path in a DAG (topo + DP).'
    },
    {
      id: 'algo-lis',
      topic: 'Dynamic Programming',
      title: 'Longest Increasing Subsequence (O(n log n))',
      q: 'How do you find the longest increasing subsequence in O(n log n)?',
      a: 'The Longest Increasing Subsequence (LIS) is the longest subsequence where each element is strictly greater than the previous. The DP solution is O(n²): dp[i] = longest ending at i. The optimized O(n log n) solution maintains a "tails" array where tails[k] = the smallest tail of all increasing subsequences of length k+1. For each number, binary-search its position in tails and replace — the final length of tails is the LIS length. Reconstruct the actual subsequence with parent pointers if needed.',
      points: [
        '<strong>DP solution</strong>: O(n²) — dp[i] = longest ending at i',
        '<strong>O(n log n) solution</strong>: maintain a "tails" array + binary search',
        '<strong>tails[k]</strong> = smallest tail of all increasing subsequences of length k+1',
        'For each num: binary search its position in tails, replace → length of tails = LIS length',
        'The tails array is NOT the actual subsequence — use parent pointers to reconstruct',
        'Strictly increasing vs non-decreasing changes the binary search (upper vs lower bound)',
      ],
      code: `// O(n log n) LIS using a "tails" array
int lengthOfLIS(int[] nums) {
    List<Integer> tails = new ArrayList<>();   // tails[k] = smallest tail of length k+1
    for (int x : nums) {
        int i = Collections.binarySearch(tails, x);
        if (i < 0) i = -(i + 1);               // insertion point (lower bound)
        if (i == tails.size()) tails.add(x);   // x extends the longest subsequence
        else tails.set(i, x);                  // x is a smaller tail for length i+1
    }
    return tails.size();                        // length of the LIS
}
// Note: 'tails' is NOT the actual LIS — it only gives the correct LENGTH.
// To reconstruct the subsequence, track predecessor indices during the DP pass.

// Classic DP (O(n^2)) for reference:
int lisDP(int[] nums) {
    int[] dp = new int[nums.length];
    Arrays.fill(dp, 1);
    int best = 1;
    for (int i = 1; i < nums.length; i++) {
        for (int j = 0; j < i; j++)
            if (nums[j] < nums[i]) dp[i] = Math.max(dp[i], dp[j] + 1);
        best = Math.max(best, dp[i]);
    }
    return best;
}`,
      complexity: 'DP: O(n²) time, O(n) space. Optimized: O(n log n) time, O(n) space. Binary search is the key optimization.',
      tip: 'LIS is the classic "DP that can be optimized with binary search". Mention both the O(n²) and O(n log n) solutions.',
      followup: 'Russian doll envelopes (2D LIS), number of longest increasing subsequences, and minimum deletions to make sorted.'
    }
  ]
};
