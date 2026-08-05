# Sorting Algorithms

`sorting_algorithms.py` implements ten classic sorting algorithms.

## Shared contract

Every function:

- takes a list and **returns a new sorted list**;
- **never mutates its argument** (in-place algorithms copy first: `result = list(items)`);
- sorts ascending.

Because the signatures are uniform, the functions are interchangeable and the test suite can loop over them.

```python
from sorting_algorithms import quick_sort, COMPARISON_SORTS

quick_sort([3, 1, 2])            # [1, 2, 3] — original list untouched
COMPARISON_SORTS["heap_sort"]([3, 1, 2])
```

## Registries

```python
COMPARISON_SORTS = {"bubble_sort", "selection_sort", "insertion_sort",
                    "merge_sort", "quick_sort", "heap_sort", "shell_sort"}   # name → function
INTEGER_SORTS    = {"counting_sort", "radix_sort"}                          # name → function
```

`bucket_sort` is deliberately outside both registries because it takes an extra `bucket_count` parameter and is only meaningful for numbers.

## Comparison-based sorts

These use only the `<` operator, so they work on any orderable type (ints, floats, strings, tuples, custom classes with `__lt__`).

| Function | Idea | Time (best / avg / worst) | Extra space | Stable |
| --- | --- | --- | --- | --- |
| `bubble_sort` | Swap adjacent out-of-order pairs; stop early when a pass makes no swaps | O(n) / O(n²) / O(n²) | O(1)* | yes |
| `selection_sort` | Repeatedly select the smallest remaining element | O(n²) / O(n²) / O(n²) | O(1)* | no |
| `insertion_sort` | Grow a sorted prefix, shifting larger elements right | O(n) / O(n²) / O(n²) | O(1)* | yes |
| `merge_sort` | Split in half, sort each half, merge | O(n log n) all cases | O(n) | yes |
| `quick_sort` | Three-way partition around a middle pivot | O(n log n) / O(n log n) / O(n²) | O(n) | no |
| `heap_sort` | Build a max-heap, swap the root to the end, sift down | O(n log n) all cases | O(1)* | no |
| `shell_sort` | Insertion sort over shrinking gaps (n/2, n/4, … 1) | O(n log n) / gap-dependent / O(n²) | O(1)* | no |

\* O(1) *auxiliary* space beyond the defensive copy of the input.

### Implementation notes

**`quick_sort` uses a three-way split expressed only with `<`:**

```python
pivot   = items[len(items) // 2]
smaller = [x for x in items if x < pivot]
equal   = [x for x in items if not x < pivot and not pivot < x]
larger  = [x for x in items if pivot < x]
return quick_sort(smaller) + equal + quick_sort(larger)
```

Pulling out `equal` guarantees termination on inputs with many duplicates (a two-way split can otherwise recurse forever on all-equal input), and deriving equality from `<` means the element type does not need `__eq__`. The middle-element pivot avoids the classic O(n²) blow-up on already-sorted input, but adversarial inputs can still hit the worst case. Recursion depth is O(log n) on average — deep enough to matter only for pathological inputs given Python's default recursion limit.

**`heap_sort` shares one `_sift_down(heap, root, size)` helper** between the heapify phase and the extraction phase; the `size` argument is what confines sifting to the unsorted prefix as sorted elements accumulate at the tail.

**`merge_sort`'s merge takes from `left` on ties** (`if right[j] < left[i]` picks the right element only when it is strictly smaller), which is what makes it stable.

## Non-comparison sorts

These exploit the structure of the keys and beat the O(n log n) comparison bound, at the cost of only working on specific types.

### `counting_sort(items: List[int]) -> List[int]`

Tallies occurrences of each value into a list indexed by `value - min(items)`, then reads the tallies back out. O(n + k) time and O(k) space where `k = max - min + 1`. Handles negatives via the `min` offset. **Caution:** memory is proportional to the value *range*, so `counting_sort([0, 10**9])` allocates a billion counters — it is only appropriate for small ranges.

### `radix_sort(items: List[int]) -> List[int]`

Least-significant-digit radix sort in base 10: repeatedly distributes values into ten digit buckets and concatenates, one pass per digit. O(d·(n + 10)) for `d` digits. The bucket pass is stable, which is what makes LSD radix correct.

The core helper `_radix_sort_non_negative` only handles non-negative values, so negatives are routed around it:

```python
negatives  = [-x for x in items if x < 0]          # flip to positive
sorted_neg = [-x for x in reversed(_radix_sort_non_negative(negatives))]
return sorted_neg + _radix_sort_non_negative(non_negatives)
```

i.e. sort magnitudes ascending, reverse (largest magnitude = most negative first), then flip the signs back.

### `bucket_sort(items: List[float], bucket_count: int = 10) -> List[float]`

Scales each value to a bucket index over the `[min, max]` span, insertion-sorts each bucket, and concatenates:

```python
index = int((value - smallest) / span * (bucket_count - 1))
```

O(n + n²/k) average, O(n²) worst case, and it is fastest when the input is roughly uniformly distributed — skewed data piles into one bucket and degrades to plain insertion sort. Returns early when all values are equal (`span == 0`, which would otherwise divide by zero).

## Choosing one

- **In real code, use `sorted()` / `list.sort()`** — CPython's Timsort is adaptive, stable, and implemented in C. This module is for learning and reference.
- Nearly-sorted small list → `insertion_sort`.
- Need a stability guarantee → `merge_sort`.
- Need a hard O(n log n) bound with minimal extra memory → `heap_sort`.
- Integers within a small known range → `counting_sort`, otherwise `radix_sort`.
