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

// Download a public (anyone-with-the-link) Drive file and return it as a
// Gemini inline_data part. Throws Hebrew, user-facing errors that say
// what actually failed (network / HTTP status / HTML page / too large).
export async function fetchDriveFilePart(fileId, fetchImpl = fetch, onProgress = null) {
  const failures = [];
  for (const url of driveDownloadUrls(fileId)) {
    for (let attempt = 0; attempt < 2; attempt++) { // one retry on transient network failure
      try {
        const res = await fetchImpl(url);
        if (!res.ok) {
          failures.push(`HTTP ${res.status}`);
          break; // HTTP errors won't fix themselves on retry; try fallback URL
        }
        const ctype = (res.headers?.get?.('content-type') || '').toLowerCase();
        const buf = await readResponseBytes(res, onProgress);
        const mime = sniffMimeType(buf);
        if (!mime) {
          failures.push(ctype.includes('text/html') ? 'HTML' : `not-a-file (${ctype || 'unknown'}, ${mb(buf.length)}MB)`);
          break; // interstitial/sign-in page; try fallback URL
        }
        onProgress?.({ phase: 'encode', received: buf.length, total: buf.length });
        return {
          inline_data: { mime_type: mime, data: await bytesToBase64(buf) },
          sizeBytes: buf.length,
          largeFile: buf.length > 10 * 1024 * 1024
        };
      } catch (err) {
        if (err.code === 'too-large') throw err;
        failures.push(`network: ${err.message || err}`);
        if (attempt === 0) await new Promise(r => setTimeout(r, 800));
      }
    }
  }
  const detail = [...new Set(failures)].join(' · ');
  if (failures.some(f => f === 'HTML')) {
    throw driveError('html', `הדרייב החזיר דף אינטרנט במקום את הקובץ (כנראה השיתוף לא פתוח). פתח את הסיכום בלשונית סיכומים ובדוק שהשיתוף הוא ״כל מי שיש לו את הקישור יכול לצפות״. [${detail}]`);
  }
  if (failures.some(f => f.startsWith('HTTP'))) {
    throw driveError('http', `ההורדה מהדרייב נכשלה (${detail}). בדוק שהשיתוף של הסיכום הוא ״כל מי שיש לו את הקישור יכול לצפות״ ונסה שוב.`);
  }
  throw driveError('network', `לא הצלחתי להוריד את הסיכום מהדרייב — בעיית חיבור (${detail}). בדוק אינטרנט ונסה שוב; אם הקובץ גדול, זה יכול לקחת זמן.`);
}

export async function callGemini({ prompt, imageDataUrl = null, fileParts = [], systemInstruction = '', jsonMode = false }) {
  const { apiKey, model } = getAiConfig();
  if (!apiKey) {
    throw new Error('NO_KEY');
  }

  const parts = [];
  for (const fp of fileParts || []) {
    if (fp && fp.inline_data) parts.push({ inline_data: fp.inline_data });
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
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `שגיאה מ-Gemini (${res.status})`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('\n').trim();
  if (!text) throw new Error('לא התקבלה תשובה מהמודל — נסה שוב או בחר מודל אחר בהגדרות');
  return text;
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
