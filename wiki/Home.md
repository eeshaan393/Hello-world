# Hello-world Wiki

Complete context for the [`eeshaan393/Hello-world`](https://github.com/eeshaan393/Hello-world) repository: what it contains, how the parts relate, and how to run everything.

## What this repository is

A small personal learning repository. It has no single application; it is a collection of independent artifacts accumulated over time:

1. **A first "hello world" script** — the original commit that gave the repo its name.
2. **Borrowed Python-course content** — one Jupyter notebook chapter about how notebooks work.
3. **Sorting algorithm implementations** — a self-contained Python module plus a `unittest` suite.

There is no build system, no dependency manifest, no CI configuration, and no license file. Everything runs with a plain Python 3 interpreter and the standard library.

## Pages

| Page | Contents |
| --- | --- |
| [Repository Overview](Repository-Overview) | File-by-file map, repo metadata, history |
| [Sorting Algorithms](Sorting-Algorithms) | API reference, complexities, design decisions |
| [Notebook Content](Notebook-Content) | What `content/02-getting-started` covers and where it came from |
| [Development Guide](Development-Guide) | Running the code and tests, conventions, known issues |

## Quick facts

| | |
| --- | --- |
| Default branch | `main` |
| Visibility | Public |
| Primary language (GitHub) | Jupyter Notebook (by byte count — the notebook is the largest file) |
| Actual code language | Python 3 |
| Dependencies | None (standard library only) |
| Tests | `python3 -m unittest test_sorting_algorithms` |
| License | None declared |

## Quick start

```bash
git clone https://github.com/eeshaan393/Hello-world.git
cd Hello-world
python3 sorting_algorithms.py          # demo: every algorithm on one sample list
python3 -m unittest test_sorting_algorithms -v
```
