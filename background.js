const DEFAULT_SETTINGS = {
  provider: 'free', // 'free' | 'llm'
  apiBaseUrl: 'https://api.deepseek.com/v1',
  apiKey: '',
  model: 'deepseek-chat',
  tone: 'natural', // 'natural' | 'casual' | 'humorous' | 'professional'
  fallbackLang: 'en',
  quickLangs: ['ko', 'ja', 'pt', 'tr', 'en']
};

const LANG_NAMES = {
  ko: 'Korean (한국어)',
  ja: 'Japanese (日本語)',
  pt: 'Portuguese (Português)',
  tr: 'Turkish (Türkçe)',
  en: 'English',
  es: 'Spanish (Español)',
  id: 'Indonesian (Bahasa Indonesia)',
  tl: 'Filipino / Tagalog',
  vi: 'Vietnamese (Tiếng Việt)',
  th: 'Thai (ไทย)',
  fr: 'French (Français)',
  de: 'German (Deutsch)',
  ru: 'Russian (Русский)',
  ar: 'Arabic (العربية)',
  zh: 'Simplified Chinese (简体中文)'
};

const TONE_INSTRUCTIONS = {
  natural: 'Natural, friendly, and idiomatic Twitter/X reply tone. Not stiff or robotic.',
  casual: 'Very casual, relaxed, colloquial internet/Twitter slang where appropriate, like chatting with an online friend.',
  humorous: 'Witty, lighthearted, and slightly playful Twitter/X reply tone while keeping the original meaning.',
  professional: 'Polite, concise, and respectful tone suitable for networking or professional discussions on X.'
};

async function getSettings() {
  const stored = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  return { ...DEFAULT_SETTINGS, ...stored };
}

function normalizeLangCode(code) {
  if (!code) return '';
  const lower = String(code).trim().toLowerCase();
  if (lower.startsWith('zh')) return 'zh';
  if (lower.startsWith('pt')) return 'pt';
  if (lower.startsWith('ja') || lower === 'jp') return 'ja';
  if (lower.startsWith('ko') || lower === 'kr') return 'ko';
  if (lower.startsWith('tr')) return 'tr';
  if (lower.startsWith('en')) return 'en';
  if (lower === 'in' || lower.startsWith('id')) return 'id';
  if (lower === 'fil' || lower.startsWith('tl')) return 'tl';
  return lower.split('-')[0];
}

/**
 * Call Google Translate unofficial free endpoint.
 * Returns { translatedText, detectedSourceLang }.
 */
