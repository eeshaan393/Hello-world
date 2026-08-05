# Repository Overview

## File map

```
Hello-world/
├── helloworld                       # the original script (no .py extension)
├── merge_sort.py                    # standalone merge sort
├── sorting_algorithms.py            # 10 sorting algorithms + name→function registries
├── test_sorting_algorithms.py       # unittest suite driving the registries
├── content/
│   └── 02-getting-started/
│       └── jupyter_notebooks.ipynb  # course chapter on Jupyter notebooks
└── wiki/                            # this documentation
```

### `helloworld`

Two `print` statements (a name and a student ID). It has **no file extension**, so it is not importable as a module, and its second line is indented, which means `python3 helloworld` raises `IndentationError`. See [Known issues](Development-Guide#known-issues).

### `merge_sort.py`

The first algorithm added to the repo: `merge_sort(items)` and `merge(left, right)`, plus a `__main__` demo. Functionally superseded by the `merge_sort` inside `sorting_algorithms.py` but kept as its own file, so the repo currently has two independent merge sort implementations.

### `sorting_algorithms.py`

The main body of code. See [Sorting Algorithms](Sorting-Algorithms).

### `test_sorting_algorithms.py`

Five `unittest` test methods. Rather than naming each algorithm, they iterate the `COMPARISON_SORTS` and `INTEGER_SORTS` dictionaries and compare each function's output to the built-in `sorted()` — so a newly registered algorithm is tested automatically. Coverage: hand-picked edge cases (empty, single element, already sorted, reverse sorted, all-equal, negatives, duplicates), seeded random integers, non-mutation of the input, strings (comparison sorts only), and seeded random floats (`bucket_sort`).

### `content/02-getting-started/jupyter_notebooks.ipynb`

Not written for this repo — see [Notebook Content](Notebook-Content).

## Repository metadata

| Field | Value |
| --- | --- |
| Owner / name | `eeshaan393` / `Hello-world` |
| Default branch | `main` |
| Visibility | Public |
| Description | *(none set)* |
| License | *(none)* — all rights reserved by default |
| Wiki | Enabled |
| Size | ~7 KB of tracked content plus the notebook |

Notably absent: `README.md`, `LICENSE`, `.gitignore`, `requirements.txt`/`pyproject.toml`, `.github/workflows/`, and any linter or formatter configuration. Nothing in the repo pins a Python version; the code targets Python 3 generally (type hints use `typing.List`/`typing.Dict`, so it works on 3.5+).

## History

| Commit | Date | What happened |
| --- | --- | --- |
| `510acef` | 2024-02-23 | `heeloworld` — repository created with the `helloworld` script |
| `bc70677` | 2026-03-27 | `Created using Colab` — the Jupyter chapter added via Google Colab |
| `4d527b0` | 2026-08-05 | Merge sort added (PR #1) |
| `7809b1c` | 2026-08-05 | Sorting algorithm collection + tests added (PR #2) |

The gaps between commits are large: the repo is used occasionally for coursework and experiments rather than continuous development. Contribution has been through short-lived branches merged into `main` via pull request (`devin/<timestamp>-<topic>` naming for the recent ones).
