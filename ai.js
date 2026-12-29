// =====================================================
// StudyTrack — BYOK AI Service (Google Gemini REST API)
// API Key stays STRICTLY on this device's localStorage.
// Never hardcoded, never uploaded to GitHub or Firebase.
// =====================================================

const KEY_STORAGE = 'studytrack_gemini_api_key';
const MODEL_STORAGE = 'studytrack_gemini_model';
const DEFAULT_MODEL = 'gemini-2.5-flash';

export function getAiConfig() {
  return {
    apiKey: (localStorage.getItem(KEY_STORAGE) || '').trim(),
    model: (localStorage.getItem(MODEL_STORAGE) || DEFAULT_MODEL).trim()
  };
}

export function saveAiConfig({ apiKey, model }) {
  if (typeof apiKey === 'string') {
    const trimmed = apiKey.trim();
    if (trimmed) localStorage.setItem(KEY_STORAGE, trimmed);
    else localStorage.removeItem(KEY_STORAGE);
  }
  if (typeof model === 'string' && model.trim()) {
    localStorage.setItem(MODEL_STORAGE, model.trim());
  }
}

// Fetch live available Gemini models for this user's API key (future-proof!)
export async function fetchAvailableModels(apiKey) {
  const key = (apiKey || getAiConfig().apiKey).trim();
  if (!key) throw new Error('הזן מפתח Gemini API תחילה');
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `שגיאת חיבור (${res.status})`);
  }
  const data = await res.json();
  const models = (data.models || [])
    .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map(m => ({
      name: m.name.replace(/^models\//, ''),
      displayName: m.displayName || m.name.replace(/^models\//, '')
    }))
    .filter(m => m.name.includes('gemini') && !m.name.includes('embedding') && !m.name.includes('tts') && !m.name.includes('image-generation'));

  // Sort: prefer latest flash models first
  models.sort((a, b) => {
    const score = (n) => (n.includes('flash') && !n.includes('lite') ? 3 : n.includes('flash') ? 2 : 1);
    return score(b.name) - score(a.name) || b.name.localeCompare(a.name);
  });
  return models;
}

function dataUrlToInlinePart(dataUrl) {
  const m = String(dataUrl).match(/^data:([^;]+);base64,(.+)$/);
  if (!m) return null;
  return { inline_data: { mime_type: m[1], data: m[2] } };
}

// Gemini inline-data requests are capped (~20MB total incl. base64 overhead),
// so a Drive PDF bigger than this cannot be sent inline.
export const MAX_INLINE_FILE_BYTES = 15 * 1024 * 1024;

// drive.google.com/uc?export=download is CORS-blocked (403, no ACAO header),
// but drive.usercontent.google.com serves the same public file with
// Access-Control-Allow-Origin: * — verified 2026-12-29 against a seeded
// summary, so fetch() works from the GitHub Pages origin.
export function driveDownloadUrls(fileId) {
  const id = encodeURIComponent(fileId);
  return [
    // confirm=t skips Drive's virus-scan interstitial for large files —
    // without it, big PDFs can return an HTML page instead of the file.
    `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`,
    `https://drive.google.com/uc?export=download&confirm=t&id=${id}`
  ];
}

function sniffMimeType(bytes) {
  if (bytes.length > 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) return 'application/pdf'; // %PDF
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes.length > 4 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
  return null;
}

const mb = (n) => (n / 1048576).toFixed(1);

// Chunked base64 that yields to the event loop periodically — building one
// giant binary string for a 13MB file can freeze/kill Safari on iPad.
async function bytesToBase64(bytes) {
  const parts = [];
  const CHUNK = 0x4000; // multiple of 3 would matter for per-chunk btoa; we join first
  let bin = '';
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
    if (bin.length >= 1024 * 1024) {
      // btoa only on 3-byte-aligned slices so padding never appears mid-string
      const cut = bin.length - (bin.length % 3);
      parts.push(btoa(bin.slice(0, cut)));
      bin = bin.slice(cut);
      await new Promise(r => setTimeout(r, 0));
    }
  }
  if (bin) parts.push(btoa(bin));
  return parts.join('');
}

function driveError(code, message) {
  const e = new Error(message);
  e.code = code;
  return e;
}