async function callGoogleTranslate(text, targetLang, sourceLang = 'auto') {
  const params = new URLSearchParams({
    client: 'gtx',
    sl: sourceLang,
    tl: targetLang,
    dt: 't',
    q: text
  });

  const url = `https://translate.googleapis.com/translate_a/single?${params.toString()}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`免费翻译接口请求失败 (HTTP ${res.status})`);
  }

  const data = await res.json();
  const translatedText = Array.isArray(data?.[0])
    ? data[0].map((seg) => seg?.[0] || '').join('')
    : '';
  const detectedSourceLang = normalizeLangCode(data?.[2] || '');

  return { translatedText: translatedText.trim(), detectedSourceLang };
}

/**
 * Deterministic script check for unambiguous languages (Japanese Kana, Korean Hangul).
 */
function detectByScript(text) {
  const cleaned = (text || '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/@\w+/g, '')
    .replace(/#\S+/g, '')
    .trim();
  if (!cleaned) return '';
  if (/[\u3040-\u309F\u30A0-\u30FF]/.test(cleaned)) return 'ja';
  if (/[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/.test(cleaned)) return 'ko';
  return '';
}

/**
 * Resolve auto target language using:
 * 1) X's "Translated from XX" badge (true original language before X auto-translated it)
 * 2) Deterministic script check (Japanese Kana / Korean Hangul)
 * 3) X's own DOM `lang` attribute on the tweet
 * 4) Google Translate language detection on the tweet text
 * 5) User's fallbackLang setting
 */
async function resolveAutoTargetLang({ contextTweet, contextLang, originalLang, fallbackLang, useFreeDetect = true }) {
  const fromBadge = normalizeLangCode(originalLang);
  if (fromBadge && fromBadge !== 'und' && fromBadge !== 'zxx') {
    return fromBadge;
  }

  const byScript = detectByScript(contextTweet);
  if (byScript) return byScript;

  const normalizedXLang = normalizeLangCode(contextLang);
  if (normalizedXLang && normalizedXLang !== 'und' && normalizedXLang !== 'zxx') {
    return normalizedXLang;
  }

  if (useFreeDetect) {
    const cleaned = (contextTweet || '')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/@\w+/g, '')
      .replace(/#\S+/g, '')
      .trim();

    if (cleaned) {
      try {
        const { detectedSourceLang } = await callGoogleTranslate(cleaned.slice(0, 300), 'en', 'auto');
        if (detectedSourceLang && detectedSourceLang !== 'und') {
          return detectedSourceLang;
        }
      } catch (err) {
        console.warn('[X Reply Translator] Free lang detect failed:', err);
      }
    }
  }

  return fallbackLang || 'en';
}

/**
 * Translate using Free Google Translate.
 */
async function translateWithFree({ replyText, contextTweet, contextLang, originalLang, targetLang, settings }) {
  let finalTarget = targetLang;
  if (!finalTarget || finalTarget === 'auto') {
    finalTarget = await resolveAutoTargetLang({
      contextTweet,
      contextLang,
      originalLang,
      fallbackLang: settings.fallbackLang,
      useFreeDetect: true
    });
  }

  const { translatedText } = await callGoogleTranslate(replyText, finalTarget, 'auto');
  if (!translatedText) {
    throw new Error('未获取到翻译结果，请稍后重试');
  }

  return {
    translatedText,
    detectedLang: finalTarget,
    provider: 'free'
  };
}

/**
 * Extract JSON object from LLM response text safely.
 */
function parseLlmJson(rawContent) {
  const trimmed = (rawContent || '').trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end !== -1 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1));
      } catch {
        // fall through
      }
    }
  }
  return null;
}

/**
 * Translate using OpenAI-compatible LLM API.
 */
async function translateWithLlm({ replyText, contextTweet, contextLang, originalLang, targetLang, settings }) {
  if (!settings.apiKey || !settings.apiKey.trim()) {
    throw new Error('请先点击浏览器右上角插件图标，填写大模型 API Key（或切换为免费翻译）');
  }

  const baseUrl = (settings.apiBaseUrl || 'https://api.deepseek.com/v1').replace(/\/+$/, '');
  const endpoint = baseUrl.endsWith('/chat/completions')
    ? baseUrl
    : `${baseUrl}/chat/completions`;

  const toneDesc = TONE_INSTRUCTIONS[settings.tone] || TONE_INSTRUCTIONS.natural;
  const fallbackLangCode = settings.fallbackLang || 'en';
  const fallbackLangName = LANG_NAMES[fallbackLangCode] || fallbackLangCode;

  let resolvedTarget = targetLang;
  if (!resolvedTarget || resolvedTarget === 'auto') {
    const quickDetected = await resolveAutoTargetLang({
      contextTweet,
      contextLang,
      originalLang,
      fallbackLang: '',
      useFreeDetect: false
    });
    if (quickDetected) {
      resolvedTarget = quickDetected;
    }
  }

  const isAuto = !resolvedTarget || resolvedTarget === 'auto';
  const targetDesc = isAuto
    ? `AUTO-DETECT the primary language of the "Original Tweet" below. If the original tweet is empty, only emojis/URLs, or unclear, default to ${fallbackLangName} (${fallbackLangCode}).`
    : `Translate into ${LANG_NAMES[resolvedTarget] || resolvedTarget} (${resolvedTarget}).`;

  const systemPrompt = [
    'You are an expert native social media translator specializing in X (Twitter) replies.',
    `Target language instruction: ${targetDesc}`,
    `Tone instruction: ${toneDesc}`,
    'Rules:',
    '1. Make the reply sound like a real native X user — concise, natural, culturally appropriate (e.g., proper honorifics or casual speech matching the original tweet in Korean/Japanese, natural colloquialisms in Portuguese/Turkish/English).',
    '2. Keep @mentions, #hashtags, $cashtags, URLs, and emojis intact.',
    '3. Do NOT add explanations, quotation marks around the whole reply, or extra commentary.',
    '4. Output STRICTLY valid JSON with exactly two keys: {"detectedLang":"<ISO 639-1 code like ko/ja/pt/tr/en/zh>","translatedText":"<translated reply>"}'
  ].join('\n');

  const userPrompt = [
    contextTweet ? `Original Tweet being replied to:\n"""\n${contextTweet.slice(0, 800)}\n"""` : 'Original Tweet: (none / image only)',
    `\nUser's draft reply to translate:\n"""\n${replyText}\n"""`
  ].join('\n');

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.apiKey.trim()}`
    },
    body: JSON.stringify({
      model: settings.model || 'deepseek-chat',
      temperature: 0.4,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ]
    })
  });

  if (!res.ok) {
    let errDetail = `HTTP ${res.status}`;
    try {
      const errJson = await res.json();
      errDetail = errJson?.error?.message || errJson?.message || errDetail;
    } catch {
      // ignore
    }
    throw new Error(`LLM 接口报错: ${errDetail}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error('LLM 返回内容为空');
  }

  const parsed = parseLlmJson(content);
  if (parsed && typeof parsed.translatedText === 'string' && parsed.translatedText.trim()) {
    return {
      translatedText: parsed.translatedText.trim(),
      detectedLang: normalizeLangCode(parsed.detectedLang || (isAuto ? fallbackLangCode : resolvedTarget)),
      provider: 'llm'
    };
  }

  // Fallback if model returned plain text instead of JSON
  return {
    translatedText: content.replace(/^["']|["']$/g, '').trim(),
    detectedLang: isAuto ? fallbackLangCode : resolvedTarget,
    provider: 'llm'
  };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'TRANSLATE') {
    (async () => {
      try {
        const settings = await getSettings();
        const payload = {
          replyText: message.replyText || '',
          contextTweet: message.contextTweet || '',
          contextLang: message.contextLang || '',
          originalLang: message.originalLang || '',
          targetLang: message.targetLang || 'auto',
          settings
        };

        if (!payload.replyText.trim()) {
          throw new Error('请先在回复框输入要翻译的内容');
        }

        const result =
          settings.provider === 'llm'
            ? await translateWithLlm(payload)
            : await translateWithFree(payload);

        sendResponse({ ok: true, ...result });
      } catch (err) {
        sendResponse({ ok: false, error: err?.message || String(err) });
      }
    })();
    return true;
  }

  if (message?.type === 'TEST_CONNECTION') {
    (async () => {
      try {
        const testSettings = { ...DEFAULT_SETTINGS, ...(message.settings || {}) };
        const start = Date.now();
        const result =
          testSettings.provider === 'llm'
            ? await translateWithLlm({
                replyText: '你好，这条推文写得太棒了！',
                contextTweet: '오늘 날씨가 정말 좋네요!',
                targetLang: 'auto',
                settings: testSettings
              })
            : await translateWithFree({
                replyText: '你好，这条推文写得太棒了！',
                contextTweet: '오늘 날씨가 정말 좋네요!',
                targetLang: 'auto',
                settings: testSettings
              });

        sendResponse({
          ok: true,
          latencyMs: Date.now() - start,
          sample: result.translatedText,
          detectedLang: result.detectedLang
        });
      } catch (err) {
        sendResponse({ ok: false, error: err?.message || String(err) });
      }
    })();
    return true;
  }

  if (message?.type === 'GET_SETTINGS') {
    getSettings().then((settings) => sendResponse({ ok: true, settings }));
    return true;
  }
});
