# Bidirectional Links for Obsidian

Obsidianのノートのフロントマター（YAMLプロパティ）にあるリンクを、カスタムルールに基づいて自動的に双方向同期するプラグインです。

[English README is here](README.md)

<a href="https://www.buymeacoffee.com/Keito.8000" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" style="height: 60px !important;width: 217px !important;" ></a>

## 特徴

- **ルールベースのリンク**: プロパティのペア（例：`parent` ⇔ `child`）を定義して自動同期します。
- **自動実行 (Auto-Run)**: ファイルを編集（保存）したタイミングで、自動的に逆リンクを追加します（設定でON/OFF可能）。
- **手動チェック**: コマンドを実行して、保管庫全体のスキャンとリンク修正を一括で行えます。
- **重複防止**: 既存のリンクを確認し、重複を作成することなく追記します。
- **安全性**:
    - ルールの循環定義を防止します。
    - 型の不一致（テキストフィールドにリストを書き込もうとする等）がある場合は、上書きせずに警告を出します。

## 使い方

1. 設定画面でルールを定義します: `cause` ⇔ `result`
2. **Note A** を作成し、以下のように入力します:
   ```yaml
   cause: [[Note B]]
   ```
3. プラグインが自動的に **Note B** を更新し、以下を追記します:
   ```yaml
   result:
     - [[Note A]]
   ```

## インストール

1. ObsidianのCommunity Pluginsで "Bidirectional Links" を検索します（公開後）。
2. または、手動でインストールする場合、`main.js`, `manifest.json`, `styles.css` を `.obsidian/plugins/bidirectional-links/` にコピーしてください。

## 設定

### ルール設定 (Rules)
**Settings > Bidirectional Links** からルールを管理できます。
ルールは `Left Key` と `Right Key` のペアで構成され、関係は対称（双方向）です。

- **例 1**: `parent` ⇔ `child`
- **例 2**: `related` ⇔ `related` (自己参照ルール)

> [!NOTE]
> ターゲットとなるプロパティは、Obsidian上で **List (リスト)** 型として定義されることを推奨します。
> もしターゲットプロパティが既に単体のテキスト値として存在している場合、データの破損を防ぐため、プラグインは警告を出してそのファイルの更新をスキップします。

### 自動実行 (Auto Run)
設定の **"Auto Run"** をONにすると、ノートを編集するたびにリアルタイムでリンク更新が行われます。

## 開発者向け (Development)

```bash
npm install
npm run dev  # 監視モード
npm run build # 本番ビルド
```

## 作者

**Keito-8000**

## ライセンス

MIT
