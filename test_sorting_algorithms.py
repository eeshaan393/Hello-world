"""Tests for the sorting algorithms, checked against the built-in `sorted`."""

import random
import unittest

from sorting_algorithms import (
    COMPARISON_SORTS,
    INTEGER_SORTS,
    bucket_sort,
)

INT_CASES = [
    [],
    [1],
    [2, 1],
    [1, 2, 3, 4, 5],
    [5, 4, 3, 2, 1],
    [3, 3, 3, 3],
    [38, 27, 43, 3, 9, 82, 10],
    [-5, 12, 0, -100, 7, 7, -5],
]


class TestSortingAlgorithms(unittest.TestCase):
    def test_integer_cases(self) -> None:
        for name, sort in {**COMPARISON_SORTS, **INTEGER_SORTS}.items():
            for case in INT_CASES:
                with self.subTest(sort=name, case=case):
                    self.assertEqual(sort(case), sorted(case))

    def test_random_integers(self) -> None:
        random.seed(0)
        for name, sort in {**COMPARISON_SORTS, **INTEGER_SORTS}.items():
            for _ in range(20):
                case = [random.randint(-50, 50) for _ in range(random.randint(0, 40))]
                with self.subTest(sort=name):
                    self.assertEqual(sort(case), sorted(case))

    def test_input_is_not_mutated(self) -> None:
        for name, sort in {**COMPARISON_SORTS, **INTEGER_SORTS}.items():
            case = [4, 1, 3, 2]
            with self.subTest(sort=name):
                sort(case)
                self.assertEqual(case, [4, 1, 3, 2])

    def test_comparison_sorts_handle_strings(self) -> None:
        case = ["pear", "apple", "fig", "apple", "banana"]
        for name, sort in COMPARISON_SORTS.items():
            with self.subTest(sort=name):
                self.assertEqual(sort(case), sorted(case))

    def test_bucket_sort_floats(self) -> None:
        random.seed(1)
        for _ in range(20):
            case = [random.uniform(-10, 10) for _ in range(random.randint(0, 40))]
            self.assertEqual(bucket_sort(case), sorted(case))


if __name__ == "__main__":
    unittest.main()
