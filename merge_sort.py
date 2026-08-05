"""Merge sort implementation."""

from typing import List, TypeVar

T = TypeVar("T")


def merge_sort(items: List[T]) -> List[T]:
    """Return a new list with the elements of `items` in ascending order."""
    if len(items) <= 1:
        return list(items)

    middle = len(items) // 2
    left = merge_sort(items[:middle])
    right = merge_sort(items[middle:])
    return merge(left, right)


def merge(left: List[T], right: List[T]) -> List[T]:
    """Merge two sorted lists into a single sorted list."""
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


if __name__ == "__main__":
    sample = [38, 27, 43, 3, 9, 82, 10]
    print(sample)
    print(merge_sort(sample))
