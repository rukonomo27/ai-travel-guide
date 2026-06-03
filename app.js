/* ===========================
   旅のしおり AI — アプリロジック (Claude版)
   =========================== */

const CLAUDE_ENDPOINT = 'https://api.anthropic.com/v1/messages';
const CLAUDE_MODEL = 'claude-haiku-4-5-20251001';

// ---- サンプル場所データ ----
const SAMPLES = {
  sensoji: {
    name: '浅草寺（東京）',
    prompt: `東京・浅草にある浅草寺について、旅行者向けに以下を含めて日本語でガイドしてください。
・創建の歴史と由来
・見どころと建築の特徴
・この場所が持つ文化的・精神的な意味
旅行ガイドのように、訪れる感動を伝える語り口でお願いします。250字程度。冒頭に【浅草寺（東京）】と書いてください。`
  },
  colosseum: {
    name: 'コロッセオ（ローマ）',
    prompt: `ローマのコロッセオについて、旅行者向けに以下を含めて日本語でガイドしてください。
・建設の歴史と目的
・建築としての偉大さ
・この場所が語りかける古代ローマの姿
旅行ガイドのように、訪れる感動を伝える語り口でお願いします。250字程度。冒頭に【コロッセオ（ローマ）】と書いてください。`
  },
  sagrada: {
    name: 'サグラダ・ファミリア（バルセロナ）',
    prompt: `バルセロナのサグラダ・ファミリアについて、旅行者向けに以下を含めて日本語でガイドしてください。
・ガウディの建築思想と建設の歴史
・見どころとなる建築的特徴
・未完の聖堂が持つ独特の美しさ
旅行ガイドのように、訪れる感動を伝える語り口でお願いします。250字程度。冒頭に【サグラダ・ファミリア（バルセロナ）】と書いてください。`
  },
  torii: {
    name: '伏見稲荷大社（京都）',
    prompt: `京都の伏見稲荷大社と千本鳥居について、旅行者向けに以下を含めて日本語でガイドしてください。
・創建の歴史と稲荷信仰の意味
・千本鳥居の由来と見どころ
・この場所が持つ霊的な雰囲気
旅行ガイドのように、訪れる感動を伝える語り口でお願いします。250字程度。冒頭に【伏見稲荷大社（京都）】と書いてください。`
  },
  parthenon: {
    name: 'パルテノン神殿（アテネ）',
    prompt: `アテネのパルテノン神殿について、旅行者向けに以下を含めて日本語でガイドしてください。
・建設の歴史と古代ギリシャ文明との関係
・建築としての美と特徴
・この場所が西洋文明に与えた影響
旅行ガイドのように、訪れる感動を伝える語り口でお願いします。250字程度。冒頭に【パルテノン神殿（アテネ）】と書いてください。`
  },
  alhambra: {
    name: 'アルハンブラ宮殿（グラナダ）',
    prompt: `スペイン・グラナダのアルハンブラ宮殿について、旅行者向けに以下を含めて日本語でガイドしてください。
・歴史とムーア人文化との関係
・建築・装飾の美しさ
・異文化が交差するこの場所の神秘
旅行ガイドのように、訪れる感動を伝える語り口でお願いします。250字程度。冒頭に【アルハンブラ宮殿（グラナダ）】と書いてください。`
  },
  angkor: {
    name: 'アンコールワット（カンボジア）',
    prompt: `カンボジアのアンコールワットについて、旅行者向けに以下を含めて日本語でガイドしてください。
・クメール帝国の歴史と建設の背景
・建築と彫刻の見どころ
・ジャングルに残る古代文明の神秘
旅行ガイドのように、訪れる感動を伝える語り口でお願いします。250字程度。冒頭に【アンコールワット（カンボジア）】と書いてください。`
  },
  taj: {
    name: 'タージ・マハル（インド）',
    prompt: `インドのタージ・マハルについて、旅行者向けに以下を含めて日本語でガイドしてください。
・ムガル帝国と建設に込められた愛の物語
・白大理石の建築美と装飾
・夜明けや夕暮れの幻想的な美しさ
旅行ガイドのように、訪れる感動を伝える語り口でお願いします。250字程度。冒頭に【タージ・マハル（インド）】と書いてください。`
  },
  eiffel: {
    name: 'エッフェル塔（パリ）',
    prompt: `パリのエッフェル塔について、旅行者向けに以下を含めて日本語でガイドしてください。
・建設の歴史とギュスターヴ・エッフェルの挑戦
・建築・工学的な偉大さ
・パリとフランス文化の象徴としての意味
旅行ガイドのように、訪れる感動を伝える語り口でお願いします。250字程度。冒頭に【エッフェル塔（パリ）】と書いてください。`
  }
};

// ---- 状態管理 ----
let selectedSample = null;
let uploadedImageBase64 = null;
let uploadedMimeType = 'image/jpeg';

// ---- 初期化 ----
document.addEventListener('DOMContentLoaded', () => {
  const saved = localStorage.getItem('claude_api_key');
  if (saved) {
    document.getElementById('apiKeyInput').value = saved;
    showApiStatus('ok', '✓ APIキーが読み込まれました');
  }

  const zone = document.getElementById('uploadZone');
  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.classList.add('drag-over');
  });
  zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) loadImageFile(file);
  });
});

// ---- APIキー保存 ----
function saveApiKey() {
  const key = document.getElementById('apiKeyInput').value.trim();
  if (!key.startsWith('sk-ant-')) {
    showApiStatus('err', '⚠ Claude APIキーは sk-ant- から始まります');
    return;
  }
  localStorage.setItem('claude_api_key', key);
  showApiStatus('ok', '✓ 保存しました');
}

