(() => {
  'use strict';

  const PRESETS = {
    deepseek: {
      apiBaseUrl: 'https://api.deepseek.com/v1',
      model: 'deepseek-chat'
    },
    gemini: {
      apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
      model: 'gemini-2.5-flash'
    },
    openai: {
      apiBaseUrl: 'https://api.openai.com/v1',
      model: 'gpt-4o-mini'
    },
    openrouter: {
      apiBaseUrl: 'https://openrouter.ai/api/v1',
      model: 'google/gemini-2.5-flash'
    }
  };

  const ALL_LANGS = [
    { code: 'ko', name: '韩语' },
    { code: 'ja', name: '日语' },
    { code: 'pt', name: '葡语' },
    { code: 'tr', name: '土语' },
    { code: 'en', name: '英语' },
    { code: 'es', name: '西语' },
    { code: 'id', name: '印尼' },
    { code: 'tl', name: '菲语' },
    { code: 'vi', name: '越语' },
    { code: 'th', name: '泰语' },
    { code: 'fr', name: '法语' },
    { code: 'de', name: '德语' },
    { code: 'ru', name: '俄语' },
    { code: 'ar', name: '阿语' },
    { code: 'zh', name: '中文' }
  ];

  const DEFAULT_QUICK_LANGS = ['ko', 'ja', 'pt', 'tr', 'en'];

  const segmented = document.querySelector('.segmented');
  const segmentBtns = document.querySelectorAll('.segment-btn');
  const llmAccordion = document.getElementById('llmAccordion');
  const presetPills = document.querySelectorAll('.preset-pill');
  const apiBaseUrlInput = document.getElementById('apiBaseUrl');
  const apiKeyInput = document.getElementById('apiKey');
  const toggleKeyBtn = document.getElementById('toggleKeyBtn');
  const modelInput = document.getElementById('model');
  const toneSelect = document.getElementById('tone');
  const quickLangsGrid = document.getElementById('quickLangsGrid');
  const langCountEl = document.getElementById('langCount');
  const fallbackLangSelect = document.getElementById('fallbackLang');
  const saveIndicator = document.getElementById('saveIndicator');
  const testBtn = document.getElementById('testBtn');
  const testStatus = document.getElementById('testStatus');

  let currentProvider = 'free';
  let saveTimer = null;
  let badgeTimer = null;

  function flashSaved() {
    if (badgeTimer) clearTimeout(badgeTimer);
    saveIndicator.textContent = '已同步';
    saveIndicator.classList.add('saved');
    badgeTimer = setTimeout(() => {
      saveIndicator.textContent = 'Space × 3';
      saveIndicator.classList.remove('saved');
    }, 1500);
  }

  function setProviderUI(provider) {
    currentProvider = provider === 'llm' ? 'llm' : 'free';
    segmented.classList.toggle('is-llm', currentProvider === 'llm');
    segmentBtns.forEach((btn) => {
      const active = btn.dataset.provider === currentProvider;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    llmAccordion.classList.toggle('open', currentProvider === 'llm');
    llmAccordion.setAttribute('aria-hidden', String(currentProvider !== 'llm'));
  }

  function highlightMatchingPreset() {
    const url = apiBaseUrlInput.value.trim().replace(/\/+$/, '');
    presetPills.forEach((pill) => {
      const p = PRESETS[pill.dataset.preset];
      pill.classList.toggle('active', Boolean(p && p.apiBaseUrl === url));
    });
  }

  function getSelectedQuickLangs() {
    return Array.from(quickLangsGrid.querySelectorAll('input[type="checkbox"]:checked')).map(
      (el) => el.value
    );
  }

  function updateLangCount() {
    const count = getSelectedQuickLangs().length;
    langCountEl.textContent = `已选 ${count} 项`;
  }

  function renderQuickLangToggles(selectedCodes) {
    const selectedSet = new Set(Array.isArray(selectedCodes) ? selectedCodes : DEFAULT_QUICK_LANGS);
    quickLangsGrid.innerHTML = '';
    for (const lang of ALL_LANGS) {
      const label = document.createElement('label');
      label.className = 'lang-toggle';

      const input = document.createElement('input');
      input.type = 'checkbox';
      input.value = lang.code;
      input.checked = selectedSet.has(lang.code);
      input.addEventListener('change', () => {
        updateLangCount();
        persistSettings();
      });

      const span = document.createElement('span');
      span.textContent = lang.name;

      label.appendChild(input);
      label.appendChild(span);
      quickLangsGrid.appendChild(label);
    }
    updateLangCount();
  }

  function collectSettings() {
    return {
      provider: currentProvider,
      apiBaseUrl: apiBaseUrlInput.value.trim() || 'https://api.deepseek.com/v1',
      apiKey: apiKeyInput.value.trim(),
      model: modelInput.value.trim() || 'deepseek-chat',
      tone: toneSelect.value,
      fallbackLang: fallbackLangSelect.value,
      quickLangs: getSelectedQuickLangs()
    };
  }

  async function persistSettings() {
    await chrome.storage.sync.set(collectSettings());
    flashSaved();
  }

  function schedulePersist() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      persistSettings();
    }, 300);
  }

  async function loadSettings() {
    const res = await chrome.runtime.sendMessage({ type: 'GET_SETTINGS' });
    const s = res?.settings || {};

    apiBaseUrlInput.value = s.apiBaseUrl || 'https://api.deepseek.com/v1';
    apiKeyInput.value = s.apiKey || '';
    modelInput.value = s.model || 'deepseek-chat';
    toneSelect.value = s.tone || 'natural';
    fallbackLangSelect.value = s.fallbackLang || 'en';
    renderQuickLangToggles(s.quickLangs || DEFAULT_QUICK_LANGS);
    setProviderUI(s.provider || 'free');
    highlightMatchingPreset();
  }

  segmentBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.provider;
      if (next === currentProvider) return;
      setProviderUI(next);
      persistSettings();
    });
  });

  presetPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const preset = PRESETS[pill.dataset.preset];
      if (!preset) return;
      apiBaseUrlInput.value = preset.apiBaseUrl;
      modelInput.value = preset.model;
      highlightMatchingPreset();
      persistSettings();
    });
  });

  [apiKeyInput, modelInput, apiBaseUrlInput].forEach((input) => {
    input.addEventListener('input', () => {
      if (input === apiBaseUrlInput) highlightMatchingPreset();
      schedulePersist();
    });
  });

  [toneSelect, fallbackLangSelect].forEach((select) => {
    select.addEventListener('change', () => {
      persistSettings();
    });
  });

  toggleKeyBtn.addEventListener('click', () => {
    const isPwd = apiKeyInput.type === 'password';
    apiKeyInput.type = isPwd ? 'text' : 'password';
    toggleKeyBtn.style.color = isPwd ? '#1d9bf0' : '';
  });

  testBtn.addEventListener('click', async () => {
    const settings = collectSettings();
    if (!settings.apiKey) {
      testStatus.textContent = '请先填写 API Key';
      testStatus.className = 'test-status err';
      apiKeyInput.focus();
      return;
    }

    testBtn.disabled = true;
    testBtn.textContent = '测试中...';
    testStatus.textContent = '';
    testStatus.className = 'test-status';

    try {
      const res = await chrome.runtime.sendMessage({
        type: 'TEST_CONNECTION',
        settings
      });
      if (!res || !res.ok) {
        throw new Error(res?.error || '连接失败');
      }
      testStatus.textContent = `连接正常 · ${res.latencyMs}ms`;
      testStatus.className = 'test-status ok';
      testStatus.title = res.sample || '';
    } catch (err) {
      testStatus.textContent = err?.message || String(err);
      testStatus.className = 'test-status err';
      testStatus.title = testStatus.textContent;
    } finally {
      testBtn.disabled = false;
      testBtn.textContent = '测试连接';
    }
  });

  loadSettings();
})();
