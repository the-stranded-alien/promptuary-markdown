# Promptuary Markdown

A private Markdown editor at markdown.promptuary.in, and the reference app of the family. Colour: violet. React 19 + Vite, Tailwind v4, plain JavaScript.
Follow `../CLAUDE.md` and the `promptuary` skill at the root. `Guidelines.md` is the detailed reference (standards, traps, release checklist), `ARCHITECTURE.md` the overview.

- **Names that hold people's work and can't change:** IndexedDB `markdown-workspace`, and every localStorage key that starts with `markdown-` (such as `markdown-files`, `markdown-app-settings`, `markdown-theme`, `markdown-annotations`). A backup carries them, so an old backup must always restore (`src/backup.js`).
- **`src/App.jsx`** owns the workspace state. New logic goes in its own module with a test, new interface in `src/components/`.
- **Themes** are in `src/themes.js` and `src/index.css`. A theme that sets its own `--accent` must be in the rule that sets `--accent-ink`, or accent text stays violet.
- **Exports ask no other server for anything.** Fonts and maths styles come from the app (`src/exportAssets.js`, `src/htmlExport.js`). A browser check opens an exported website and an HTML file and looks for outside links.
- **Offline:** `public/sw.js`; `vite.config.js` writes the list of files to keep and the build's id. Libraries used only by exports are saved on first use.
- **"Reload" message:** only for a new version or a file that is really gone (`src/main.jsx`), never for being offline.
- **Icons** from `src/icons.jsx` only. The logo and app icons are copies from `../brand/logos`; never edit them here.
- **Tooltips** use `data-tip` or `data-tooltip`, never `title=`. Dialogs use `ConfirmDialog`, `PromptDialog` and `ChoiceDialog`, never the browser's.
- **Release:** the same number in `src/version.js` and `package.json`, a `RELEASES` entry of at most four notes, and Help (`src/components/HelpDialog.jsx`) in the same commit.
- **Before calling anything done:** `npm run check && npm run test:browser`, then look at it. `OUT=<folder>` saves a picture of every checked screen.