// Streamed read with progress; falls back to arrayBuffer() when the
// browser gives no readable stream. Aborts early past the size limit
// instead of downloading a huge file into memory first.
async function readResponseBytes(res, onProgress) {
  const total = Number(res.headers?.get?.('content-length')) || 0;
  if (total > MAX_INLINE_FILE_BYTES) {
    throw driveError('too-large', `הקובץ גדול מדי לסיכום ישיר (${mb(total)}MB, המקסימום כ־15MB). נסה סיכום קצר יותר או הדבק טקסט ידנית.`);
  }
  if (total > 10 * 1024 * 1024) onProgress?.({ phase: 'large', received: 0, total });
  const reader = res.body?.getReader?.();
  if (!reader) {
    const buf = new Uint8Array(await res.arrayBuffer());
    onProgress?.({ phase: 'download', received: buf.length, total: total || buf.length });
    return buf;
  }
  const chunks = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    if (received > MAX_INLINE_FILE_BYTES) {
      try { await reader.cancel(); } catch (_) {}
      throw driveError('too-large', `הקובץ גדול מדי לסיכום ישיר (מעל ${mb(received)}MB, המקסימום כ־15MB). נסה סיכום קצר יותר או הדבק טקסט ידנית.`);
    }
    onProgress?.({ phase: 'download', received, total });
  }
  const buf = new Uint8Array(received);
  let off = 0;
  for (const ch of chunks) { buf.set(ch, off); off += ch.length; }
  return buf;
}

// XHR download — Safari PWA fetch() cross-origin is flaky ("Load failed"
// on iPad even for small files, 2026-12-29), XHR often succeeds where
// fetch fails. Resolves {buf, ctype}; rejects driveError-coded errors.
function xhrDownload(url, onProgress, xhrImpl) {
  return new Promise((resolve, reject) => {
    let xhr;
    try { xhr = new xhrImpl(); } catch (e) { reject(driveError('network', `XHR unavailable: ${e.message || e}`)); return; }
    xhr.open('GET', url, true);
    xhr.responseType = 'arraybuffer';
    xhr.onprogress = (e) => {
      if (e.total > MAX_INLINE_FILE_BYTES) { try { xhr.abort(); } catch (_) {} reject(driveError('too-large', `הקובץ גדול מדי לסיכום ישיר (${mb(e.total)}MB, המקסימום כ־15MB).`)); return; }
      if (e.total > 10 * 1024 * 1024 && e.loaded === 0) onProgress?.({ phase: 'large', received: 0, total: e.total });
      onProgress?.({ phase: 'download', received: e.loaded, total: e.total || 0 });
    };
    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) { reject(driveError('http', `HTTP ${xhr.status}`)); return; }
      const buf = new Uint8Array(xhr.response || new ArrayBuffer(0));
      if (buf.length > MAX_INLINE_FILE_BYTES) { reject(driveError('too-large', `הקובץ גדול מדי לסיכום ישיר (${mb(buf.length)}MB, המקסימום כ־15MB).`)); return; }
      let ctype = '';
      try { ctype = (xhr.getResponseHeader?.('content-type') || '').toLowerCase(); } catch (_) {}
      resolve({ buf, ctype });
    };
    xhr.onerror = () => reject(driveError('network', 'XHR network error (Load failed)'));
    xhr.ontimeout = () => reject(driveError('network', 'XHR timeout'));
    xhr.onabort = () => {};
    try { xhr.send(); } catch (e) { reject(driveError('network', `XHR send failed: ${e.message || e}`)); }
  });
}

async function fetchDownload(url, fetchImpl, onProgress) {
  const res = await fetchImpl(url);
  if (!res.ok) throw driveError('http', `HTTP ${res.status}`);
  const ctype = (res.headers?.get?.('content-type') || '').toLowerCase();
  const buf = await readResponseBytes(res, onProgress);
  return { buf, ctype };
}

// Gemini file_data part pointing at the public Drive download URL —
// Google fetches it server-side, bypassing Safari entirely. Last resort
// when local download fails; if Gemini rejects it, its exact error is
// surfaced to the user (see callGemini).
export function driveFileUriPart(fileId) {
  return {
    file_data: {
      mime_type: 'application/pdf',
      file_uri: driveDownloadUrls(fileId)[0]
    },
    via: 'file_uri'
  };
}

