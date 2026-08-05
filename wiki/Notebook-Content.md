# Notebook Content

## `content/02-getting-started/jupyter_notebooks.ipynb`

A tutorial chapter titled **"Jupyter Notebooks"**, added to the repo on 2026-03-27 through Google Colab (commit message `Created using Colab`; the notebook carries `metadata.colab`). Its metadata declares a Python 3 kernel and `language_info.version` 3.7.0.

### Origin

The notebook is **not original to this repository**. Its embedded images point at `github.com/shanellis/pythonbook/blob/master/content/images/...`, and the `content/02-getting-started/` path mirrors that book's layout — it is chapter 2 of an introductory Python course/Jupyter Book, copied here as coursework. This is why GitHub reports the repository's primary language as *Jupyter Notebook*: the notebook is by far the largest tracked file.

### What it teaches

- **Cells** as the notebook's organizational unit, and running them with `Shift + Enter`.
- **Markdown cells**: italics/bold, headers, ordered and unordered lists.
- **Code cells**: comments, variable assignment (`a = 1`, `b = 2`), output below the cell, and the fact that a bare variable on the last line auto-displays without `print()`.
- **Execution state**: `In [ ]` vs `In [n]` vs `In [*]`, and the point that cells can be run in any order — execution *order*, not top-to-bottom position, determines the namespace.
- **Documentation access**: `abs?` for docs, `??` for source.
- **Autocomplete** via tab.
- **The browser and localhost**: notebooks are served locally, not hosted on the web.
- **The kernel**: what executes the code and holds the namespace; clearing/restarting it wipes variables.
- **Exercises**: multiple-choice and hands-on questions on Markdown formatting and lists.

### Notes for readers

- A couple of code cells are empty and some are illustrative snippets (e.g. `ra` / `ran` for demonstrating tab completion), so a straight "Run All" is not meaningful.
- The image links are external and depend on the upstream `shanellis/pythonbook` repository remaining available.
- The chapter is unrelated to the Python modules at the repository root; the two bodies of content simply coexist.

### Opening it

```bash
pip install notebook          # or jupyterlab
jupyter notebook content/02-getting-started/jupyter_notebooks.ipynb
```

GitHub also renders it in the browser, and it can be opened directly in Google Colab.
