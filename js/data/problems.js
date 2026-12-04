/* ============================================================
   Live Coding Problems — 20 most-asked in Java interviews
   Each: statement, approach, difficulty, pattern, Java solution,
   complexity, and an edge-case/follow-up note.
   ============================================================ */
window.PROBLEMS_DATA = {
  track: 'problems',
  label: 'Coding Problems',
  difficulties: ['Easy', 'Medium', 'Hard'],
  problems: [
    {
      id: 'p-two-sum',
      title: 'Two Sum',
      difficulty: 'Easy',
      pattern: 'Hashing',
      leetcode: 1,
      statement: 'Given an array of integers and a target, return the indices of the two numbers that add up to the target. You may assume exactly one solution exists.',
      example: 'nums = [2, 7, 11, 15], target = 9  →  [0, 1]   (2 + 7 = 9)',
      approach: 'One pass with a HashMap: for each element, compute its complement (target − nums[i]). If the complement is already in the map, you found the pair; otherwise store the current value → index. O(n) time, O(n) space — beats the O(n²) brute force.',
      code: `public int[] twoSum(int[] nums, int target) {
    Map<Integer, Integer> seen = new HashMap<>();   // value -> index
    for (int i = 0; i < nums.length; i++) {
        int complement = target - nums[i];
        if (seen.containsKey(complement)) {
            return new int[] { seen.get(complement), i };
        }
        seen.put(nums[i], i);
    }
    return new int[] {};                            // no solution
}`,
      complexity: 'Time O(n) · Space O(n)',
      edge: 'Negative numbers and duplicates both work. If the array were sorted, two-pointers give O(1) space — a common follow-up.',
      tags: ['Array', 'HashMap']
    },
    {
      id: 'p-valid-parens',
      title: 'Valid Parentheses',
      difficulty: 'Easy',
      pattern: 'Stack',
      leetcode: 20,
      statement: 'Given a string containing just the characters (, ), {, }, [ and ], determine if the input string is valid: every opening bracket is closed by the same type, in the correct order.',
      example: '"()[]{}" → true     "(]" → false     "([)]" → false',
      approach: 'Walk the string with a stack. On an opening bracket, push it; on a closing bracket, the stack must be non-empty and its top must be the matching opener. At the end, the stack must be empty.',
      code: `public boolean isValid(String s) {
    Map<Character, Character> closeToOpen = Map.of(
        ')', '(', '}', '{', ']', '[');
    Deque<Character> stack = new ArrayDeque<>();
    for (char c : s.toCharArray()) {
        if (closeToOpen.containsValue(c)) {          // opening bracket
            stack.push(c);
        } else {                                      // closing bracket
            if (stack.isEmpty() || stack.pop() != closeToOpen.get(c)) {
                return false;
            }
        }
    }
    return stack.isEmpty();                           // unmatched opens?
}`,
      complexity: 'Time O(n) · Space O(n)',
      edge: 'Empty string is valid. A stack with only closers (e.g. ")") fails immediately — guard against popping from an empty stack.',
      tags: ['String', 'Stack']
    },
    {
      id: 'p-merge-sorted',
      title: 'Merge Two Sorted Arrays',
      difficulty: 'Easy',
      pattern: 'Two Pointers',
      leetcode: 21,
      statement: 'Merge two sorted integer arrays into a single sorted array (or merge in-place into nums1 which has enough trailing space). Return the merged sorted result.',
      example: '[1,2,3] + [2,5,6]  →  [1,2,2,3,5,6]',
      approach: 'Two pointers, one per array, advancing the smaller element. For in-place merge into nums1 (with trailing zeroes), fill from the back to avoid overwriting unmerged elements. O(n+m).',
      code: `// In-place: nums1 has length m+n, last n slots are 0
public void merge(int[] nums1, int m, int[] nums2, int n) {
    int i = m - 1, j = n - 1, k = m + n - 1;
    while (i >= 0 && j >= 0) {
        nums1[k--] = (nums1[i] > nums2[j]) ? nums1[i--] : nums2[j--];
    }
    // If nums2 has leftovers, copy them; if nums1 has leftovers, they're already placed
    while (j >= 0) nums1[k--] = nums2[j--];
}`,
      complexity: 'Time O(n+m) · Space O(1) in-place',
      edge: 'Filling from the front overwrites unmerged nums1 values — always fill from the back when the buffer is at the end.',
      tags: ['Array', 'Two Pointers']
    },
    {
      id: 'p-palindrome',
      title: 'Valid Palindrome',
      difficulty: 'Easy',
      pattern: 'Two Pointers',
      leetcode: 125,
      statement: 'Given a string, determine if it is a palindrome considering only alphanumeric characters and ignoring case.',
      example: '"A man, a plan, a canal: Panama" → true',
      approach: 'Two pointers from both ends. Skip non-alphanumeric characters, compare lowercased characters. Meet in the middle. O(n), O(1) space.',
      code: `public boolean isPalindrome(String s) {
    int l = 0, r = s.length() - 1;
    while (l < r) {
        while (l < r && !Character.isLetterOrDigit(s.charAt(l))) l++;
        while (l < r && !Character.isLetterOrDigit(s.charAt(r))) r--;
        if (Character.toLowerCase(s.charAt(l)) != Character.toLowerCase(s.charAt(r))) {
            return false;
        }
        l++; r--;
    }
    return true;
}`,
      complexity: 'Time O(n) · Space O(1)',
      edge: 'Guard l < r inside the skip loops so pointers never cross on strings of all punctuation.',
      tags: ['String', 'Two Pointers']
    },
    {
      id: 'p-anagram',
      title: 'Valid Anagram',
      difficulty: 'Easy',
      pattern: 'Counting',
      leetcode: 242,
      statement: 'Given two strings s and t, return true if t is an anagram of s (same characters with the same frequencies).',
      example: 's = "anagram", t = "nagaram" → true     s = "rat", t = "car" → false',
      approach: 'Count character frequencies in a 26-element int array (lowercase letters). Increment for s, decrement for t; if all counts end at zero, they\'s an anagram. O(n) time, O(1) space. (Sorting is O(n log n) but also works.)',
      code: `public boolean isAnagram(String s, String t) {
    if (s.length() != t.length()) return false;
    int[] count = new int[26];
    for (int i = 0; i < s.length(); i++) {
        count[s.charAt(i) - 'a']++;
        count[t.charAt(i) - 'a']--;
    }
    for (int c : count) {
        if (c != 0) return false;
    }
    return true;
}`,
      complexity: 'Time O(n) · Space O(1) (fixed 26-int array)',
      edge: 'Different lengths cannot be anagrams — short-circuit. Unicode input needs a HashMap instead of a fixed array.',
      tags: ['String', 'Counting']
    },
    {
      id: 'p-contains-dup',
      title: 'Contains Duplicate',
      difficulty: 'Easy',
      pattern: 'Set',
      leetcode: 217,
      statement: 'Given an integer array, return true if any value appears at least twice, false if every element is distinct.',
      example: '[1,2,3,1] → true     [1,2,3,4] → false',
      approach: 'Add elements to a HashSet; if add returns false, a duplicate exists. O(n) time and space. Alternative: sort then check adjacent pairs — O(n log n) time, O(1) space.',
      code: `public boolean containsDuplicate(int[] nums) {
    Set<Integer> seen = new HashSet<>();
    for (int n : nums) {
        if (!seen.add(n)) {        // add() returns false if already present
            return true;
        }
    }
    return false;
}`,
      complexity: 'Time O(n) · Space O(n)',
      edge: 'For "contains nearby duplicate (within k indices)" use a sliding HashSet of size k and remove the element k steps back.',
      tags: ['Array', 'HashSet']
    },
    {
      id: 'p-fizzbuzz',
      title: 'FizzBuzz',
      difficulty: 'Easy',
      pattern: 'Loop',
      leetcode: 412,
      statement: 'Return a string array from 1 to n where: multiples of 3 → "Fizz", multiples of 5 → "Buzz", multiples of both 3 and 5 → "FizzBuzz", else the number as a string.',
      example: 'n = 5 → ["1","2","Fizz","4","Buzz"]',
      approach: 'Straightforward loop with conditional concatenation. Build the word from Fizz + Buzz so you never duplicate the combined check. Often used as a warm-up to check basic coding fluency.',
      code: `public List<String> fizzBuzz(int n) {
    List<String> ans = new ArrayList<>(n);
    for (int i = 1; i <= n; i++) {
        StringBuilder sb = new StringBuilder();
        if (i % 3 == 0) sb.append("Fizz");
        if (i % 5 == 0) sb.append("Buzz");
        ans.add(sb.length() == 0 ? String.valueOf(i) : sb.toString());
    }
    return ans;
}`,
      complexity: 'Time O(n) · Space O(1) (output not counted)',
      edge: 'Avoid separate `if (i % 15 == 0)` — the append approach scales when new divisors are added (e.g. "Bazz" for 7).',
      tags: ['Loop', 'String']
    },
    {
      id: 'p-reverse-linked',
      title: 'Reverse a Linked List',
      difficulty: 'Easy',
      pattern: 'Pointers',
      leetcode: 206,
      statement: 'Given the head of a singly linked list, reverse it and return the new head.',
      example: '1 → 2 → 3 → 4 → 5   becomes   5 → 4 → 3 → 2 → 1',
      approach: 'Iterate with three pointers: prev (null initially), curr (head), next. At each step, save next, point curr.next back to prev, then advance prev and curr. Iterative is O(1) space; recursive is elegant but O(n) stack.',
      code: `public ListNode reverseList(ListNode head) {
    ListNode prev = null, curr = head;
    while (curr != null) {
        ListNode next = curr.next;   // preserve rest of list
        curr.next = prev;            // reverse the link
        prev = curr;                 // advance
        curr = next;
    }
    return prev;                     // new head
}`,
      complexity: 'Time O(n) · Space O(1) iterative',
      edge: 'Empty and single-node lists are handled naturally (loop body skipped). Follow-up: reverse in groups of k.',
      tags: ['Linked List']
    },
    {
      id: 'p-max-subarray',
      title: 'Maximum Subarray (Kadane)',
      difficulty: 'Medium',
      pattern: 'DP / Kadane',
      leetcode: 53,
      statement: 'Find the contiguous subarray with the largest sum and return that sum.',
      example: '[-2,1,-3,4,-1,2,1,-5,4] → 6   (subarray [4,-1,2,1])',
      approach: 'Kadane\'s algorithm: keep a running sum; if it drops below the current element alone, restart there. Track the best sum seen. At each index, the local best is max(nums[i], current + nums[i]); the global best is the max over all indices. O(n) time, O(1) space.',
      code: `public int maxSubArray(int[] nums) {
    int best = nums[0], current = nums[0];
    for (int i = 1; i < nums.length; i++) {
        current = Math.max(nums[i], current + nums[i]);  // extend or restart
        best = Math.max(best, current);
    }
    return best;
}`,
      complexity: 'Time O(n) · Space O(1)',
      edge: 'All-negative arrays return the single largest (least negative) element. Follow-up: return the subarray indices too.',
      tags: ['Array', 'Dynamic Programming']
    },
    {
      id: 'p-best-time-stock',
      title: 'Best Time to Buy and Sell Stock',
      difficulty: 'Easy',
      pattern: 'One Pass',
      leetcode: 121,
      statement: 'Given daily prices, find the maximum profit from one buy-then-sell. If no profit is possible, return 0.',
      example: '[7,1,5,3,6,4] → 5   (buy at 1, sell at 6)',
      approach: 'Track the minimum price seen so far as you scan left to right. At each day, the potential profit is price − minPrice; update the maximum. One pass, O(n) time, O(1) space — you only need the best opportunity, not all pairs.',
      code: `public int maxProfit(int[] prices) {
    int minPrice = Integer.MAX_VALUE, maxProfit = 0;
    for (int price : prices) {
        if (price < minPrice) {
            minPrice = price;                  // new lowest buy
        } else {
            maxProfit = Math.max(maxProfit, price - minPrice);
        }
    }
    return maxProfit;
}`,
      complexity: 'Time O(n) · Space O(1)',
      edge: 'Descending prices → maxProfit stays 0 (no valid trade). The minPrice update must happen before the profit check to avoid same-day buy+sell.',
      tags: ['Array', 'Greedy']
    },
    {
      id: 'p-valid-anagram-pairs',
      title: 'Group Anagrams',
      difficulty: 'Medium',
      pattern: 'HashMap',
      leetcode: 49,
      statement: 'Given an array of strings, group the anagrams together. Return the groups in any order.',
      example: '["eat","tea","tan","ate","nat","bat"] → [["bat"],["nat","tan"],["ate","eat","tea"]]',
      approach: 'Anagrams share the same sorted string (or the same 26-char frequency signature). Use that signature as a HashMap key, appending each word to its bucket. O(n·k log k) with sorting, or O(n·k) with a char-count key.',
      code: `public List<List<String>> groupAnagrams(String[] strs) {
    Map<String, List<String>> groups = new HashMap<>();
    for (String s : strs) {
        char[] chars = s.toCharArray();
        Arrays.sort(chars);
        String key = new String(chars);        // sorted form = anagram signature
        groups.computeIfAbsent(key, k -> new ArrayList<>()).add(s);
    }
    return new ArrayList<>(groups.values());
}`,
      complexity: 'Time O(n · k log k) · Space O(n·k)   (k = max word length)',
      edge: 'For long strings, a 26-int frequency string key avoids the sort. computeIfAbsent keeps the code clean and avoids a manual containsKey check.',
      tags: ['String', 'HashMap']
    },
    {
      id: 'p-product-except',
      title: 'Product of Array Except Self',
      difficulty: 'Medium',
      pattern: 'Prefix/Suffix',
      leetcode: 238,
      statement: 'Return an array where output[i] equals the product of all elements except nums[i]. Solve WITHOUT division and in O(n).',
      example: '[1,2,3,4] → [24,12,8,6]',
      approach: 'Two passes with prefix and suffix products. First pass: output[i] = product of everything to the left. Second pass (right→left): multiply by the running product of everything to the right. No division, O(n) time, O(1) extra space (output array excluded).',
      code: `public int[] productExceptSelf(int[] nums) {
    int n = nums.length;
    int[] out = new int[n];
    out[0] = 1;
    // prefix: product of all elements to the LEFT of i
    for (int i = 1; i < n; i++) {
        out[i] = out[i - 1] * nums[i - 1];
    }
    // suffix: multiply by product of all elements to the RIGHT of i
    int right = 1;
    for (int i = n - 1; i >= 0; i--) {
        out[i] *= right;
        right *= nums[i];
    }
    return out;
}`,
      complexity: 'Time O(n) · Space O(1) extra (output excluded)',
      edge: 'The "no division" constraint prevents a zero-element crash. With division allowed, total product ÷ nums[i] would fail on zeros.',
      tags: ['Array', 'Prefix Sum']
    },
    {
      id: 'p-first-unique',
      title: 'First Unique Character',
      difficulty: 'Easy',
      pattern: 'Counting',
      leetcode: 387,
      statement: 'Given a string, return the index of the first non-repeating character. If none exists, return -1.',
      example: '"leetcode" → 0   (l)     "loveleetcode" → 2   (v)     "aabb" → -1',
      approach: 'Two passes: first count character frequencies in a 26-int array, then scan the string again and return the first index whose count is 1. O(n) time, O(1) space.',
      code: `public int firstUniqChar(String s) {
    int[] count = new int[26];
    for (char c : s.toCharArray()) count[c - 'a']++;
    for (int i = 0; i < s.length(); i++) {
        if (count[s.charAt(i) - 'a'] == 1) return i;
    }
    return -1;
}`,
      complexity: 'Time O(n) · Space O(1)',
      edge: 'A LinkedHashMap<Character,Integer> variant generalizes to Unicode and preserves insertion order. The two-pass approach keeps it simple and cache-friendly.',
      tags: ['String', 'Counting']
    },
    {
      id: 'p-climb-stairs',
      title: 'Climbing Stairs',
      difficulty: 'Easy',
      pattern: 'DP / Fibonacci',
      leetcode: 70,
      statement: 'You are climbing a staircase with n steps. Each time you can climb 1 or 2 steps. How many distinct ways can you reach the top?',
      example: 'n = 3 → 3   (1+1+1, 1+2, 2+1)',
      approach: 'This is Fibonacci: ways(n) = ways(n-1) + ways(n-2), since from step n you arrived via step n-1 (1 step) or n-2 (2 steps). Bottom-up with two variables = O(n) time, O(1) space.',
      code: `public int climbStairs(int n) {
    if (n <= 2) return n;
    int prev2 = 1, prev1 = 2;          // ways(1), ways(2)
    for (int i = 3; i <= n; i++) {
        int current = prev1 + prev2;
        prev2 = prev1;
        prev1 = current;
    }
    return prev1;
}`,
      complexity: 'Time O(n) · Space O(1)',
      edge: 'Naive recursion is O(2ⁿ) — unacceptable. The two-variable iteration is the optimized bottom-up form. Follow-up: variable step sizes (1, 3, 5).',
      tags: ['Dynamic Programming', 'Math']
    },
    {
      id: 'p-merge-intervals',
      title: 'Merge Intervals',
      difficulty: 'Medium',
      pattern: 'Sorting',
      leetcode: 56,
      statement: 'Given an array of intervals [start, end], merge all overlapping intervals and return the non-overlapping set covering the same ranges.',
      example: '[[1,3],[2,6],[8,10],[15,18]] → [[1,6],[8,10],[15,18]]',
      approach: 'Sort by start time. Walk through: if the current interval overlaps the last merged one (its start ≤ last end), extend the end to the max of the two ends; otherwise start a new merged interval. O(n log n) for the sort, O(n) for the scan.',
      code: `public int[][] merge(int[][] intervals) {
    Arrays.sort(intervals, (a, b) -> Integer.compare(a[0], b[0]));
    LinkedList<int[]> merged = new LinkedList<>();
    for (int[] iv : intervals) {
        if (!merged.isEmpty() && iv[0] <= merged.getLast()[1]) {
            merged.getLast()[1] = Math.max(merged.getLast()[1], iv[1]);  // overlap → extend
        } else {
            merged.add(iv);                                               // no overlap → new
        }
    }
    return merged.toArray(new int[merged.size()][]);
}`,
      complexity: 'Time O(n log n) · Space O(n) (output)',
      edge: 'Sorting by start is essential. The overlap test uses ≤ (touching intervals like [1,4] and [4,5] merge by convention — confirm the interviewer\'s preference).',
      tags: ['Array', 'Sorting']
    },
    {
      id: 'p-binary-tree-bfs',
      title: 'Binary Tree Level Order Traversal',
      difficulty: 'Medium',
      pattern: 'BFS',
      leetcode: 102,
      statement: 'Given the root of a binary tree, return its nodes level by level (list of lists, top to bottom, left to right).',
      example: 'tree [3,9,20,null,null,15,7] → [[3],[9,20],[15,7]]',
      approach: 'Classic BFS with a queue. Process the queue level by level: at each level, capture its size, dequeue exactly that many nodes (collecting their values and enqueueing their children). O(n) time, O(w) space where w is the max width.',
      code: `public List<List<Integer>> levelOrder(TreeNode root) {
    List<List<Integer>> result = new ArrayList<>();
    if (root == null) return result;
    Queue<TreeNode> queue = new ArrayDeque<>();
    queue.offer(root);
    while (!queue.isEmpty()) {
        int levelSize = queue.size();                 // snapshot size = this level's count
        List<Integer> level = new ArrayList<>();
        for (int i = 0; i < levelSize; i++) {
            TreeNode node = queue.poll();
            level.add(node.val);
            if (node.left  != null) queue.offer(node.left);
            if (node.right != null) queue.offer(node.right);
        }
        result.add(level);
    }
    return result;
}`,
      complexity: 'Time O(n) · Space O(w) (max width, ≤ n/2)',
      edge: 'Snapshotting queue.size() before the inner loop is the key — without it you\'d mix levels. Variants: zigzag, right-side view, average per level.',
      tags: ['Tree', 'BFS']
    },
    {
      id: 'p-valid-bst',
      title: 'Validate Binary Search Tree',
      difficulty: 'Medium',
      pattern: 'Tree / DFS',
      leetcode: 98,
      statement: 'Given a binary tree\'s root, determine if it is a valid BST: every node\'s value is greater than all left descendants and less than all right descendants.',
      example: '[2,1,3] → true     [5,1,4,null,null,3,6] → false   (3 < 5 but in 5\'s right subtree)',
      approach: 'Inorder traversal of a valid BST yields strictly increasing values. Track the previous value; if any node\'s value ≤ previous, it\'s invalid. Equivalently, recurse with a (min, max) allowed range. O(n) time, O(h) stack space.',
      code: `// Inorder with explicit bounds (cleaner than tracking prev value)
public boolean isValidBST(TreeNode root) {
    return validate(root, Long.MIN_VALUE, Long.MAX_VALUE);
}
private boolean validate(TreeNode node, long min, long max) {
    if (node == null) return true;
    if (node.val <= min || node.val >= max) return false;   // must be strictly inside
    return validate(node.left, min, node.val)
        && validate(node.right, node.val, max);
}`,
      complexity: 'Time O(n) · Space O(h) recursion (h = height)',
      edge: 'Use long bounds (not Integer.MIN_VALUE) to handle nodes holding Integer.MIN_VALUE/MAX_VALUE. Equal values are NOT allowed in a strict BST.',
      tags: ['Tree', 'DFS', 'BST']
    },
    {
      id: 'p-lca',
      title: 'Lowest Common Ancestor (BST)',
      difficulty: 'Medium',
      pattern: 'Tree',
      leetcode: 235,
      statement: 'Given a BST and two nodes p and q, find their lowest common ancestor (LCA) — the deepest node that has both as descendants.',
      example: 'BST root [6,2,8,0,4,7,9], p=2, q=8 → 6   (p=2, q=4 → 2)',
      approach: 'In a BST, the LCA is the first node whose value lies between p and q (inclusive). Start at the root: if both p and q are smaller, go left; if both are larger, go right; the moment they diverge (or one equals the node), that\'s the LCA. O(h) time, O(1) iterative space.',
      code: `public TreeNode lowestCommonAncestor(TreeNode root, TreeNode p, TreeNode q) {
    int pVal = p.val, qVal = q.val;
    TreeNode node = root;
    while (node != null) {
        if (pVal < node.val && qVal < node.val) {
            node = node.left;                  // both smaller → go left
        } else if (pVal > node.val && qVal > node.val) {
            node = node.right;                 // both larger → go right
        } else {
            return node;                       // split point = LCA
        }
    }
    return null;
}`,
      complexity: 'Time O(h) · Space O(1) iterative  (h = height)',
      edge: 'For a general (non-BST) binary tree, recurse: if a node\'s left and right both return non-null, it\'s the LCA. The BST property enables the O(1)-space iterative solution.',
      tags: ['Tree', 'BST']
    },
    {
      id: 'p-top-k-freq',
      title: 'Top K Frequent Elements',
      difficulty: 'Medium',
      pattern: 'Heap / Bucket',
      leetcode: 347,
      statement: 'Given an integer array and an integer k, return the k most frequent elements. Any order is accepted.',
      example: 'nums = [1,1,1,2,2,3], k = 2 → [1,2]',
      approach: 'Count frequencies with a HashMap. Two good strategies: (1) min-heap of size k keyed by frequency — O(n log k); (2) bucket sort — an array where index = frequency, then scan from the top. Bucket sort is O(n) and elegant when frequencies are bounded by n.',
      code: `public int[] topKFrequent(int[] nums, int k) {
    Map<Integer, Integer> freq = new HashMap<>();
    for (int n : nums) freq.merge(n, 1, Integer::sum);

    // Bucket sort: index = frequency (max frequency is nums.length)
    List<Integer>[] buckets = new List[nums.length + 1];
    for (var e : freq.entrySet()) {
        if (buckets[e.getValue()] == null) buckets[e.getValue()] = new ArrayList<>();
        buckets[e.getValue()].add(e.getKey());
    }

    List<Integer> result = new ArrayList<>();
    for (int i = buckets.length - 1; i >= 0 && result.size() < k; i--) {
        if (buckets[i] != null) result.addAll(buckets[i]);
    }
    return result.stream().limit(k).mapToInt(Integer::intValue).toArray();
}`,
      complexity: 'Time O(n) bucket sort · Space O(n)   (heap variant: O(n log k))',
      edge: 'Multiple elements can share a frequency — bucket list handles that naturally. Collect from buckets until you have k, then trim.',
      tags: ['HashMap', 'Bucket Sort', 'Heap']
    },
    {
      id: 'p-rotated-search',
      title: 'Search in Rotated Sorted Array',
      difficulty: 'Hard',
      pattern: 'Binary Search',
      leetcode: 33,
      statement: 'A sorted array was rotated at an unknown pivot. Given a target, return its index, or -1. Solve in O(log n).',
      example: '[4,5,6,7,0,1,2], target=0 → 4     target=3 → -1',
      approach: 'Modified binary search. At every step, one half is always sorted: check which half (by comparing nums[mid] with nums[left]); then decide if the target lies within that sorted half\'s range — if so search it, otherwise search the other half. O(log n).',
      code: `public int search(int[] nums, int target) {
    int left = 0, right = nums.length - 1;
    while (left <= right) {
        int mid = left + (right - left) / 2;
        if (nums[mid] == target) return mid;

        // Which half is sorted?
        if (nums[left] <= nums[mid]) {                 // left half is sorted
            if (target >= nums[left] && target < nums[mid]) {
                right = mid - 1;                       // target in sorted left
            } else {
                left = mid + 1;
            }
        } else {                                       // right half is sorted
            if (target > nums[mid] && target <= nums[right]) {
                left = mid + 1;                        // target in sorted right
            } else {
                right = mid - 1;
            }
        }
    }
    return -1;
}`,
      complexity: 'Time O(log n) · Space O(1)',
      edge: 'Use <= in `nums[left] <= nums[mid]` to handle the two-element case. The variant with duplicates (LeetCode 81) degrades to O(n) when nums[left]==nums[mid]==nums[right].',
      tags: ['Binary Search']
    }
  ]
};
