# Development Guide

## Requirements

Python 3 only — no third-party packages, no virtual environment needed. (`typing.List`/`typing.Dict` annotations mean the code also runs on older 3.x releases.) Jupyter is needed only to open the notebook.

## Running things

```bash
python3 sorting_algorithms.py                       # demo table: every algorithm on one sample list
python3 merge_sort.py                               # standalone merge sort demo
python3 -m unittest test_sorting_algorithms -v      # the test suite
python3 -m unittest discover                        # same, via discovery
```

Expected demo output — each algorithm produces the identical sorted list:

```
input           [38, 27, 43, 3, 9, 82, 10, -5, 27]
bubble_sort     [-5, 3, 9, 10, 27, 27, 38, 43, 82]
...
bucket_sort     [-5, 3, 9, 10, 27, 27, 38, 43, 82]
```

## Testing approach

`test_sorting_algorithms.py` treats the built-in `sorted()` as the oracle and iterates the registries in `sorting_algorithms.py` instead of naming algorithms individually. Two consequences:

- **Registering a function is enough to get it tested.** Add it to `COMPARISON_SORTS` (works on any orderable type) or `INTEGER_SORTS` (integers only) and every existing test method covers it.
- **Failures are identified by `subTest`.** Output names the algorithm and the failing case, so one broken implementation does not hide the others.

Random cases use `random.seed(...)`, so failures are reproducible.

## Adding an algorithm

1. Write `def my_sort(items: List[T]) -> List[T]:` in `sorting_algorithms.py`, returning a new list and leaving `items` untouched (start from `result = list(items)` for in-place styles).
2. Use only `<` for comparisons if it should work on arbitrary orderable types.
3. Give it a one-line docstring stating the idea and the complexity, matching the existing style.
4. Add it to the appropriate registry dict.
5. Run the test suite — no new test code required.
6. Document it in [Sorting Algorithms](Sorting-Algorithms).

## Conventions observed in the code

- Type hints on all public functions; `T = TypeVar("T")` for element types.
- Private helpers prefixed with `_` (`_merge`, `_sift_down`, `_radix_sort_non_negative`).
- Short docstrings; comments are rare — names carry the meaning.
- Each module guarded by `if __name__ == "__main__":` for a runnable demo.
- No linter or formatter is configured; the code is written in a `black`-compatible style with 4-space indentation.

## Known issues

| Issue | Detail |
| --- | --- |
| `helloworld` does not run | Its second line is indented, so `python3 helloworld` raises `IndentationError: unexpected indent`. It also lacks a `.py` extension, so it cannot be imported. |
| Duplicate merge sort | `merge_sort.py` and `sorting_algorithms.merge_sort` are independent implementations of the same algorithm. |
| No `.gitignore` | `__pycache__/` directories created by running the tests are untracked but show up in `git status`. |
| No README or license | The repo has no landing description and no license, so reuse rights are undefined. |
| No CI | Tests only run when invoked manually; nothing verifies pull requests. |

## Suggested next steps

- Add a `README.md` pointing at this wiki, and a `.gitignore` with `__pycache__/`.
- Fix or remove `helloworld`.
- Add a GitHub Actions workflow running `python3 -m unittest discover` on push and pull request.
- Decide whether `merge_sort.py` should be deleted in favour of the module version.
- Choose a license if the code is meant to be reusable.
- Add searching algorithms or data structures alongside the sorts if the repo continues as an algorithms reference.
