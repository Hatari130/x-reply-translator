(() => {
  'use strict';

  const ALL_LANG_MAP = {
    ko: { code: 'ko', label: '韩', title: '译为韩语' },
    ja: { code: 'ja', label: '日', title: '译为日语' },
    pt: { code: 'pt', label: '葡', title: '译为葡萄牙语' },
    tr: { code: 'tr', label: '土', title: '译为土耳其语' },
    en: { code: 'en', label: '英', title: '译为英语' },
    es: { code: 'es', label: '西', title: '译为西班牙语' },
    id: { code: 'id', label: '印尼', title: '译为印尼语' },
    tl: { code: 'tl', label: '菲', title: '译为菲律宾语' },
    vi: { code: 'vi', label: '越', title: '译为越南语' },
    th: { code: 'th', label: '泰', title: '译为泰语' },
    fr: { code: 'fr', label: '法', title: '译为法语' },
    de: { code: 'de', label: '德', title: '译为德语' },
    ru: { code: 'ru', label: '俄', title: '译为俄语' },
    ar: { code: 'ar', label: '阿', title: '译为阿拉伯语' },
    zh: { code: 'zh', label: '中', title: '译为中文' }
  };

  const DEFAULT_QUICK_LANGS = ['ko', 'ja', 'pt', 'tr', 'en'];
  let configuredQuickLangs = [...DEFAULT_QUICK_LANGS];
  const barUpdaters = new Set();

  function loadQuickLangs() {
    if (typeof chrome === 'undefined' || !chrome.storage?.sync) return;
    chrome.storage.sync.get({ quickLangs: DEFAULT_QUICK_LANGS }, (res) => {
      if (Array.isArray(res?.quickLangs)) {
        configuredQuickLangs = res.quickLangs.filter((c) => Boolean(ALL_LANG_MAP[c]));
        refreshAllBars();
      }
    });
  }

  function refreshAllBars() {
    for (const updater of Array.from(barUpdaters)) {
      if (!updater()) {
        barUpdaters.delete(updater);
      }
    }
  }

  if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'sync' && changes.quickLangs) {
        const next = changes.quickLangs.newValue;
        configuredQuickLangs = Array.isArray(next)
          ? next.filter((c) => Boolean(ALL_LANG_MAP[c]))
          : [...DEFAULT_QUICK_LANGS];
        refreshAllBars();
      }
    });
  }

  loadQuickLangs();

  // Remember the last used language across composers in this tab
  let lastLangCode = 'en';

  // Track per-editor state using WeakMap
  const editorStates = new WeakMap();

  function isLightTheme() {
    const bg = getComputedStyle(document.body).backgroundColor || '';
    const match = bg.match(/\d+/g);
    if (!match || match.length < 3) return false;
    const [r, g, b] = match.map(Number);
    return 0.299 * r + 0.587 * g + 0.114 * b > 180;
  }

  const INVALID_X_LANGS = new Set(['und', 'zxx', 'qme', 'qht', 'qam', 'qst', 'art', '']);

  function normalizeXLang(rawLang) {
    if (!rawLang) return '';
    const code = rawLang.trim().toLowerCase();
    if (INVALID_X_LANGS.has(code)) return '';
    if (code.startsWith('zh')) return 'zh';
    if (code.startsWith('pt')) return 'pt';
    if (code.startsWith('ja') || code === 'jp') return 'ja';
    if (code.startsWith('ko') || code === 'kr') return 'ko';
    if (code.startsWith('tr')) return 'tr';
    if (code.startsWith('en')) return 'en';
    if (code === 'in' || code.startsWith('id')) return 'id';
    if (code === 'fil' || code.startsWith('tl')) return 'tl';
    return code.split('-')[0];
  }

  const TRANSLATED_FROM_MAP = [
    { code: 'ja', re: /(?:从|從|翻译自|翻譯自)\s*(?:日语|日文|日語)|Translated from\s+Japanese/i },
    { code: 'ko', re: /(?:从|從|翻译自|翻譯自)\s*(?:韩语|韩文|韓語|韓文|朝鲜语|朝鮮語)|Translated from\s+Korean/i },
    { code: 'pt', re: /(?:从|從|翻译自|翻譯自)\s*(?:葡萄牙语|葡萄牙文|葡萄牙語|葡语|葡文)|Translated from\s+Portuguese/i },
    { code: 'tr', re: /(?:从|從|翻译自|翻譯自)\s*(?:土耳其语|土耳其文|土耳其語)|Translated from\s+Turkish/i },
    { code: 'en', re: /(?:从|從|翻译自|翻譯自)\s*(?:英语|英文|英語)|Translated from\s+English/i },
    { code: 'es', re: /(?:从|從|翻译自|翻譯自)\s*(?:西班牙语|西班牙文|西班牙語)|Translated from\s+Spanish/i },
    { code: 'id', re: /(?:从|從|翻译自|翻譯自)\s*(?:印度尼西亚语|印度尼西亞語|印尼语|印尼文|印尼語)|Translated from\s+Indonesian/i },
    { code: 'tl', re: /(?:从|從|翻译自|翻譯自)\s*(?:他加禄语|他加祿語|他加祿文|菲律宾语|菲律賓語|菲律賓文)|Translated from\s+(?:Tagalog|Filipino)/i },
    { code: 'vi', re: /(?:从|從|翻译自|翻譯自)\s*(?:越南语|越南文|越南語)|Translated from\s+Vietnamese/i },
    { code: 'th', re: /(?:从|從|翻译自|翻譯自)\s*(?:泰语|泰文|泰語)|Translated from\s+Thai/i },
    { code: 'fr', re: /(?:从|從|翻译自|翻譯自)\s*(?:法语|法文|法語)|Translated from\s+French/i },
    { code: 'de', re: /(?:从|從|翻译自|翻譯自)\s*(?:德语|德文|德語)|Translated from\s+German/i },
    { code: 'ru', re: /(?:从|從|翻译自|翻譯自)\s*(?:俄语|俄文|俄語)|Translated from\s+Russian/i },
    { code: 'ar', re: /(?:从|從|翻译自|翻譯自)\s*(?:阿拉伯语|阿拉伯文|阿拉伯語)|Translated from\s+Arabic/i },
    { code: 'zh', re: /(?:从|從|翻译自|翻譯自)\s*(?:中文|简体中文|繁体中文|簡體中文|繁體中文|汉语|漢語)|Translated from\s+Chinese/i }
  ];

  /**
   * Detect X's built-in auto-translate badge (e.g. "由 Grok 从日语翻译", "Translated from Korean").
   * Scans leaf/button/span text inside the tweet container, excluding the editor itself.
   */
  function detectTranslatedFromBadge(container, editor) {
    if (!container) return '';
    const candidates = container.querySelectorAll('span, div[dir="auto"], button');
    for (const el of candidates) {
      if (editor && (el === editor || el.contains(editor) || editor.contains(el))) continue;
      if (el.children.length > 3) continue;
      const txt = (el.textContent || '').trim();
      if (!txt || txt.length > 80) continue;
      if (!/(?:翻译|翻譯|Translated from)/i.test(txt)) continue;

      for (const item of TRANSLATED_FROM_MAP) {
        if (item.re.test(txt)) {
          return item.code;
        }
      }
    }
    return '';
  }

  /**
   * Extract the text, X's native `lang` attribute, and X's "Translated from XX" original language
   * of the tweet being replied to.
   */
  function findContextTweetInfo(editor) {
    const editorRect = editor.getBoundingClientRect();

    const extractFromEl = (tweetTextEl, containerForBadge) => {
      const badgeLang = detectTranslatedFromBadge(containerForBadge, editor);
      if (!tweetTextEl) return { text: '', lang: '', originalLang: badgeLang };
      return {
        text: (tweetTextEl.innerText || '').trim(),
        lang: normalizeXLang(tweetTextEl.getAttribute('lang')),
        originalLang: badgeLang
      };
    };

    // 1. Reply Modal dialog
    const dialog = editor.closest('[role="dialog"]');
    if (dialog) {
      const tweetTexts = Array.from(dialog.querySelectorAll('[data-testid="tweetText"]'));
      if (tweetTexts.length > 0) {
        const above = tweetTexts
          .map((el) => ({ el, rect: el.getBoundingClientRect() }))
          .filter((item) => item.rect.height > 0 && item.rect.top < editorRect.top + 20)
          .sort((a, b) => a.rect.top - b.rect.top);

        const targetEl = above.length > 0 ? above[0].el : tweetTexts[0];
        return extractFromEl(targetEl, dialog);
      }
      // Even if tweetText wasn't found (e.g. image + badge), still check dialog badge
      const badgeLang = detectTranslatedFromBadge(dialog, editor);
      if (badgeLang) return { text: '', lang: '', originalLang: badgeLang };
    }

    // 2. Inline reply on a tweet detail page (/status/<id>)
    if (/\/status\/\d+/.test(location.pathname)) {
      const articles = Array.from(document.querySelectorAll('article[data-testid="tweet"]'))
        .map((article) => ({ article, rect: article.getBoundingClientRect() }))
        .filter((item) => item.rect.height > 0 && item.rect.top < editorRect.top + 20)
        .sort((a, b) => b.rect.bottom - a.rect.bottom);

      for (const item of articles) {
        const firstText = item.article.querySelector('[data-testid="tweetText"]');
        const info = extractFromEl(firstText, item.article);
        if (info.originalLang || info.text || info.lang) {
          return info;
        }
      }
    }

    return { text: '', lang: '', originalLang: '' };
  }

  function getEditorText(editor) {
    const blocks = editor.querySelectorAll('[data-block="true"]');
    let raw = '';
    if (blocks.length > 0) {
      raw = Array.from(blocks)
        .map((b) => b.innerText.replace(/\r?\n$/, ''))
        .join('\n');
    } else {
      raw = editor.innerText || '';
    }
    return raw.replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
  }

  /**
   * Reliably replace all text in X's Draft.js editor WITHOUT breaking its internal DOM structure
   * (so Backspace, Delete, cursor movement, and Reply button all keep working natively).
   */
  async function setEditorText(editor, newText) {
    editor.focus();

    // 1. Select all text inside Draft.js using native selectAll (stays inside [data-text="true"])
    document.execCommand('selectAll', false, null);
    document.dispatchEvent(new Event('selectionchange'));
    editor.dispatchEvent(new Event('select', { bubbles: true }));

    // 2. Let Draft.js sync its internal EditorState selection before pasting
    await new Promise((r) => setTimeout(r, 40));

    // 3. Dispatch synthetic paste so Draft.js updates EditorState and DOM cleanly
    const dt = new DataTransfer();
    dt.setData('text/plain', newText);
    const pasteEvent = new ClipboardEvent('paste', {
      clipboardData: dt,
      bubbles: true,
      cancelable: true
    });
    editor.dispatchEvent(pasteEvent);

    await new Promise((r) => setTimeout(r, 40));

    // 4. Safety check: if Draft.js didn't replace (e.g. selection wasn't synced), retry once with InputEvent
    if (getEditorText(editor) !== newText.trim()) {
      editor.focus();
      document.execCommand('selectAll', false, null);
      await new Promise((r) => setTimeout(r, 40));
      const dt2 = new DataTransfer();
      dt2.setData('text/plain', newText);
      editor.dispatchEvent(
        new ClipboardEvent('paste', {
          clipboardData: dt2,
          bubbles: true,
          cancelable: true
        })
      );
    }
  }

  function findMountPoint(editor) {
    let node = editor.parentElement;
    for (let depth = 0; depth < 22 && node; depth++) {
      if (
        node === document.body ||
        node.tagName === 'MAIN' ||
        node.getAttribute('data-testid') === 'primaryColumn'
      ) {
        break;
      }

      const toolbar = node.querySelector('[data-testid="toolBar"]');
      if (toolbar && toolbar.parentElement) {
        return { anchor: toolbar, parent: toolbar.parentElement };
      }

      const submitBtn = node.querySelector('[data-testid="tweetButton"], [data-testid="tweetButtonInline"]');
      if (submitBtn && submitBtn.parentElement && submitBtn.parentElement.parentElement) {
        return { anchor: submitBtn.parentElement, parent: submitBtn.parentElement.parentElement };
      }

      node = node.parentElement;
    }

    const fallbackAnchor =
      editor.closest('[data-testid^="tweetTextarea_"]') ||
      editor.closest('.DraftEditor-root') ||
      editor.parentElement;

    if (fallbackAnchor && fallbackAnchor.parentElement) {
      return { anchor: fallbackAnchor, parent: fallbackAnchor.parentElement };
    }

    return null;
  }

  function attachToEditor(editor) {
    if (editorStates.has(editor)) return;
    if (editor.closest('[data-testid*="dmComposer"], [data-testid*="DM"]')) return;

    const mount = findMountPoint(editor);
    if (!mount) return;

    const existingBar = mount.parent.querySelector('.xrt-bar');
    if (existingBar) {
      if (!existingBar.isConnected) {
        existingBar.remove();
      } else {
        return;
      }
    }

    const bar = document.createElement('div');
    bar.className = `xrt-bar ${isLightTheme() ? 'xrt-light' : 'xrt-dark'}`;

    const langGroup = document.createElement('span');
    langGroup.style.display = 'inline-flex';
    langGroup.style.alignItems = 'center';
    langGroup.style.flexWrap = 'wrap';
    langGroup.style.gap = '5px';
    bar.appendChild(langGroup);

    const langButtons = new Map();

    const undoBtn = document.createElement('button');
    undoBtn.type = 'button';
    undoBtn.className = 'xrt-undo-btn';
    undoBtn.textContent = '↩';
    undoBtn.title = '恢复原文 (Alt+Z)';
    undoBtn.style.display = 'none';
    bar.appendChild(undoBtn);

    const statusSpan = document.createElement('span');
    statusSpan.className = 'xrt-status';
    bar.appendChild(statusSpan);

    mount.parent.insertBefore(bar, mount.anchor.nextSibling);

    const state = {
      bar,
      langButtons,
      undoBtn,
      statusSpan,
      originalText: '',
      lastTranslatedText: '',
      isTranslating: false,
      statusTimer: null
    };
    editorStates.set(editor, state);

    const renderLangButtons = () => {
      if (!bar.isConnected) return false;
      langGroup.innerHTML = '';
      langButtons.clear();
      for (const code of configuredQuickLangs) {
        const lang = ALL_LANG_MAP[code];
        if (!lang) continue;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'xrt-lang-btn';
        btn.textContent = lang.label;
        btn.title = lang.title;
        btn.dataset.lang = lang.code;
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          runTranslate(lang.code);
        });
        langGroup.appendChild(btn);
        langButtons.set(lang.code, btn);
      }
      return true;
    };

    const setStatus = (msg, isError = false, autoClearMs = 0) => {
      if (state.statusTimer) {
        clearTimeout(state.statusTimer);
        state.statusTimer = null;
      }
      statusSpan.textContent = msg;
      statusSpan.className = `xrt-status ${isError ? 'xrt-err' : ''}`;
      if (autoClearMs > 0 && msg) {
        state.statusTimer = setTimeout(() => {
          statusSpan.textContent = '';
          statusSpan.className = 'xrt-status';
        }, autoClearMs);
      }
    };

    const setActiveLangBtn = (code) => {
      for (const [k, btn] of langButtons.entries()) {
        btn.classList.toggle('xrt-active', k === code);
      }
    };

    const runTranslate = async (targetLang) => {
      if (state.isTranslating) return;

      const currentText = getEditorText(editor);
      if (!currentText) {
        editor.focus();
        return;
      }

      const activeBtn = targetLang !== 'auto' ? langButtons.get(targetLang) : null;
      const originalLabel = activeBtn ? activeBtn.textContent : '';

      if (targetLang !== 'auto') {
        lastLangCode = targetLang;
      }
      state.isTranslating = true;
      setStatus('');

      for (const btn of langButtons.values()) {
        btn.disabled = true;
      }
      if (activeBtn) {
        activeBtn.classList.add('xrt-loading');
        activeBtn.innerHTML = '<span class="xrt-spinner"></span>';
      } else {
        statusSpan.innerHTML = '<span class="xrt-spinner"></span>';
      }

      try {
        // If user clicked another language right after translating, translate from original text
        const isSwitchingLang =
          Boolean(state.originalText) && currentText === state.lastTranslatedText;
        const sourceText = isSwitchingLang ? state.originalText : currentText;
        const ctxInfo = findContextTweetInfo(editor);

        // If auto mode has no context info at all (e.g. composing a brand new tweet), fall back to lastLangCode
        const effectiveTarget =
          targetLang === 'auto' && !ctxInfo.originalLang && !ctxInfo.text && !ctxInfo.lang
            ? lastLangCode
            : targetLang;

        if (typeof chrome === 'undefined' || !chrome.runtime || typeof chrome.runtime.sendMessage !== 'function') {
          throw new Error('Extension context invalidated');
        }

        const res = await chrome.runtime.sendMessage({
          type: 'TRANSLATE',
          replyText: sourceText,
          contextTweet: ctxInfo.text,
          contextLang: ctxInfo.lang,
          originalLang: ctxInfo.originalLang,
          targetLang: effectiveTarget
        });

        if (!res || !res.ok || typeof res.translatedText !== 'string') {
          throw new Error(res?.error || '翻译失败');
        }

        if (!isSwitchingLang) {
          state.originalText = sourceText;
        }
        state.lastTranslatedText = (res.translatedText || '').trim();
        await setEditorText(editor, res.translatedText);

        const resolvedLang = res.detectedLang || effectiveTarget;
        if (langButtons.has(resolvedLang)) {
          lastLangCode = resolvedLang;
        }
        setActiveLangBtn(resolvedLang);
        undoBtn.style.display = 'inline-flex';
        setStatus('');
      } catch (err) {
        const msg = err?.message || String(err);
        if (/Extension context invalidated/i.test(msg)) {
          setStatus('插件已更新，请按 F5 刷新页面', true, 5000);
        } else {
          setStatus(msg, true, 4000);
        }
      } finally {
        state.isTranslating = false;
        for (const btn of langButtons.values()) {
          btn.disabled = false;
        }
        if (activeBtn) {
          activeBtn.classList.remove('xrt-loading');
          activeBtn.textContent = originalLabel;
        } else if (statusSpan.querySelector('.xrt-spinner')) {
          statusSpan.innerHTML = '';
        }
      }
    };

    const runUndo = async () => {
      if (!state.originalText) return;
      await setEditorText(editor, state.originalText);
      state.originalText = '';
      state.lastTranslatedText = '';
      undoBtn.style.display = 'none';
      setActiveLangBtn('');
      setStatus('');
    };

    renderLangButtons();
    barUpdaters.add(renderLangButtons);

    undoBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      runUndo();
    });

    // Clear saved originalText if user manually clears the editor
    editor.addEventListener('input', () => {
      if (!getEditorText(editor)) {
        state.originalText = '';
        undoBtn.style.display = 'none';
        setActiveLangBtn('');
      }
    });

    let spaceTimestamps = [];

    editor.addEventListener('keydown', (e) => {
      // Triple-Space trigger: 3 consecutive non-IME spacebar presses within 700ms
      const isPlainSpace =
        (e.code === 'Space' || e.key === ' ') &&
        !e.isComposing &&
        e.keyCode !== 229 &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.metaKey &&
        !e.shiftKey;

      if (isPlainSpace) {
        const now = Date.now();
        spaceTimestamps = spaceTimestamps.filter((ts) => now - ts <= 700);
        spaceTimestamps.push(now);

        if (spaceTimestamps.length >= 3) {
          spaceTimestamps = [];
          e.preventDefault();
          e.stopPropagation();
          runTranslate('auto');
          return;
        }
      } else if (e.key !== 'Process' && !e.isComposing) {
        spaceTimestamps = [];
      }

      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        e.stopPropagation();
        runTranslate('auto');
      } else if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'z' && state.originalText) {
        e.preventDefault();
        e.stopPropagation();
        runUndo();
      }
    });

    editor.addEventListener('focus', () => {
      bar.className = `xrt-bar ${isLightTheme() ? 'xrt-light' : 'xrt-dark'}`;
    });
  }

  function scanEditors() {
    const selectors = [
      '[data-testid^="tweetTextarea_"][contenteditable="true"]',
      '[data-testid^="tweetTextarea_"] [contenteditable="true"]',
      'div.public-DraftEditor-content[role="textbox"][contenteditable="true"]'
    ];
    const editors = document.querySelectorAll(selectors.join(', '));
    for (const editor of editors) {
      attachToEditor(editor);
    }
  }

  document.addEventListener('focusin', (e) => {
    if (e.target && e.target.isContentEditable) {
      setTimeout(scanEditors, 100);
    }
  });

  let scanTimer = null;
  const observer = new MutationObserver(() => {
    if (scanTimer) return;
    scanTimer = setTimeout(() => {
      scanTimer = null;
      scanEditors();
    }, 250);
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  });

  scanEditors();
})();
