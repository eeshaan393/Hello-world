"""A collection of classic sorting algorithms.

Every function returns a new sorted list and leaves its input untouched.
"""

from typing import Callable, Dict, List, TypeVar

T = TypeVar("T")


def bubble_sort(items: List[T]) -> List[T]:
    """Bubble sort: repeatedly swap adjacent out-of-order pairs. O(n^2)."""
    result = list(items)
    for end in range(len(result) - 1, 0, -1):
        swapped = False
        for i in range(end):
            if result[i + 1] < result[i]:
                result[i], result[i + 1] = result[i + 1], result[i]
                swapped = True
        if not swapped:
            break
    return result


def selection_sort(items: List[T]) -> List[T]:
    """Selection sort: move the smallest remaining element into place. O(n^2)."""
    result = list(items)
    for i in range(len(result)):
        smallest = i
        for j in range(i + 1, len(result)):
            if result[j] < result[smallest]:
                smallest = j
        result[i], result[smallest] = result[smallest], result[i]
    return result


def insertion_sort(items: List[T]) -> List[T]:
    """Insertion sort: grow a sorted prefix one element at a time. O(n^2)."""
    result = list(items)
    for i in range(1, len(result)):
        current = result[i]
        j = i - 1
        while j >= 0 and current < result[j]:
            result[j + 1] = result[j]
            j -= 1
        result[j + 1] = current
    return result


def merge_sort(items: List[T]) -> List[T]:
    """Merge sort: split in half, sort each half, merge. O(n log n), stable."""
    if len(items) <= 1:
        return list(items)

    middle = len(items) // 2
    return _merge(merge_sort(items[:middle]), merge_sort(items[middle:]))


def _merge(left: List[T], right: List[T]) -> List[T]:
    merged: List[T] = []
    i = j = 0
    while i < len(left) and j < len(right):
        if right[j] < left[i]:
            merged.append(right[j])
            j += 1
        else:
            merged.append(left[i])
            i += 1
    merged.extend(left[i:])
    merged.extend(right[j:])
    return merged


def quick_sort(items: List[T]) -> List[T]:
    """Quick sort: partition around a middle pivot and recurse. O(n log n) average."""
    if len(items) <= 1:
        return list(items)

    pivot = items[len(items) // 2]
    smaller = [x for x in items if x < pivot]
    equal = [x for x in items if not x < pivot and not pivot < x]
    larger = [x for x in items if pivot < x]
    return quick_sort(smaller) + equal + quick_sort(larger)


def heap_sort(items: List[T]) -> List[T]:
    """Heap sort: build a max-heap in place, then pop the maximum. O(n log n)."""
    result = list(items)
    size = len(result)
    for start in range(size // 2 - 1, -1, -1):
        _sift_down(result, start, size)
    for end in range(size - 1, 0, -1):
        result[0], result[end] = result[end], result[0]
        _sift_down(result, 0, end)
    return result


def _sift_down(heap: List[T], root: int, size: int) -> None:
    while True:
        largest = root
        for child in (2 * root + 1, 2 * root + 2):
            if child < size and heap[largest] < heap[child]:
                largest = child
        if largest == root:
            return
        heap[root], heap[largest] = heap[largest], heap[root]
        root = largest


def shell_sort(items: List[T]) -> List[T]:
    """Shell sort: insertion sort over shrinking gaps. Sub-quadratic in practice."""
    result = list(items)
    gap = len(result) // 2
    while gap > 0:
        for i in range(gap, len(result)):
            current = result[i]
            j = i
            while j >= gap and current < result[j - gap]:
                result[j] = result[j - gap]
                j -= gap
            result[j] = current
        gap //= 2
    return result


def counting_sort(items: List[int]) -> List[int]:
    """Counting sort for integers: tally values, then read them back. O(n + k)."""
    if not items:
        return []

    smallest = min(items)
    counts = [0] * (max(items) - smallest + 1)
    for value in items:
        counts[value - smallest] += 1

    result: List[int] = []
    for offset, count in enumerate(counts):
        result.extend([smallest + offset] * count)
    return result


def radix_sort(items: List[int]) -> List[int]:
    """LSD radix sort for integers: stable counting sort per base-10 digit.

    Negatives are sorted by sorting their absolute values and reversing.
    """
    if not items:
        return []

    negatives = [-x for x in items if x < 0]
    non_negatives = [x for x in items if x >= 0]
    sorted_negatives = [-x for x in reversed(_radix_sort_non_negative(negatives))]
    return sorted_negatives + _radix_sort_non_negative(non_negatives)


def _radix_sort_non_negative(items: List[int]) -> List[int]:
    result = list(items)
    place = 1
    while result and max(result) // place > 0:
        buckets: List[List[int]] = [[] for _ in range(10)]
        for value in result:
            buckets[(value // place) % 10].append(value)
        result = [value for bucket in buckets for value in bucket]
        place *= 10
    return result


def bucket_sort(items: List[float], bucket_count: int = 10) -> List[float]:
    """Bucket sort: scatter numbers into ranges, insertion sort each, concatenate."""
    if not items:
        return []

    smallest = min(items)
    largest = max(items)
    if smallest == largest:
        return list(items)

    buckets: List[List[float]] = [[] for _ in range(bucket_count)]
    span = largest - smallest
    for value in items:
        index = int((value - smallest) / span * (bucket_count - 1))
        buckets[index].append(value)

    result: List[float] = []
    for bucket in buckets:
        result.extend(insertion_sort(bucket))
    return result


COMPARISON_SORTS: Dict[str, Callable[[List[T]], List[T]]] = {
    "bubble_sort": bubble_sort,
    "selection_sort": selection_sort,
    "insertion_sort": insertion_sort,
    "merge_sort": merge_sort,
    "quick_sort": quick_sort,
    "heap_sort": heap_sort,
    "shell_sort": shell_sort,
}

INTEGER_SORTS: Dict[str, Callable[[List[int]], List[int]]] = {
    "counting_sort": counting_sort,
    "radix_sort": radix_sort,
}


if __name__ == "__main__":
    sample = [38, 27, 43, 3, 9, 82, 10, -5, 27]
    print(f"{'input':<16}{sample}")
    for name, sort in {**COMPARISON_SORTS, **INTEGER_SORTS}.items():
        print(f"{name:<16}{sort(sample)}")
    print(f"{'bucket_sort':<16}{bucket_sort(sample)}")
