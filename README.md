# X Reply Translator（推特智能回译）

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Chrome Extension](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4.svg)](manifest.json)

一款轻量、零构建依赖的 Chrome 浏览器插件，在回复 X (Twitter) 推文时自动识别对方原语言（即使推文已被 X 自动翻译为中文），支持**连按 3 次空格**一键将你的回复转换为对应语言。

## 功能特点

- **连按 3 次空格自动翻译**：在回复框打完字后连按 3 下空格，自动识别对方推文的原始语种并原地替换为译文（已过滤中文输入法选词空格，不会误触）。
- **穿透 X 自带自动翻译**：优先解析 X 的 `从 XX 翻译 / 翻译自 XX / Translated from XX` 提示与原生 `lang` 属性，就算原推文已被 X 翻译成中文，依然能准确识别出原语种。
- **可自定义极简快捷按钮**：回复框下方提供低调小胶囊按钮，默认包含 `韩 / 日 / 葡 / 土 / 英`，可在插件弹窗中自由勾选 **15 种常用语言**（含西班牙语、印尼语、菲律宾语、越南语、泰语、法语、德语、俄语、阿拉伯语、中文等），点击即翻译。
- **双引擎支持**：
  - **免费翻译模式**：开箱即用，无需 API Key。
  - **大模型 LLM 模式（推荐）**：兼容 OpenAI 接口格式（内置 DeepSeek / Gemini / OpenAI / OpenRouter 预设），结合原推上下文翻译，语气更像真实推特网友。
- **一键撤回**：翻译后点击 `↩` 或按 `Alt + Z` 可随时恢复原文；连续点击不同语言按钮会自动基于最初的原文重翻。

## 安装方法（Chrome 本地加载）

1. 克隆或下载本仓库：
   ```bash
   git clone https://github.com/hatari130/x-reply-translator.git
   ```
2. 打开 Chrome 地址栏输入 `chrome://extensions/` 并回车。
3. 开启右上角 **开发者模式（Developer mode）**。
4. 点击 **加载已解压的扩展程序（Load unpacked）**，选择本仓库文件夹即可。

## 使用方法

1. 打开 `https://x.com` 任意推文的回复框，输入你想回复的内容。
2. **连按 3 次空格**自动识别对方原语言并翻译，或直接点击输入框下方的语种小胶囊（如 `韩` `日` `葡` `土` `英`）。
3. 点击浏览器右上角插件图标可配置快捷语言按钮、兜底语言，或切换为 **大模型 LLM** 模式并填入自己的 API Key（Key 仅保存在浏览器 `chrome.storage.sync` 中，不会写入本地代码）。

## License

This project is licensed under the [MIT License](LICENSE).
