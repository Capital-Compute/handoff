# Select a local Git diff

- With no base argument, use `git --no-pager diff --no-ext-diff --no-textconv HEAD --` to inspect the net staged and unstaged tracked changes. If the repository has no commits yet, inspect its staged and unstaged patches separately. Include untracked files only if the user asks.
- With a base argument, verify that it resolves to a local commit with `git rev-parse --verify --end-of-options` and the ref with `^{commit}` appended. Treat the ref as one shell argument and never execute it as code. Use `git --no-pager diff --no-ext-diff --no-textconv <verified-commit>...HEAD --`. This scope covers committed branch changes. If the base is invalid or lacks a common ancestor, report that and ask for a valid local ref.
- Do not fetch or switch branches. If the selected diff is empty, state which scope you checked.