// Get a public (anyone-with-the-link) Drive file as a Gemini part.
// Fallback chain: XHR download → fetch download → file_data/file_uri
// (Google fetches server-side). Local size guard applies only to the
// download paths; file_uri may still fail at Gemini for very large
// files, and that error is shown verbatim.
// deps: { fetchImpl, xhrImpl, onProgress } — injectable for tests;
// legacy call fetchDriveFilePart(id, fetchFn, onProgress) still works.
export async function fetchDriveFilePart(fileId, deps = {}, onProgressArg = null) {
  if (typeof deps === 'function') deps = { fetchImpl: deps, onProgress: onProgressArg };
  const fetchImpl = deps.fetchImpl || (typeof fetch !== 'undefined' ? fetch : null);
  const xhrImpl = deps.xhrImpl || (typeof XMLHttpRequest !== 'undefined' ? XMLHttpRequest : null);
  const onProgress = deps.onProgress || onProgressArg || null;
  const urls = driveDownloadUrls(fileId);
  const failures = [];
  const attempts = [];
  if (xhrImpl) for (const url of urls) attempts.push(['xhr', url]);
  if (fetchImpl) attempts.push(['fetch', urls[0]]);
  for (const [kind, url] of attempts) {
    try {
      const { buf, ctype } = kind === 'xhr'
        ? await xhrDownload(url, onProgress, xhrImpl)
        : await fetchDownload(url, fetchImpl, onProgress);
      const mime = sniffMimeType(buf);
      if (!mime) { failures.push(ctype.includes('text/html') ? 'HTML' : `not-a-file (${ctype || 'unknown'}, ${mb(buf.length)}MB)`); continue; }
      onProgress?.({ phase: 'encode', received: buf.length, total: buf.length });
      return {
        inline_data: { mime_type: mime, data: await bytesToBase64(buf) },
        sizeBytes: buf.length,
        largeFile: buf.length > 10 * 1024 * 1024,
        via: kind
      };
    } catch (err) {
      failures.push(err.code === 'too-large' ? `too-large (${mb(MAX_INLINE_FILE_BYTES)}MB+)` : `${kind}: ${err.message || err}`);
      // too-large / HTML / HTTP: other transports to same file won't
      // change the outcome — go straight to file_uri fallback.
      if (err.code === 'too-large' || err.code === 'http') break;
    }
  }
  const detail = [...new Set(failures)].join(' · ');
  onProgress?.({ phase: 'direct', detail });
  const part = driveFileUriPart(fileId);
  part.downloadError = detail;
  return part;
}

