# Bidirectional Links for Obsidian

An Obsidian plugin to automatically maintain bidirectional links in your notes' frontmatter (YAML properties) based on custom rules.

[日本語ドキュメントはこちら](README-ja.md)

![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)
<a href="https://www.buymeacoffee.com/Keito.8000" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" style="height: 60px !important;width: 217px !important;" ></a>

## Features

- **Rule-based Linking**: Define pairs of properties (e.g., `parent` ⇔ `child`) to automatically sync.
- **Auto-Run**: Automatically adds the reverse link when you modify a file (Optional).
- **Manual Check**: Run a command to scan your entire vault and fix missing links.
- **Duplicate Prevention**: Intelligently appends links without creating duplicates.
- **Safety First**:
    - Prevents circular rule definitions.
    - Warns instead of overwriting disjoint types (e.g., trying to write a list into a scalar text field).

## How it works

1. You define a rule: `cause` ⇔ `result`.
2. You create **Note A** with:
   ```yaml
   cause: [[Note B]]
   ```
3. The plugin automatically updates **Note B** to have:
   ```yaml
   result:
     - [[Note A]]
   ```

## Installation

1. Search for "Bidirectional Links" in Obsidian's Community Plugins (Coming soon!).
2. Or, install manually by copying `main.js`, `manifest.json`, and `styles.css` to `.obsidian/plugins/bidirectional-links/`.

## Configuration

### Rules
Go to **Settings > Bidirectional Links** to manage your rules.
A rule consists of two keys, `Left Key` and `Right Key`. The relationship is symmetric.

- **Example 1**: `parent` ⇔ `child`
- **Example 2**: `related` ⇔ `related` (Self-referencing rule)

> [!NOTE]
> Target properties are created as **Lists**. If a target property already exists as a single text value, the plugin will warn you and skip it to prevent data corruption.

### Auto Run
Toggle **"Auto Run"** in settings to enable real-time updates as you edit your notes.

## Development

```bash
npm install
npm run dev  # Watch mode
npm run build # Build for production
```

## Author

**Keito-8000**

## License

MIT