function showApiStatus(type, msg) {
  const el = document.getElementById('apiStatus');
  el.textContent = msg;
  el.className = 'api-status ' + type;
}

function getApiKey() {
  return localStorage.getItem('claude_api_key') || document.getElementById('apiKeyInput').value.trim();
}

// ---- ファイル選択 ----
function handleFile(event) {
  const file = event.target.files[0];
  if (file) loadImageFile(file);
}

function loadImageFile(file) {
  uploadedMimeType = file.type || 'image/jpeg';
  const reader = new FileReader();
  reader.onload = (ev) => {
    const dataUrl = ev.target.result;
    uploadedImageBase64 = dataUrl.split(',')[1];

    const img = document.getElementById('previewImg');
    img.src = dataUrl;
    img.style.display = 'block';
    document.getElementById('uploadPlaceholder').style.display = 'none';

    clearSampleSelection();
    selectedSample = null;
    enableAnalyzeBtn();
    hideResult();
  };
  reader.readAsDataURL(file);
}

// ---- サンプル選択 ----
function selectSample(key) {
  selectedSample = key;
  uploadedImageBase64 = null;

  document.getElementById('previewImg').style.display = 'none';
  document.getElementById('uploadPlaceholder').style.display = 'flex';
  document.getElementById('fileInput').value = '';

  clearSampleSelection();
  document.querySelector(`[data-key="${key}"]`)?.classList.add('active');
  enableAnalyzeBtn();
  hideResult();
}

function clearSampleSelection() {
  document.querySelectorAll('.sample-item').forEach(el => el.classList.remove('active'));
}

function enableAnalyzeBtn() {
  document.getElementById('analyzeBtn').disabled = false;
}

function hideResult() {
  document.getElementById('resultArea').classList.remove('visible');
}

// ---- メイン解析処理 ----
async function analyze() {
  const apiKey = getApiKey();
  if (!apiKey || !apiKey.startsWith('sk-ant-')) {
    showApiStatus('err', '⚠ Claude APIキーを入力・保存してください');
    document.getElementById('apiKeyInput').focus();
    return;
  }

  const btn = document.getElementById('analyzeBtn');
  const resultArea = document.getElementById('resultArea');
  const resultBody = document.getElementById('resultBody');
  const guideStatus = document.getElementById('guideStatus');

  btn.disabled = true;
  btn.innerHTML = '<span class="btn-spinner"></span>解説中...';
  resultArea.classList.add('visible');
  resultBody.innerHTML = `
    <div class="loading-wrap">
      <div class="loading-dots">
        <span class="dot"></span><span class="dot"></span><span class="dot"></span>
      </div>
      <p class="loading-text">場所を認識しています...</p>
    </div>`;
  guideStatus.innerHTML = '<span class="status-dot"></span>解説中';

  const loadingMessages = ['場所を認識しています...', '歴史を調べています...', 'ガイド文を作成中...'];
  let msgIdx = 0;
  const msgTimer = setInterval(() => {
    const el = document.querySelector('.loading-text');
    if (el) el.textContent = loadingMessages[Math.min(++msgIdx, loadingMessages.length - 1)];
  }, 1500);

  try {
    let content;

    if (uploadedImageBase64) {
      content = [
        {
          type: 'image',
          source: { type: 'base64', media_type: uploadedMimeType, data: uploadedImageBase64 }
        },
        {
          type: 'text',
          text: `この写真に写っている建物・場所・観光地・ランドマークを特定してください。
そしてその場所について、旅行者向けに以下を日本語でガイドしてください：
・場所の名前と所在地
・歴史や建設の背景
・見どころと文化的意味
・訪れる感動ポイント

旅行ガイドのように、感動を伝える語り口でお願いします。250字程度。
冒頭に必ず【場所名（国・都市）】の形式で場所名を書いてください。
場所が特定できない場合は【不明な場所】として、見えるものを説明してください。`
        }
      ];
    } else if (selectedSample) {
      content = [{ type: 'text', text: SAMPLES[selectedSample].prompt }];
    } else {
      throw new Error('写真またはサンプル場所を選択してください');
    }

    const response = await fetch(CLAUDE_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: CLAUDE_MODEL,
        max_tokens: 1024,
        messages: [{ role: 'user', content }]
      })
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error?.message || `APIエラー (${response.status})`);
    }

    const data = await response.json();
    const text = data.content?.[0]?.text || '解説を取得できませんでした。';

    const placeMatch = text.match(/【(.+?)】/);
    const placeName = placeMatch ? placeMatch[1] : (selectedSample ? SAMPLES[selectedSample].name : '場所を特定しました');
    const bodyText = text.replace(/【.+?】\n?/, '').trim();

    clearInterval(msgTimer);
    resultBody.innerHTML = `
      <div class="place-tag">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>
        ${escapeHtml(placeName)}
      </div>
      <p class="guide-text">${renderText(bodyText)}</p>
    `;
    guideStatus.innerHTML = '✦ ご案内完了';

  } catch (err) {
    clearInterval(msgTimer);
    resultBody.innerHTML = `
      <div class="error-msg">
        ⚠ エラー: ${escapeHtml(err.message)}
      </div>`;
    guideStatus.innerHTML = '× エラー';
  }

  btn.disabled = false;
  btn.innerHTML = '✦ もう一度解説してもらう';
}

// ---- ユーティリティ ----
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderText(str) {
  return escapeHtml(str)
    .replace(/^#{1,3}\s*/gm, '')           // # 見出し記号を除去
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>') // **太字**
    .replace(/\*(.+?)\*/g, '<em>$1</em>')  // *斜体*
    .replace(/\n{2,}/g, '</p><p>')         // 段落区切り
    .replace(/\n/g, '<br>');               // 改行
}
