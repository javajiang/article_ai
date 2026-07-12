# Zimeiti Article

An Obsidian plugin for content creators to extract article writing style from reference notes and generate new articles in the same style.

## Who It's For

- Newsletter and public account writers
- Xiaohongshu, Zhihu, and blog creators
- Editors and content operators
- Anyone who needs to distill article style and rewrite with consistency

## Core Features

- Single-note style distillation
- Multi-note style distillation
- Style-based article generation
- Distilled style saved to `文章风格库`
- Generated output saved to `生成稿`

## Folder Conventions

- `文章素材`: reference notes to analyze
- `文章风格库`: distilled style files
- `生成稿`: generated article output

## Install and Enable

### Step 1: Open Obsidian and add a Vault from the lower-left corner

Select the full Vault folder you received.

![Step 1 - Add Vault](images/step1-add-vault.png)

### Step 2: Click "Trust Author"

If the Vault includes plugins and settings, Obsidian will show a security prompt. Click "Trust Author" to continue.

![Step 2 - Trust Author](images/step2-trust-author.png)

### Step 3: Enable the plugin in Community Plugins

Find the article plugin in the Community Plugins list and turn it on.

![Step 3 - Enable Plugin](images/step3-enable-plugin.png)

### Step 4: Open plugin settings and enter your API Key

Go to the plugin settings page, fill in the `API Key` field, and save.

![Step 4 - Enter API Key](images/step4-input-api-key.png)

### Step 5: Open the usage guide

After enabling the plugin, open the article plugin documentation inside the Vault for the full workflow.

![Step 5 - Open Docs](images/step5-open-docs.png)

## Usage

1. Enter your API Key in plugin settings.
2. Open one or more notes.
3. Run `文章风格蒸馏` from the note menu.
4. Enter a style name.
5. For writing, right-click a folder and choose `生成文章`.
6. Fill in the title, requirements, and whether to use an existing style.
7. The result will be saved to `生成稿`.

## API Key and Recharge

- Visit `https://lingshuzhisuan.cn`
- Recharge your account and obtain an API Key there
- Paste the API Key into the plugin settings

## Release Assets

When publishing a GitHub Release, upload these files:

- `main.js`
- `manifest.json`
- `styles.css`