// Auto-retry on Gemini overload (503) / rate-limit (429) — the
// free tier gets shed first under load (hit repeatedly 2026-12-29).
// onRetry({attempt, maxRetries, waitMs, status}) lets the UI show
// a waiting message; retryDelaysMs/sleepImpl are injectable for tests.
export async function callGemini({ prompt, imageDataUrl = null, fileParts = [], fileUriParts = [], systemInstruction = '', jsonMode = false, fetchImpl = null, onRetry = null, retryDelaysMs = [5000, 15000, 30000], sleepImpl = null }) {
  const { apiKey, model } = getAiConfig();
  if (!apiKey) {
    throw new Error('NO_KEY');
  }

  const parts = [];
  for (const fp of fileParts || []) {
    if (fp && fp.inline_data) parts.push({ inline_data: fp.inline_data });
    else if (fp && fp.file_data) parts.push({ file_data: fp.file_data });
  }
  for (const fp of fileUriParts || []) {
    if (fp && fp.file_data) parts.push({ file_data: fp.file_data });
    else if (fp && fp.file_uri) parts.push({ file_data: { mime_type: fp.mime_type || 'application/pdf', file_uri: fp.file_uri } });
  }
  if (imageDataUrl) {
    const imgPart = dataUrlToInlinePart(imageDataUrl);
    if (imgPart) parts.push(imgPart);
  }
  parts.push({ text: prompt });

  const body = {
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature: 0.35
    }
  };
  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] };
  }
  if (jsonMode) {
    body.generationConfig.responseMimeType = 'application/json';
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const sleep = sleepImpl || ((ms) => new Promise(r => setTimeout(r, ms)));
  let lastError = null;

  for (let attempt = 0; attempt <= retryDelaysMs.length; attempt++) {
    const res = await (fetchImpl || fetch)(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    if (res.ok) {
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('\n').trim();
      if (!text) throw new Error('לא התקבלה תשובה מהמודל — נסה שוב או בחר מודל אחר בהגדרות');
      return text;
    }

    const err = await res.json().catch(() => ({}));
    const exact = err?.error?.message || '';
    const e = new Error(exact
      ? `Gemini דחה את הבקשה (${res.status}): ${exact}`
      : `שגיאה מ-Gemini (${res.status})`);
    e.code = 'gemini';
    e.status = res.status;
    lastError = e;

    const retryable = res.status === 503 || res.status === 429;
    if (!retryable || attempt >= retryDelaysMs.length) {
      if (attempt > 0) e.message += ` (אחרי ${attempt} ניסיונות חוזרים)`;
      throw e;
    }
    let waitMs = retryDelaysMs[attempt];
    const retryAfter = Number(res.headers?.get?.('retry-after'));
    if (Number.isFinite(retryAfter) && retryAfter > 0) {
      waitMs = Math.min(Math.max(retryAfter * 1000, 1000), 60000);
    }
    onRetry?.({ attempt: attempt + 1, maxRetries: retryDelaysMs.length, waitMs, status: res.status });
    await sleep(waitMs);
  }
  throw lastError;
}

// ---------- Prompt Builders (also used for "העתק פרומפט מוכן" fallback) ----------
export function buildSummarizePrompt({ courseName, rawText }) {
  return `אתה עוזר לימודים חד וברור לסטודנט באוניברסיטה/מכללה (בעיקר בזמן השלמת חומר ממילואים).
סכם את החומר הבא עבור הקורס "${courseName || 'כללי'}" בעברית נקייה וממוקדת:
• כותרות נושא קצרות
• נקודות מפתח תכלס (בלי מריחות)
• אזהרות/מלכודות נפוצות למבחן או מטלה אם מופיעות
• נוסחאות חשובות אם יש (בתוך LaTeX ברור)

החומר:
${rawText || '(מצורף קובץ PDF / תמונה של דף/לוח/סיכום)'}`;
}

export function buildExtractFormulasPrompt({ courseName, rawText }) {
  return `חלץ את כל הנוסחאות המתמטיות/פיזיקליות החשובות מהחומר הבא עבור הקורס "${courseName || 'כללי'}".
החזר אך ורק מערך JSON תקני (ללא טקסט מסביב) בפורמט:
[
  {
    "title": "שם קצר וברור של הנוסחה בעברית",
    "category": "קטגוריה/נושא קצר בעברית",
    "latex": "LaTeX נקי ללא תווי $ מסביב",
    "variables": "הגדרה קצרה של המשתנים והיחידות בעברית"
  }
]

החומר:
${rawText || '(מצורף קובץ PDF / תמונה של דף/לוח/סיכום)'}`;
}

export function buildHintPrompt({ courseName, assignmentTitle, questionText, formulasList, mode = 'hint' }) {
  const formulaContext = formulasList && formulasList.length
    ? formulasList.map(f => `- ${f.title}: $${f.latex}$ (${f.variables || ''})`).join('\n')
    : '(אין עדיין נוסחאות שמורות בדף הנוסחאות של הקורס)';

  const goal = mode === 'formula'
    ? 'זהה איזו נוסחה (או שילוב נוסחאות) מדף הנוסחאות של הקורס מתאימה לשאלה הזו והסבר בקצרה למה.'
    : mode === 'explain'
    ? 'הסבר את המושג/עיקרון שצריך להבין כדי להתמודד עם השאלה בשפה פשוטה וברורה.'
    : 'תן לי רמז ממוקד לצעד הבא בלבד — אל תפתור את השאלה עד הסוף כדי שאוכל ללמוד בעצמי.';

  return `קורס: ${courseName}
מטלה: ${assignmentTitle}
מה המשתמש מבקש: ${goal}

תיאור / איפה נתקעתי:
${questionText || '(ראה תמונה מצורפת)'}

דף הנוסחאות השמור של הקורס:
${formulaContext}

ענה בעברית קצרה, מעודדת וברורה.`;
}

export function buildBriefingPrompt({ semesterLabel, overviewText }) {
  return `להלן תמונת המצב הנוכחית שלי ל-${semesterLabel} (אני סטודנט במילואים שמשלים חומר תוך כדי):

${overviewText}

תן לי תקציר קצר, פרקטי ומעודד בעברית:
1. מה 2-3 הפעולות הכי משתלמות ודחופות לעשות כרגע (בסדר עדיפות)
2. מה אפשר לדחות בראש שקט אם יש רק זמן קצר
3. טיפ אחד קטן להקלה על הראש היום`;
}

export function parseFormulaJson(rawText) {
  let clean = String(rawText).trim();
  // Strip markdown code fences if model returned them
  clean = clean.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  const parsed = JSON.parse(clean);
  if (!Array.isArray(parsed)) throw new Error('תגובת המודל לא הייתה במבנה רשימה');
  return parsed
    .filter(x => x && x.latex)
    .map(x => ({
      title: String(x.title || 'נוסחה').trim(),
      category: String(x.category || 'כללי').trim(),
      latex: String(x.latex).replace(/^\$\$?|\$\$?$/g, '').trim(),
      variables: String(x.variables || '').trim()
    }));
}
