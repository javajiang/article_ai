var global = globalThis;
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => ZimeitiArticlePlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian = require("obsidian");
var VIEW_TYPE_ZIMEITI = "zimeiti-article-guide";
var API_BASE_URL = "https://lingshuzhisuan.cn/";
var API_MODEL = "claude-sonnet-4-20250514";
var STYLE_LIBRARY_FOLDER = "\u6587\u7AE0\u98CE\u683C\u5E93";
var OUTPUT_FOLDER = "\u751F\u6210\u7A3F";
var ARTICLE_STYLE_START = "[ARTICLE_STYLE_START]";
var ARTICLE_STYLE_END = "[ARTICLE_STYLE_END]";
var DEFAULT_SETTINGS = {
  apiKey: "",
  styleLibraryFolder: "",
  outputFolder: ""
};
var ZimeitiArticlePlugin = class extends import_obsidian.Plugin {
  constructor() {
    super(...arguments);
    this.settings = DEFAULT_SETTINGS;
  }
  getStyleLibraryFolder() {
    return this.settings.styleLibraryFolder.trim() || STYLE_LIBRARY_FOLDER;
  }
  getOutputFolder() {
    return this.settings.outputFolder.trim() || OUTPUT_FOLDER;
  }
  async onload() {
    await this.loadSettings();
    this.registerView(VIEW_TYPE_ZIMEITI, (leaf) => new ZimeitiGuideView(leaf));
    this.addRibbonIcon("sparkles", "Open Zimeiti Article guide", async () => {
      await this.activateGuide();
    });
    this.addRibbonIcon("book-open", "Open article documentation", async () => {
      await this.openDocumentation();
    });
    this.addCommand({
      id: "open-zimeiti-article-guide",
      name: "Open article guide",
      callback: async () => this.activateGuide()
    });
    this.addCommand({
      id: "open-zimeiti-article-docs",
      name: "\u6253\u5F00\u6587\u7AE0\u63D2\u4EF6\u8BF4\u660E\u4E66",
      callback: async () => this.openDocumentation()
    });
    this.addCommand({
      id: "article-distill-current-note",
      name: "\u5F53\u524D\u7B14\u8BB0\u6587\u7AE0\u98CE\u683C\u84B8\u998F",
      callback: async () => {
        const file = this.app.workspace.getActiveFile();
        if (!file) return void new import_obsidian.Notice("\u8BF7\u5148\u6253\u5F00\u4E00\u7BC7\u7B14\u8BB0\u3002");
        await this.extractStyleToNote(file);
      }
    });
    this.addCommand({
      id: "article-distill-multiple-notes",
      name: "\u4ECE\u591A\u7BC7\u7B14\u8BB0\u6587\u7AE0\u98CE\u683C\u84B8\u998F",
      callback: async () => {
        new NoteSelectionModal(this.app, async (files) => {
          const name = await this.promptStyleName(files);
          if (!name) return void new import_obsidian.Notice("\u5DF2\u53D6\u6D88\u547D\u540D\u3002");
          await this.extractStyleFromFiles(files, name);
        }).open();
      }
    });
    this.addCommand({
      id: "article-generate-from-folder",
      name: "\u751F\u6210\u6587\u7AE0",
      callback: async () => {
        const file = this.app.workspace.getActiveFile();
        if (!file) return void new import_obsidian.Notice("\u8BF7\u5148\u5728\u6587\u4EF6\u5939\u4E2D\u9009\u62E9\u4E00\u4E2A\u7B14\u8BB0\u3002");
        const parent = this.app.vault.getAbstractFileByPath(file.parent?.path ?? "");
        if (parent instanceof import_obsidian.TFolder) await this.generateArticleFromFolder(parent);
      }
    });
    this.registerEvent(
      this.app.workspace.on("file-menu", (menu, file) => {
        if (file instanceof import_obsidian.TFile && file.extension === "md") {
          menu.addItem(
            (item) => item.setTitle("\u6587\u7AE0\u98CE\u683C\u84B8\u998F").setIcon("sparkles").onClick(async () => {
              const styleName = await this.promptStyleName([file]);
              if (!styleName) return void new import_obsidian.Notice("\u5DF2\u53D6\u6D88\u547D\u540D\u3002");
              await this.extractStyleToNote(file, styleName);
            })
          );
          return;
        }
        if (file instanceof import_obsidian.TFolder) {
          menu.addItem(
            (item) => item.setTitle("\u751F\u6210\u6587\u7AE0").setIcon("file-plus").onClick(async () => {
              await this.generateArticleFromFolder(file);
            })
          );
        }
      })
    );
    this.registerEvent(
      this.app.workspace.on("files-menu", (menu, files) => {
        const markdownFiles = files.filter((file) => file instanceof import_obsidian.TFile && file.extension === "md");
        if (markdownFiles.length === 0) return;
        menu.addItem(
          (item) => item.setTitle("\u6587\u7AE0\u98CE\u683C\u84B8\u998F").setIcon("sparkles").onClick(async () => {
            const styleName = await this.promptStyleName(markdownFiles);
            if (!styleName) return void new import_obsidian.Notice("\u5DF2\u53D6\u6D88\u547D\u540D\u3002");
            await this.extractStyleFromFiles(markdownFiles, styleName);
          })
        );
      })
    );
    this.registerEvent(
      this.app.workspace.on("editor-menu", (menu, editor, view) => {
        menu.addItem(
          (item) => item.setTitle("\u63D0\u53D6\u9009\u4E2D\u6587\u672C\u98CE\u683C").setIcon("text").onClick(async () => {
            if (view instanceof import_obsidian.MarkdownView) {
              await this.handleSelectedTextStyle(editor, view);
            }
          })
        );
      })
    );
    this.addSettingTab(new ZimeitiSettingTab(this.app, this));
  }
  async onunload() {
    this.app.workspace.detachLeavesOfType(VIEW_TYPE_ZIMEITI);
  }
  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }
  async saveSettings() {
    await this.saveData(this.settings);
  }
  async activateGuide() {
    let leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE_ZIMEITI)[0];
    if (!leaf) {
      leaf = this.app.workspace.getRightLeaf(false) ?? void 0;
      await leaf?.setViewState({ type: VIEW_TYPE_ZIMEITI, active: true });
    }
    if (leaf) this.app.workspace.revealLeaf(leaf);
  }
  async openDocumentation() {
    await this.openOrCreateNote(
      "\u6587\u7AE0\u63D2\u4EF6\u8BF4\u660E.md",
      [
        "# Zimeiti Article \u8BF4\u660E\u4E66",
        "",
        "\u9762\u5411\u5185\u5BB9\u521B\u4F5C\u8005\u7684 Obsidian \u63D2\u4EF6\uFF0C\u7528\u4E8E\u84B8\u998F\u5BF9\u6807\u6587\u7AE0\u98CE\u683C\uFF0C\u5E76\u57FA\u4E8E\u98CE\u683C\u4EFF\u5199\u65B0\u6587\u7AE0\u3002",
        "",
        "## \u9002\u7528\u4EBA\u7FA4",
        "- \u516C\u4F17\u53F7\u4F5C\u8005",
        "- \u5C0F\u7EA2\u4E66/\u77E5\u4E4E/\u535A\u5BA2\u5185\u5BB9\u521B\u4F5C\u8005",
        "- \u65B0\u5A92\u4F53\u7F16\u8F91",
        "- \u9700\u8981\u6279\u91CF\u5BF9\u6807\u6587\u7AE0\u98CE\u683C\u7684\u4EBA",
        "",
        "## \u6838\u5FC3\u80FD\u529B",
        "- \u5355\u7BC7\u6587\u7AE0\u98CE\u683C\u84B8\u998F",
        "- \u591A\u7BC7\u6587\u7AE0\u98CE\u683C\u84B8\u998F",
        "- \u57FA\u4E8E\u98CE\u683C\u751F\u6210\u6587\u7AE0",
        "- \u98CE\u683C\u7ED3\u679C\u4FDD\u5B58\u5230 `\u6587\u7AE0\u98CE\u683C\u5E93`",
        "- \u751F\u6210\u7ED3\u679C\u4FDD\u5B58\u5230 `\u751F\u6210\u7A3F`"
      ].join("\n")
    );
  }
  async openOrCreateNote(path, content) {
    const normalized = path.replace(/^\/+/, "");
    let file = this.app.vault.getAbstractFileByPath(normalized);
    if (!(file instanceof import_obsidian.TFile)) {
      await this.ensureOutputNote(normalized, content);
      file = this.app.vault.getAbstractFileByPath(normalized);
    }
    if (file instanceof import_obsidian.TFile) {
      const leaf = this.app.workspace.getLeaf(true);
      await leaf.openFile(file);
      this.app.workspace.revealLeaf(leaf);
    }
  }
  async ensureFileExists(file) {
    return await this.app.vault.adapter.exists(file.path);
  }
  async extractStyleToNote(file, styleName) {
    new import_obsidian.Notice("\u6587\u7AE0\u98CE\u683C\u84B8\u998F\u5904\u7406\u4E2D...");
    if (!await this.ensureFileExists(file)) {
      return void new import_obsidian.Notice(`\u5DF2\u8DF3\u8FC7\u4E0D\u5B58\u5728\u7684\u7B14\u8BB0\uFF1A${file.basename}`);
    }
    const content = await this.app.vault.cachedRead(file);
    const result = await this.requestStyleExtraction(content, styleName ?? file.basename);
    await this.ensureOutputNote(`${STYLE_LIBRARY_FOLDER}/${this.normalizeFileName(styleName ?? file.basename)}.md`, result);
    new import_obsidian.Notice("\u98CE\u683C\u89C4\u5219\u5DF2\u4FDD\u5B58\u3002");
  }
  async extractStyleFromFiles(files, styleName) {
    new import_obsidian.Notice("\u6587\u7AE0\u98CE\u683C\u84B8\u998F\u5904\u7406\u4E2D...");
    const contents = [];
    const validFiles = [];
    const missingFiles = [];
    for (const file of files) {
      if (await this.ensureFileExists(file)) validFiles.push(file);
      else missingFiles.push(file);
    }
    if (missingFiles.length > 0) {
      new import_obsidian.Notice(`\u5DF2\u8DF3\u8FC7 ${missingFiles.length} \u7BC7\u4E0D\u5B58\u5728\u7684\u7B14\u8BB0\u3002`);
    }
    if (validFiles.length === 0) {
      return void new import_obsidian.Notice("\u6CA1\u6709\u53EF\u7528\u7684\u7B14\u8BB0\u6587\u4EF6\u3002");
    }
    for (const file of validFiles) {
      const content = await this.app.vault.cachedRead(file);
      contents.push(`## ${file.basename}

${content}`);
    }
    const result = await this.requestStyleExtraction(contents.join("\n\n"), styleName);
    await this.ensureOutputNote(
      `${STYLE_LIBRARY_FOLDER}/${this.normalizeFileName(styleName)}.md`,
      this.wrapStyleSkill(styleName, validFiles, result)
    );
    new import_obsidian.Notice("\u98CE\u683C skill \u5DF2\u4FDD\u5B58\u3002");
  }
  async handleSelectedTextStyle(editor, view) {
    const selection = editor.getSelection().trim();
    if (!selection) return void new import_obsidian.Notice("\u8BF7\u5148\u9009\u4E2D\u6587\u672C\u3002");
    const file = view.file;
    const noteName = file?.basename ?? "selected-text";
    if (file && !await this.ensureFileExists(file)) {
      return void new import_obsidian.Notice(`\u5DF2\u8DF3\u8FC7\u4E0D\u5B58\u5728\u7684\u7B14\u8BB0\uFF1A${file.basename}`);
    }
    const result = await this.requestStyleExtraction(selection, noteName);
    await this.ensureOutputNote(`${STYLE_LIBRARY_FOLDER}/${noteName}-selection-style.md`, result);
    new import_obsidian.Notice("\u9009\u4E2D\u6587\u672C\u98CE\u683C\u84B8\u998F\u5DF2\u4FDD\u5B58\u3002");
  }
  async generateArticleFromFolder(folder) {
    const options = await this.promptArticleGeneration(folder, folder.path);
    if (!options) return void new import_obsidian.Notice("\u5DF2\u53D6\u6D88\u751F\u6210\u3002");
    let styleContent = "";
    if (options.stylePath) {
      if (!await this.ensureFileExists(options.stylePath)) {
        new import_obsidian.Notice(`\u5DF2\u8DF3\u8FC7\u4E0D\u5B58\u5728\u7684\u98CE\u683C\u6587\u4EF6\uFF1A${options.stylePath.basename}`);
      } else {
        styleContent = await this.app.vault.cachedRead(options.stylePath);
      }
    }
    new import_obsidian.Notice("\u6587\u7AE0\u751F\u6210\u5904\u7406\u4E2D...");
    const result = await this.requestArticleGeneration(folder.name, {
      title: options.title,
      userRequest: options.userRequest,
      styleName: options.styleName,
      styleContent
    });
    const outputFolder = (options.outputFolder || folder.path || this.getOutputFolder()).replace(/^\/+/, "");
    const outputName = this.normalizeFileName(options.title.trim() || `${folder.name}-generated`);
    await this.ensureOutputNote(`${outputFolder}/${outputName}.md`, result);
    new import_obsidian.Notice("\u751F\u6210\u6587\u7AE0\u5DF2\u4FDD\u5B58\u3002");
  }
  async promptStyleName(files) {
    const defaultName = files.length === 1 ? files[0].basename : "\u65B0\u98CE\u683C";
    return await new Promise((resolve) => new StyleNameModal(this.app, defaultName, files.length, resolve).open());
  }
  async promptArticleGeneration(folder, defaultOutputFolder = "") {
    const styleFiles = this.app.vault.getMarkdownFiles().filter((item) => item.path.startsWith(`${this.getStyleLibraryFolder()}/`)).sort((a, b) => a.basename.localeCompare(b.basename));
    return await new Promise((resolve) => new ArticleGenerationModal(this.app, "", defaultOutputFolder || folder.path, styleFiles, resolve).open());
  }
  async requestStyleExtraction(content, noteName) {
    const prompt = [
      `\u8BF7\u5206\u6790\u4E0B\u9762\u8FD9\u7BC7\u6587\u7AE0\u7684\u5199\u4F5C\u98CE\u683C\u5E76\u8FDB\u884C\u98CE\u683C\u84B8\u998F\uFF0C\u6587\u4EF6\u540D\u662F\u300A${noteName}\u300B\u3002`,
      "\u8BF7\u4E0D\u8981\u8F93\u51FA\u56FA\u5B9A\u6A21\u677F\u5F0F\u7684\u6BB5\u843D\u540D\uFF0C\u6BD4\u5982\u201C\u7B2C1\u6BB5\u201D\u201C\u7B2C2\u6BB5\u201D\u3002",
      "\u8BF7\u8F93\u51FA\u4E3A\u7ED3\u6784\u5316 Markdown\uFF0C\u5FC5\u987B\u5305\u542B\u8FD9\u4E9B\u90E8\u5206\uFF1A",
      `1. \u98CE\u683C\u5757\u5FC5\u987B\u653E\u5728\u56FA\u5B9A\u6807\u8BB0\u4E2D\uFF1A${ARTICLE_STYLE_START} \u548C ${ARTICLE_STYLE_END}`,
      "2. \u5B8C\u6574\u98CE\u683C\u5206\u6790",
      "3. \u6587\u7AE0\u7ED3\u6784 / \u5199\u4F5C\u65B9\u5F0F",
      "4. \u4FE1\u606F\u63A8\u8FDB\u903B\u8F91",
      "5. \u6807\u9898\u98CE\u683C",
      "6. \u5F00\u5934\u65B9\u5F0F",
      "7. \u8BED\u6C14\u7279\u70B9",
      "8. \u53E5\u5B50\u957F\u77ED\u7279\u5F81",
      "9. \u5E38\u89C1\u8868\u8FBE\u65B9\u5F0F",
      "10. \u6587\u7AE0\u76EE\u7684 / \u9002\u7528\u573A\u666F",
      "11. \u76EE\u6807\u8BFB\u8005",
      "12. \u8BC1\u636E / \u4F8B\u5B50\u4F7F\u7528\u65B9\u5F0F",
      "13. \u5199\u4F5C\u8FB9\u754C / \u7981\u5FCC",
      "14. \u53EF\u590D\u7528\u5199\u4F5C\u89C4\u5219",
      "",
      "\u8981\u6C42\uFF1A",
      `- ${ARTICLE_STYLE_START} \u548C ${ARTICLE_STYLE_END} \u5FC5\u987B\u539F\u6837\u8F93\u51FA\uFF0C\u4E0D\u8981\u6539\u5199\u3002`,
      "- \u98CE\u683C\u5757\u5185\u53EA\u4FDD\u7559\u538B\u7F29\u540E\u7684\u53EF\u590D\u7528\u89C4\u5219\uFF0C\u4E0D\u8981\u5199\u5206\u6790\u5E9F\u8BDD\u3002",
      "- \u6BCF\u4E2A\u5B57\u6BB5\u5185\u5BB9\u5FC5\u987B\u538B\u7F29\u8868\u8FBE\uFF0C\u9002\u5408\u540E\u7EED\u76F4\u63A5\u7528\u4E8E\u5199\u4F5C\u751F\u6210\u3002",
      "- \u6587\u7AE0\u7ED3\u6784 / \u5199\u4F5C\u65B9\u5F0F\u8981\u63CF\u8FF0\u6574\u4F53\u5199\u6CD5\uFF0C\u4E0D\u8981\u5199\u6210\u56FA\u5B9A\u6BB5\u843D\u6A21\u677F\u3002",
      "\u6587\u7AE0\u5185\u5BB9\uFF1A",
      content
    ].join("\n");
    return this.runChatCompletion([{ role: "system", content: "\u4F60\u662F\u4E2D\u6587\u5185\u5BB9\u98CE\u683C\u5206\u6790\u52A9\u624B\u3002" }, { role: "user", content: prompt }], `# ${noteName} \u98CE\u683C\u89C4\u5219`);
  }
  async requestArticleGeneration(noteName, options) {
    const extractedStyle = this.extractArticleStyleBlock(options.styleContent);
    const styleBlock = extractedStyle.trim() ? ["\u98CE\u683C\u89C4\u5219\uFF1A", `\u98CE\u683C\u540D\u79F0\uFF1A${options.styleName}`, extractedStyle.trim()].join("\n") : "\u98CE\u683C\u89C4\u5219\uFF1A\n\uFF08\u672A\u9009\u62E9\u98CE\u683C\uFF09";
    const prompt = [
      "\u4F60\u662F\u4E00\u4E2A\u4E2D\u6587\u6587\u7AE0\u751F\u6210\u52A9\u624B\u3002",
      "",
      "\u8BF7\u6839\u636E\u7528\u6237\u9700\u6C42\u751F\u6210\u4E00\u7BC7\u539F\u521B\u6587\u7AE0\u3002",
      "\u5982\u679C\u63D0\u4F9B\u4E86\u98CE\u683C\u89C4\u5219\uFF0C\u8BF7\u540C\u65F6\u9075\u5FAA\u98CE\u683C\u89C4\u5219\uFF1B\u5982\u679C\u6CA1\u6709\u63D0\u4F9B\u98CE\u683C\u89C4\u5219\uFF0C\u5C31\u6309\u901A\u7528\u9AD8\u8D28\u91CF\u5199\u4F5C\u751F\u6210\u3002",
      "",
      styleBlock,
      "",
      "\u7528\u6237\u9700\u6C42\uFF1A",
      options.userRequest.trim(),
      "",
      "\u5199\u4F5C\u8981\u6C42\uFF1A",
      "- \u5185\u5BB9\u5FC5\u987B\u56F4\u7ED5\u7528\u6237\u9700\u6C42\u5C55\u5F00\uFF0C\u4E0D\u80FD\u504F\u9898\u3002",
      "- \u5982\u679C\u63D0\u4F9B\u4E86\u98CE\u683C\u89C4\u5219\uFF0C\u5FC5\u987B\u9075\u5FAA\u5176\u4E2D\u7684\u6807\u9898\u98CE\u683C\u3001\u5F00\u5934\u65B9\u5F0F\u3001\u8BED\u6C14\u7279\u70B9\u3001\u6587\u7AE0\u7ED3\u6784/\u5199\u4F5C\u65B9\u5F0F\u3001\u53E5\u5B50\u957F\u77ED\u7279\u5F81\u3001\u5E38\u89C1\u8868\u8FBE\u65B9\u5F0F\u548C\u4FE1\u606F\u63A8\u8FDB\u903B\u8F91\u3002",
      "- \u5982\u679C\u6CA1\u6709\u63D0\u4F9B\u98CE\u683C\u89C4\u5219\uFF0C\u5C31\u4E0D\u8981\u5F3A\u884C\u6A21\u4EFF\u7279\u5B9A\u98CE\u683C\uFF0C\u76F4\u63A5\u751F\u6210\u81EA\u7136\u3001\u6E05\u6670\u3001\u53EF\u8BFB\u6027\u5F3A\u7684\u6587\u7AE0\u3002",
      "- \u4E0D\u8981\u590D\u8FF0\u98CE\u683C\u89C4\u5219\u672C\u8EAB\u3002",
      "- \u6587\u7AE0\u5FC5\u987B\u539F\u521B\uFF0C\u4E0D\u8981\u590D\u7528\u73B0\u6210\u6587\u672C\u3002",
      "- \u9002\u5408\u788E\u7247\u5316\u9605\u8BFB\uFF0C\u4F7F\u7528\u591A\u6BB5\u843D\u3001\u77ED\u53E5\u5B50\u3002",
      "- \u6BCF\u4E00\u6BB5\u53EA\u8868\u8FBE\u4E00\u4E2A\u6838\u5FC3\u610F\u601D\uFF0C\u907F\u514D\u5927\u6BB5\u5806\u53E0\u3002",
      options.title.trim() ? `- \u7528\u6237\u63D0\u4F9B\u4E86\u6807\u9898\u300A${options.title.trim()}\u300B\uFF0C\u6B63\u6587\u7B2C\u4E00\u884C\u5FC5\u987B\u539F\u6837\u4F7F\u7528\u8FD9\u4E2A\u6807\u9898\u3002` : "- \u7528\u6237\u672A\u63D0\u4F9B\u6807\u9898\u65F6\uFF0C\u8BF7\u4F60\u81EA\u5DF1\u751F\u6210\u4E00\u4E2A\u5408\u9002\u6807\u9898\u3002",
      "",
      "\u8F93\u51FA\u683C\u5F0F\uFF1A",
      "1. \u6807\u9898",
      "2. \u6B63\u6587",
      "",
      `\u5F53\u524D\u53C2\u8003\u6587\u4EF6\u540D\uFF1A${noteName}`
    ].join("\n");
    return this.runChatCompletion([{ role: "system", content: "\u4F60\u662F\u4E2D\u6587\u6587\u7AE0\u751F\u6210\u52A9\u624B\u3002" }, { role: "user", content: prompt }], `# ${options.title || noteName} \u751F\u6210\u7A3F`);
  }
  extractArticleStyleBlock(markdown) {
    const content = String(markdown || "").trim();
    if (!content) return "";
    const start = content.indexOf(ARTICLE_STYLE_START);
    const end = content.indexOf(ARTICLE_STYLE_END);
    if (start !== -1 && end !== -1 && end > start) {
      return content.slice(start + ARTICLE_STYLE_START.length, end).trim();
    }
    return content;
  }
  async runChatCompletion(messages, fallbackTitle) {
    if (!this.settings.apiKey) {
      throw new import_obsidian.Notice("\u8BF7\u5148\u5728\u63D2\u4EF6\u8BBE\u7F6E\u4E2D\u586B\u5199 API Key\u3002");
    }
    try {
      const response = await fetch(this.normalizeBaseUrl(API_BASE_URL), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.settings.apiKey}`
        },
        body: JSON.stringify({
          model: API_MODEL,
          messages,
          max_tokens: 16e3,
          thinking: { type: "enabled", budget_tokens: 10240 }
        })
      });
      if (!response.ok) {
        const detail = await response.text();
        throw new Error(`HTTP ${response.status}: ${detail}`);
      }
      const data = await response.json();
      const content = this.extractMessageContent(data);
      if (!content) {
        throw new Error("Model response is empty.");
      }
      return content;
    } catch (error) {
      console.error("Zimeiti article request failed", error);
      const detail = error instanceof Error ? error.message : String(error);
      new import_obsidian.Notice(`\u6A21\u578B\u8C03\u7528\u5931\u8D25\uFF1A${detail}`);
      return `${fallbackTitle}

\u6A21\u578B\u8C03\u7528\u5931\u8D25\uFF1A${detail}`;
    }
  }
  normalizeBaseUrl(baseUrl) {
    const trimmed = baseUrl.trim().replace(/\/+$/, "");
    if (trimmed.endsWith("/v1/chat/completions") || trimmed.endsWith("/chat/completions")) {
      return trimmed;
    }
    if (trimmed.endsWith("/v1")) {
      return `${trimmed}/chat/completions`;
    }
    return `${trimmed}/v1/chat/completions`;
  }
  extractMessageContent(data) {
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content === "string") {
      return content.trim();
    }
    if (Array.isArray(content)) {
      return content.map((part) => part?.type === "text" || typeof part?.text === "string" ? part.text ?? "" : "").join("").trim();
    }
    return "";
  }
  wrapStyleSkill(styleName, files, body) {
    return [`---`, `name: ${styleName}`, `type: style-skill`, `source_notes:`, ...files.map((file) => `- ${file.path}`), `---`, ``, `# \u98CE\u683C\u6280\u80FD\uFF1A${styleName}`, ``, body.trim()].join("\n");
  }
  normalizeFileName(name) {
    return name.trim().replace(/[\\/:*?"<>|]/g, "-").replace(/\s+/g, "-");
  }
  async ensureOutputNote(path, content) {
    const normalized = path.replace(/^\/+/, "");
    const parent = normalized.split("/").slice(0, -1).join("/");
    if (parent && !this.app.vault.getAbstractFileByPath(parent)) await this.app.vault.createFolder(parent);
    const existing = this.app.vault.getAbstractFileByPath(normalized);
    if (existing instanceof import_obsidian.TFile) return void await this.app.vault.modify(existing, content);
    await this.app.vault.create(normalized, content);
  }
};
var ZimeitiGuideView = class extends import_obsidian.ItemView {
  getViewType() {
    return VIEW_TYPE_ZIMEITI;
  }
  getDisplayText() {
    return "Zimeiti Article";
  }
  getIcon() {
    return "sparkles";
  }
  async onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h2", { text: "Zimeiti Article" });
    contentEl.createEl("p", { text: "\u6587\u7AE0\u63D2\u4EF6\uFF1A\u53EA\u8D1F\u8D23\u6587\u7AE0\u84B8\u998F\u4E0E\u6587\u7AE0\u751F\u6210\u3002", cls: "zimeiti-muted" });
  }
};
var ZimeitiSettingTab = class extends import_obsidian.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    new import_obsidian.Setting(containerEl).setName("API Key").addText((text) => text.setValue(this.plugin.settings.apiKey).onChange(async (value) => {
      this.plugin.settings.apiKey = value.trim();
      await this.plugin.saveSettings();
    }));
    new import_obsidian.Setting(containerEl).setName("\u98CE\u683C\u76EE\u5F55").addText((text) => text.setValue(this.plugin.settings.styleLibraryFolder).onChange(async (value) => {
      this.plugin.settings.styleLibraryFolder = value.trim();
      await this.plugin.saveSettings();
    }));
    new import_obsidian.Setting(containerEl).setName("\u8F93\u51FA\u76EE\u5F55").addText((text) => text.setValue(this.plugin.settings.outputFolder).onChange(async (value) => {
      this.plugin.settings.outputFolder = value.trim();
      await this.plugin.saveSettings();
    }));
  }
};
var NoteSelectionModal = class extends import_obsidian.Modal {
  constructor(app, onChoose) {
    super(app);
    this.onChoose = onChoose;
    this.allFiles = [];
    this.filteredFiles = [];
    this.selected = /* @__PURE__ */ new Set();
    this.committed = false;
  }
  onOpen() {
    const { contentEl, titleEl } = this;
    contentEl.empty();
    titleEl.empty();
    titleEl.addClass("zimeiti-note-modal-title");
    titleEl.createSpan({ text: "\u9009\u62E9\u7B14\u8BB0" });
    const actions = titleEl.createDiv({ cls: "zimeiti-note-modal-actions" });
    this.countEl = actions.createSpan({ cls: "zimeiti-note-modal-count", text: "\u5DF2\u9009 0 \u7BC7" });
    this.confirmBtn = actions.createEl("button", {
      cls: "zimeiti-note-modal-confirm",
      attr: { "aria-label": "\u786E\u8BA4\u63D0\u4EA4" }
    });
    this.confirmBtn.setText("\u2713");
    this.confirmBtn.disabled = true;
    this.confirmBtn.addEventListener("click", () => this.submit());
    this.allFiles = this.app.vault.getMarkdownFiles().filter((file) => !file.path.startsWith(`${STYLE_LIBRARY_FOLDER}/`));
    this.filteredFiles = [...this.allFiles];
    const searchWrap = contentEl.createDiv({ cls: "zimeiti-note-modal-search" });
    this.searchInput = searchWrap.createEl("input", {
      type: "search",
      placeholder: "\u641C\u7D22\u5E76\u52FE\u9009\u591A\u7BC7\u7B14\u8BB0"
    });
    this.searchInput.addEventListener("input", () => this.refreshResults());
    this.searchInput.addEventListener("keydown", (evt) => {
      if (evt.key === "Enter") {
        evt.preventDefault();
        this.submit();
      }
    });
    this.resultsEl = contentEl.createDiv({ cls: "zimeiti-note-modal-results" });
    this.emptyEl = this.resultsEl.createDiv({ cls: "zimeiti-note-modal-empty" });
    this.emptyEl.setText("\u6CA1\u6709\u5339\u914D\u5230\u7B14\u8BB0\u3002");
    this.refreshResults();
    window.setTimeout(() => this.searchInput.focus(), 0);
  }
  matchesQuery(file, query) {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return true;
    return file.path.toLowerCase().includes(normalized) || file.basename.toLowerCase().includes(normalized);
  }
  refreshResults() {
    const query = this.searchInput?.value ?? "";
    this.filteredFiles = this.allFiles.filter((file) => this.matchesQuery(file, query));
    this.renderResults();
    this.refreshCount();
  }
  renderResults() {
    this.resultsEl.empty();
    if (this.filteredFiles.length === 0) {
      this.resultsEl.appendChild(this.emptyEl);
      return;
    }
    for (const file of this.filteredFiles) {
      const row = this.resultsEl.createDiv({ cls: "zimeiti-note-modal-row" });
      if (this.selected.has(file)) row.addClass("is-selected");
      const main = row.createDiv({ cls: "zimeiti-note-modal-row-main" });
      main.createDiv({ cls: "zimeiti-note-modal-row-title", text: file.basename });
      main.createDiv({ cls: "zimeiti-note-modal-row-path", text: file.path });
      const mark = row.createDiv({ cls: "zimeiti-note-modal-row-mark" });
      mark.setText(this.selected.has(file) ? "\u2713" : "");
      row.addEventListener("click", () => this.toggleSelection(file));
    }
  }
  toggleSelection(file) {
    if (this.selected.has(file)) this.selected.delete(file);
    else this.selected.add(file);
    this.renderResults();
    this.refreshCount();
  }
  refreshCount() {
    this.countEl.setText(`\u5DF2\u9009 ${this.selected.size} \u7BC7`);
    this.confirmBtn.disabled = this.selected.size === 0;
  }
  submit() {
    if (this.selected.size === 0) {
      new import_obsidian.Notice("\u8BF7\u5148\u9009\u62E9\u81F3\u5C11\u4E00\u7BC7\u7B14\u8BB0\u3002");
      return;
    }
    this.committed = true;
    this.close();
  }
  onClose() {
    if (this.committed && this.selected.size > 0) {
      this.onChoose([...this.selected]);
    }
  }
};
var StyleNameModal = class extends import_obsidian.Modal {
  constructor(app, defaultName, noteCount, onSubmit) {
    super(app);
    this.defaultName = defaultName;
    this.noteCount = noteCount;
    this.onSubmit = onSubmit;
  }
  onOpen() {
    const { contentEl, titleEl } = this;
    contentEl.empty();
    titleEl.setText("\u8F93\u5165\u98CE\u683C\u540D\u79F0");
    contentEl.createEl("p", {
      text: `\u5F53\u524D\u5C06\u5BF9 ${this.noteCount} \u7BC7\u7B14\u8BB0\u8FDB\u884C\u6587\u7AE0\u98CE\u683C\u84B8\u998F\u3002`,
      cls: "zimeiti-muted"
    });
    this.inputEl = contentEl.createEl("input", {
      type: "text",
      value: this.defaultName,
      placeholder: "\u8BF7\u8F93\u5165\u98CE\u683C\u540D\u79F0"
    });
    this.inputEl.style.width = "100%";
    this.inputEl.style.marginTop = "12px";
    const actions = contentEl.createDiv({ cls: "zimeiti-style-name-actions" });
    const cancel = actions.createEl("button", { text: "\u53D6\u6D88" });
    const confirm = actions.createEl("button", { text: "\u786E\u8BA4", cls: "mod-cta" });
    const submit = () => {
      const value = this.inputEl.value.trim();
      this.close();
      this.onSubmit(value || null);
    };
    confirm.addEventListener("click", submit);
    cancel.addEventListener("click", () => {
      this.close();
      this.onSubmit(null);
    });
    this.inputEl.addEventListener("keydown", (evt) => {
      if (evt.key === "Enter") {
        evt.preventDefault();
        submit();
      }
    });
    window.setTimeout(() => this.inputEl.focus(), 0);
  }
};
var ArticleGenerationModal = class extends import_obsidian.Modal {
  constructor(app, defaultTitle, defaultOutputFolder, styleFiles, onSubmit) {
    super(app);
    this.defaultTitle = defaultTitle;
    this.defaultOutputFolder = defaultOutputFolder;
    this.styleFiles = styleFiles;
    this.onSubmit = onSubmit;
  }
  onOpen() {
    const { contentEl, titleEl } = this;
    contentEl.empty();
    titleEl.setText("\u751F\u6210\u6587\u7AE0");
    const titleField = contentEl.createDiv({ cls: "zimeiti-form-field" });
    titleField.createEl("label", { text: "\u6807\u9898\uFF08\u53EF\u9009\uFF09" });
    this.titleInput = titleField.createEl("input", {
      type: "text",
      value: this.defaultTitle,
      placeholder: "\u7559\u7A7A\u5219\u7531\u6A21\u578B\u751F\u6210\u6807\u9898"
    });
    const requestField = contentEl.createDiv({ cls: "zimeiti-form-field" });
    requestField.createEl("label", { text: "\u7528\u6237\u9700\u6C42" });
    this.requestInput = requestField.createEl("textarea", {
      placeholder: "\u8F93\u5165\u672C\u6B21\u8981\u751F\u6210\u7684\u4E3B\u9898\u3001\u89D2\u5EA6\u3001\u5B57\u6570\u3001\u7528\u9014\u7B49"
    });
    this.requestInput.rows = 6;
    const styleField = contentEl.createDiv({ cls: "zimeiti-form-field" });
    styleField.createEl("label", { text: "\u98CE\u683C\uFF08\u53EF\u9009\uFF09" });
    this.styleSelect = styleField.createEl("select");
    this.styleSelect.createEl("option", { text: "\u4E0D\u9009\u62E9\u98CE\u683C", value: "" });
    for (const file of this.styleFiles) {
      this.styleSelect.createEl("option", {
        text: file.basename,
        value: file.path
      });
    }
    const outputField = contentEl.createDiv({ cls: "zimeiti-form-field" });
    outputField.createEl("label", { text: "\u8F93\u51FA\u76EE\u5F55\uFF08\u53EF\u9009\uFF09" });
    this.outputFolderInput = outputField.createEl("input", {
      type: "text",
      value: this.defaultOutputFolder || OUTPUT_FOLDER,
      placeholder: OUTPUT_FOLDER
    });
    const actions = contentEl.createDiv({ cls: "zimeiti-style-name-actions" });
    const cancel = actions.createEl("button", { text: "\u53D6\u6D88" });
    const confirm = actions.createEl("button", { text: "\u786E\u8BA4", cls: "mod-cta" });
    const submit = () => {
      const userRequest = this.requestInput.value.trim();
      if (!userRequest) {
        new import_obsidian.Notice("\u8BF7\u5148\u8F93\u5165\u7528\u6237\u9700\u6C42\u3002");
        return;
      }
      const selectedPath = this.styleSelect.value;
      const selectedStyle = this.styleFiles.find((file) => file.path === selectedPath) ?? null;
      const styleName = selectedStyle?.basename ?? "";
      this.close();
      this.onSubmit({
        title: this.titleInput.value.trim(),
        userRequest,
        styleName,
        stylePath: selectedStyle,
        outputFolder: this.outputFolderInput.value.trim()
      });
    };
    confirm.addEventListener("click", submit);
    cancel.addEventListener("click", () => {
      this.close();
      this.onSubmit(null);
    });
    this.requestInput.addEventListener("keydown", (evt) => {
      if (evt.key === "Enter" && (evt.ctrlKey || evt.metaKey)) {
        evt.preventDefault();
        submit();
      }
    });
    window.setTimeout(() => this.requestInput.focus(), 0);
  }
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vLi4vLi4vYXJ0aWNsZS1wbHVnaW4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImltcG9ydCB7XG4gIEFwcCxcbiAgRWRpdG9yLFxuICBJdGVtVmlldyxcbiAgTWFya2Rvd25WaWV3LFxuICBOb3RpY2UsXG4gIFBsdWdpbixcbiAgUGx1Z2luU2V0dGluZ1RhYixcbiAgTW9kYWwsXG4gIFNldHRpbmcsXG4gIFRGaWxlLFxuICBURm9sZGVyLFxuICBXb3Jrc3BhY2VMZWFmLFxufSBmcm9tIFwib2JzaWRpYW5cIjtcblxuY29uc3QgVklFV19UWVBFX1pJTUVJVEkgPSBcInppbWVpdGktYXJ0aWNsZS1ndWlkZVwiO1xuY29uc3QgQVBJX0JBU0VfVVJMID0gXCJodHRwczovL2xpbmdzaHV6aGlzdWFuLmNuL1wiO1xuY29uc3QgQVBJX01PREVMID0gXCJjbGF1ZGUtc29ubmV0LTQtMjAyNTA1MTRcIjtcbmNvbnN0IFNUWUxFX0xJQlJBUllfRk9MREVSID0gXCJcdTY1ODdcdTdBRTBcdTk4Q0VcdTY4M0NcdTVFOTNcIjtcbmNvbnN0IE9VVFBVVF9GT0xERVIgPSBcIlx1NzUxRlx1NjIxMFx1N0EzRlwiO1xuY29uc3QgQVJUSUNMRV9TVFlMRV9TVEFSVCA9IFwiW0FSVElDTEVfU1RZTEVfU1RBUlRdXCI7XG5jb25zdCBBUlRJQ0xFX1NUWUxFX0VORCA9IFwiW0FSVElDTEVfU1RZTEVfRU5EXVwiO1xuXG5pbnRlcmZhY2UgWmltZWl0aVNldHRpbmdzIHtcbiAgYXBpS2V5OiBzdHJpbmc7XG4gIHN0eWxlTGlicmFyeUZvbGRlcjogc3RyaW5nO1xuICBvdXRwdXRGb2xkZXI6IHN0cmluZztcbn1cblxuaW50ZXJmYWNlIENoYXRNZXNzYWdlIHtcbiAgcm9sZTogXCJzeXN0ZW1cIiB8IFwidXNlclwiIHwgXCJhc3Npc3RhbnRcIjtcbiAgY29udGVudDogc3RyaW5nO1xufVxuXG5pbnRlcmZhY2UgQ2hhdENvbXBsZXRpb25SZXNwb25zZSB7XG4gIGNob2ljZXM/OiBBcnJheTx7XG4gICAgbWVzc2FnZT86IHtcbiAgICAgIGNvbnRlbnQ/OlxuICAgICAgICB8IHN0cmluZ1xuICAgICAgICB8IEFycmF5PHtcbiAgICAgICAgICAgIHR5cGU/OiBzdHJpbmc7XG4gICAgICAgICAgICB0ZXh0Pzogc3RyaW5nO1xuICAgICAgICAgIH0+O1xuICAgIH07XG4gIH0+O1xufVxuXG5pbnRlcmZhY2UgQXJ0aWNsZUdlbmVyYXRpb25PcHRpb25zIHtcbiAgdGl0bGU6IHN0cmluZztcbiAgdXNlclJlcXVlc3Q6IHN0cmluZztcbiAgc3R5bGVOYW1lOiBzdHJpbmc7XG4gIHN0eWxlUGF0aDogVEZpbGUgfCBudWxsO1xuICBvdXRwdXRGb2xkZXI6IHN0cmluZztcbn1cblxuY29uc3QgREVGQVVMVF9TRVRUSU5HUzogWmltZWl0aVNldHRpbmdzID0ge1xuICBhcGlLZXk6IFwiXCIsXG4gIHN0eWxlTGlicmFyeUZvbGRlcjogXCJcIixcbiAgb3V0cHV0Rm9sZGVyOiBcIlwiLFxufTtcblxuZXhwb3J0IGRlZmF1bHQgY2xhc3MgWmltZWl0aUFydGljbGVQbHVnaW4gZXh0ZW5kcyBQbHVnaW4ge1xuICBzZXR0aW5nczogWmltZWl0aVNldHRpbmdzID0gREVGQVVMVF9TRVRUSU5HUztcblxuICBnZXRTdHlsZUxpYnJhcnlGb2xkZXIoKSB7XG4gICAgcmV0dXJuIHRoaXMuc2V0dGluZ3Muc3R5bGVMaWJyYXJ5Rm9sZGVyLnRyaW0oKSB8fCBTVFlMRV9MSUJSQVJZX0ZPTERFUjtcbiAgfVxuXG4gIGdldE91dHB1dEZvbGRlcigpIHtcbiAgICByZXR1cm4gdGhpcy5zZXR0aW5ncy5vdXRwdXRGb2xkZXIudHJpbSgpIHx8IE9VVFBVVF9GT0xERVI7XG4gIH1cblxuICBhc3luYyBvbmxvYWQoKSB7XG4gICAgYXdhaXQgdGhpcy5sb2FkU2V0dGluZ3MoKTtcblxuICAgIHRoaXMucmVnaXN0ZXJWaWV3KFZJRVdfVFlQRV9aSU1FSVRJLCAobGVhZikgPT4gbmV3IFppbWVpdGlHdWlkZVZpZXcobGVhZikpO1xuXG4gICAgdGhpcy5hZGRSaWJib25JY29uKFwic3BhcmtsZXNcIiwgXCJPcGVuIFppbWVpdGkgQXJ0aWNsZSBndWlkZVwiLCBhc3luYyAoKSA9PiB7XG4gICAgICBhd2FpdCB0aGlzLmFjdGl2YXRlR3VpZGUoKTtcbiAgICB9KTtcbiAgICB0aGlzLmFkZFJpYmJvbkljb24oXCJib29rLW9wZW5cIiwgXCJPcGVuIGFydGljbGUgZG9jdW1lbnRhdGlvblwiLCBhc3luYyAoKSA9PiB7XG4gICAgICBhd2FpdCB0aGlzLm9wZW5Eb2N1bWVudGF0aW9uKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmFkZENvbW1hbmQoe1xuICAgICAgaWQ6IFwib3Blbi16aW1laXRpLWFydGljbGUtZ3VpZGVcIixcbiAgICAgIG5hbWU6IFwiT3BlbiBhcnRpY2xlIGd1aWRlXCIsXG4gICAgICBjYWxsYmFjazogYXN5bmMgKCkgPT4gdGhpcy5hY3RpdmF0ZUd1aWRlKCksXG4gICAgfSk7XG4gICAgdGhpcy5hZGRDb21tYW5kKHtcbiAgICAgIGlkOiBcIm9wZW4temltZWl0aS1hcnRpY2xlLWRvY3NcIixcbiAgICAgIG5hbWU6IFwiXHU2MjUzXHU1RjAwXHU2NTg3XHU3QUUwXHU2M0QyXHU0RUY2XHU4QkY0XHU2NjBFXHU0RTY2XCIsXG4gICAgICBjYWxsYmFjazogYXN5bmMgKCkgPT4gdGhpcy5vcGVuRG9jdW1lbnRhdGlvbigpLFxuICAgIH0pO1xuXG4gICAgdGhpcy5hZGRDb21tYW5kKHtcbiAgICAgIGlkOiBcImFydGljbGUtZGlzdGlsbC1jdXJyZW50LW5vdGVcIixcbiAgICAgIG5hbWU6IFwiXHU1RjUzXHU1MjREXHU3QjE0XHU4QkIwXHU2NTg3XHU3QUUwXHU5OENFXHU2ODNDXHU4NEI4XHU5OThGXCIsXG4gICAgICBjYWxsYmFjazogYXN5bmMgKCkgPT4ge1xuICAgICAgICBjb25zdCBmaWxlID0gdGhpcy5hcHAud29ya3NwYWNlLmdldEFjdGl2ZUZpbGUoKTtcbiAgICAgICAgaWYgKCFmaWxlKSByZXR1cm4gdm9pZCBuZXcgTm90aWNlKFwiXHU4QkY3XHU1MTQ4XHU2MjUzXHU1RjAwXHU0RTAwXHU3QkM3XHU3QjE0XHU4QkIwXHUzMDAyXCIpO1xuICAgICAgICBhd2FpdCB0aGlzLmV4dHJhY3RTdHlsZVRvTm90ZShmaWxlKTtcbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICB0aGlzLmFkZENvbW1hbmQoe1xuICAgICAgaWQ6IFwiYXJ0aWNsZS1kaXN0aWxsLW11bHRpcGxlLW5vdGVzXCIsXG4gICAgICBuYW1lOiBcIlx1NEVDRVx1NTkxQVx1N0JDN1x1N0IxNFx1OEJCMFx1NjU4N1x1N0FFMFx1OThDRVx1NjgzQ1x1ODRCOFx1OTk4RlwiLFxuICAgICAgY2FsbGJhY2s6IGFzeW5jICgpID0+IHtcbiAgICAgICAgbmV3IE5vdGVTZWxlY3Rpb25Nb2RhbCh0aGlzLmFwcCwgYXN5bmMgKGZpbGVzKSA9PiB7XG4gICAgICAgICAgY29uc3QgbmFtZSA9IGF3YWl0IHRoaXMucHJvbXB0U3R5bGVOYW1lKGZpbGVzKTtcbiAgICAgICAgICBpZiAoIW5hbWUpIHJldHVybiB2b2lkIG5ldyBOb3RpY2UoXCJcdTVERjJcdTUzRDZcdTZEODhcdTU0N0RcdTU0MERcdTMwMDJcIik7XG4gICAgICAgICAgYXdhaXQgdGhpcy5leHRyYWN0U3R5bGVGcm9tRmlsZXMoZmlsZXMsIG5hbWUpO1xuICAgICAgICB9KS5vcGVuKCk7XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgdGhpcy5hZGRDb21tYW5kKHtcbiAgICAgIGlkOiBcImFydGljbGUtZ2VuZXJhdGUtZnJvbS1mb2xkZXJcIixcbiAgICAgIG5hbWU6IFwiXHU3NTFGXHU2MjEwXHU2NTg3XHU3QUUwXCIsXG4gICAgICBjYWxsYmFjazogYXN5bmMgKCkgPT4ge1xuICAgICAgICBjb25zdCBmaWxlID0gdGhpcy5hcHAud29ya3NwYWNlLmdldEFjdGl2ZUZpbGUoKTtcbiAgICAgICAgaWYgKCFmaWxlKSByZXR1cm4gdm9pZCBuZXcgTm90aWNlKFwiXHU4QkY3XHU1MTQ4XHU1NzI4XHU2NTg3XHU0RUY2XHU1OTM5XHU0RTJEXHU5MDA5XHU2MkU5XHU0RTAwXHU0RTJBXHU3QjE0XHU4QkIwXHUzMDAyXCIpO1xuICAgICAgICBjb25zdCBwYXJlbnQgPSB0aGlzLmFwcC52YXVsdC5nZXRBYnN0cmFjdEZpbGVCeVBhdGgoZmlsZS5wYXJlbnQ/LnBhdGggPz8gXCJcIik7XG4gICAgICAgIGlmIChwYXJlbnQgaW5zdGFuY2VvZiBURm9sZGVyKSBhd2FpdCB0aGlzLmdlbmVyYXRlQXJ0aWNsZUZyb21Gb2xkZXIocGFyZW50KTtcbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICB0aGlzLnJlZ2lzdGVyRXZlbnQoXG4gICAgICB0aGlzLmFwcC53b3Jrc3BhY2Uub24oXCJmaWxlLW1lbnVcIiwgKG1lbnUsIGZpbGUpID0+IHtcbiAgICAgICAgaWYgKGZpbGUgaW5zdGFuY2VvZiBURmlsZSAmJiBmaWxlLmV4dGVuc2lvbiA9PT0gXCJtZFwiKSB7XG4gICAgICAgICAgbWVudS5hZGRJdGVtKChpdGVtKSA9PlxuICAgICAgICAgICAgaXRlbS5zZXRUaXRsZShcIlx1NjU4N1x1N0FFMFx1OThDRVx1NjgzQ1x1ODRCOFx1OTk4RlwiKS5zZXRJY29uKFwic3BhcmtsZXNcIikub25DbGljayhhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICAgIGNvbnN0IHN0eWxlTmFtZSA9IGF3YWl0IHRoaXMucHJvbXB0U3R5bGVOYW1lKFtmaWxlXSk7XG4gICAgICAgICAgICAgIGlmICghc3R5bGVOYW1lKSByZXR1cm4gdm9pZCBuZXcgTm90aWNlKFwiXHU1REYyXHU1M0Q2XHU2RDg4XHU1NDdEXHU1NDBEXHUzMDAyXCIpO1xuICAgICAgICAgICAgICBhd2FpdCB0aGlzLmV4dHJhY3RTdHlsZVRvTm90ZShmaWxlLCBzdHlsZU5hbWUpO1xuICAgICAgICAgICAgfSksXG4gICAgICAgICAgKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoZmlsZSBpbnN0YW5jZW9mIFRGb2xkZXIpIHtcbiAgICAgICAgICBtZW51LmFkZEl0ZW0oKGl0ZW0pID0+XG4gICAgICAgICAgICBpdGVtLnNldFRpdGxlKFwiXHU3NTFGXHU2MjEwXHU2NTg3XHU3QUUwXCIpLnNldEljb24oXCJmaWxlLXBsdXNcIikub25DbGljayhhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICAgIGF3YWl0IHRoaXMuZ2VuZXJhdGVBcnRpY2xlRnJvbUZvbGRlcihmaWxlKTtcbiAgICAgICAgICAgIH0pLFxuICAgICAgICAgICk7XG4gICAgICAgIH1cbiAgICAgIH0pLFxuICAgICk7XG5cbiAgICB0aGlzLnJlZ2lzdGVyRXZlbnQoXG4gICAgICB0aGlzLmFwcC53b3Jrc3BhY2Uub24oXCJmaWxlcy1tZW51XCIsIChtZW51LCBmaWxlcykgPT4ge1xuICAgICAgICBjb25zdCBtYXJrZG93bkZpbGVzID0gZmlsZXMuZmlsdGVyKChmaWxlKSA9PiBmaWxlIGluc3RhbmNlb2YgVEZpbGUgJiYgZmlsZS5leHRlbnNpb24gPT09IFwibWRcIikgYXMgVEZpbGVbXTtcbiAgICAgICAgaWYgKG1hcmtkb3duRmlsZXMubGVuZ3RoID09PSAwKSByZXR1cm47XG5cbiAgICAgICAgbWVudS5hZGRJdGVtKChpdGVtKSA9PlxuICAgICAgICAgIGl0ZW0uc2V0VGl0bGUoXCJcdTY1ODdcdTdBRTBcdTk4Q0VcdTY4M0NcdTg0QjhcdTk5OEZcIikuc2V0SWNvbihcInNwYXJrbGVzXCIpLm9uQ2xpY2soYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3Qgc3R5bGVOYW1lID0gYXdhaXQgdGhpcy5wcm9tcHRTdHlsZU5hbWUobWFya2Rvd25GaWxlcyk7XG4gICAgICAgICAgICBpZiAoIXN0eWxlTmFtZSkgcmV0dXJuIHZvaWQgbmV3IE5vdGljZShcIlx1NURGMlx1NTNENlx1NkQ4OFx1NTQ3RFx1NTQwRFx1MzAwMlwiKTtcbiAgICAgICAgICAgIGF3YWl0IHRoaXMuZXh0cmFjdFN0eWxlRnJvbUZpbGVzKG1hcmtkb3duRmlsZXMsIHN0eWxlTmFtZSk7XG4gICAgICAgICAgfSksXG4gICAgICAgICk7XG4gICAgICB9KSxcbiAgICApO1xuXG4gICAgdGhpcy5yZWdpc3RlckV2ZW50KFxuICAgICAgdGhpcy5hcHAud29ya3NwYWNlLm9uKFwiZWRpdG9yLW1lbnVcIiwgKG1lbnUsIGVkaXRvciwgdmlldykgPT4ge1xuICAgICAgICBtZW51LmFkZEl0ZW0oKGl0ZW0pID0+XG4gICAgICAgICAgaXRlbS5zZXRUaXRsZShcIlx1NjNEMFx1NTNENlx1OTAwOVx1NEUyRFx1NjU4N1x1NjcyQ1x1OThDRVx1NjgzQ1wiKS5zZXRJY29uKFwidGV4dFwiKS5vbkNsaWNrKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGlmICh2aWV3IGluc3RhbmNlb2YgTWFya2Rvd25WaWV3KSB7XG4gICAgICAgICAgICAgIGF3YWl0IHRoaXMuaGFuZGxlU2VsZWN0ZWRUZXh0U3R5bGUoZWRpdG9yLCB2aWV3KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KSxcbiAgICAgICAgKTtcbiAgICAgIH0pLFxuICAgICk7XG5cbiAgICB0aGlzLmFkZFNldHRpbmdUYWIobmV3IFppbWVpdGlTZXR0aW5nVGFiKHRoaXMuYXBwLCB0aGlzKSk7XG4gIH1cblxuICBhc3luYyBvbnVubG9hZCgpIHtcbiAgICB0aGlzLmFwcC53b3Jrc3BhY2UuZGV0YWNoTGVhdmVzT2ZUeXBlKFZJRVdfVFlQRV9aSU1FSVRJKTtcbiAgfVxuXG4gIGFzeW5jIGxvYWRTZXR0aW5ncygpIHtcbiAgICB0aGlzLnNldHRpbmdzID0gT2JqZWN0LmFzc2lnbih7fSwgREVGQVVMVF9TRVRUSU5HUywgYXdhaXQgdGhpcy5sb2FkRGF0YSgpKTtcbiAgfVxuXG4gIGFzeW5jIHNhdmVTZXR0aW5ncygpIHtcbiAgICBhd2FpdCB0aGlzLnNhdmVEYXRhKHRoaXMuc2V0dGluZ3MpO1xuICB9XG5cbiAgYXN5bmMgYWN0aXZhdGVHdWlkZSgpIHtcbiAgICBsZXQgbGVhZjogV29ya3NwYWNlTGVhZiB8IG51bGwgfCB1bmRlZmluZWQgPSB0aGlzLmFwcC53b3Jrc3BhY2UuZ2V0TGVhdmVzT2ZUeXBlKFZJRVdfVFlQRV9aSU1FSVRJKVswXTtcbiAgICBpZiAoIWxlYWYpIHtcbiAgICAgIGxlYWYgPSB0aGlzLmFwcC53b3Jrc3BhY2UuZ2V0UmlnaHRMZWFmKGZhbHNlKSA/PyB1bmRlZmluZWQ7XG4gICAgICBhd2FpdCBsZWFmPy5zZXRWaWV3U3RhdGUoeyB0eXBlOiBWSUVXX1RZUEVfWklNRUlUSSwgYWN0aXZlOiB0cnVlIH0pO1xuICAgIH1cbiAgICBpZiAobGVhZikgdGhpcy5hcHAud29ya3NwYWNlLnJldmVhbExlYWYobGVhZik7XG4gIH1cblxuICBhc3luYyBvcGVuRG9jdW1lbnRhdGlvbigpIHtcbiAgICBhd2FpdCB0aGlzLm9wZW5PckNyZWF0ZU5vdGUoXG4gICAgICBcIlx1NjU4N1x1N0FFMFx1NjNEMlx1NEVGNlx1OEJGNFx1NjYwRS5tZFwiLFxuICAgICAgW1xuICAgICAgICBcIiMgWmltZWl0aSBBcnRpY2xlIFx1OEJGNFx1NjYwRVx1NEU2NlwiLFxuICAgICAgICBcIlwiLFxuICAgICAgICBcIlx1OTc2Mlx1NTQxMVx1NTE4NVx1NUJCOVx1NTIxQlx1NEY1Q1x1ODAwNVx1NzY4NCBPYnNpZGlhbiBcdTYzRDJcdTRFRjZcdUZGMENcdTc1MjhcdTRFOEVcdTg0QjhcdTk5OEZcdTVCRjlcdTY4MDdcdTY1ODdcdTdBRTBcdTk4Q0VcdTY4M0NcdUZGMENcdTVFNzZcdTU3RkFcdTRFOEVcdTk4Q0VcdTY4M0NcdTRFRkZcdTUxOTlcdTY1QjBcdTY1ODdcdTdBRTBcdTMwMDJcIixcbiAgICAgICAgXCJcIixcbiAgICAgICAgXCIjIyBcdTkwMDJcdTc1MjhcdTRFQkFcdTdGQTRcIixcbiAgICAgICAgXCItIFx1NTE2Q1x1NEYxN1x1NTNGN1x1NEY1Q1x1ODAwNVwiLFxuICAgICAgICBcIi0gXHU1QzBGXHU3RUEyXHU0RTY2L1x1NzdFNVx1NEU0RS9cdTUzNUFcdTVCQTJcdTUxODVcdTVCQjlcdTUyMUJcdTRGNUNcdTgwMDVcIixcbiAgICAgICAgXCItIFx1NjVCMFx1NUE5Mlx1NEY1M1x1N0YxNlx1OEY5MVwiLFxuICAgICAgICBcIi0gXHU5NzAwXHU4OTgxXHU2Mjc5XHU5MUNGXHU1QkY5XHU2ODA3XHU2NTg3XHU3QUUwXHU5OENFXHU2ODNDXHU3Njg0XHU0RUJBXCIsXG4gICAgICAgIFwiXCIsXG4gICAgICAgIFwiIyMgXHU2ODM4XHU1RkMzXHU4MEZEXHU1MjlCXCIsXG4gICAgICAgIFwiLSBcdTUzNTVcdTdCQzdcdTY1ODdcdTdBRTBcdTk4Q0VcdTY4M0NcdTg0QjhcdTk5OEZcIixcbiAgICAgICAgXCItIFx1NTkxQVx1N0JDN1x1NjU4N1x1N0FFMFx1OThDRVx1NjgzQ1x1ODRCOFx1OTk4RlwiLFxuICAgICAgICBcIi0gXHU1N0ZBXHU0RThFXHU5OENFXHU2ODNDXHU3NTFGXHU2MjEwXHU2NTg3XHU3QUUwXCIsXG4gICAgICAgIFwiLSBcdTk4Q0VcdTY4M0NcdTdFRDNcdTY3OUNcdTRGRERcdTVCNThcdTUyMzAgYFx1NjU4N1x1N0FFMFx1OThDRVx1NjgzQ1x1NUU5M2BcIixcbiAgICAgICAgXCItIFx1NzUxRlx1NjIxMFx1N0VEM1x1Njc5Q1x1NEZERFx1NUI1OFx1NTIzMCBgXHU3NTFGXHU2MjEwXHU3QTNGYFwiLFxuICAgICAgXS5qb2luKFwiXFxuXCIpLFxuICAgICk7XG4gIH1cblxuICBhc3luYyBvcGVuT3JDcmVhdGVOb3RlKHBhdGg6IHN0cmluZywgY29udGVudDogc3RyaW5nKSB7XG4gICAgY29uc3Qgbm9ybWFsaXplZCA9IHBhdGgucmVwbGFjZSgvXlxcLysvLCBcIlwiKTtcbiAgICBsZXQgZmlsZSA9IHRoaXMuYXBwLnZhdWx0LmdldEFic3RyYWN0RmlsZUJ5UGF0aChub3JtYWxpemVkKTtcbiAgICBpZiAoIShmaWxlIGluc3RhbmNlb2YgVEZpbGUpKSB7XG4gICAgICBhd2FpdCB0aGlzLmVuc3VyZU91dHB1dE5vdGUobm9ybWFsaXplZCwgY29udGVudCk7XG4gICAgICBmaWxlID0gdGhpcy5hcHAudmF1bHQuZ2V0QWJzdHJhY3RGaWxlQnlQYXRoKG5vcm1hbGl6ZWQpO1xuICAgIH1cbiAgICBpZiAoZmlsZSBpbnN0YW5jZW9mIFRGaWxlKSB7XG4gICAgICBjb25zdCBsZWFmID0gdGhpcy5hcHAud29ya3NwYWNlLmdldExlYWYodHJ1ZSk7XG4gICAgICBhd2FpdCBsZWFmLm9wZW5GaWxlKGZpbGUpO1xuICAgICAgdGhpcy5hcHAud29ya3NwYWNlLnJldmVhbExlYWYobGVhZik7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZW5zdXJlRmlsZUV4aXN0cyhmaWxlOiBURmlsZSk6IFByb21pc2U8Ym9vbGVhbj4ge1xuICAgIHJldHVybiBhd2FpdCB0aGlzLmFwcC52YXVsdC5hZGFwdGVyLmV4aXN0cyhmaWxlLnBhdGgpO1xuICB9XG5cbiAgYXN5bmMgZXh0cmFjdFN0eWxlVG9Ob3RlKGZpbGU6IFRGaWxlLCBzdHlsZU5hbWU/OiBzdHJpbmcpIHtcbiAgICBuZXcgTm90aWNlKFwiXHU2NTg3XHU3QUUwXHU5OENFXHU2ODNDXHU4NEI4XHU5OThGXHU1OTA0XHU3NDA2XHU0RTJELi4uXCIpO1xuICAgIGlmICghKGF3YWl0IHRoaXMuZW5zdXJlRmlsZUV4aXN0cyhmaWxlKSkpIHtcbiAgICAgIHJldHVybiB2b2lkIG5ldyBOb3RpY2UoYFx1NURGMlx1OERGM1x1OEZDN1x1NEUwRFx1NUI1OFx1NTcyOFx1NzY4NFx1N0IxNFx1OEJCMFx1RkYxQSR7ZmlsZS5iYXNlbmFtZX1gKTtcbiAgICB9XG4gICAgY29uc3QgY29udGVudCA9IGF3YWl0IHRoaXMuYXBwLnZhdWx0LmNhY2hlZFJlYWQoZmlsZSk7XG4gICAgY29uc3QgcmVzdWx0ID0gYXdhaXQgdGhpcy5yZXF1ZXN0U3R5bGVFeHRyYWN0aW9uKGNvbnRlbnQsIHN0eWxlTmFtZSA/PyBmaWxlLmJhc2VuYW1lKTtcbiAgICBhd2FpdCB0aGlzLmVuc3VyZU91dHB1dE5vdGUoYCR7U1RZTEVfTElCUkFSWV9GT0xERVJ9LyR7dGhpcy5ub3JtYWxpemVGaWxlTmFtZShzdHlsZU5hbWUgPz8gZmlsZS5iYXNlbmFtZSl9Lm1kYCwgcmVzdWx0KTtcbiAgICBuZXcgTm90aWNlKFwiXHU5OENFXHU2ODNDXHU4OUM0XHU1MjE5XHU1REYyXHU0RkREXHU1QjU4XHUzMDAyXCIpO1xuICB9XG5cbiAgYXN5bmMgZXh0cmFjdFN0eWxlRnJvbUZpbGVzKGZpbGVzOiBURmlsZVtdLCBzdHlsZU5hbWU6IHN0cmluZykge1xuICAgIG5ldyBOb3RpY2UoXCJcdTY1ODdcdTdBRTBcdTk4Q0VcdTY4M0NcdTg0QjhcdTk5OEZcdTU5MDRcdTc0MDZcdTRFMkQuLi5cIik7XG4gICAgY29uc3QgY29udGVudHM6IHN0cmluZ1tdID0gW107XG4gICAgY29uc3QgdmFsaWRGaWxlczogVEZpbGVbXSA9IFtdO1xuICAgIGNvbnN0IG1pc3NpbmdGaWxlczogVEZpbGVbXSA9IFtdO1xuICAgIGZvciAoY29uc3QgZmlsZSBvZiBmaWxlcykge1xuICAgICAgaWYgKGF3YWl0IHRoaXMuZW5zdXJlRmlsZUV4aXN0cyhmaWxlKSkgdmFsaWRGaWxlcy5wdXNoKGZpbGUpO1xuICAgICAgZWxzZSBtaXNzaW5nRmlsZXMucHVzaChmaWxlKTtcbiAgICB9XG4gICAgaWYgKG1pc3NpbmdGaWxlcy5sZW5ndGggPiAwKSB7XG4gICAgICBuZXcgTm90aWNlKGBcdTVERjJcdThERjNcdThGQzcgJHttaXNzaW5nRmlsZXMubGVuZ3RofSBcdTdCQzdcdTRFMERcdTVCNThcdTU3MjhcdTc2ODRcdTdCMTRcdThCQjBcdTMwMDJgKTtcbiAgICB9XG4gICAgaWYgKHZhbGlkRmlsZXMubGVuZ3RoID09PSAwKSB7XG4gICAgICByZXR1cm4gdm9pZCBuZXcgTm90aWNlKFwiXHU2Q0ExXHU2NzA5XHU1M0VGXHU3NTI4XHU3Njg0XHU3QjE0XHU4QkIwXHU2NTg3XHU0RUY2XHUzMDAyXCIpO1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IGZpbGUgb2YgdmFsaWRGaWxlcykge1xuICAgICAgY29uc3QgY29udGVudCA9IGF3YWl0IHRoaXMuYXBwLnZhdWx0LmNhY2hlZFJlYWQoZmlsZSk7XG4gICAgICBjb250ZW50cy5wdXNoKGAjIyAke2ZpbGUuYmFzZW5hbWV9XFxuXFxuJHtjb250ZW50fWApO1xuICAgIH1cbiAgICBjb25zdCByZXN1bHQgPSBhd2FpdCB0aGlzLnJlcXVlc3RTdHlsZUV4dHJhY3Rpb24oY29udGVudHMuam9pbihcIlxcblxcblwiKSwgc3R5bGVOYW1lKTtcbiAgICBhd2FpdCB0aGlzLmVuc3VyZU91dHB1dE5vdGUoXG4gICAgICBgJHtTVFlMRV9MSUJSQVJZX0ZPTERFUn0vJHt0aGlzLm5vcm1hbGl6ZUZpbGVOYW1lKHN0eWxlTmFtZSl9Lm1kYCxcbiAgICAgIHRoaXMud3JhcFN0eWxlU2tpbGwoc3R5bGVOYW1lLCB2YWxpZEZpbGVzLCByZXN1bHQpLFxuICAgICk7XG4gICAgbmV3IE5vdGljZShcIlx1OThDRVx1NjgzQyBza2lsbCBcdTVERjJcdTRGRERcdTVCNThcdTMwMDJcIik7XG4gIH1cblxuICBhc3luYyBoYW5kbGVTZWxlY3RlZFRleHRTdHlsZShlZGl0b3I6IEVkaXRvciwgdmlldzogTWFya2Rvd25WaWV3KSB7XG4gICAgY29uc3Qgc2VsZWN0aW9uID0gZWRpdG9yLmdldFNlbGVjdGlvbigpLnRyaW0oKTtcbiAgICBpZiAoIXNlbGVjdGlvbikgcmV0dXJuIHZvaWQgbmV3IE5vdGljZShcIlx1OEJGN1x1NTE0OFx1OTAwOVx1NEUyRFx1NjU4N1x1NjcyQ1x1MzAwMlwiKTtcbiAgICBjb25zdCBmaWxlID0gdmlldy5maWxlO1xuICAgIGNvbnN0IG5vdGVOYW1lID0gZmlsZT8uYmFzZW5hbWUgPz8gXCJzZWxlY3RlZC10ZXh0XCI7XG4gICAgaWYgKGZpbGUgJiYgIShhd2FpdCB0aGlzLmVuc3VyZUZpbGVFeGlzdHMoZmlsZSkpKSB7XG4gICAgICByZXR1cm4gdm9pZCBuZXcgTm90aWNlKGBcdTVERjJcdThERjNcdThGQzdcdTRFMERcdTVCNThcdTU3MjhcdTc2ODRcdTdCMTRcdThCQjBcdUZGMUEke2ZpbGUuYmFzZW5hbWV9YCk7XG4gICAgfVxuICAgIGNvbnN0IHJlc3VsdCA9IGF3YWl0IHRoaXMucmVxdWVzdFN0eWxlRXh0cmFjdGlvbihzZWxlY3Rpb24sIG5vdGVOYW1lKTtcbiAgICBhd2FpdCB0aGlzLmVuc3VyZU91dHB1dE5vdGUoYCR7U1RZTEVfTElCUkFSWV9GT0xERVJ9LyR7bm90ZU5hbWV9LXNlbGVjdGlvbi1zdHlsZS5tZGAsIHJlc3VsdCk7XG4gICAgbmV3IE5vdGljZShcIlx1OTAwOVx1NEUyRFx1NjU4N1x1NjcyQ1x1OThDRVx1NjgzQ1x1ODRCOFx1OTk4Rlx1NURGMlx1NEZERFx1NUI1OFx1MzAwMlwiKTtcbiAgfVxuXG4gIGFzeW5jIGdlbmVyYXRlQXJ0aWNsZUZyb21Gb2xkZXIoZm9sZGVyOiBURm9sZGVyKSB7XG4gICAgY29uc3Qgb3B0aW9ucyA9IGF3YWl0IHRoaXMucHJvbXB0QXJ0aWNsZUdlbmVyYXRpb24oZm9sZGVyLCBmb2xkZXIucGF0aCk7XG4gICAgaWYgKCFvcHRpb25zKSByZXR1cm4gdm9pZCBuZXcgTm90aWNlKFwiXHU1REYyXHU1M0Q2XHU2RDg4XHU3NTFGXHU2MjEwXHUzMDAyXCIpO1xuXG4gICAgbGV0IHN0eWxlQ29udGVudCA9IFwiXCI7XG4gICAgaWYgKG9wdGlvbnMuc3R5bGVQYXRoKSB7XG4gICAgICBpZiAoIShhd2FpdCB0aGlzLmVuc3VyZUZpbGVFeGlzdHMob3B0aW9ucy5zdHlsZVBhdGgpKSkge1xuICAgICAgICBuZXcgTm90aWNlKGBcdTVERjJcdThERjNcdThGQzdcdTRFMERcdTVCNThcdTU3MjhcdTc2ODRcdTk4Q0VcdTY4M0NcdTY1ODdcdTRFRjZcdUZGMUEke29wdGlvbnMuc3R5bGVQYXRoLmJhc2VuYW1lfWApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc3R5bGVDb250ZW50ID0gYXdhaXQgdGhpcy5hcHAudmF1bHQuY2FjaGVkUmVhZChvcHRpb25zLnN0eWxlUGF0aCk7XG4gICAgICB9XG4gICAgfVxuICAgIG5ldyBOb3RpY2UoXCJcdTY1ODdcdTdBRTBcdTc1MUZcdTYyMTBcdTU5MDRcdTc0MDZcdTRFMkQuLi5cIik7XG4gICAgY29uc3QgcmVzdWx0ID0gYXdhaXQgdGhpcy5yZXF1ZXN0QXJ0aWNsZUdlbmVyYXRpb24oZm9sZGVyLm5hbWUsIHtcbiAgICAgIHRpdGxlOiBvcHRpb25zLnRpdGxlLFxuICAgICAgdXNlclJlcXVlc3Q6IG9wdGlvbnMudXNlclJlcXVlc3QsXG4gICAgICBzdHlsZU5hbWU6IG9wdGlvbnMuc3R5bGVOYW1lLFxuICAgICAgc3R5bGVDb250ZW50LFxuICAgIH0pO1xuICAgIGNvbnN0IG91dHB1dEZvbGRlciA9IChvcHRpb25zLm91dHB1dEZvbGRlciB8fCBmb2xkZXIucGF0aCB8fCB0aGlzLmdldE91dHB1dEZvbGRlcigpKS5yZXBsYWNlKC9eXFwvKy8sIFwiXCIpO1xuICAgIGNvbnN0IG91dHB1dE5hbWUgPSB0aGlzLm5vcm1hbGl6ZUZpbGVOYW1lKG9wdGlvbnMudGl0bGUudHJpbSgpIHx8IGAke2ZvbGRlci5uYW1lfS1nZW5lcmF0ZWRgKTtcbiAgICBhd2FpdCB0aGlzLmVuc3VyZU91dHB1dE5vdGUoYCR7b3V0cHV0Rm9sZGVyfS8ke291dHB1dE5hbWV9Lm1kYCwgcmVzdWx0KTtcbiAgICBuZXcgTm90aWNlKFwiXHU3NTFGXHU2MjEwXHU2NTg3XHU3QUUwXHU1REYyXHU0RkREXHU1QjU4XHUzMDAyXCIpO1xuICB9XG5cbiAgYXN5bmMgcHJvbXB0U3R5bGVOYW1lKGZpbGVzOiBURmlsZVtdKTogUHJvbWlzZTxzdHJpbmcgfCBudWxsPiB7XG4gICAgY29uc3QgZGVmYXVsdE5hbWUgPSBmaWxlcy5sZW5ndGggPT09IDEgPyBmaWxlc1swXS5iYXNlbmFtZSA6IFwiXHU2NUIwXHU5OENFXHU2ODNDXCI7XG4gICAgcmV0dXJuIGF3YWl0IG5ldyBQcm9taXNlKChyZXNvbHZlKSA9PiBuZXcgU3R5bGVOYW1lTW9kYWwodGhpcy5hcHAsIGRlZmF1bHROYW1lLCBmaWxlcy5sZW5ndGgsIHJlc29sdmUpLm9wZW4oKSk7XG4gIH1cblxuICBhc3luYyBwcm9tcHRBcnRpY2xlR2VuZXJhdGlvbihmb2xkZXI6IFRGb2xkZXIsIGRlZmF1bHRPdXRwdXRGb2xkZXIgPSBcIlwiKTogUHJvbWlzZTxBcnRpY2xlR2VuZXJhdGlvbk9wdGlvbnMgfCBudWxsPiB7XG4gICAgY29uc3Qgc3R5bGVGaWxlcyA9IHRoaXMuYXBwLnZhdWx0LmdldE1hcmtkb3duRmlsZXMoKS5maWx0ZXIoKGl0ZW0pID0+IGl0ZW0ucGF0aC5zdGFydHNXaXRoKGAke3RoaXMuZ2V0U3R5bGVMaWJyYXJ5Rm9sZGVyKCl9L2ApKS5zb3J0KChhLCBiKSA9PiBhLmJhc2VuYW1lLmxvY2FsZUNvbXBhcmUoYi5iYXNlbmFtZSkpO1xuICAgIHJldHVybiBhd2FpdCBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4gbmV3IEFydGljbGVHZW5lcmF0aW9uTW9kYWwodGhpcy5hcHAsIFwiXCIsIGRlZmF1bHRPdXRwdXRGb2xkZXIgfHwgZm9sZGVyLnBhdGgsIHN0eWxlRmlsZXMsIHJlc29sdmUpLm9wZW4oKSk7XG4gIH1cblxuICBhc3luYyByZXF1ZXN0U3R5bGVFeHRyYWN0aW9uKGNvbnRlbnQ6IHN0cmluZywgbm90ZU5hbWU6IHN0cmluZyk6IFByb21pc2U8c3RyaW5nPiB7XG4gICAgY29uc3QgcHJvbXB0ID0gW1xuICAgICAgYFx1OEJGN1x1NTIwNlx1Njc5MFx1NEUwQlx1OTc2Mlx1OEZEOVx1N0JDN1x1NjU4N1x1N0FFMFx1NzY4NFx1NTE5OVx1NEY1Q1x1OThDRVx1NjgzQ1x1NUU3Nlx1OEZEQlx1ODg0Q1x1OThDRVx1NjgzQ1x1ODRCOFx1OTk4Rlx1RkYwQ1x1NjU4N1x1NEVGNlx1NTQwRFx1NjYyRlx1MzAwQSR7bm90ZU5hbWV9XHUzMDBCXHUzMDAyYCxcbiAgICAgIFwiXHU4QkY3XHU0RTBEXHU4OTgxXHU4RjkzXHU1MUZBXHU1NkZBXHU1QjlBXHU2QTIxXHU2NzdGXHU1RjBGXHU3Njg0XHU2QkI1XHU4NDNEXHU1NDBEXHVGRjBDXHU2QkQ0XHU1OTgyXHUyMDFDXHU3QjJDMVx1NkJCNVx1MjAxRFx1MjAxQ1x1N0IyQzJcdTZCQjVcdTIwMURcdTMwMDJcIixcbiAgICAgIFwiXHU4QkY3XHU4RjkzXHU1MUZBXHU0RTNBXHU3RUQzXHU2Nzg0XHU1MzE2IE1hcmtkb3duXHVGRjBDXHU1RkM1XHU5ODdCXHU1MzA1XHU1NDJCXHU4RkQ5XHU0RTlCXHU5MEU4XHU1MjA2XHVGRjFBXCIsXG4gICAgICBgMS4gXHU5OENFXHU2ODNDXHU1NzU3XHU1RkM1XHU5ODdCXHU2NTNFXHU1NzI4XHU1NkZBXHU1QjlBXHU2ODA3XHU4QkIwXHU0RTJEXHVGRjFBJHtBUlRJQ0xFX1NUWUxFX1NUQVJUfSBcdTU0OEMgJHtBUlRJQ0xFX1NUWUxFX0VORH1gLFxuICAgICAgXCIyLiBcdTVCOENcdTY1NzRcdTk4Q0VcdTY4M0NcdTUyMDZcdTY3OTBcIixcbiAgICAgIFwiMy4gXHU2NTg3XHU3QUUwXHU3RUQzXHU2Nzg0IC8gXHU1MTk5XHU0RjVDXHU2NUI5XHU1RjBGXCIsXG4gICAgICBcIjQuIFx1NEZFMVx1NjA2Rlx1NjNBOFx1OEZEQlx1OTAzQlx1OEY5MVwiLFxuICAgICAgXCI1LiBcdTY4MDdcdTk4OThcdTk4Q0VcdTY4M0NcIixcbiAgICAgIFwiNi4gXHU1RjAwXHU1OTM0XHU2NUI5XHU1RjBGXCIsXG4gICAgICBcIjcuIFx1OEJFRFx1NkMxNFx1NzI3OVx1NzBCOVwiLFxuICAgICAgXCI4LiBcdTUzRTVcdTVCNTBcdTk1N0ZcdTc3RURcdTcyNzlcdTVGODFcIixcbiAgICAgIFwiOS4gXHU1RTM4XHU4OUMxXHU4ODY4XHU4RkJFXHU2NUI5XHU1RjBGXCIsXG4gICAgICBcIjEwLiBcdTY1ODdcdTdBRTBcdTc2RUVcdTc2ODQgLyBcdTkwMDJcdTc1MjhcdTU3M0FcdTY2NkZcIixcbiAgICAgIFwiMTEuIFx1NzZFRVx1NjgwN1x1OEJGQlx1ODAwNVwiLFxuICAgICAgXCIxMi4gXHU4QkMxXHU2MzZFIC8gXHU0RjhCXHU1QjUwXHU0RjdGXHU3NTI4XHU2NUI5XHU1RjBGXCIsXG4gICAgICBcIjEzLiBcdTUxOTlcdTRGNUNcdThGQjlcdTc1NEMgLyBcdTc5ODFcdTVGQ0NcIixcbiAgICAgIFwiMTQuIFx1NTNFRlx1NTkwRFx1NzUyOFx1NTE5OVx1NEY1Q1x1ODlDNFx1NTIxOVwiLFxuICAgICAgXCJcIixcbiAgICAgIFwiXHU4OTgxXHU2QzQyXHVGRjFBXCIsXG4gICAgICBgLSAke0FSVElDTEVfU1RZTEVfU1RBUlR9IFx1NTQ4QyAke0FSVElDTEVfU1RZTEVfRU5EfSBcdTVGQzVcdTk4N0JcdTUzOUZcdTY4MzdcdThGOTNcdTUxRkFcdUZGMENcdTRFMERcdTg5ODFcdTY1MzlcdTUxOTlcdTMwMDJgLFxuICAgICAgXCItIFx1OThDRVx1NjgzQ1x1NTc1N1x1NTE4NVx1NTNFQVx1NEZERFx1NzU1OVx1NTM4Qlx1N0YyOVx1NTQwRVx1NzY4NFx1NTNFRlx1NTkwRFx1NzUyOFx1ODlDNFx1NTIxOVx1RkYwQ1x1NEUwRFx1ODk4MVx1NTE5OVx1NTIwNlx1Njc5MFx1NUU5Rlx1OEJERFx1MzAwMlwiLFxuICAgICAgXCItIFx1NkJDRlx1NEUyQVx1NUI1N1x1NkJCNVx1NTE4NVx1NUJCOVx1NUZDNVx1OTg3Qlx1NTM4Qlx1N0YyOVx1ODg2OFx1OEZCRVx1RkYwQ1x1OTAwMlx1NTQwOFx1NTQwRVx1N0VFRFx1NzZGNFx1NjNBNVx1NzUyOFx1NEU4RVx1NTE5OVx1NEY1Q1x1NzUxRlx1NjIxMFx1MzAwMlwiLFxuICAgICAgXCItIFx1NjU4N1x1N0FFMFx1N0VEM1x1Njc4NCAvIFx1NTE5OVx1NEY1Q1x1NjVCOVx1NUYwRlx1ODk4MVx1NjNDRlx1OEZGMFx1NjU3NFx1NEY1M1x1NTE5OVx1NkNENVx1RkYwQ1x1NEUwRFx1ODk4MVx1NTE5OVx1NjIxMFx1NTZGQVx1NUI5QVx1NkJCNVx1ODQzRFx1NkEyMVx1Njc3Rlx1MzAwMlwiLFxuICAgICAgXCJcdTY1ODdcdTdBRTBcdTUxODVcdTVCQjlcdUZGMUFcIixcbiAgICAgIGNvbnRlbnQsXG4gICAgXS5qb2luKFwiXFxuXCIpO1xuICAgIHJldHVybiB0aGlzLnJ1bkNoYXRDb21wbGV0aW9uKFt7IHJvbGU6IFwic3lzdGVtXCIsIGNvbnRlbnQ6IFwiXHU0RjYwXHU2NjJGXHU0RTJEXHU2NTg3XHU1MTg1XHU1QkI5XHU5OENFXHU2ODNDXHU1MjA2XHU2NzkwXHU1MkE5XHU2MjRCXHUzMDAyXCIgfSwgeyByb2xlOiBcInVzZXJcIiwgY29udGVudDogcHJvbXB0IH1dLCBgIyAke25vdGVOYW1lfSBcdTk4Q0VcdTY4M0NcdTg5QzRcdTUyMTlgKTtcbiAgfVxuXG4gIGFzeW5jIHJlcXVlc3RBcnRpY2xlR2VuZXJhdGlvbihub3RlTmFtZTogc3RyaW5nLCBvcHRpb25zOiB7IHRpdGxlOiBzdHJpbmc7IHVzZXJSZXF1ZXN0OiBzdHJpbmc7IHN0eWxlTmFtZTogc3RyaW5nOyBzdHlsZUNvbnRlbnQ6IHN0cmluZzsgfSk6IFByb21pc2U8c3RyaW5nPiB7XG4gICAgY29uc3QgZXh0cmFjdGVkU3R5bGUgPSB0aGlzLmV4dHJhY3RBcnRpY2xlU3R5bGVCbG9jayhvcHRpb25zLnN0eWxlQ29udGVudCk7XG4gICAgY29uc3Qgc3R5bGVCbG9jayA9IGV4dHJhY3RlZFN0eWxlLnRyaW0oKVxuICAgICAgPyBbXCJcdTk4Q0VcdTY4M0NcdTg5QzRcdTUyMTlcdUZGMUFcIiwgYFx1OThDRVx1NjgzQ1x1NTQwRFx1NzlGMFx1RkYxQSR7b3B0aW9ucy5zdHlsZU5hbWV9YCwgZXh0cmFjdGVkU3R5bGUudHJpbSgpXS5qb2luKFwiXFxuXCIpXG4gICAgICA6IFwiXHU5OENFXHU2ODNDXHU4OUM0XHU1MjE5XHVGRjFBXFxuXHVGRjA4XHU2NzJBXHU5MDA5XHU2MkU5XHU5OENFXHU2ODNDXHVGRjA5XCI7XG4gICAgY29uc3QgcHJvbXB0ID0gW1xuICAgICAgXCJcdTRGNjBcdTY2MkZcdTRFMDBcdTRFMkFcdTRFMkRcdTY1ODdcdTY1ODdcdTdBRTBcdTc1MUZcdTYyMTBcdTUyQTlcdTYyNEJcdTMwMDJcIixcbiAgICAgIFwiXCIsXG4gICAgICBcIlx1OEJGN1x1NjgzOVx1NjM2RVx1NzUyOFx1NjIzN1x1OTcwMFx1NkM0Mlx1NzUxRlx1NjIxMFx1NEUwMFx1N0JDN1x1NTM5Rlx1NTIxQlx1NjU4N1x1N0FFMFx1MzAwMlwiLFxuICAgICAgXCJcdTU5ODJcdTY3OUNcdTYzRDBcdTRGOUJcdTRFODZcdTk4Q0VcdTY4M0NcdTg5QzRcdTUyMTlcdUZGMENcdThCRjdcdTU0MENcdTY1RjZcdTkwNzVcdTVGQUFcdTk4Q0VcdTY4M0NcdTg5QzRcdTUyMTlcdUZGMUJcdTU5ODJcdTY3OUNcdTZDQTFcdTY3MDlcdTYzRDBcdTRGOUJcdTk4Q0VcdTY4M0NcdTg5QzRcdTUyMTlcdUZGMENcdTVDMzFcdTYzMDlcdTkwMUFcdTc1MjhcdTlBRDhcdThEMjhcdTkxQ0ZcdTUxOTlcdTRGNUNcdTc1MUZcdTYyMTBcdTMwMDJcIixcbiAgICAgIFwiXCIsXG4gICAgICBzdHlsZUJsb2NrLFxuICAgICAgXCJcIixcbiAgICAgIFwiXHU3NTI4XHU2MjM3XHU5NzAwXHU2QzQyXHVGRjFBXCIsXG4gICAgICBvcHRpb25zLnVzZXJSZXF1ZXN0LnRyaW0oKSxcbiAgICAgIFwiXCIsXG4gICAgICBcIlx1NTE5OVx1NEY1Q1x1ODk4MVx1NkM0Mlx1RkYxQVwiLFxuICAgICAgXCItIFx1NTE4NVx1NUJCOVx1NUZDNVx1OTg3Qlx1NTZGNFx1N0VENVx1NzUyOFx1NjIzN1x1OTcwMFx1NkM0Mlx1NUM1NVx1NUYwMFx1RkYwQ1x1NEUwRFx1ODBGRFx1NTA0Rlx1OTg5OFx1MzAwMlwiLFxuICAgICAgXCItIFx1NTk4Mlx1Njc5Q1x1NjNEMFx1NEY5Qlx1NEU4Nlx1OThDRVx1NjgzQ1x1ODlDNFx1NTIxOVx1RkYwQ1x1NUZDNVx1OTg3Qlx1OTA3NVx1NUZBQVx1NTE3Nlx1NEUyRFx1NzY4NFx1NjgwN1x1OTg5OFx1OThDRVx1NjgzQ1x1MzAwMVx1NUYwMFx1NTkzNFx1NjVCOVx1NUYwRlx1MzAwMVx1OEJFRFx1NkMxNFx1NzI3OVx1NzBCOVx1MzAwMVx1NjU4N1x1N0FFMFx1N0VEM1x1Njc4NC9cdTUxOTlcdTRGNUNcdTY1QjlcdTVGMEZcdTMwMDFcdTUzRTVcdTVCNTBcdTk1N0ZcdTc3RURcdTcyNzlcdTVGODFcdTMwMDFcdTVFMzhcdTg5QzFcdTg4NjhcdThGQkVcdTY1QjlcdTVGMEZcdTU0OENcdTRGRTFcdTYwNkZcdTYzQThcdThGREJcdTkwM0JcdThGOTFcdTMwMDJcIixcbiAgICAgIFwiLSBcdTU5ODJcdTY3OUNcdTZDQTFcdTY3MDlcdTYzRDBcdTRGOUJcdTk4Q0VcdTY4M0NcdTg5QzRcdTUyMTlcdUZGMENcdTVDMzFcdTRFMERcdTg5ODFcdTVGM0FcdTg4NENcdTZBMjFcdTRFRkZcdTcyNzlcdTVCOUFcdTk4Q0VcdTY4M0NcdUZGMENcdTc2RjRcdTYzQTVcdTc1MUZcdTYyMTBcdTgxRUFcdTcxMzZcdTMwMDFcdTZFMDVcdTY2NzBcdTMwMDFcdTUzRUZcdThCRkJcdTYwMjdcdTVGM0FcdTc2ODRcdTY1ODdcdTdBRTBcdTMwMDJcIixcbiAgICAgIFwiLSBcdTRFMERcdTg5ODFcdTU5MERcdThGRjBcdTk4Q0VcdTY4M0NcdTg5QzRcdTUyMTlcdTY3MkNcdThFQUJcdTMwMDJcIixcbiAgICAgIFwiLSBcdTY1ODdcdTdBRTBcdTVGQzVcdTk4N0JcdTUzOUZcdTUyMUJcdUZGMENcdTRFMERcdTg5ODFcdTU5MERcdTc1MjhcdTczQjBcdTYyMTBcdTY1ODdcdTY3MkNcdTMwMDJcIixcbiAgICAgIFwiLSBcdTkwMDJcdTU0MDhcdTc4OEVcdTcyNDdcdTUzMTZcdTk2MDVcdThCRkJcdUZGMENcdTRGN0ZcdTc1MjhcdTU5MUFcdTZCQjVcdTg0M0RcdTMwMDFcdTc3RURcdTUzRTVcdTVCNTBcdTMwMDJcIixcbiAgICAgIFwiLSBcdTZCQ0ZcdTRFMDBcdTZCQjVcdTUzRUFcdTg4NjhcdThGQkVcdTRFMDBcdTRFMkFcdTY4MzhcdTVGQzNcdTYxMEZcdTYwMURcdUZGMENcdTkwN0ZcdTUxNERcdTU5MjdcdTZCQjVcdTU4MDZcdTUzRTBcdTMwMDJcIixcbiAgICAgIG9wdGlvbnMudGl0bGUudHJpbSgpID8gYC0gXHU3NTI4XHU2MjM3XHU2M0QwXHU0RjlCXHU0RTg2XHU2ODA3XHU5ODk4XHUzMDBBJHtvcHRpb25zLnRpdGxlLnRyaW0oKX1cdTMwMEJcdUZGMENcdTZCNjNcdTY1ODdcdTdCMkNcdTRFMDBcdTg4NENcdTVGQzVcdTk4N0JcdTUzOUZcdTY4MzdcdTRGN0ZcdTc1MjhcdThGRDlcdTRFMkFcdTY4MDdcdTk4OThcdTMwMDJgIDogXCItIFx1NzUyOFx1NjIzN1x1NjcyQVx1NjNEMFx1NEY5Qlx1NjgwN1x1OTg5OFx1NjVGNlx1RkYwQ1x1OEJGN1x1NEY2MFx1ODFFQVx1NURGMVx1NzUxRlx1NjIxMFx1NEUwMFx1NEUyQVx1NTQwOFx1OTAwMlx1NjgwN1x1OTg5OFx1MzAwMlwiLFxuICAgICAgXCJcIixcbiAgICAgIFwiXHU4RjkzXHU1MUZBXHU2ODNDXHU1RjBGXHVGRjFBXCIsXG4gICAgICBcIjEuIFx1NjgwN1x1OTg5OFwiLFxuICAgICAgXCIyLiBcdTZCNjNcdTY1ODdcIixcbiAgICAgIFwiXCIsXG4gICAgICBgXHU1RjUzXHU1MjREXHU1M0MyXHU4MDAzXHU2NTg3XHU0RUY2XHU1NDBEXHVGRjFBJHtub3RlTmFtZX1gLFxuICAgIF0uam9pbihcIlxcblwiKTtcbiAgICByZXR1cm4gdGhpcy5ydW5DaGF0Q29tcGxldGlvbihbeyByb2xlOiBcInN5c3RlbVwiLCBjb250ZW50OiBcIlx1NEY2MFx1NjYyRlx1NEUyRFx1NjU4N1x1NjU4N1x1N0FFMFx1NzUxRlx1NjIxMFx1NTJBOVx1NjI0Qlx1MzAwMlwiIH0sIHsgcm9sZTogXCJ1c2VyXCIsIGNvbnRlbnQ6IHByb21wdCB9XSwgYCMgJHtvcHRpb25zLnRpdGxlIHx8IG5vdGVOYW1lfSBcdTc1MUZcdTYyMTBcdTdBM0ZgKTtcbiAgfVxuXG4gIGV4dHJhY3RBcnRpY2xlU3R5bGVCbG9jayhtYXJrZG93bjogc3RyaW5nKTogc3RyaW5nIHtcbiAgICBjb25zdCBjb250ZW50ID0gU3RyaW5nKG1hcmtkb3duIHx8IFwiXCIpLnRyaW0oKTtcbiAgICBpZiAoIWNvbnRlbnQpIHJldHVybiBcIlwiO1xuICAgIGNvbnN0IHN0YXJ0ID0gY29udGVudC5pbmRleE9mKEFSVElDTEVfU1RZTEVfU1RBUlQpO1xuICAgIGNvbnN0IGVuZCA9IGNvbnRlbnQuaW5kZXhPZihBUlRJQ0xFX1NUWUxFX0VORCk7XG4gICAgaWYgKHN0YXJ0ICE9PSAtMSAmJiBlbmQgIT09IC0xICYmIGVuZCA+IHN0YXJ0KSB7XG4gICAgICByZXR1cm4gY29udGVudC5zbGljZShzdGFydCArIEFSVElDTEVfU1RZTEVfU1RBUlQubGVuZ3RoLCBlbmQpLnRyaW0oKTtcbiAgICB9XG4gICAgcmV0dXJuIGNvbnRlbnQ7XG4gIH1cblxuICBhc3luYyBydW5DaGF0Q29tcGxldGlvbihtZXNzYWdlczogQ2hhdE1lc3NhZ2VbXSwgZmFsbGJhY2tUaXRsZTogc3RyaW5nKTogUHJvbWlzZTxzdHJpbmc+IHtcbiAgICBpZiAoIXRoaXMuc2V0dGluZ3MuYXBpS2V5KSB7XG4gICAgICB0aHJvdyBuZXcgTm90aWNlKFwiXHU4QkY3XHU1MTQ4XHU1NzI4XHU2M0QyXHU0RUY2XHU4QkJFXHU3RjZFXHU0RTJEXHU1ODZCXHU1MTk5IEFQSSBLZXlcdTMwMDJcIik7XG4gICAgfVxuXG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHJlc3BvbnNlID0gYXdhaXQgZmV0Y2godGhpcy5ub3JtYWxpemVCYXNlVXJsKEFQSV9CQVNFX1VSTCksIHtcbiAgICAgICAgbWV0aG9kOiBcIlBPU1RcIixcbiAgICAgICAgaGVhZGVyczoge1xuICAgICAgICAgIFwiQ29udGVudC1UeXBlXCI6IFwiYXBwbGljYXRpb24vanNvblwiLFxuICAgICAgICAgIEF1dGhvcml6YXRpb246IGBCZWFyZXIgJHt0aGlzLnNldHRpbmdzLmFwaUtleX1gLFxuICAgICAgICB9LFxuICAgICAgICBib2R5OiBKU09OLnN0cmluZ2lmeSh7XG4gICAgICAgICAgbW9kZWw6IEFQSV9NT0RFTCxcbiAgICAgICAgICBtZXNzYWdlcyxcbiAgICAgICAgICBtYXhfdG9rZW5zOiAxNjAwMCxcbiAgICAgICAgICB0aGlua2luZzogeyB0eXBlOiBcImVuYWJsZWRcIiwgYnVkZ2V0X3Rva2VuczogMTAyNDAgfSxcbiAgICAgICAgfSksXG4gICAgICB9KTtcblxuICAgICAgaWYgKCFyZXNwb25zZS5vaykge1xuICAgICAgICBjb25zdCBkZXRhaWwgPSBhd2FpdCByZXNwb25zZS50ZXh0KCk7XG4gICAgICAgIHRocm93IG5ldyBFcnJvcihgSFRUUCAke3Jlc3BvbnNlLnN0YXR1c306ICR7ZGV0YWlsfWApO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBkYXRhID0gKGF3YWl0IHJlc3BvbnNlLmpzb24oKSkgYXMgQ2hhdENvbXBsZXRpb25SZXNwb25zZTtcbiAgICAgIGNvbnN0IGNvbnRlbnQgPSB0aGlzLmV4dHJhY3RNZXNzYWdlQ29udGVudChkYXRhKTtcbiAgICAgIGlmICghY29udGVudCkge1xuICAgICAgICB0aHJvdyBuZXcgRXJyb3IoXCJNb2RlbCByZXNwb25zZSBpcyBlbXB0eS5cIik7XG4gICAgICB9XG4gICAgICByZXR1cm4gY29udGVudDtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcihcIlppbWVpdGkgYXJ0aWNsZSByZXF1ZXN0IGZhaWxlZFwiLCBlcnJvcik7XG4gICAgICBjb25zdCBkZXRhaWwgPSBlcnJvciBpbnN0YW5jZW9mIEVycm9yID8gZXJyb3IubWVzc2FnZSA6IFN0cmluZyhlcnJvcik7XG4gICAgICBuZXcgTm90aWNlKGBcdTZBMjFcdTU3OEJcdThDMDNcdTc1MjhcdTU5MzFcdThEMjVcdUZGMUEke2RldGFpbH1gKTtcbiAgICAgIHJldHVybiBgJHtmYWxsYmFja1RpdGxlfVxcblxcblx1NkEyMVx1NTc4Qlx1OEMwM1x1NzUyOFx1NTkzMVx1OEQyNVx1RkYxQSR7ZGV0YWlsfWA7XG4gICAgfVxuICB9XG5cbiAgbm9ybWFsaXplQmFzZVVybChiYXNlVXJsOiBzdHJpbmcpOiBzdHJpbmcge1xuICAgIGNvbnN0IHRyaW1tZWQgPSBiYXNlVXJsLnRyaW0oKS5yZXBsYWNlKC9cXC8rJC8sIFwiXCIpO1xuICAgIGlmICh0cmltbWVkLmVuZHNXaXRoKFwiL3YxL2NoYXQvY29tcGxldGlvbnNcIikgfHwgdHJpbW1lZC5lbmRzV2l0aChcIi9jaGF0L2NvbXBsZXRpb25zXCIpKSB7XG4gICAgICByZXR1cm4gdHJpbW1lZDtcbiAgICB9XG4gICAgaWYgKHRyaW1tZWQuZW5kc1dpdGgoXCIvdjFcIikpIHtcbiAgICAgIHJldHVybiBgJHt0cmltbWVkfS9jaGF0L2NvbXBsZXRpb25zYDtcbiAgICB9XG4gICAgcmV0dXJuIGAke3RyaW1tZWR9L3YxL2NoYXQvY29tcGxldGlvbnNgO1xuICB9XG5cbiAgZXh0cmFjdE1lc3NhZ2VDb250ZW50KGRhdGE6IENoYXRDb21wbGV0aW9uUmVzcG9uc2UpOiBzdHJpbmcge1xuICAgIGNvbnN0IGNvbnRlbnQgPSBkYXRhPy5jaG9pY2VzPy5bMF0/Lm1lc3NhZ2U/LmNvbnRlbnQ7XG4gICAgaWYgKHR5cGVvZiBjb250ZW50ID09PSBcInN0cmluZ1wiKSB7XG4gICAgICByZXR1cm4gY29udGVudC50cmltKCk7XG4gICAgfVxuICAgIGlmIChBcnJheS5pc0FycmF5KGNvbnRlbnQpKSB7XG4gICAgICByZXR1cm4gY29udGVudFxuICAgICAgICAubWFwKChwYXJ0KSA9PiAocGFydD8udHlwZSA9PT0gXCJ0ZXh0XCIgfHwgdHlwZW9mIHBhcnQ/LnRleHQgPT09IFwic3RyaW5nXCIgPyBwYXJ0LnRleHQgPz8gXCJcIiA6IFwiXCIpKVxuICAgICAgICAuam9pbihcIlwiKVxuICAgICAgICAudHJpbSgpO1xuICAgIH1cbiAgICByZXR1cm4gXCJcIjtcbiAgfVxuXG4gIHdyYXBTdHlsZVNraWxsKHN0eWxlTmFtZTogc3RyaW5nLCBmaWxlczogVEZpbGVbXSwgYm9keTogc3RyaW5nKTogc3RyaW5nIHtcbiAgICByZXR1cm4gW2AtLS1gLCBgbmFtZTogJHtzdHlsZU5hbWV9YCwgYHR5cGU6IHN0eWxlLXNraWxsYCwgYHNvdXJjZV9ub3RlczpgLCAuLi5maWxlcy5tYXAoKGZpbGUpID0+IGAtICR7ZmlsZS5wYXRofWApLCBgLS0tYCwgYGAsIGAjIFx1OThDRVx1NjgzQ1x1NjI4MFx1ODBGRFx1RkYxQSR7c3R5bGVOYW1lfWAsIGBgLCBib2R5LnRyaW0oKV0uam9pbihcIlxcblwiKTtcbiAgfVxuXG4gIG5vcm1hbGl6ZUZpbGVOYW1lKG5hbWU6IHN0cmluZyk6IHN0cmluZyB7XG4gICAgcmV0dXJuIG5hbWUudHJpbSgpLnJlcGxhY2UoL1tcXFxcLzoqP1wiPD58XS9nLCBcIi1cIikucmVwbGFjZSgvXFxzKy9nLCBcIi1cIik7XG4gIH1cblxuICBhc3luYyBlbnN1cmVPdXRwdXROb3RlKHBhdGg6IHN0cmluZywgY29udGVudDogc3RyaW5nKSB7XG4gICAgY29uc3Qgbm9ybWFsaXplZCA9IHBhdGgucmVwbGFjZSgvXlxcLysvLCBcIlwiKTtcbiAgICBjb25zdCBwYXJlbnQgPSBub3JtYWxpemVkLnNwbGl0KFwiL1wiKS5zbGljZSgwLCAtMSkuam9pbihcIi9cIik7XG4gICAgaWYgKHBhcmVudCAmJiAhdGhpcy5hcHAudmF1bHQuZ2V0QWJzdHJhY3RGaWxlQnlQYXRoKHBhcmVudCkpIGF3YWl0IHRoaXMuYXBwLnZhdWx0LmNyZWF0ZUZvbGRlcihwYXJlbnQpO1xuICAgIGNvbnN0IGV4aXN0aW5nID0gdGhpcy5hcHAudmF1bHQuZ2V0QWJzdHJhY3RGaWxlQnlQYXRoKG5vcm1hbGl6ZWQpO1xuICAgIGlmIChleGlzdGluZyBpbnN0YW5jZW9mIFRGaWxlKSByZXR1cm4gdm9pZCBhd2FpdCB0aGlzLmFwcC52YXVsdC5tb2RpZnkoZXhpc3RpbmcsIGNvbnRlbnQpO1xuICAgIGF3YWl0IHRoaXMuYXBwLnZhdWx0LmNyZWF0ZShub3JtYWxpemVkLCBjb250ZW50KTtcbiAgfVxufVxuXG5jbGFzcyBaaW1laXRpR3VpZGVWaWV3IGV4dGVuZHMgSXRlbVZpZXcge1xuICBnZXRWaWV3VHlwZSgpIHsgcmV0dXJuIFZJRVdfVFlQRV9aSU1FSVRJOyB9XG4gIGdldERpc3BsYXlUZXh0KCkgeyByZXR1cm4gXCJaaW1laXRpIEFydGljbGVcIjsgfVxuICBnZXRJY29uKCkgeyByZXR1cm4gXCJzcGFya2xlc1wiOyB9XG4gIGFzeW5jIG9uT3BlbigpIHtcbiAgICBjb25zdCB7IGNvbnRlbnRFbCB9ID0gdGhpcztcbiAgICBjb250ZW50RWwuZW1wdHkoKTtcbiAgICBjb250ZW50RWwuY3JlYXRlRWwoXCJoMlwiLCB7IHRleHQ6IFwiWmltZWl0aSBBcnRpY2xlXCIgfSk7XG4gICAgY29udGVudEVsLmNyZWF0ZUVsKFwicFwiLCB7IHRleHQ6IFwiXHU2NTg3XHU3QUUwXHU2M0QyXHU0RUY2XHVGRjFBXHU1M0VBXHU4RDFGXHU4RDIzXHU2NTg3XHU3QUUwXHU4NEI4XHU5OThGXHU0RTBFXHU2NTg3XHU3QUUwXHU3NTFGXHU2MjEwXHUzMDAyXCIsIGNsczogXCJ6aW1laXRpLW11dGVkXCIgfSk7XG4gIH1cbn1cblxuY2xhc3MgWmltZWl0aVNldHRpbmdUYWIgZXh0ZW5kcyBQbHVnaW5TZXR0aW5nVGFiIHtcbiAgY29uc3RydWN0b3IoYXBwOiBBcHAsIHByaXZhdGUgcGx1Z2luOiBaaW1laXRpQXJ0aWNsZVBsdWdpbikgeyBzdXBlcihhcHAsIHBsdWdpbik7IH1cbiAgZGlzcGxheSgpOiB2b2lkIHtcbiAgICBjb25zdCB7IGNvbnRhaW5lckVsIH0gPSB0aGlzO1xuICAgIGNvbnRhaW5lckVsLmVtcHR5KCk7XG4gICAgbmV3IFNldHRpbmcoY29udGFpbmVyRWwpLnNldE5hbWUoXCJBUEkgS2V5XCIpLmFkZFRleHQoKHRleHQpID0+IHRleHQuc2V0VmFsdWUodGhpcy5wbHVnaW4uc2V0dGluZ3MuYXBpS2V5KS5vbkNoYW5nZShhc3luYyAodmFsdWUpID0+IHsgdGhpcy5wbHVnaW4uc2V0dGluZ3MuYXBpS2V5ID0gdmFsdWUudHJpbSgpOyBhd2FpdCB0aGlzLnBsdWdpbi5zYXZlU2V0dGluZ3MoKTsgfSkpO1xuICAgIG5ldyBTZXR0aW5nKGNvbnRhaW5lckVsKS5zZXROYW1lKFwiXHU5OENFXHU2ODNDXHU3NkVFXHU1RjU1XCIpLmFkZFRleHQoKHRleHQpID0+IHRleHQuc2V0VmFsdWUodGhpcy5wbHVnaW4uc2V0dGluZ3Muc3R5bGVMaWJyYXJ5Rm9sZGVyKS5vbkNoYW5nZShhc3luYyAodmFsdWUpID0+IHsgdGhpcy5wbHVnaW4uc2V0dGluZ3Muc3R5bGVMaWJyYXJ5Rm9sZGVyID0gdmFsdWUudHJpbSgpOyBhd2FpdCB0aGlzLnBsdWdpbi5zYXZlU2V0dGluZ3MoKTsgfSkpO1xuICAgIG5ldyBTZXR0aW5nKGNvbnRhaW5lckVsKS5zZXROYW1lKFwiXHU4RjkzXHU1MUZBXHU3NkVFXHU1RjU1XCIpLmFkZFRleHQoKHRleHQpID0+IHRleHQuc2V0VmFsdWUodGhpcy5wbHVnaW4uc2V0dGluZ3Mub3V0cHV0Rm9sZGVyKS5vbkNoYW5nZShhc3luYyAodmFsdWUpID0+IHsgdGhpcy5wbHVnaW4uc2V0dGluZ3Mub3V0cHV0Rm9sZGVyID0gdmFsdWUudHJpbSgpOyBhd2FpdCB0aGlzLnBsdWdpbi5zYXZlU2V0dGluZ3MoKTsgfSkpO1xuICB9XG59XG5cbmNsYXNzIE5vdGVTZWxlY3Rpb25Nb2RhbCBleHRlbmRzIE1vZGFsIHtcbiAgYWxsRmlsZXM6IFRGaWxlW10gPSBbXTtcbiAgZmlsdGVyZWRGaWxlczogVEZpbGVbXSA9IFtdO1xuICBzZWxlY3RlZCA9IG5ldyBTZXQ8VEZpbGU+KCk7XG4gIGNvbW1pdHRlZCA9IGZhbHNlO1xuICBzZWFyY2hJbnB1dCE6IEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHJlc3VsdHNFbCE6IEhUTUxEaXZFbGVtZW50O1xuICBjb3VudEVsITogSFRNTEVsZW1lbnQ7XG4gIGNvbmZpcm1CdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgZW1wdHlFbCE6IEhUTUxEaXZFbGVtZW50O1xuXG4gIGNvbnN0cnVjdG9yKGFwcDogQXBwLCBwcml2YXRlIG9uQ2hvb3NlOiAoZmlsZXM6IFRGaWxlW10pID0+IHZvaWQpIHsgc3VwZXIoYXBwKTsgfVxuXG4gIG9uT3BlbigpIHtcbiAgICBjb25zdCB7IGNvbnRlbnRFbCwgdGl0bGVFbCB9ID0gdGhpcztcbiAgICBjb250ZW50RWwuZW1wdHkoKTtcbiAgICB0aXRsZUVsLmVtcHR5KCk7XG4gICAgdGl0bGVFbC5hZGRDbGFzcyhcInppbWVpdGktbm90ZS1tb2RhbC10aXRsZVwiKTtcbiAgICB0aXRsZUVsLmNyZWF0ZVNwYW4oeyB0ZXh0OiBcIlx1OTAwOVx1NjJFOVx1N0IxNFx1OEJCMFwiIH0pO1xuXG4gICAgY29uc3QgYWN0aW9ucyA9IHRpdGxlRWwuY3JlYXRlRGl2KHsgY2xzOiBcInppbWVpdGktbm90ZS1tb2RhbC1hY3Rpb25zXCIgfSk7XG4gICAgdGhpcy5jb3VudEVsID0gYWN0aW9ucy5jcmVhdGVTcGFuKHsgY2xzOiBcInppbWVpdGktbm90ZS1tb2RhbC1jb3VudFwiLCB0ZXh0OiBcIlx1NURGMlx1OTAwOSAwIFx1N0JDN1wiIH0pO1xuICAgIHRoaXMuY29uZmlybUJ0biA9IGFjdGlvbnMuY3JlYXRlRWwoXCJidXR0b25cIiwge1xuICAgICAgY2xzOiBcInppbWVpdGktbm90ZS1tb2RhbC1jb25maXJtXCIsXG4gICAgICBhdHRyOiB7IFwiYXJpYS1sYWJlbFwiOiBcIlx1Nzg2RVx1OEJBNFx1NjNEMFx1NEVBNFwiIH0sXG4gICAgfSk7XG4gICAgdGhpcy5jb25maXJtQnRuLnNldFRleHQoXCJcdTI3MTNcIik7XG4gICAgdGhpcy5jb25maXJtQnRuLmRpc2FibGVkID0gdHJ1ZTtcbiAgICB0aGlzLmNvbmZpcm1CdG4uYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsICgpID0+IHRoaXMuc3VibWl0KCkpO1xuXG4gICAgdGhpcy5hbGxGaWxlcyA9IHRoaXMuYXBwLnZhdWx0LmdldE1hcmtkb3duRmlsZXMoKS5maWx0ZXIoKGZpbGUpID0+ICFmaWxlLnBhdGguc3RhcnRzV2l0aChgJHtTVFlMRV9MSUJSQVJZX0ZPTERFUn0vYCkpO1xuICAgIHRoaXMuZmlsdGVyZWRGaWxlcyA9IFsuLi50aGlzLmFsbEZpbGVzXTtcblxuICAgIGNvbnN0IHNlYXJjaFdyYXAgPSBjb250ZW50RWwuY3JlYXRlRGl2KHsgY2xzOiBcInppbWVpdGktbm90ZS1tb2RhbC1zZWFyY2hcIiB9KTtcbiAgICB0aGlzLnNlYXJjaElucHV0ID0gc2VhcmNoV3JhcC5jcmVhdGVFbChcImlucHV0XCIsIHtcbiAgICAgIHR5cGU6IFwic2VhcmNoXCIsXG4gICAgICBwbGFjZWhvbGRlcjogXCJcdTY0MUNcdTdEMjJcdTVFNzZcdTUyRkVcdTkwMDlcdTU5MUFcdTdCQzdcdTdCMTRcdThCQjBcIixcbiAgICB9KTtcbiAgICB0aGlzLnNlYXJjaElucHV0LmFkZEV2ZW50TGlzdGVuZXIoXCJpbnB1dFwiLCAoKSA9PiB0aGlzLnJlZnJlc2hSZXN1bHRzKCkpO1xuICAgIHRoaXMuc2VhcmNoSW5wdXQuYWRkRXZlbnRMaXN0ZW5lcihcImtleWRvd25cIiwgKGV2dCkgPT4ge1xuICAgICAgaWYgKGV2dC5rZXkgPT09IFwiRW50ZXJcIikge1xuICAgICAgICBldnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zdWJtaXQoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMucmVzdWx0c0VsID0gY29udGVudEVsLmNyZWF0ZURpdih7IGNsczogXCJ6aW1laXRpLW5vdGUtbW9kYWwtcmVzdWx0c1wiIH0pO1xuICAgIHRoaXMuZW1wdHlFbCA9IHRoaXMucmVzdWx0c0VsLmNyZWF0ZURpdih7IGNsczogXCJ6aW1laXRpLW5vdGUtbW9kYWwtZW1wdHlcIiB9KTtcbiAgICB0aGlzLmVtcHR5RWwuc2V0VGV4dChcIlx1NkNBMVx1NjcwOVx1NTMzOVx1OTE0RFx1NTIzMFx1N0IxNFx1OEJCMFx1MzAwMlwiKTtcblxuICAgIHRoaXMucmVmcmVzaFJlc3VsdHMoKTtcbiAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB0aGlzLnNlYXJjaElucHV0LmZvY3VzKCksIDApO1xuICB9XG5cbiAgbWF0Y2hlc1F1ZXJ5KGZpbGU6IFRGaWxlLCBxdWVyeTogc3RyaW5nKSB7XG4gICAgY29uc3Qgbm9ybWFsaXplZCA9IHF1ZXJ5LnRyaW0oKS50b0xvd2VyQ2FzZSgpO1xuICAgIGlmICghbm9ybWFsaXplZCkgcmV0dXJuIHRydWU7XG4gICAgcmV0dXJuIGZpbGUucGF0aC50b0xvd2VyQ2FzZSgpLmluY2x1ZGVzKG5vcm1hbGl6ZWQpIHx8IGZpbGUuYmFzZW5hbWUudG9Mb3dlckNhc2UoKS5pbmNsdWRlcyhub3JtYWxpemVkKTtcbiAgfVxuXG4gIHJlZnJlc2hSZXN1bHRzKCkge1xuICAgIGNvbnN0IHF1ZXJ5ID0gdGhpcy5zZWFyY2hJbnB1dD8udmFsdWUgPz8gXCJcIjtcbiAgICB0aGlzLmZpbHRlcmVkRmlsZXMgPSB0aGlzLmFsbEZpbGVzLmZpbHRlcigoZmlsZSkgPT4gdGhpcy5tYXRjaGVzUXVlcnkoZmlsZSwgcXVlcnkpKTtcbiAgICB0aGlzLnJlbmRlclJlc3VsdHMoKTtcbiAgICB0aGlzLnJlZnJlc2hDb3VudCgpO1xuICB9XG5cbiAgcmVuZGVyUmVzdWx0cygpIHtcbiAgICB0aGlzLnJlc3VsdHNFbC5lbXB0eSgpO1xuICAgIGlmICh0aGlzLmZpbHRlcmVkRmlsZXMubGVuZ3RoID09PSAwKSB7XG4gICAgICB0aGlzLnJlc3VsdHNFbC5hcHBlbmRDaGlsZCh0aGlzLmVtcHR5RWwpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgZmlsZSBvZiB0aGlzLmZpbHRlcmVkRmlsZXMpIHtcbiAgICAgIGNvbnN0IHJvdyA9IHRoaXMucmVzdWx0c0VsLmNyZWF0ZURpdih7IGNsczogXCJ6aW1laXRpLW5vdGUtbW9kYWwtcm93XCIgfSk7XG4gICAgICBpZiAodGhpcy5zZWxlY3RlZC5oYXMoZmlsZSkpIHJvdy5hZGRDbGFzcyhcImlzLXNlbGVjdGVkXCIpO1xuXG4gICAgICBjb25zdCBtYWluID0gcm93LmNyZWF0ZURpdih7IGNsczogXCJ6aW1laXRpLW5vdGUtbW9kYWwtcm93LW1haW5cIiB9KTtcbiAgICAgIG1haW4uY3JlYXRlRGl2KHsgY2xzOiBcInppbWVpdGktbm90ZS1tb2RhbC1yb3ctdGl0bGVcIiwgdGV4dDogZmlsZS5iYXNlbmFtZSB9KTtcbiAgICAgIG1haW4uY3JlYXRlRGl2KHsgY2xzOiBcInppbWVpdGktbm90ZS1tb2RhbC1yb3ctcGF0aFwiLCB0ZXh0OiBmaWxlLnBhdGggfSk7XG5cbiAgICAgIGNvbnN0IG1hcmsgPSByb3cuY3JlYXRlRGl2KHsgY2xzOiBcInppbWVpdGktbm90ZS1tb2RhbC1yb3ctbWFya1wiIH0pO1xuICAgICAgbWFyay5zZXRUZXh0KHRoaXMuc2VsZWN0ZWQuaGFzKGZpbGUpID8gXCJcdTI3MTNcIiA6IFwiXCIpO1xuXG4gICAgICByb3cuYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsICgpID0+IHRoaXMudG9nZ2xlU2VsZWN0aW9uKGZpbGUpKTtcbiAgICB9XG4gIH1cblxuICB0b2dnbGVTZWxlY3Rpb24oZmlsZTogVEZpbGUpIHtcbiAgICBpZiAodGhpcy5zZWxlY3RlZC5oYXMoZmlsZSkpIHRoaXMuc2VsZWN0ZWQuZGVsZXRlKGZpbGUpO1xuICAgIGVsc2UgdGhpcy5zZWxlY3RlZC5hZGQoZmlsZSk7XG4gICAgdGhpcy5yZW5kZXJSZXN1bHRzKCk7XG4gICAgdGhpcy5yZWZyZXNoQ291bnQoKTtcbiAgfVxuXG4gIHJlZnJlc2hDb3VudCgpIHtcbiAgICB0aGlzLmNvdW50RWwuc2V0VGV4dChgXHU1REYyXHU5MDA5ICR7dGhpcy5zZWxlY3RlZC5zaXplfSBcdTdCQzdgKTtcbiAgICB0aGlzLmNvbmZpcm1CdG4uZGlzYWJsZWQgPSB0aGlzLnNlbGVjdGVkLnNpemUgPT09IDA7XG4gIH1cblxuICBzdWJtaXQoKSB7XG4gICAgaWYgKHRoaXMuc2VsZWN0ZWQuc2l6ZSA9PT0gMCkge1xuICAgICAgbmV3IE5vdGljZShcIlx1OEJGN1x1NTE0OFx1OTAwOVx1NjJFOVx1ODFGM1x1NUMxMVx1NEUwMFx1N0JDN1x1N0IxNFx1OEJCMFx1MzAwMlwiKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5jb21taXR0ZWQgPSB0cnVlO1xuICAgIHRoaXMuY2xvc2UoKTtcbiAgfVxuXG4gIG9uQ2xvc2UoKSB7XG4gICAgaWYgKHRoaXMuY29tbWl0dGVkICYmIHRoaXMuc2VsZWN0ZWQuc2l6ZSA+IDApIHtcbiAgICAgIHRoaXMub25DaG9vc2UoWy4uLnRoaXMuc2VsZWN0ZWRdKTtcbiAgICB9XG4gIH1cbn1cblxuY2xhc3MgU3R5bGVOYW1lTW9kYWwgZXh0ZW5kcyBNb2RhbCB7XG4gIGlucHV0RWwhOiBIVE1MSW5wdXRFbGVtZW50O1xuXG4gIGNvbnN0cnVjdG9yKGFwcDogQXBwLCBwcml2YXRlIGRlZmF1bHROYW1lOiBzdHJpbmcsIHByaXZhdGUgbm90ZUNvdW50OiBudW1iZXIsIHByaXZhdGUgb25TdWJtaXQ6ICh2YWx1ZTogc3RyaW5nIHwgbnVsbCkgPT4gdm9pZCkgeyBzdXBlcihhcHApOyB9XG5cbiAgb25PcGVuKCkge1xuICAgIGNvbnN0IHsgY29udGVudEVsLCB0aXRsZUVsIH0gPSB0aGlzO1xuICAgIGNvbnRlbnRFbC5lbXB0eSgpO1xuICAgIHRpdGxlRWwuc2V0VGV4dChcIlx1OEY5M1x1NTE2NVx1OThDRVx1NjgzQ1x1NTQwRFx1NzlGMFwiKTtcblxuICAgIGNvbnRlbnRFbC5jcmVhdGVFbChcInBcIiwge1xuICAgICAgdGV4dDogYFx1NUY1M1x1NTI0RFx1NUMwNlx1NUJGOSAke3RoaXMubm90ZUNvdW50fSBcdTdCQzdcdTdCMTRcdThCQjBcdThGREJcdTg4NENcdTY1ODdcdTdBRTBcdTk4Q0VcdTY4M0NcdTg0QjhcdTk5OEZcdTMwMDJgLFxuICAgICAgY2xzOiBcInppbWVpdGktbXV0ZWRcIixcbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXRFbCA9IGNvbnRlbnRFbC5jcmVhdGVFbChcImlucHV0XCIsIHtcbiAgICAgIHR5cGU6IFwidGV4dFwiLFxuICAgICAgdmFsdWU6IHRoaXMuZGVmYXVsdE5hbWUsXG4gICAgICBwbGFjZWhvbGRlcjogXCJcdThCRjdcdThGOTNcdTUxNjVcdTk4Q0VcdTY4M0NcdTU0MERcdTc5RjBcIixcbiAgICB9KTtcbiAgICB0aGlzLmlucHV0RWwuc3R5bGUud2lkdGggPSBcIjEwMCVcIjtcbiAgICB0aGlzLmlucHV0RWwuc3R5bGUubWFyZ2luVG9wID0gXCIxMnB4XCI7XG5cbiAgICBjb25zdCBhY3Rpb25zID0gY29udGVudEVsLmNyZWF0ZURpdih7IGNsczogXCJ6aW1laXRpLXN0eWxlLW5hbWUtYWN0aW9uc1wiIH0pO1xuICAgIGNvbnN0IGNhbmNlbCA9IGFjdGlvbnMuY3JlYXRlRWwoXCJidXR0b25cIiwgeyB0ZXh0OiBcIlx1NTNENlx1NkQ4OFwiIH0pO1xuICAgIGNvbnN0IGNvbmZpcm0gPSBhY3Rpb25zLmNyZWF0ZUVsKFwiYnV0dG9uXCIsIHsgdGV4dDogXCJcdTc4NkVcdThCQTRcIiwgY2xzOiBcIm1vZC1jdGFcIiB9KTtcblxuICAgIGNvbnN0IHN1Ym1pdCA9ICgpID0+IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gdGhpcy5pbnB1dEVsLnZhbHVlLnRyaW0oKTtcbiAgICAgIHRoaXMuY2xvc2UoKTtcbiAgICAgIHRoaXMub25TdWJtaXQodmFsdWUgfHwgbnVsbCk7XG4gICAgfTtcblxuICAgIGNvbmZpcm0uYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsIHN1Ym1pdCk7XG4gICAgY2FuY2VsLmFkZEV2ZW50TGlzdGVuZXIoXCJjbGlja1wiLCAoKSA9PiB7XG4gICAgICB0aGlzLmNsb3NlKCk7XG4gICAgICB0aGlzLm9uU3VibWl0KG51bGwpO1xuICAgIH0pO1xuICAgIHRoaXMuaW5wdXRFbC5hZGRFdmVudExpc3RlbmVyKFwia2V5ZG93blwiLCAoZXZ0KSA9PiB7XG4gICAgICBpZiAoZXZ0LmtleSA9PT0gXCJFbnRlclwiKSB7XG4gICAgICAgIGV2dC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBzdWJtaXQoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHRoaXMuaW5wdXRFbC5mb2N1cygpLCAwKTtcbiAgfVxufVxuXG5jbGFzcyBBcnRpY2xlR2VuZXJhdGlvbk1vZGFsIGV4dGVuZHMgTW9kYWwge1xuICB0aXRsZUlucHV0ITogSFRNTElucHV0RWxlbWVudDtcbiAgcmVxdWVzdElucHV0ITogSFRNTFRleHRBcmVhRWxlbWVudDtcbiAgc3R5bGVTZWxlY3QhOiBIVE1MU2VsZWN0RWxlbWVudDtcbiAgb3V0cHV0Rm9sZGVySW5wdXQhOiBIVE1MSW5wdXRFbGVtZW50O1xuXG4gIGNvbnN0cnVjdG9yKGFwcDogQXBwLCBwcml2YXRlIGRlZmF1bHRUaXRsZTogc3RyaW5nLCBwcml2YXRlIGRlZmF1bHRPdXRwdXRGb2xkZXI6IHN0cmluZywgcHJpdmF0ZSBzdHlsZUZpbGVzOiBURmlsZVtdLCBwcml2YXRlIG9uU3VibWl0OiAodmFsdWU6IEFydGljbGVHZW5lcmF0aW9uT3B0aW9ucyB8IG51bGwpID0+IHZvaWQpIHsgc3VwZXIoYXBwKTsgfVxuXG4gIG9uT3BlbigpIHtcbiAgICBjb25zdCB7IGNvbnRlbnRFbCwgdGl0bGVFbCB9ID0gdGhpcztcbiAgICBjb250ZW50RWwuZW1wdHkoKTtcbiAgICB0aXRsZUVsLnNldFRleHQoXCJcdTc1MUZcdTYyMTBcdTY1ODdcdTdBRTBcIik7XG5cbiAgICBjb25zdCB0aXRsZUZpZWxkID0gY29udGVudEVsLmNyZWF0ZURpdih7IGNsczogXCJ6aW1laXRpLWZvcm0tZmllbGRcIiB9KTtcbiAgICB0aXRsZUZpZWxkLmNyZWF0ZUVsKFwibGFiZWxcIiwgeyB0ZXh0OiBcIlx1NjgwN1x1OTg5OFx1RkYwOFx1NTNFRlx1OTAwOVx1RkYwOVwiIH0pO1xuICAgIHRoaXMudGl0bGVJbnB1dCA9IHRpdGxlRmllbGQuY3JlYXRlRWwoXCJpbnB1dFwiLCB7XG4gICAgICB0eXBlOiBcInRleHRcIixcbiAgICAgIHZhbHVlOiB0aGlzLmRlZmF1bHRUaXRsZSxcbiAgICAgIHBsYWNlaG9sZGVyOiBcIlx1NzU1OVx1N0E3QVx1NTIxOVx1NzUzMVx1NkEyMVx1NTc4Qlx1NzUxRlx1NjIxMFx1NjgwN1x1OTg5OFwiLFxuICAgIH0pO1xuXG4gICAgY29uc3QgcmVxdWVzdEZpZWxkID0gY29udGVudEVsLmNyZWF0ZURpdih7IGNsczogXCJ6aW1laXRpLWZvcm0tZmllbGRcIiB9KTtcbiAgICByZXF1ZXN0RmllbGQuY3JlYXRlRWwoXCJsYWJlbFwiLCB7IHRleHQ6IFwiXHU3NTI4XHU2MjM3XHU5NzAwXHU2QzQyXCIgfSk7XG4gICAgdGhpcy5yZXF1ZXN0SW5wdXQgPSByZXF1ZXN0RmllbGQuY3JlYXRlRWwoXCJ0ZXh0YXJlYVwiLCB7XG4gICAgICBwbGFjZWhvbGRlcjogXCJcdThGOTNcdTUxNjVcdTY3MkNcdTZCMjFcdTg5ODFcdTc1MUZcdTYyMTBcdTc2ODRcdTRFM0JcdTk4OThcdTMwMDFcdTg5RDJcdTVFQTZcdTMwMDFcdTVCNTdcdTY1NzBcdTMwMDFcdTc1MjhcdTkwMTRcdTdCNDlcIixcbiAgICB9KTtcbiAgICB0aGlzLnJlcXVlc3RJbnB1dC5yb3dzID0gNjtcblxuICAgIGNvbnN0IHN0eWxlRmllbGQgPSBjb250ZW50RWwuY3JlYXRlRGl2KHsgY2xzOiBcInppbWVpdGktZm9ybS1maWVsZFwiIH0pO1xuICAgIHN0eWxlRmllbGQuY3JlYXRlRWwoXCJsYWJlbFwiLCB7IHRleHQ6IFwiXHU5OENFXHU2ODNDXHVGRjA4XHU1M0VGXHU5MDA5XHVGRjA5XCIgfSk7XG4gICAgdGhpcy5zdHlsZVNlbGVjdCA9IHN0eWxlRmllbGQuY3JlYXRlRWwoXCJzZWxlY3RcIik7XG4gICAgdGhpcy5zdHlsZVNlbGVjdC5jcmVhdGVFbChcIm9wdGlvblwiLCB7IHRleHQ6IFwiXHU0RTBEXHU5MDA5XHU2MkU5XHU5OENFXHU2ODNDXCIsIHZhbHVlOiBcIlwiIH0pO1xuICAgIGZvciAoY29uc3QgZmlsZSBvZiB0aGlzLnN0eWxlRmlsZXMpIHtcbiAgICAgIHRoaXMuc3R5bGVTZWxlY3QuY3JlYXRlRWwoXCJvcHRpb25cIiwge1xuICAgICAgICB0ZXh0OiBmaWxlLmJhc2VuYW1lLFxuICAgICAgICB2YWx1ZTogZmlsZS5wYXRoLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgY29uc3Qgb3V0cHV0RmllbGQgPSBjb250ZW50RWwuY3JlYXRlRGl2KHsgY2xzOiBcInppbWVpdGktZm9ybS1maWVsZFwiIH0pO1xuICAgIG91dHB1dEZpZWxkLmNyZWF0ZUVsKFwibGFiZWxcIiwgeyB0ZXh0OiBcIlx1OEY5M1x1NTFGQVx1NzZFRVx1NUY1NVx1RkYwOFx1NTNFRlx1OTAwOVx1RkYwOVwiIH0pO1xuICAgIHRoaXMub3V0cHV0Rm9sZGVySW5wdXQgPSBvdXRwdXRGaWVsZC5jcmVhdGVFbChcImlucHV0XCIsIHtcbiAgICAgIHR5cGU6IFwidGV4dFwiLFxuICAgICAgdmFsdWU6IHRoaXMuZGVmYXVsdE91dHB1dEZvbGRlciB8fCBPVVRQVVRfRk9MREVSLFxuICAgICAgcGxhY2Vob2xkZXI6IE9VVFBVVF9GT0xERVIsXG4gICAgfSk7XG5cbiAgICBjb25zdCBhY3Rpb25zID0gY29udGVudEVsLmNyZWF0ZURpdih7IGNsczogXCJ6aW1laXRpLXN0eWxlLW5hbWUtYWN0aW9uc1wiIH0pO1xuICAgIGNvbnN0IGNhbmNlbCA9IGFjdGlvbnMuY3JlYXRlRWwoXCJidXR0b25cIiwgeyB0ZXh0OiBcIlx1NTNENlx1NkQ4OFwiIH0pO1xuICAgIGNvbnN0IGNvbmZpcm0gPSBhY3Rpb25zLmNyZWF0ZUVsKFwiYnV0dG9uXCIsIHsgdGV4dDogXCJcdTc4NkVcdThCQTRcIiwgY2xzOiBcIm1vZC1jdGFcIiB9KTtcblxuICAgIGNvbnN0IHN1Ym1pdCA9ICgpID0+IHtcbiAgICAgIGNvbnN0IHVzZXJSZXF1ZXN0ID0gdGhpcy5yZXF1ZXN0SW5wdXQudmFsdWUudHJpbSgpO1xuICAgICAgaWYgKCF1c2VyUmVxdWVzdCkge1xuICAgICAgICBuZXcgTm90aWNlKFwiXHU4QkY3XHU1MTQ4XHU4RjkzXHU1MTY1XHU3NTI4XHU2MjM3XHU5NzAwXHU2QzQyXHUzMDAyXCIpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IHNlbGVjdGVkUGF0aCA9IHRoaXMuc3R5bGVTZWxlY3QudmFsdWU7XG4gICAgICBjb25zdCBzZWxlY3RlZFN0eWxlID0gdGhpcy5zdHlsZUZpbGVzLmZpbmQoKGZpbGUpID0+IGZpbGUucGF0aCA9PT0gc2VsZWN0ZWRQYXRoKSA/PyBudWxsO1xuICAgICAgY29uc3Qgc3R5bGVOYW1lID0gc2VsZWN0ZWRTdHlsZT8uYmFzZW5hbWUgPz8gXCJcIjtcblxuICAgICAgdGhpcy5jbG9zZSgpO1xuICAgICAgdGhpcy5vblN1Ym1pdCh7XG4gICAgICAgIHRpdGxlOiB0aGlzLnRpdGxlSW5wdXQudmFsdWUudHJpbSgpLFxuICAgICAgICB1c2VyUmVxdWVzdCxcbiAgICAgICAgc3R5bGVOYW1lLFxuICAgICAgICBzdHlsZVBhdGg6IHNlbGVjdGVkU3R5bGUsXG4gICAgICAgIG91dHB1dEZvbGRlcjogdGhpcy5vdXRwdXRGb2xkZXJJbnB1dC52YWx1ZS50cmltKCksXG4gICAgICB9KTtcbiAgICB9O1xuXG4gICAgY29uZmlybS5hZGRFdmVudExpc3RlbmVyKFwiY2xpY2tcIiwgc3VibWl0KTtcbiAgICBjYW5jZWwuYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsICgpID0+IHtcbiAgICAgIHRoaXMuY2xvc2UoKTtcbiAgICAgIHRoaXMub25TdWJtaXQobnVsbCk7XG4gICAgfSk7XG4gICAgdGhpcy5yZXF1ZXN0SW5wdXQuYWRkRXZlbnRMaXN0ZW5lcihcImtleWRvd25cIiwgKGV2dCkgPT4ge1xuICAgICAgaWYgKGV2dC5rZXkgPT09IFwiRW50ZXJcIiAmJiAoZXZ0LmN0cmxLZXkgfHwgZXZ0Lm1ldGFLZXkpKSB7XG4gICAgICAgIGV2dC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBzdWJtaXQoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHRoaXMucmVxdWVzdElucHV0LmZvY3VzKCksIDApO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFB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
