import { describe, it, expect } from 'vitest';
import collection from './leetcode-75.collection.json';
import { generateGaps } from '../shared/lib/gapEngine';
import { deepMergeGapSettings } from '../utils/sessionImport';
import type { GapSettings } from '../shared/lib/gapEngine/settings';
import { planCollectionImport } from './planCollectionImport';

const problems = collection.problems;

// Solutions are plain JS evaluated at runtime, so their signatures are untyped
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyFn = (...args: any[]) => any;

/** Evaluate a solution and return the named function or class. */
function load<T = AnyFn>(title: string, name: string, extra = ''): T {
  const problem = problems.find((p) => p.title === title);
  if (!problem) throw new Error(`missing ${title}`);
  return new Function(`${extra}\n${problem.code}\nreturn ${name};`)() as T;
}

// Minimal list/tree builders for the linked list and tree problems
type ListNode = { val: number; next: ListNode | null };
const list = (vals: number[]): ListNode | null => vals.reduceRight<ListNode | null>((next, val) => ({ val, next }), null);
const toArray = (node: ListNode | null) => {
  const out: number[] = [];
  for (; node; node = node.next) out.push(node.val);
  return out;
};
type TreeNode = { val: number; left: TreeNode | null; right: TreeNode | null };
const tree = (vals: (number | null)[]): TreeNode | null => {
  const nodes = vals.map((v): TreeNode | null => (v === null ? null : { val: v, left: null, right: null }));
  let child = 1;
  for (const node of nodes) {
    if (!node) continue;
    node.left = nodes[child++] ?? null;
    node.right = nodes[child++] ?? null;
  }
  return nodes[0] ?? null;
};

describe('LeetCode 75 collection', () => {
  it('has 75 uniquely named problems with links', () => {
    expect(problems).toHaveLength(75);
    expect(new Set(problems.map((p) => p.title)).size).toBe(75);
    for (const p of problems) expect(p.url).toMatch(/^https:\/\/leetcode\.com\/problems\/[a-z0-9-]+\/$/);
  });

  const settings = deepMergeGapSettings(collection.gapSettings as Partial<GapSettings>);

  it.each(problems.map((p) => [p.title, p.code]))('%s parses and gets at least 3 gaps', (_title, code) => {
    const { segments, answerKey } = generateGaps(code, settings);
    expect(Object.keys(answerKey).length).toBeGreaterThanOrEqual(3);
    // Filling every gap gives back the original code
    expect(segments.map((s) => (s.kind === 'text' ? s.value : s.answer)).join('')).toBe(code);
  });

  it('plans 75 sessions into the LeetCode 75 group', () => {
    const plan = planCollectionImport(collection, [], 'LeetCode 75');
    expect(plan.invalid).toEqual([]);
    expect(plan.toAdd).toHaveLength(75);
    expect(plan.toAdd.map((s) => s.order)).toEqual([...Array(75).keys()]);
    expect(plan.toAdd[0].gapSettings.nodeTypes.operators).toBe(true);
  });
});

