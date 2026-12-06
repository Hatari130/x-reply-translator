<div align="center">

<img src="icons/icon128.png" width="88" height="88" alt="X Reply Translator Logo" />

# X Reply Translator

**回复推特时，连按 3 次空格自动译为对方原语言**

一款轻量、零构建依赖的 Chrome 浏览器扩展，专为高频跨语种 X (Twitter) 互动打造。<br/>
即使原推文已被 X 自动翻译成中文，也能精准识别原语种，一键生成地道自然的回复。

<p>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-1d9bf0?style=flat-square" alt="MIT License" /></a>
  <a href="manifest.json"><img src="https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?style=flat-square&logo=googlechrome&logoColor=white" alt="Manifest V3" /></a>
  <img src="https://img.shields.io/badge/Dependencies-Zero-00ba7c?style=flat-square" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/Platform-X%20%2F%20Twitter-000000?style=flat-square&logo=x&logoColor=white" alt="X / Twitter" />
</p>

<p>
  <a href="#-核心特性">核心特性</a> •
  <a href="#-快速安装">快速安装</a> •
  <a href="#-使用方式">使用方式</a> •
  <a href="#-双引擎对比">双引擎对比</a> •
  <a href="#-隐私与安全">隐私与安全</a>
</p>

</div>

---

## ✨ 核心特性

- **⚡ 连按 3 次空格极速触发**
  在回复框打完中文后，0.7 秒内连按 3 下 `Space` 即可原地替换译文；内置中文输入法（IME）防误触过滤，拼音选词绝不误触发。
- **🧠 穿透 X 自带自动翻译，还原真实原语种**
  优先解析 X 页面的 `从 XX 翻译 / 翻译自 XX / Translated from XX` 标记、Unicode 字符特征与原生 `lang` 属性——即使推文已被 X 翻译成中文，依然能锁定作者原本的语言。
- **🎯 极简可定制快捷语言胶囊**
  回复框下方低调嵌入单字小胶囊（默认 `韩` `日` `葡` `土` `英`），点击一步直达翻译；支持在插件弹窗自由勾选 **15 种常用语言**，保存后页面实时生效。
- **🤖 免费机翻 + 大模型 LLM 双引擎**
  开箱即用免费模式，也可一键切换至 **DeepSeek / Gemini / OpenAI / OpenRouter** 等兼容接口，结合原推上下文输出地道推特口语，拒绝僵硬机翻味。
- **↩️ 原生编辑器无损替换与一键撤回**
  完美适配 X 的 Draft.js 编辑器，翻译后退格、删除、继续编辑完全原生顺滑；点 `↩` 或按 `Alt + Z` 随时撤回原文，连续切换不同语言自动基于最初原文重翻。

---

## 🚀 快速安装

本项目采用纯原生 JS + Manifest V3，**无需 Node.js、无需编译构建**，30 秒即可加载运行：

1. **克隆或下载仓库**
   ```bash
   git clone https://github.com/Hatari130/x-reply-translator.git
   ```
   > 或者点击页面右上角 **`Code` → `Download ZIP`** 下载并解压到固定文件夹。

2. **加载到 Chrome / Edge / Brave**
   - 浏览器地址栏输入 `chrome://extensions/` 并回车
   - 打开右上角 **开发者模式（Developer mode）**
   - 点击左上角 **加载已解压的扩展程序（Load unpacked）**
   - 选择 `x-reply-translator` 文件夹即可完成安装

3. **刷新 X 页面**
   打开或刷新 `https://x.com`，点开任意推文的回复框即可看到底部极简语言条。

---

## ⌨️ 使用方式

| 操作 | 效果 | 说明 |
| :--- | :--- | :--- |
| **`Space` × 3** | 自动识别对方原语言并翻译 | 0.7 秒内连按 3 次空格，自动忽略中文输入法选词空格 |
| **点击快捷胶囊** | 强制翻译为指定语言 | 如 `韩` `日` `葡` `土` `英`，点错可直接再点另一语种基于原文重翻 |
| **`Alt + T`** | 自动识别并翻译 | 备用键盘快捷键 |
| **`Alt + Z`** / **`↩`** | 一键恢复原文 | 随时撤回至翻译前的原始输入 |

> [!TIP]
> 点击浏览器右上角的插件图标，可以在设置面板中自由勾选回复框要显示的快捷语言胶囊、设置纯图推文的兜底语言，或配置大模型 API Key 并实时测试连通性。

---

## 🌍 支持语言

连按 3 次空格的自动识别覆盖全球主流语言；快捷按钮面板内置以下 **15 种高频语种**供自由勾选：

`韩语 (ko)` · `日语 (ja)` · `葡萄牙语 (pt)` · `土耳其语 (tr)` · `英语 (en)` · `西班牙语 (es)` · `印尼语 (id)` · `菲律宾语 (tl)` · `越南语 (vi)` · `泰语 (th)` · `法语 (fr)` · `德语 (de)` · `俄语 (ru)` · `阿拉伯语 (ar)` · `中文 (zh)`

---

## ⚙️ 双引擎对比

| 特性 | 免费翻译模式（默认） | 大模型 LLM 模式（推荐） |
| :--- | :--- | :--- |
| **配置门槛** | 零配置，装好即用 | 填入任意 OpenAI 兼容 API Key |
| **上下文理解** | 仅翻译回复本身 | 结合被回复推文上下文精准表达 |
| **口语地道度** | 标准机翻 | 支持 **自然友好 / 轻松随意 / 幽默风趣 / 礼貌专业** 四种语气 |
| **内置一键预设** | Google Translate | **DeepSeek** · **Gemini** · **OpenAI** · **OpenRouter** · 自定义 |

---

## 📁 项目结构

```text
x-reply-translator/
├── manifest.json          # Chrome Extension Manifest V3 配置
├── background.js          # 后台 Service Worker（语种解析 + 双引擎翻译调度）
├── content/
│   ├── content.js         # X 回复框监听、连按三空格、Draft.js 无损替换
│   └── content.css        # 自适应深浅主题的极简胶囊样式
├── popup/
│   ├── popup.html         # 插件设置弹窗结构
│   ├── popup.css          # X 暗色风格设置界面样式
│   └── popup.js           # 预设填充、语种勾选与连接测试逻辑
├── icons/                 # 16 / 48 / 128px 扩展图标
├── LICENSE                # MIT 开源协议
└── README.md
```

---

## 🔒 隐私与安全

> [!NOTE]
> 本插件完全在本地运行，**不包含任何第三方统计、追踪代码或中转服务器**。
>
> - 你填写的大模型 API Key 仅存储在 Chrome 浏览器自带的 `chrome.storage.sync` 中。
> - 翻译请求仅在你主动触发（连按三空格 / 点击按钮）时直接发往你所选的翻译接口。

---

## 📄 License

本项目基于 [MIT License](LICENSE) 开源，欢迎自由使用、修改与二次分发。

<div align="center">
  <sub>如果这个小工具帮你在 X 上省了不少切翻译软件的时间，欢迎点一个 ⭐ Star！</sub>
</div>
