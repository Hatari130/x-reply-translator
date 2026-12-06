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
    { code: 'es', name: '西班牙语' },
    { code: 'id', name: '印尼语' },
    { code: 'tl', name: '菲律宾语' },
    { code: 'vi', name: '越南语' },
    { code: 'th', name: '泰语' },
    { code: 'fr', name: '法语' },
    { code: 'de', name: '德语' },
    { code: 'ru', name: '俄语' },
    { code: 'ar', name: '阿拉伯语' },
    { code: 'zh', name: '中文' }
  ];

  const DEFAULT_QUICK_LANGS = ['ko', 'ja', 'pt', 'tr', 'en'];

  const providerRadios = document.querySelectorAll('input[name="provider"]');
  const llmSection = document.getElementById('llmSection');
  const quickLangsGrid = document.getElementById('quickLangsGrid');
  const apiBaseUrlInput = document.getElementById('apiBaseUrl');
  const apiKeyInput = document.getElementById('apiKey');
  const toggleKeyBtn = document.getElementById('toggleKeyBtn');
  const modelInput = document.getElementById('model');
  const toneSelect = document.getElementById('tone');
  const fallbackLangSelect = document.getElementById('fallbackLang');
  const saveBtn = document.getElementById('saveBtn');
  const testBtn = document.getElementById('testBtn');
  const feedbackEl = document.getElementById('feedback');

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

      const span = document.createElement('span');
      span.textContent = lang.name;

      label.appendChild(input);
      label.appendChild(span);
      quickLangsGrid.appendChild(label);
    }
  }

  function getSelectedQuickLangs() {
    return Array.from(quickLangsGrid.querySelectorAll('input[type="checkbox"]:checked')).map(
      (el) => el.value
    );
  }

  function getSelectedProvider() {
    const checked = document.querySelector('input[name="provider"]:checked');
    return checked ? checked.value : 'free';
  }

  function updateProviderUI() {
    const provider = getSelectedProvider();
    llmSection.classList.toggle('hidden', provider !== 'llm');
  }

  function showFeedback(text, type = 'ok') {
    feedbackEl.textContent = text;
    feedbackEl.className = `feedback ${type}`;
    feedbackEl.classList.remove('hidden');
  }

  function collectFormSettings() {
    return {
      provider: getSelectedProvider(),
      apiBaseUrl: apiBaseUrlInput.value.trim() || 'https://api.deepseek.com/v1',
      apiKey: apiKeyInput.value.trim(),
      model: modelInput.value.trim() || 'deepseek-chat',
      tone: toneSelect.value,
      fallbackLang: fallbackLangSelect.value,
      quickLangs: getSelectedQuickLangs()
    };
  }

  async function loadSettings() {
    const res = await chrome.runtime.sendMessage({ type: 'GET_SETTINGS' });
    const s = res?.settings || {};

    for (const radio of providerRadios) {
      radio.checked = radio.value === (s.provider || 'free');
    }
    apiBaseUrlInput.value = s.apiBaseUrl || 'https://api.deepseek.com/v1';
    apiKeyInput.value = s.apiKey || '';
    modelInput.value = s.model || 'deepseek-chat';
    toneSelect.value = s.tone || 'natural';
    fallbackLangSelect.value = s.fallbackLang || 'en';
    renderQuickLangToggles(s.quickLangs || DEFAULT_QUICK_LANGS);

    updateProviderUI();
  }

  providerRadios.forEach((radio) => {
    radio.addEventListener('change', updateProviderUI);
  });

  document.querySelectorAll('.chip[data-preset]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const preset = PRESETS[chip.dataset.preset];
      if (!preset) return;
      apiBaseUrlInput.value = preset.apiBaseUrl;
      modelInput.value = preset.model;
      showFeedback(`已填入 ${chip.textContent} 预设，填写 API Key 后即可保存使用。`, 'ok');
    });
  });

  toggleKeyBtn.addEventListener('click', () => {
    const isPwd = apiKeyInput.type === 'password';
    apiKeyInput.type = isPwd ? 'text' : 'password';
    toggleKeyBtn.textContent = isPwd ? '🙈' : '👁';
  });

  saveBtn.addEventListener('click', async () => {
    const settings = collectFormSettings();
    if (settings.provider === 'llm' && !settings.apiKey) {
      showFeedback('大模型模式需要填写 API Key，或切换为“免费翻译”。', 'err');
      return;
    }
    await chrome.storage.sync.set(settings);
    showFeedback('✅ 设置已保存！回到 X 回复框按 Alt+T 即可生效。', 'ok');
  });

  testBtn.addEventListener('click', async () => {
    const settings = collectFormSettings();
    if (settings.provider === 'llm' && !settings.apiKey) {
      showFeedback('请先填写 API Key 再测试。', 'err');
      return;
    }

    testBtn.disabled = true;
    testBtn.textContent = '测试中...';
    feedbackEl.classList.add('hidden');

    try {
      const res = await chrome.runtime.sendMessage({
        type: 'TEST_CONNECTION',
        settings
      });

      if (!res || !res.ok) {
        throw new Error(res?.error || '测试失败');
      }

      showFeedback(
        `✅ 连接成功 (${res.latencyMs}ms)\n识别目标语种: ${res.detectedLang}\n测试译文: ${res.sample}`,
        'ok'
      );
    } catch (err) {
      showFeedback(`❌ 测试失败: ${err?.message || String(err)}`, 'err');
    } finally {
      testBtn.disabled = false;
      testBtn.textContent = '测试翻译';
    }
  });

  loadSettings();
})();