describe('LeetCode 75 solutions behave correctly', () => {
  it('array and string problems', () => {
    expect(load('Merge Strings Alternately', 'mergeAlternately')('abc', 'pqrs')).toBe('apbqcrs');
    expect(load('Greatest Common Divisor of Strings', 'gcdOfStrings')('ABABAB', 'ABAB')).toBe('AB');
    expect(load('Greatest Common Divisor of Strings', 'gcdOfStrings')('LEET', 'CODE')).toBe('');
    expect(load('Kids With the Greatest Number of Candies', 'kidsWithCandies')([2, 3, 5, 1, 3], 3)).toEqual([true, true, true, false, true]);
    expect(load('Can Place Flowers', 'canPlaceFlowers')([1, 0, 0, 0, 1], 1)).toBe(true);
    expect(load('Can Place Flowers', 'canPlaceFlowers')([1, 0, 0, 0, 1], 2)).toBe(false);
    expect(load('Reverse Vowels of a String', 'reverseVowels')('IceCreAm')).toBe('AceCreIm');
    expect(load('Reverse Words in a String', 'reverseWords')('  the sky  is blue ')).toBe('blue is sky the');
    expect(load('Product of Array Except Self', 'productExceptSelf')([1, 2, 3, 4])).toEqual([24, 12, 8, 6]);
    expect(load('Increasing Triplet Subsequence', 'increasingTriplet')([2, 1, 5, 0, 4, 6])).toBe(true);
    expect(load('Increasing Triplet Subsequence', 'increasingTriplet')([5, 4, 3, 2, 1])).toBe(false);
    const chars = ['a', 'a', 'b', 'b', 'c', 'c', 'c'];
    expect(load('String Compression', 'compress')(chars)).toBe(6);
    expect(chars.slice(0, 6)).toEqual(['a', '2', 'b', '2', 'c', '3']);
  });

  it('two pointers, sliding window, prefix sum', () => {
    const nums = [0, 1, 0, 3, 12];
    load('Move Zeroes', 'moveZeroes')(nums);
    expect(nums).toEqual([1, 3, 12, 0, 0]);
    expect(load('Is Subsequence', 'isSubsequence')('abc', 'ahbgdc')).toBe(true);
    expect(load('Container With Most Water', 'maxArea')([1, 8, 6, 2, 5, 4, 8, 3, 7])).toBe(49);
    expect(load('Max Number of K-Sum Pairs', 'maxOperations')([3, 1, 3, 4, 3], 6)).toBe(1);
    expect(load('Maximum Average Subarray I', 'findMaxAverage')([1, 12, -5, -6, 50, 3], 4)).toBe(12.75);
    expect(load('Maximum Number of Vowels in a Substring of Given Length', 'maxVowels')('abciiidef', 3)).toBe(3);
    expect(load('Max Consecutive Ones III', 'longestOnes')([1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0], 2)).toBe(6);
    expect(load("Longest Subarray of 1's After Deleting One Element", 'longestSubarray')([0, 1, 1, 1, 0, 1, 1, 0, 1])).toBe(5);
    expect(load('Find the Highest Altitude', 'largestAltitude')([-5, 1, 5, 0, -7])).toBe(1);
    expect(load('Find Pivot Index', 'pivotIndex')([1, 7, 3, 6, 5, 6])).toBe(3);
  });

  it('hash maps, stacks, queues', () => {
    expect(load('Find the Difference of Two Arrays', 'findDifference')([1, 2, 3], [2, 4, 6])).toEqual([[1, 3], [4, 6]]);
    expect(load('Unique Number of Occurrences', 'uniqueOccurrences')([1, 2, 2, 1, 1, 3])).toBe(true);
    expect(load('Determine if Two Strings Are Close', 'closeStrings')('cabbba', 'abbccc')).toBe(true);
    expect(load('Determine if Two Strings Are Close', 'closeStrings')('a', 'aa')).toBe(false);
    expect(load('Equal Row and Column Pairs', 'equalPairs')([[3, 2, 1], [1, 7, 6], [2, 7, 7]])).toBe(1);
    expect(load('Removing Stars From a String', 'removeStars')('leet**cod*e')).toBe('lecoe');
    expect(load('Asteroid Collision', 'asteroidCollision')([10, 2, -5])).toEqual([10]);
    expect(load('Asteroid Collision', 'asteroidCollision')([8, -8])).toEqual([]);
    expect(load('Decode String', 'decodeString')('3[a2[c]]')).toBe('accaccacc');
    const Counter = load<new () => { ping(t: number): number }>('Number of Recent Calls', 'RecentCounter');
    const counter = new Counter();
    expect([1, 100, 3001, 3002].map((t) => counter.ping(t))).toEqual([1, 2, 3, 3]);
    expect(load('Dota2 Senate', 'predictPartyVictory')('RDD')).toBe('Dire');
  });

  it('linked lists and trees', () => {
    expect(toArray(load('Delete the Middle Node of a Linked List', 'deleteMiddle')(list([1, 3, 4, 7, 1, 2, 6])))).toEqual([1, 3, 4, 1, 2, 6]);
    expect(toArray(load('Odd Even Linked List', 'oddEvenList')(list([1, 2, 3, 4, 5])))).toEqual([1, 3, 5, 2, 4]);
    expect(toArray(load('Reverse Linked List', 'reverseList')(list([1, 2, 3])))).toEqual([3, 2, 1]);
    expect(load('Maximum Twin Sum of a Linked List', 'pairSum')(list([5, 4, 2, 1]))).toBe(6);
    expect(load('Maximum Depth of Binary Tree', 'maxDepth')(tree([3, 9, 20, null, null, 15, 7]))).toBe(3);
    expect(load('Count Good Nodes in Binary Tree', 'goodNodes')(tree([3, 1, 4, 3, null, 1, 5]))).toBe(4);
    expect(load('Path Sum III', 'pathSum')(tree([10, 5, -3, 3, 2, null, 11, 3, -2, null, 1]), 8)).toBe(3);
    expect(load('Longest ZigZag Path in a Binary Tree', 'longestZigZag')(tree([1, 1, 1, null, 1, null, null, 1, 1, null, 1]))).toBe(4);
    expect(load('Binary Tree Right Side View', 'rightSideView')(tree([1, 2, 3, null, 5, null, 4]))).toEqual([1, 3, 4]);
    expect(load('Maximum Level Sum of a Binary Tree', 'maxLevelSum')(tree([1, 7, 0, 7, -8, null, null]))).toBe(2);
    expect(load('Search in a Binary Search Tree', 'searchBST')(tree([4, 2, 7, 1, 3]), 2).val).toBe(2);
    const bst = load('Delete Node in a BST', 'deleteNode')(tree([5, 3, 6, 2, 4, null, 7]), 3);
    expect(load('Maximum Depth of Binary Tree', 'maxDepth')(bst)).toBe(3);
  });

  it('graphs, heaps, binary search', () => {
    expect(load('Keys and Rooms', 'canVisitAllRooms')([[1], [2], [3], []])).toBe(true);
    expect(load('Number of Provinces', 'findCircleNum')([[1, 1, 0], [1, 1, 0], [0, 0, 1]])).toBe(2);
    expect(load('Reorder Routes to Make All Paths Lead to the City Zero', 'minReorder')(6, [[0, 1], [1, 3], [2, 3], [4, 0], [4, 5]])).toBe(3);
    expect(load('Evaluate Division', 'calcEquation')([['a', 'b'], ['b', 'c']], [2, 3], [['a', 'c'], ['b', 'a'], ['a', 'e']])).toEqual([6, 0.5, -1]);
    expect(load('Nearest Exit from Entrance in Maze', 'nearestExit')([['+', '+', '.', '+'], ['.', '.', '.', '+'], ['+', '+', '+', '.']], [1, 2])).toBe(1);
    expect(load('Rotting Oranges', 'orangesRotting')([[2, 1, 1], [1, 1, 0], [0, 1, 1]])).toBe(4);
    expect(load('Kth Largest Element in an Array', 'findKthLargest')([3, 2, 1, 5, 6, 4], 2)).toBe(5);
    const SIS = load<new () => { popSmallest(): number; addBack(n: number): void }>('Smallest Number in Infinite Set', 'SmallestInfiniteSet');
    const set = new SIS();
    set.addBack(2);
    expect([set.popSmallest(), set.popSmallest(), set.popSmallest()]).toEqual([1, 2, 3]);
    set.addBack(1);
    expect([set.popSmallest(), set.popSmallest()]).toEqual([1, 4]);
    expect(load('Maximum Subsequence Score', 'maxScore')([1, 3, 3, 2], [2, 1, 3, 4], 3)).toBe(12);
    expect(load('Total Cost to Hire K Workers', 'totalCost')([17, 12, 10, 2, 7, 2, 11, 20, 8], 3, 4)).toBe(11);
    expect(load('Total Cost to Hire K Workers', 'totalCost')([1, 2, 4, 1], 3, 3)).toBe(4);
    expect(load('Guess Number Higher or Lower', 'guessNumber', 'const guess = (n) => Math.sign(6 - n);')(10)).toBe(6);
    expect(load('Successful Pairs of Spells and Potions', 'successfulPairs')([5, 1, 3], [1, 2, 3, 4, 5], 7)).toEqual([4, 0, 3]);
    expect(load('Find Peak Element', 'findPeakElement')([1, 2, 3, 1])).toBe(2);
    expect(load('Koko Eating Bananas', 'minEatingSpeed')([3, 6, 7, 11], 8)).toBe(4);
  });

  it('backtracking, DP, bits, tries, intervals, monotonic stack', () => {
    expect(load('Letter Combinations of a Phone Number', 'letterCombinations')('23')).toEqual(['ad', 'ae', 'af', 'bd', 'be', 'bf', 'cd', 'ce', 'cf']);
    expect(load('Combination Sum III', 'combinationSum3')(3, 9)).toEqual([[1, 2, 6], [1, 3, 5], [2, 3, 4]]);
    expect(load('N-th Tribonacci Number', 'tribonacci')(25)).toBe(1389537);
    expect(load('Min Cost Climbing Stairs', 'minCostClimbingStairs')([1, 100, 1, 1, 1, 100, 1, 1, 100, 1])).toBe(6);
    expect(load('House Robber', 'rob')([2, 7, 9, 3, 1])).toBe(12);
    expect(load('Domino and Tromino Tiling', 'numTilings')(3)).toBe(5);
    expect(load('Domino and Tromino Tiling', 'numTilings')(1)).toBe(1);
    expect(load('Unique Paths', 'uniquePaths')(3, 7)).toBe(28);
    expect(load('Longest Common Subsequence', 'longestCommonSubsequence')('abcde', 'ace')).toBe(3);
    expect(load('Best Time to Buy and Sell Stock with Transaction Fee', 'maxProfit')([1, 3, 2, 8, 4, 9], 2)).toBe(8);
    expect(load('Edit Distance', 'minDistance')('horse', 'ros')).toBe(3);
    expect(load('Counting Bits', 'countBits')(5)).toEqual([0, 1, 1, 2, 1, 2]);
    expect(load('Single Number', 'singleNumber')([4, 1, 2, 1, 2])).toBe(4);
    expect(load('Minimum Flips to Make a OR b Equal to c', 'minFlips')(2, 6, 5)).toBe(3);
    const TrieClass = load<new () => { insert(w: string): void; search(w: string): boolean; startsWith(p: string): boolean }>('Implement Trie (Prefix Tree)', 'Trie');
    const trie = new TrieClass();
    trie.insert('apple');
    expect([trie.search('apple'), trie.search('app'), trie.startsWith('app')]).toEqual([true, false, true]);
    expect(load('Search Suggestions System', 'suggestedProducts')(['mobile', 'mouse', 'moneypot', 'monitor', 'mousepad'], 'mo')).toEqual([
      ['mobile', 'moneypot', 'monitor'],
      ['mobile', 'moneypot', 'monitor'],
    ]);
    expect(load('Non-overlapping Intervals', 'eraseOverlapIntervals')([[1, 2], [2, 3], [3, 4], [1, 3]])).toBe(1);
    expect(load('Minimum Number of Arrows to Burst Balloons', 'findMinArrowShots')([[10, 16], [2, 8], [1, 6], [7, 12]])).toBe(2);
    expect(load('Daily Temperatures', 'dailyTemperatures')([73, 74, 75, 71, 69, 72, 76, 73])).toEqual([1, 1, 4, 2, 1, 1, 0, 0]);
    const Spanner = load<new () => { next(p: number): number }>('Online Stock Span', 'StockSpanner');
    const spanner = new Spanner();
    expect([100, 80, 60, 70, 60, 75, 85].map((p) => spanner.next(p))).toEqual([1, 1, 1, 2, 1, 4, 6]);
  });
});
