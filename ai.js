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

export async function callGemini({ prompt, imageDataUrl = null, systemInstruction = '', jsonMode = false }) {
  const { apiKey, model } = getAiConfig();
  if (!apiKey) {
    throw new Error('NO_KEY');
  }

  const parts = [];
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
${rawText || '(מצורפת תמונה של דף/לוח/סיכום)'}`;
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
${rawText || '(מצורפת תמונה של דף/לוח/סיכום)'}`;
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
