# Optional local tools

Core reasoning is dependency-free. For open choices in a thin brief, use one authorized stateless seed or continue with native exploration when shell use is unavailable. Commands are relative to the skill folder. Use `python3` on Unix-like systems and `python` or `py` on Windows. The examples use `python`.

```sh
python scripts/seed.py visual
python scripts/seed.py text --no-log
python scripts/seed.py idea --only verb
python scripts/seed.py visual --keep "method=x-ray image"
```

Default and --no-log modes never read, write or migrate persistent state. Seeds use system randomness. If the user explicitly opts in, use a private absolute SQLite file outside the checkout, with a distinct file for each project and an existing parent directory. The tools reject paths within a Git checkout:

```sh
python scripts/seed.py visual --history "/absolute/private/project.sqlite3"
python scripts/moves.py --history "/absolute/private/project.sqlite3" show
python scripts/moves.py --history "/absolute/private/project.sqlite3" add "offset typography, sparse print marks"
```

Record only abstract creative moves, never prompts, names, private facts or project content. Custom kept values are excluded from seed history. History is capped at 300 entries and transactional. Do not migrate upstream history, commit/upload the database, or enable persistence on shared runners. Use a private directory. If history is unavailable, continue statelessly.

```sh
python scripts/rough.py input.svg new-output.svg --amount 0.8 --seed 42
python scripts/check.py input.svg --out new-preview-directory --min-text 0.6
```

Only process trusted, locally authored static SVGs. Public wrappers reject external resources, active content, unsupported CSS and oversized/deep files, stage sanitized XML, enforce worker timeouts and refuse to overwrite outputs. These are defense-in-depth checks, not a security sandbox. Never bypass them through private workers. Roughen only handmade assets; inspect both original and result. The checker uses optional NumPy, Pillow and rsvg-convert or CairoSVG/Cairo. Do not install automatically; use an explicitly authorized isolated environment. Inspect generated full/small previews; SVG heuristics are not WCAG or browser QA. Unsupported assets require a suitable native workflow.
