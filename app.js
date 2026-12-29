// =====================================================
// StudyTrack — Main Application Controller (RTL PWA)
// =====================================================

import {
  store,
  uid,
  compressImageFile,
  parseFirebaseConfig,
  getSavedFirebaseConfig,
  saveFirebaseConfigLocal,
  isShareMode,
  getCustomFirebaseConfig,
  COLLECTIONS
} from './db.js';

import {
  getAiConfig,
  saveAiConfig,
  fetchAvailableModels,
  callGemini,
  fetchDriveFilePart,
  buildSummarizePrompt,
  buildExtractFormulasPrompt,
  buildHintPrompt,
  buildBriefingPrompt,
  parseFormulaJson
} from './ai.js';

// =====================================================
// Inline SVG Icons (zero external dependencies)
// =====================================================
const ICONS = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 10v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V10"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
  alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>',
  sparkle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/><path d="M19 3l.7 2L22 6l-2.3.7L19 9l-.7-2.3L16 6l2.3-1z"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  chevronDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
  arrowRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
  task: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m9 12 2 2 4-4"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
  video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="15" height="14" rx="2"/><path d="m17 9 5-3v12l-5-3"/></svg>',
  file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>',
  sigma: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6H6l6 6-6 6h12"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>',
  zap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
  upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
  cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  drive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 4 17 8 21 16 21 20 17 12 3"/><path d="M8 15h8"/></svg>',
  archive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="5" rx="1"/><path d="M4 9v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9"/><path d="M10 13h4"/></svg>',
  external: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
  notebook: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6h4M2 10h4M2 14h4M2 18h4"/><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9.5 8h6M9.5 12h6M9.5 16h4"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>'
};

const icon = (name) => ICONS[name] || '';

function hydrateStaticIcons() {
  document.querySelectorAll('[data-icon]').forEach(el => {
    const name = el.getAttribute('data-icon');
    if (ICONS[name]) el.innerHTML = ICONS[name];
  });
}

// =====================================================
// Constants & Labels
// =====================================================
const STATUS_META = {
  not_started: { label: 'לא התחלתי', badge: 'badge-neutral' },
  in_progress: { label: 'בתהליך', badge: 'badge-primary' },
  stuck:       { label: 'תקוע / צריך עזרה', badge: 'badge-warning' },
  ready:       { label: 'ממתין להגשה', badge: 'badge-purple' },
  submitted:   { label: 'הוגש', badge: 'badge-success' }
};

const LESSON_STATUS_META = {
  not_started: { label: 'לא צפיתי', badge: 'badge-neutral' },
  in_progress: { label: 'בתהליך', badge: 'badge-primary' },
  done:        { label: 'הושלם', badge: 'badge-success' }
};

const LESSON_TYPES = {
  lecture:  'הרצאה',
  tutorial: 'תרגול',
  lab:      'מעבדה',
  review:   'חזרה'
};

const ASG_TYPES = {
  assignment: 'מטלה',
  homework:   'תרגיל בית',
  paper:      'עבודה',
  project:    'פרויקט',
  quiz:       'בוחן',
  lab_report: 'דוח מעבדה'
};

const DEFERRAL_META = {
  none:     { label: 'ללא דחייה', badge: 'badge-neutral' },
  pending:  { label: 'ממתין לאישור דחייה', badge: 'badge-warning' },
  approved: { label: 'אושרה דחיית מילואים', badge: 'badge-accent' },
  exempt:   { label: 'פטור מילואים', badge: 'badge-success' }
};

const RESOURCE_META = {
  drive:      { label: 'Google Drive / PDF', cls: 'res-drive', icon: 'drive' },
  notability: { label: 'Notability', cls: 'res-notability', icon: 'notebook' },
  shortcut:   { label: 'Apple Shortcut', cls: 'res-shortcut', icon: 'zap' },
  youtube:    { label: 'YouTube / הקלטה', cls: 'res-youtube', icon: 'video' },
  link:       { label: 'קישור', cls: 'res-link', icon: 'link' },
  ai:         { label: 'סיכום AI', cls: 'res-ai', icon: 'sparkle' },
  note:       { label: 'סיכום / פתק', cls: 'res-note', icon: 'file' }
};

const COURSE_COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#f43f5e', '#a855f7', '#14b8a6', '#ec4899'];

const LATEX_SNIPPETS = [
  { label: 'a/b', insert: '\\frac{}{}' },
  { label: '∫', insert: '\\int_{}^{}' },
  { label: '∮', insert: '\\oint_{S}' },
  { label: '∑', insert: '\\sum_{i=1}^{n}' },
  { label: '√', insert: '\\sqrt{}' },
  { label: 'v⃗', insert: '\\vec{}' },
  { label: '∂', insert: '\\partial' },
  { label: '∇', insert: '\\nabla' },
  { label: 'Δ', insert: '\\Delta' },
  { label: 'ε₀', insert: '\\varepsilon_0' },
  { label: 'π', insert: '\\pi' },
  { label: '∞', insert: '\\infty' },
  { label: 'xⁿ', insert: '^{}' },
  { label: 'xₙ', insert: '_{}' }
];

// =====================================================
// UI Router & Filter State
// =====================================================
const ui = {
  view: 'home', // 'home' | 'courses' | 'course' | 'stuck' | 'ai' | 'settings'
  selectedCourseId: null,
  courseTab: 'assignments', // 'assignments' | 'lessons' | 'resources' | 'formulas'
  timeFilter: 'all', // 'all' | '20' | '45' | '60plus'
  asgFilter: 'all', // 'all' | 'open' | 'stuck' | 'submitted'
  lessonFilter: 'all',
  formulaCategory: 'all',
  formulaQuery: '',
  stuckAllSemesters: false,
  aiToolTab: 'summarize', // 'summarize' | 'formulas'
  aiBriefingText: '',
  aiSummaryResult: '',
  aiSummarySourceTitle: '',
  aiSourceResourceId: '',
  aiExtractedFormulas: [],
  mediaCache: new Map(), // in-memory dataUrl cache for rendered thumbs
  lastAiImage: null
};

// =====================================================
// Safe Helpers & Formatters
// =====================================================
function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeUrl(url) {
  const s = String(url || '').trim();
  if (!s) return '';
  if (/^(https?:|shortcuts:|notability:|googledrive:|mailto:|tel:)/i.test(s)) return s;
  if (/^(\.\/|\.\.\/|\/)/.test(s)) return s; // same-site relative path (bundled formula sheets)
  if (/^[\w-]+\.[\w.-]+/.test(s)) return 'https://' + s;
  return '';
}

function parseDriveFileId(url) {
  const s = String(url || '');
  if (!s.includes('drive.google.com') && !s.includes('docs.google.com')) return null;
  if (s.includes('/drive/folders/')) return null; // folder cannot be PDF-embedded cleanly
  let m = s.match(/\/d\/([a-zA-Z0-9_-]{15,})/);
  if (m) return m[1];
  m = s.match(/[?&]id=([a-zA-Z0-9_-]{15,})/);
  if (m) return m[1];
  return null;
}

// Bundled formula sheets ship as base64 text files (formulas/*.b64) so they
// can live in the repo; they are fetched and decoded only when opened.
function isBundledFormulaUrl(url) {
  return /^\.?\/?formulas\/[\w-]+\.b64$/.test(String(url || '').trim());
}

// Page counts of the bundled sheets, rendered to WebP images
// (formulas/<slug>-p<N>.b64). Images are shown instead of an embedded PDF
// because iOS Safari renders blob: PDFs in an iframe as a blank frame.
const BUNDLED_FORMULA_PAGES = {
  'physics-3': 9,
  'complex-functions': 1,
  'general-chemistry': 3,
  'electrical-engineering-2': 4
};

async function fetchBundledB64(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('fetch failed: ' + res.status);
  return (await res.text()).replace(/\s/g, '');
}

function openBundledFormulaPdf(title, url) {
  const slug = (String(url || '').match(/formulas\/([\w-]+)\.b64$/) || [])[1] || '';
  const pageCount = BUNDLED_FORMULA_PAGES[slug] || 0;
  const base = String(url || '').replace(/[\w-]+\.b64$/, '');
  let zoom = 1;

  openModal(title || 'דף נוסחאות', `
    <div class="space-between" style="margin-bottom:10px;flex-wrap:wrap;gap:8px;">
      <span class="muted small">דף הנוסחאות שמור בתוך האפליקציה${pageCount > 1 ? ` · ${pageCount} עמודים` : ''}. אפשר להגדיל עם הכפתורים או בלחיצה על העמוד.</span>
      <div class="flex-wrap" style="gap:6px;">
        <button class="btn btn-xs" id="formula-zoom-out" aria-label="הקטן">−</button>
        <button class="btn btn-xs" id="formula-zoom-in" aria-label="הגדל">+</button>
        <button class="btn btn-xs btn-primary" id="formula-download-pdf">${icon('external')} הורד PDF מקורי</button>
      </div>
    </div>
    <div class="formula-pages" id="formula-pages">
      <div class="muted small" id="formula-pages-status">טוען עמודים…</div>
    </div>
  `, {
    wide: true,
    onMount: async (root) => {
      const box = root.querySelector('#formula-pages');
      const status = root.querySelector('#formula-pages-status');
      const applyZoom = () => {
        box.querySelectorAll('img.formula-page-img').forEach(img => {
          img.style.width = (zoom * 100) + '%';
        });
      };
      root.querySelector('#formula-zoom-in').onclick = () => { zoom = Math.min(3, zoom + 0.5); applyZoom(); };
      root.querySelector('#formula-zoom-out').onclick = () => { zoom = Math.max(1, zoom - 0.5); applyZoom(); };
      root.querySelector('#formula-download-pdf').onclick = async () => {
        try {
          const b64 = await fetchBundledB64(url);
          const bin = atob(b64);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          const blobUrl = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
          const a = document.createElement('a');
          a.href = blobUrl;
          a.download = slug + '.pdf';
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
        } catch (e) {
          console.warn('Failed downloading bundled formula PDF', e);
          toast('לא הצלחתי להוריד את ה-PDF', 'error');
        }
      };

      if (!pageCount) { status.textContent = 'לא נמצאו עמודים לדף הנוסחאות.'; return; }
      try {
        for (let p = 1; p <= pageCount; p++) {
          const b64 = await fetchBundledB64(`${base}${slug}-p${p}.b64`);
          const img = document.createElement('img');
          img.className = 'formula-page-img';
          img.alt = `עמוד ${p} מתוך ${pageCount}`;
          img.src = 'data:image/webp;base64,' + b64;
          img.onclick = () => { zoom = zoom > 1 ? 1 : 2; applyZoom(); };
          box.appendChild(img);
          if (p === 1) status.remove();
          applyZoom();
        }
      } catch (e) {
        console.warn('Failed loading bundled formula pages', e);
        status.textContent = 'לא הצלחתי לטעון את דף הנוסחאות.';
        toast('לא הצלחתי לטעון את דף הנוסחאות', 'error');
      }
    }
  });
}

function formatExamDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  return m ? `${m[3]}.${m[2]}.${m[1]}` : '';
}

function buildDrivePreviewUrl(url) {
  const id = parseDriveFileId(url);
  return id ? `https://drive.google.com/file/d/${id}/preview` : null;
}

function buildYouTubeTimestampUrl(url, seconds) {
  const s = safeUrl(url);
  if (!s) return '';
  try {
    const u = new URL(s);
    const isYt = u.hostname.includes('youtube.com') || u.hostname.includes('youtu.be');
    if (isYt && seconds > 0) {
      u.searchParams.delete('t');
      u.searchParams.set('t', `${Math.floor(seconds)}s`);
      return u.toString();
    }
    return s;
  } catch (_) {
    return s;
  }
}

function formatSec(sec) {
  const total = Math.max(0, Math.floor(Number(sec) || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map(n => String(n).padStart(2, '0')).join(':');
}

function parseTimeStr(str) {
  const clean = String(str || '').trim();
  if (!clean) return 0;
  const parts = clean.split(':').map(x => parseInt(x, 10) || 0);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] * 60; // single number interpreted as minutes
}

function getEffectiveDue(a) {
  if (a.deferralStatus === 'exempt') return null;
  return a.deferredDate || a.dueDate || null;
}

function daysUntil(dateStr) {
  if (!dateStr) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr + 'T00:00:00');
  if (isNaN(target)) return null;
  return Math.round((target - today) / 86400000);
}

function daysSince(ts) {
  if (!ts) return 0;
  return Math.floor((Date.now() - ts) / 86400000);
}

function formatHebrewDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  if (isNaN(d)) return dateStr;
  return d.toLocaleDateString('he-IL', { day: 'numeric', month: 'short' });
}

function renderDueBadge(a) {
  if (a.status === 'submitted') return '';
  if (a.deferralStatus === 'exempt') return `<span class="badge badge-success">פטור מילואים</span>`;
  const eff = getEffectiveDue(a);
  if (!eff) return '';
  const diff = daysUntil(eff);
  const isDeferred = Boolean(a.deferredDate);
  const prefix = isDeferred ? 'נדחה ל-' : '';
  if (diff < 0) return `<span class="badge badge-danger">${icon('calendar')} עבר ${Math.abs(diff)} ימים (${formatHebrewDate(eff)})</span>`;
  if (diff === 0) return `<span class="badge badge-danger">${icon('calendar')} ${prefix}היום!</span>`;
  if (diff === 1) return `<span class="badge badge-warning">${icon('calendar')} ${prefix}מחר</span>`;
  if (diff <= 4) return `<span class="badge badge-warning">${icon('calendar')} ${prefix}עוד ${diff} ימים (${formatHebrewDate(eff)})</span>`;
  return `<span class="badge ${isDeferred ? 'badge-accent' : 'badge-neutral'}">${icon('calendar')} ${prefix}${formatHebrewDate(eff)}</span>`;
}

function renderLatex(latex, displayMode = true) {
  const clean = String(latex || '').trim();
  if (!clean) return '';
  if (window.katex && typeof window.katex.renderToString === 'function') {
    try {
      return window.katex.renderToString(clean, {
        throwOnError: false,
        displayMode,
        strict: false
      });
    } catch (_) {}
  }
  return `<code>${esc(clean)}</code>`;
}


// =====================================================
// AI Markdown + LaTeX renderer (Hebrew RTL + math LTR)
// AI output arrives as raw markdown with $...$ / $$...$$
// LaTeX. Extract math first, escape all HTML, render
// markdown blocks, then reinsert KaTeX-rendered math.
// =====================================================
function renderAiMarkdown(rawText) {
  const placeholders = [];
  const stash = (html, latex) => {
    placeholders.push({ html, latex: latex || '' });
    return `\uE000${placeholders.length - 1}\uE001`;
  };
  const mathHtml = (latex, display) => {
    const clean = String(latex || '').trim();
    const k = (typeof window !== 'undefined' && window.katex)
      || (typeof globalThis !== 'undefined' ? globalThis.katex : null);
    if (k && typeof k.renderToString === 'function') {
      try {
        return k.renderToString(clean, { throwOnError: false, displayMode: display, strict: false });
      } catch (_) { /* fall through to clean fallback */ }
    }
    // KaTeX not loaded (offline/CDN blocked): clean code-style
    // formula without raw $ signs everywhere.
    return `<code class="ai-math-fallback" dir="ltr">${esc(clean)}</code>`;
  };
  const stashMath = (latex, display) => stash(
    display
      ? `<div class="ai-math-display" dir="ltr">${mathHtml(latex, true)}</div>`
      : `<span class="ai-math-inline" dir="ltr">${mathHtml(latex, false)}</span>`,
    String(latex || '').trim()
  );

  let text = String(rawText ?? '').replace(/\r\n?/g, '\n');

  // Fenced code blocks first so their contents stay literal.
  text = text.replace(/```[^\n]*\n([\s\S]*?)(?:```|$)/g, (m, code) =>
    `\n${stash(`<pre class="ai-code-block" dir="ltr">${esc(code.replace(/\n$/, ''))}</pre>`)}\n`);
  // Display math, then inline math — before any markdown work,
  // so _, *, | inside formulas are never treated as markdown.
  text = text.replace(/\$\$([\s\S]+?)\$\$/g, (m, tex) => stashMath(tex, true));
  text = text.replace(/\\\[([\s\S]+?)\\\]/g, (m, tex) => stashMath(tex, true));
  text = text.replace(/\\\((.+?)\\\)/g, (m, tex) => stashMath(tex, false));
  text = text.replace(/\$([^$\n]+?)\$/g, (m, tex) => {
    if (!tex.trim() || /^\s|\s$/.test(tex)) return m; // likely currency/plain text
    return stashMath(tex, false);
  });

  const inline = (s) => {
    let out = esc(s); // sanitize: no raw HTML from AI text, ever
    out = out.replace(/`([^`]+)`/g, '<code class="ai-inline-code" dir="ltr">$1</code>');
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/__([^_]+)__/g, '<strong>$1</strong>');
    out = out.replace(/\*(\S(?:[^*\n]*\S)?)\*/g, '<em>$1</em>');
    out = out.replace(/~~([^~]+)~~/g, '<del>$1</del>');
    out = out.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    return out;
  };

  // A line that is pure LaTeX without $...$ (models do this a
  // lot, e.g. "v(t) = V_m \cos(\omega t + \phi)") — render it
  // as display math. Any Hebrew in the line disqualifies it.
  const isBareLatexLine = (line) => {
    const t = line.trim();
    if (!t || /[\u0590-\u05FF]/.test(t) || !/\\[a-zA-Z]+/.test(t)) return false;
    const stripped = t.replace(/\uE000\d+\uE001/g, '');
    return /^[\w\s\\{}()[\]=+\-*/^_.,:;|<>!']+$/.test(stripped);
  };
  const bareLatexHtml = (line) => {
    const tex = line.trim().replace(/\uE000(\d+)\uE001/g, (m, i) => placeholders[+i]?.latex || '');
    return `<div class="ai-math-display" dir="ltr">${mathHtml(tex, true)}</div>`;
  };

  const splitRow = (line) => {
    const cells = line.trim().replace(/^\||\|$/g, '').split('|');
    return cells.map(c => c.trim());
  };
  const isTableSep = (line) => {
    if (!line || !line.includes('-')) return false;
    const cells = splitRow(line);
    return cells.length > 0 && cells.every(c => /^:?-{2,}:?$/.test(c));
  };

  function renderListItems(items, start, indent) {
    const type = items[start].ordered ? 'ol' : 'ul';
    let html = `<${type}>`;
    let i = start;
    while (i < items.length && items[i].indent >= indent) {
      if (items[i].indent > indent) {
        const [sub, next] = renderListItems(items, i, items[i].indent);
        html = html.replace(/<\/li>$/, `${sub}</li>`);
        i = next;
        continue;
      }
      html += `<li>${items[i].html}</li>`;
      i++;
    }
    return [`${html}</${type}>`, i];
  }

  const lines = text.split('\n');
  const html = [];
  let para = [];
  let quote = [];
  let list = null;
  const flushPara = () => {
    if (para.length) { html.push(`<p>${para.map(inline).join('<br>')}</p>`); para = []; }
  };
  const flushQuote = () => {
    if (quote.length) { html.push(`<blockquote>${quote.map(inline).join('<br>')}</blockquote>`); quote = []; }
  };
  const flushList = () => {
    if (list && list.length) html.push(renderListItems(list, 0, list[0].indent)[0]);
    list = null;
  };
  const flushAll = () => { flushPara(); flushQuote(); flushList(); };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) { flushAll(); continue; }

    // Standalone display-math / code placeholder on its own line
    const solo = trimmed.match(/^\uE000(\d+)\uE001$/);
    if (solo) { flushAll(); html.push(placeholders[+solo[1]].html); continue; }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) { flushAll(); html.push('<hr>'); continue; }

    const heading = trimmed.match(/^(#{1,6})\s+(.+?)\s*#*$/);
    if (heading) {
      flushAll();
      const level = Math.min(heading[1].length + 2, 6); // # -> h3 ... ####+ -> h6
      html.push(`<h${level}>${inline(heading[2])}</h${level}>`);
      continue;
    }

    // Table: header row + separator row, then body rows
    if (trimmed.includes('|') && isTableSep(lines[i + 1] || '')) {
      flushAll();
      const header = splitRow(trimmed);
      const aligns = splitRow(lines[i + 1]).map(c =>
        /^:-+:$/.test(c) ? 'center' : /^-+:$/.test(c) ? 'right' : /^:-+$/.test(c) ? 'left' : '');
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      i--; // outer loop advances past the last consumed line
      const cell = (tag, content, idx) =>
        `<${tag}${aligns[idx] ? ` style="text-align:${aligns[idx]}"` : ''}>${inline(content)}</${tag}>`;
      html.push(
        `<div class="ai-table-wrap"><table dir="rtl"><thead><tr>${
          header.map((c, idx) => cell('th', c, idx)).join('')
        }</tr></thead><tbody>${
          rows.map(r => `<tr>${header.map((_, idx) => cell('td', r[idx] || '', idx)).join('')}</tr>`).join('')
        }</tbody></table></div>`
      );
      continue;
    }

    const item = line.match(/^(\s*)([-*+•]|\d+[.)])\s+(.*)$/);
    if (item) {
      flushPara(); flushQuote();
      if (!list) list = [];
      const content = item[3].replace(/^\[ \]\s*/, '☐ ').replace(/^\[[xX]\]\s*/, '☑ ');
      list.push({
        indent: item[1].replace(/\t/g, '  ').length,
        ordered: /\d/.test(item[2]),
        html: inline(content)
      });
      continue;
    }
    // Indented continuation of the previous list item
    if (list && list.length && /^\s{2,}\S/.test(line)) {
      list[list.length - 1].html += `<br>${inline(trimmed)}`;
      continue;
    }

    const quoted = trimmed.match(/^>\s?(.*)$/);
    if (quoted) { flushPara(); flushList(); quote.push(quoted[1]); continue; }

    if (isBareLatexLine(line)) { flushAll(); html.push(bareLatexHtml(line)); continue; }

    flushQuote(); flushList();
    para.push(trimmed);
  }
  flushAll();

  return html.join('\n').replace(/\uE000(\d+)\uE001/g, (m, i) => placeholders[+i]?.html || '');
}

async function copyText(text, successMsg = 'הועתק ללוח') {
  try {
    await navigator.clipboard.writeText(text);
    toast(successMsg, 'success');
  } catch (_) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    toast(successMsg, 'success');
  }
}

function toast(msg, type = 'info') {
  const host = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  host.appendChild(el);
  setTimeout(() => el.remove(), 3100);
}

// =====================================================
// Data Selectors
// =====================================================
function getActiveSemester() {
  const s = store.state;
  return s.semesters.find(x => x.id === s.prefs.activeSemesterId) || s.semesters[0] || null;
}

function getSemesterFullLabel(sem) {
  if (!sem) return 'בחר סמסטר';
  const yr = store.state.years.find(y => y.id === sem.yearId);
  return yr ? `${yr.name} · ${sem.name}` : sem.name;
}

function getActiveCourses() {
  const sem = getActiveSemester();
  if (!sem) return [];
  return store.state.courses
    .filter(c => c.semesterId === sem.id)
    .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'he'));
}

function getCourse(id) {
  return store.state.courses.find(c => c.id === id) || null;
}

function getCourseStats(courseId) {
  const asgs = store.state.assignments.filter(a => a.courseId === courseId);
  const lessons = store.state.lessons.filter(l => l.courseId === courseId);
  const resources = store.state.resources.filter(r => r.courseId === courseId);
  const formulas = store.state.formulas.filter(f => f.courseId === courseId);
  const doneAsg = asgs.filter(a => a.status === 'submitted' || a.deferralStatus === 'exempt').length;
  const stuckAsg = asgs.filter(a => a.status === 'stuck').length;
  const doneLessons = lessons.filter(l => l.status === 'done').length;
  return {
    totalAsg: asgs.length,
    doneAsg,
    stuckAsg,
    totalLessons: lessons.length,
    doneLessons,
    resourcesCount: resources.length,
    formulasCount: formulas.length
  };
}

function getAllStuckAssignments(allSemesters = false) {
  const activeIds = new Set(getActiveCourses().map(c => c.id));
  return store.state.assignments.filter(a =>
    a.status === 'stuck' && (allSemesters || activeIds.has(a.courseId))
  );
}

// =====================================================
// Theme & Sync Status UI
// =====================================================
function applyTheme(theme) {
  const t = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', t);
  const meta = document.getElementById('theme-color-meta');
  if (meta) meta.setAttribute('content', t === 'light' ? '#f4f6fb' : '#0b1120');
  const ico = t === 'light' ? icon('moon') : icon('sun');
  const b1 = document.getElementById('theme-toggle-side');
  const b2 = document.getElementById('theme-toggle-top');
  if (b1) b1.innerHTML = ico;
  if (b2) b2.innerHTML = ico;
}

function toggleTheme() {
  const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
  applyTheme(next);
  store.updatePrefs({ theme: next });
}

function updateSyncBadges(status, message) {
  const ids = [
    ['sidebar-sync-dot', 'sidebar-sync-text'],
    ['topbar-sync-dot', 'topbar-sync-text']
  ];
  for (const [dotId, txtId] of ids) {
    const d = document.getElementById(dotId);
    const t = document.getElementById(txtId);
    if (d) d.className = `sync-dot ${status}`;
    if (t) t.textContent = message;
  }
}

// =====================================================
// Modal System
// =====================================================
const modalBackdrop = document.getElementById('modal-backdrop');
const modalSheet = document.getElementById('modal-sheet');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');

function openModal(title, html, { wide = false, onMount = null } = {}) {
  modalTitle.textContent = title;
  modalBody.innerHTML = html;
  modalSheet.classList.toggle('wide', wide);
  modalBackdrop.hidden = false;
  document.body.style.overflow = 'hidden';
  if (onMount) onMount(modalBody);
}

function closeModal() {
  modalBackdrop.hidden = true;
  modalBody.innerHTML = '';
  document.body.style.overflow = '';
}

document.getElementById('modal-close').addEventListener('click', closeModal);
modalBackdrop.addEventListener('click', (e) => {
  if (e.target === modalBackdrop) closeModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modalBackdrop.hidden) closeModal();
});

function confirmDialog(title, message, confirmLabel = 'אישור', danger = false) {
  return new Promise((resolve) => {
    let settled = false;
    openModal(title, `
      <p style="margin:0 0 18px 0;color:var(--text-muted);line-height:1.6;">${esc(message)}</p>
      <div class="form-actions">
        <button class="btn" id="dlg-cancel">ביטול</button>
        <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="dlg-ok">${esc(confirmLabel)}</button>
      </div>
    `, {
      onMount: (root) => {
        root.querySelector('#dlg-cancel').onclick = () => { settled = true; closeModal(); resolve(false); };
        root.querySelector('#dlg-ok').onclick = () => { settled = true; closeModal(); resolve(true); };
      }
    });
    const observer = new MutationObserver(() => {
      if (modalBackdrop.hidden && !settled) {
        observer.disconnect();
        resolve(false);
      }
    });
    observer.observe(modalBackdrop, { attributes: true, attributeFilter: ['hidden'] });
  });
}

// =====================================================
// Lazy Media Thumbnail Loader
// =====================================================
async function hydrateMediaThumbs(container) {
  const imgs = container.querySelectorAll('img[data-media-id]');
  for (const img of imgs) {
    const id = img.getAttribute('data-media-id');
    if (!id) continue;
    let src = ui.mediaCache.get(id);
    if (!src) {
      src = await store.getMedia(id);
      if (src) ui.mediaCache.set(id, src);
    }
    if (src) {
      img.src = src;
      img.hidden = false;
    }
  }
}

// =====================================================
// Navigation & Main Render
// =====================================================
function navigate(view, opts = {}) {
  ui.view = view;
  if (opts.courseId !== undefined) ui.selectedCourseId = opts.courseId;
  if (opts.courseTab) ui.courseTab = opts.courseTab;
  window.scrollTo({ top: 0, behavior: 'instant' });
  render();
}

function updateChrome() {
  const sem = getActiveSemester();
  const semLabel = getSemesterFullLabel(sem);
  document.getElementById('sidebar-semester-label').textContent = semLabel;
  document.getElementById('topbar-subtitle').textContent = semLabel;

  // Stuck badges
  const stuckCount = getAllStuckAssignments(false).length;
  ['side-stuck-badge', 'bottom-stuck-badge'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.hidden = stuckCount === 0;
    el.textContent = stuckCount;
  });

  // Nav active state
  const activeNav = ui.view === 'course' ? 'courses' : ui.view;
  document.querySelectorAll('[data-view]').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-view') === activeNav);
  });

  // Topbar title & back button
  const titleEl = document.getElementById('topbar-title');
  const backBtn = document.getElementById('topbar-back');
  const fab = document.getElementById('fab-formula');

  if (ui.view === 'course') {
    const c = getCourse(ui.selectedCourseId);
    titleEl.textContent = c ? c.name : 'קורס';
    backBtn.hidden = false;
    fab.hidden = ui.courseTab === 'formulas' || !c;
  } else {
    backBtn.hidden = true;
    fab.hidden = true;
    const titles = {
      home: 'עכשיו',
      courses: 'קורסים',
      stuck: 'תקועים לעזרה',
      ai: 'עוזר AI',
      settings: 'הגדרות וענן'
    };
    titleEl.textContent = titles[ui.view] || 'StudyTrack';
  }
}

function render() {
  updateChrome();
  const main = document.getElementById('main-content');
  if (ui.view === 'home') renderHome(main);
  else if (ui.view === 'courses') renderCoursesPage(main);
  else if (ui.view === 'course') renderCourseDetail(main);
  else if (ui.view === 'stuck') renderStuckPage(main);
  else if (ui.view === 'ai') renderAiPage(main);
  else if (ui.view === 'settings') renderSettingsPage(main);
  hydrateMediaThumbs(main);
}

// =====================================================
// VIEW 1: Home Dashboard ("עכשיו")
// =====================================================
function renderHome(container) {
  const courses = getActiveCourses();
  const activeIds = new Set(courses.map(c => c.id));
  const asgs = store.state.assignments.filter(a => activeIds.has(a.courseId));
  const lessons = store.state.lessons.filter(l => activeIds.has(l.courseId));

  const doneAsg = asgs.filter(a => a.status === 'submitted' || a.deferralStatus === 'exempt').length;
  const doneLessons = lessons.filter(l => l.status === 'done').length;
  const stuckCount = asgs.filter(a => a.status === 'stuck').length;
  const urgentCount = asgs.filter(a => {
    if (a.status === 'submitted' || a.deferralStatus === 'exempt') return false;
    const d = daysUntil(getEffectiveDue(a));
    return d !== null && d <= 7;
  }).length;

  // Time-box filter items
  const openAsgs = asgs.filter(a => a.status !== 'submitted' && a.deferralStatus !== 'exempt');
  let filteredItems = [];
  if (ui.timeFilter !== 'all') {
    const asgMatches = openAsgs.filter(a => {
      const m = Number(a.estMinutes) || 45;
      if (ui.timeFilter === '20') return m <= 25;
      if (ui.timeFilter === '45') return m <= 50;
      return m >= 60;
    }).map(a => ({ kind: 'asg', item: a, est: Number(a.estMinutes) || 45, due: getEffectiveDue(a) }));

    const lessonMatches = lessons
      .filter(l => l.status !== 'done' && (ui.timeFilter !== '60plus' || (l.totalSec || 0) >= 3600))
      .map(l => {
        const remMin = l.totalSec ? Math.max(10, Math.round((l.totalSec - (l.timestampSec || 0)) / 60)) : 45;
        return { kind: 'lesson', item: l, est: remMin, due: null };
      })
      .filter(x => ui.timeFilter === '20' ? x.item.status === 'in_progress' || x.est <= 25 : true);

    filteredItems = [...asgMatches, ...lessonMatches].slice(0, 8);
  }

  // Urgent assignments sorted by effective date
  const urgentList = [...openAsgs]
    .sort((a, b) => {
      const da = getEffectiveDue(a) || '9999-12-31';
      const db = getEffectiveDue(b) || '9999-12-31';
      return da.localeCompare(db);
    })
    .slice(0, 5);

  const demoBanner = store.state.isDemo ? `
    <div class="banner">
      <div class="banner-text">
        <span>${icon('sparkle')}</span>
        <div><strong>אלה נתוני דוגמה</strong> — תוכל להתנסות חופשי ולנקות בלחיצה אחת כדי להתחיל עם הקורסים שלך.</div>
      </div>
      <button class="btn btn-sm btn-primary" id="btn-clear-demo">נקה והתחל נקי</button>
    </div>
  ` : '';

  container.innerHTML = `
    ${demoBanner}

    <div class="stats-row">
      <div class="stat-card">
        <div class="stat-label">${icon('task')} מטלות שהושלמו</div>
        <div class="stat-value">${doneAsg}<span class="muted" style="font-size:0.95rem;font-weight:500;">/${asgs.length}</span></div>
        <div class="stat-sub">${asgs.length ? Math.round((doneAsg / asgs.length) * 100) : 0}% מהסמסטר</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">${icon('play')} שיעורים שהושלמו</div>
        <div class="stat-value">${doneLessons}<span class="muted" style="font-size:0.95rem;font-weight:500;">/${lessons.length}</span></div>
        <div class="stat-sub">${lessons.length ? Math.round((doneLessons / lessons.length) * 100) : 0}% מהסמסטר</div>
      </div>
      <div class="stat-card" style="cursor:pointer;" id="stat-stuck-card">
        <div class="stat-label" style="color:var(--warning);">${icon('alert')} תקועים לעזרה</div>
        <div class="stat-value" style="color:${stuckCount ? 'var(--warning)' : 'inherit'};">${stuckCount}</div>
        <div class="stat-sub">לחץ לריכוז שאלות</div>
      </div>
      <div class="stat-card">
        <div class="stat-label" style="color:${urgentCount ? 'var(--danger)' : 'var(--text-muted)'};">${icon('calendar')} דחופים השבוע</div>
        <div class="stat-value">${urgentCount}</div>
        <div class="stat-sub">כולל דחיות מילואים</div>
      </div>
    </div>

    <!-- Time Box Filter + AI Briefing -->
    <div class="section-header">
      <h2 class="section-title">${icon('clock')} יש לי זמן עכשיו — מה כדאי לפתוח?</h2>
      <button class="btn btn-sm btn-accent" id="btn-ai-briefing">${icon('sparkle')} תקציר מצב AI</button>
    </div>

    <div class="chips-row" style="margin-bottom:10px;">
      <button class="chip ${ui.timeFilter === 'all' ? 'active' : ''}" data-tf="all">דחוף ביותר</button>
      <button class="chip ${ui.timeFilter === '20' ? 'active' : ''}" data-tf="20">⚡ עד 20 דק'</button>
      <button class="chip ${ui.timeFilter === '45' ? 'active' : ''}" data-tf="45">⏱ עד 45 דק'</button>
      <button class="chip ${ui.timeFilter === '60plus' ? 'active' : ''}" data-tf="60plus">🎯 שעה+</button>
    </div>

    ${ui.aiBriefingText ? `
      <div class="card" style="margin-bottom:12px;border-color:rgba(99,102,241,0.35);">
        <div class="space-between" style="margin-bottom:6px;">
          <span class="badge badge-primary">${icon('sparkle')} המלצת AI להיום</span>
          <button class="icon-btn" id="btn-close-briefing" style="width:28px;height:28px;">${icon('close')}</button>
        </div>
        <div class="ai-output ai-md" dir="rtl" style="padding:10px;border:none;background:transparent;">${renderAiMarkdown(ui.aiBriefingText)}</div>
      </div>
    ` : ''}

    <div class="items-list" id="home-priority-list">
      ${ui.timeFilter === 'all'
        ? (urgentList.length
            ? urgentList.map(a => renderCompactAssignmentRow(a)).join('')
            : `<div class="empty-state" style="padding:22px;"><h3>אין כרגע מטלות פתוחות! 🎉</h3><p>הוסיפו קורסים ומטלות והכול יופיע כאן לפי דחיפות.</p></div>`)
        : (filteredItems.length
            ? filteredItems.map(entry => entry.kind === 'asg' ? renderCompactAssignmentRow(entry.item) : renderCompactLessonRow(entry.item)).join('')
            : `<div class="empty-state" style="padding:20px;"><p>אין משימות שמתאימות בול לחלון הזמן הזה. נסה סינון אחר.</p></div>`)
      }
    </div>

    <!-- Active Semester Courses -->
    <div class="section-header">
      <h2 class="section-title">${icon('book')} הקורסים שלך (${esc(getSemesterFullLabel(getActiveSemester()))})</h2>
      <button class="btn btn-sm btn-primary" id="btn-home-add-course">${icon('plus')} קורס חדש</button>
    </div>

    ${courses.length
      ? `<div class="grid-3">${courses.map(renderCourseCard).join('')}</div>`
      : `<div class="empty-state">
          ${icon('book')}
          <h3>עדיין אין קורסים בסמסטר הזה</h3>
          <p>צור את הקורס הראשון שלך (למשל פיזיקה 2 או חדו"א 2) והוסף מטלות ושיעורים בלחיצה.</p>
          <button class="btn btn-primary" id="btn-empty-add-course">${icon('plus')} הוסף קורס ראשון</button>
        </div>`
    }
  `;

  // Wire listeners
  container.querySelector('#btn-clear-demo')?.addEventListener('click', async () => {
    const ok = await confirmDialog('ניקוי נתוני דוגמה', 'למחוק את כל נתוני הדוגמה ולהתחיל עם סמסטר נקי?', 'נקה והתחל נקי', true);
    if (ok) {
      await store.clearDemoData();
      toast('התחלנו נקי! בהצלחה בסמסטר', 'success');
      render();
    }
  });

  container.querySelector('#stat-stuck-card')?.addEventListener('click', () => navigate('stuck'));
  container.querySelectorAll('[data-tf]').forEach(ch => {
    ch.addEventListener('click', () => {
      ui.timeFilter = ch.getAttribute('data-tf');
      renderHome(container);
    });
  });

  container.querySelector('#btn-home-add-course')?.addEventListener('click', () => openCourseModal());
  container.querySelector('#btn-empty-add-course')?.addEventListener('click', () => openCourseModal());
  container.querySelector('#btn-close-briefing')?.addEventListener('click', () => {
    ui.aiBriefingText = '';
    renderHome(container);
  });
  container.querySelector('#btn-ai-briefing')?.addEventListener('click', handleAiBriefing);

  wireCourseCards(container);
  wireCompactRows(container);
}

function renderCourseCard(c) {
  const st = getCourseStats(c.id);
  const asgPct = st.totalAsg ? Math.round((st.doneAsg / st.totalAsg) * 100) : 0;
  const lesPct = st.totalLessons ? Math.round((st.doneLessons / st.totalLessons) * 100) : 0;
  const prereq = c.prereqCourseId ? getCourse(c.prereqCourseId) : null;

  return `
    <div class="card card-interactive course-card" data-open-course="${esc(c.id)}">
      <div class="course-color-bar" style="background:${esc(c.color || '#6366f1')};"></div>
      <div class="course-header">
        <div>
          <h3 class="course-title">${esc(c.name)}</h3>
          <div class="course-meta">${[c.code, c.lecturer, c.credits ? `${c.credits} נ"ז` : '', c.examDate ? `מבחן ${formatExamDate(c.examDate)}` : ''].filter(Boolean).map(esc).join(' · ') || 'קורס פעיל'}</div>
        </div>
        ${st.stuckAsg ? `<span class="badge badge-warning">${icon('alert')} ${st.stuckAsg}</span>` : ''}
      </div>

      <div class="course-metrics">
        <div>
          <div class="metric-line"><span>מטלות</span><span>${st.doneAsg}/${st.totalAsg}</span></div>
          <div class="progress-track"><div class="progress-fill ${asgPct === 100 && st.totalAsg ? 'success' : ''}" style="width:${asgPct}%;"></div></div>
        </div>
        <div>
          <div class="metric-line"><span>שיעורים</span><span>${st.doneLessons}/${st.totalLessons}</span></div>
          <div class="progress-track"><div class="progress-fill ${lesPct === 100 && st.totalLessons ? 'success' : ''}" style="width:${lesPct}%;"></div></div>
        </div>
      </div>

      <div class="course-tags">
        <span class="badge badge-neutral">${icon('file')} ${st.resourcesCount} סיכומים</span>
        <span class="badge badge-neutral">${icon('sigma')} ${st.formulasCount} נוסחאות</span>
        ${prereq ? `<span class="badge badge-accent">קדם: ${esc(prereq.name)}</span>` : ''}
      </div>
    </div>
  `;
}

function renderCompactAssignmentRow(a) {
  const c = getCourse(a.courseId);
  const st = STATUS_META[a.status] || STATUS_META.not_started;
  const subDone = (a.subQuestions || []).filter(q => q.done).length;
  const subTotal = (a.subQuestions || []).length;
  const untouched = daysSince(a.updatedAt);

  return `
    <div class="card card-interactive item-card ${a.status === 'stuck' ? 'stuck' : ''}" data-jump-course="${esc(a.courseId)}" data-jump-tab="assignments">
      <div class="item-top">
        <div class="item-title-group">
          <div class="item-title">
            <span style="width:9px;height:9px;border-radius:50%;background:${esc(c?.color || '#6366f1')};flex-shrink:0;"></span>
            <span>${esc(a.title)}</span>
          </div>
          <div class="item-badges">
            <span class="badge badge-neutral">${esc(c?.name || '')}</span>
            <span class="badge ${st.badge}">${esc(st.label)}</span>
            ${renderDueBadge(a)}
            ${a.estMinutes ? `<span class="badge badge-neutral">${icon('clock')} ${a.estMinutes} דק'</span>` : ''}
            ${subTotal ? `<span class="badge badge-neutral">${subDone}/${subTotal} סעיפים</span>` : ''}
            ${untouched >= 7 ? `<span class="badge badge-neutral" title="לא עודכן ${untouched} ימים">אבק: ${untouched} ימים</span>` : ''}
          </div>
        </div>
      </div>
      ${a.returnPoint ? `<div class="return-point ${a.status === 'stuck' ? 'warning' : ''}"><span class="return-point-label">${icon('pin')} עצרתי ב:</span><span>${esc(a.returnPoint)}</span></div>` : ''}
    </div>
  `;
}

function renderCompactLessonRow(l) {
  const c = getCourse(l.courseId);
  const pct = l.totalSec ? Math.min(100, Math.round(((l.timestampSec || 0) / l.totalSec) * 100)) : 0;
  return `
    <div class="card card-interactive item-card" data-jump-course="${esc(l.courseId)}" data-jump-tab="lessons">
      <div class="item-top">
        <div class="item-title-group">
          <div class="item-title">
            <span style="width:9px;height:9px;border-radius:50%;background:${esc(c?.color || '#6366f1')};flex-shrink:0;"></span>
            <span>${esc(l.title)}</span>
          </div>
          <div class="item-badges">
            <span class="badge badge-neutral">${esc(c?.name || '')}</span>
            <span class="badge badge-accent">${icon('play')} ${formatSec(l.timestampSec)}</span>
            <span class="badge badge-neutral">${esc(LESSON_TYPES[l.type] || 'שיעור')}</span>
          </div>
        </div>
      </div>
      ${l.totalSec ? `<div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>` : ''}
      ${l.returnPoint ? `<div class="return-point"><span class="return-point-label">${icon('pin')} עצרתי ב:</span><span>${esc(l.returnPoint)}</span></div>` : ''}
    </div>
  `;
}

function wireCourseCards(container) {
  container.querySelectorAll('[data-open-course]').forEach(card => {
    card.addEventListener('click', () => navigate('course', { courseId: card.getAttribute('data-open-course'), courseTab: 'assignments' }));
  });
}

function wireCompactRows(container) {
  container.querySelectorAll('[data-jump-course]').forEach(card => {
    card.addEventListener('click', () => navigate('course', {
      courseId: card.getAttribute('data-jump-course'),
      courseTab: card.getAttribute('data-jump-tab') || 'assignments'
    }));
  });
}

// =====================================================
// VIEW 2: Courses List Page
// =====================================================
function renderCoursesPage(container) {
  const sem = getActiveSemester();
  const courses = getActiveCourses();

  container.innerHTML = `
    <div class="section-header">
      <div>
        <h2 class="section-title">${icon('book')} ${esc(getSemesterFullLabel(sem))}</h2>
        <div class="muted small">${sem?.isArchived ? 'סמסטר זה נמצא בארכיון (לקריאה וחזרה לחומר)' : 'הסמסטר הפעיל שלך'}</div>
      </div>
      <div class="flex-wrap">
        <button class="btn btn-sm" id="btn-manage-semesters">${icon('archive')} שנים וסמסטרים</button>
        <button class="btn btn-sm btn-primary" id="btn-add-course">${icon('plus')} קורס חדש</button>
      </div>
    </div>

    ${courses.length
      ? `<div class="grid-3">${courses.map(renderCourseCard).join('')}</div>`
      : `<div class="empty-state">
          ${icon('book')}
          <h3>אין קורסים בסמסטר זה</h3>
          <p>לחץ על "קורס חדש" כדי להתחיל למלא את המטלות, השיעורים, הסיכומים ודף הנוסחאות.</p>
          <button class="btn btn-primary" id="btn-empty-c">${icon('plus')} הוסף קורס</button>
        </div>`
    }
  `;

  container.querySelector('#btn-manage-semesters').onclick = openSemesterManagerModal;
  container.querySelector('#btn-add-course').onclick = () => openCourseModal();
  container.querySelector('#btn-empty-c')?.addEventListener('click', () => openCourseModal());
  wireCourseCards(container);
}

// =====================================================
// VIEW 3: Single Course Workspace (4 Tabs + FAB)
// =====================================================
function renderCourseDetail(container) {
  const c = getCourse(ui.selectedCourseId);
  if (!c) {
    navigate('courses');
    return;
  }
  const st = getCourseStats(c.id);
  const prereq = c.prereqCourseId ? getCourse(c.prereqCourseId) : null;
  const asgPct = st.totalAsg ? Math.round((st.doneAsg / st.totalAsg) * 100) : 0;
  const lesPct = st.totalLessons ? Math.round((st.doneLessons / st.totalLessons) * 100) : 0;

  container.innerHTML = `
    <div class="course-hero">
      <div class="course-color-bar" style="background:${esc(c.color || '#6366f1')};"></div>
      <div class="course-hero-top">
        <div>
          <h2 style="margin:0;font-size:1.28rem;font-weight:800;">${esc(c.name)}</h2>
          <div class="course-meta" style="margin-top:4px;">
            ${[c.code ? `מס׳ ${c.code}` : '', c.lecturer, c.credits ? `${c.credits} נ"ז` : '', c.examDate ? `מבחן מועד א׳ ${formatExamDate(c.examDate)}` : '', c.examDateB ? `מועד ב׳ ${formatExamDate(c.examDateB)}` : ''].filter(Boolean).map(esc).join(' · ') || 'ללא פרטים נוספים'}
          </div>
          <div class="flex-wrap" style="margin-top:9px;">
            <span class="badge badge-neutral">מטלות: ${st.doneAsg}/${st.totalAsg} (${asgPct}%)</span>
            <span class="badge badge-neutral">שיעורים: ${st.doneLessons}/${st.totalLessons} (${lesPct}%)</span>
            ${prereq ? `<button class="badge badge-accent" style="cursor:pointer;" id="btn-jump-prereq">${icon('link')} קפוץ לקדם: ${esc(prereq.name)}</button>` : ''}
          </div>
        </div>
        <div class="flex-wrap">
          <button class="btn btn-sm" id="btn-edit-course">${icon('edit')} ערוך קורס</button>
          <button class="btn btn-sm btn-danger" id="btn-del-course" title="מחק קורס">${icon('trash')}</button>
        </div>
      </div>
    </div>

    <div class="tabs-bar">
      <button class="tab-btn ${ui.courseTab === 'assignments' ? 'active' : ''}" data-ctab="assignments">${icon('task')} מטלות (${st.totalAsg})</button>
      <button class="tab-btn ${ui.courseTab === 'lessons' ? 'active' : ''}" data-ctab="lessons">${icon('play')} שיעורים (${st.totalLessons})</button>
      <button class="tab-btn ${ui.courseTab === 'resources' ? 'active' : ''}" data-ctab="resources">${icon('drive')} סיכומים (${st.resourcesCount})</button>
      <button class="tab-btn ${ui.courseTab === 'formulas' ? 'active' : ''}" data-ctab="formulas">${icon('sigma')} נוסחאות (${st.formulasCount})</button>
    </div>

    <div id="course-tab-content"></div>
  `;

  container.querySelector('#btn-jump-prereq')?.addEventListener('click', () => {
    navigate('course', { courseId: prereq.id, courseTab: ui.courseTab === 'formulas' ? 'formulas' : 'resources' });
  });
  container.querySelector('#btn-edit-course').onclick = () => openCourseModal(c);
  container.querySelector('#btn-del-course').onclick = async () => {
    const ok = await confirmDialog('מחיקת קורס', `למחוק את "${c.name}" וכל המטלות, השיעורים, הסיכומים והנוסחאות שלו?`, 'מחק קורס', true);
    if (ok) {
      for (const a of store.state.assignments.filter(x => x.courseId === c.id)) await store.remove('assignments', a.id);
      for (const l of store.state.lessons.filter(x => x.courseId === c.id)) await store.remove('lessons', l.id);
      for (const r of store.state.resources.filter(x => x.courseId === c.id)) await store.remove('resources', r.id);
      for (const f of store.state.formulas.filter(x => x.courseId === c.id)) await store.remove('formulas', f.id);
      await store.remove('courses', c.id);
      toast('הקורס נמחק', 'info');
      navigate('courses');
    }
  };

  container.querySelectorAll('[data-ctab]').forEach(btn => {
    btn.addEventListener('click', () => {
      ui.courseTab = btn.getAttribute('data-ctab');
      renderCourseDetail(container);
      updateChrome();
    });
  });

  const tabBody = container.querySelector('#course-tab-content');
  if (ui.courseTab === 'assignments') renderAssignmentsTab(tabBody, c);
  else if (ui.courseTab === 'lessons') renderLessonsTab(tabBody, c);
  else if (ui.courseTab === 'resources') renderResourcesTab(tabBody, c);
  else if (ui.courseTab === 'formulas') renderFormulasTab(tabBody, c);

  hydrateMediaThumbs(tabBody);
}

// ---------- Tab A: Assignments ----------
function renderAssignmentsTab(container, course) {
  let list = store.state.assignments
    .filter(a => a.courseId === course.id)
    .sort((a, b) => (a.number || 999) - (b.number || 999) || (a.title || '').localeCompare(b.title || '', 'he'));

  if (ui.asgFilter === 'open') list = list.filter(a => a.status !== 'submitted');
  else if (ui.asgFilter === 'stuck') list = list.filter(a => a.status === 'stuck');
  else if (ui.asgFilter === 'submitted') list = list.filter(a => a.status === 'submitted');

  container.innerHTML = `
    <div class="space-between" style="flex-wrap:wrap;margin-bottom:12px;">
      <div class="chips-row">
        <button class="chip ${ui.asgFilter === 'all' ? 'active' : ''}" data-af="all">הכל</button>
        <button class="chip ${ui.asgFilter === 'open' ? 'active' : ''}" data-af="open">פתוחות</button>
        <button class="chip ${ui.asgFilter === 'stuck' ? 'active' : ''}" data-af="stuck">תקועים</button>
        <button class="chip ${ui.asgFilter === 'submitted' ? 'active' : ''}" data-af="submitted">הוגשו</button>
      </div>
      <div class="flex-wrap">
        <button class="btn btn-sm" id="btn-batch-asg">${icon('zap')} הוספה המונית (1–12)</button>
        <button class="btn btn-sm btn-primary" id="btn-add-asg">${icon('plus')} מטלה חדשה</button>
      </div>
    </div>

    ${list.length ? `<div class="items-list">${list.map(a => renderAssignmentCard(a, course)).join('')}</div>`
      : `<div class="empty-state">
          ${icon('task')}
          <h3>אין מטלות בתצוגה הזו</h3>
          <p>תוכל לייצר בלחיצה אחת את מטלות 1 עד 12 או להוסיף מטלה בודדת עם מעקב שאלות ודחיית מילואים.</p>
          <div class="flex-wrap" style="justify-content:center;">
            <button class="btn btn-sm" id="btn-empty-batch-asg">${icon('zap')} יצירה המונית</button>
            <button class="btn btn-sm btn-primary" id="btn-empty-add-asg">${icon('plus')} הוסף מטלה</button>
          </div>
        </div>`
    }
  `;

  container.querySelectorAll('[data-af]').forEach(ch => {
    ch.onclick = () => { ui.asgFilter = ch.getAttribute('data-af'); renderAssignmentsTab(container, course); };
  });
  container.querySelector('#btn-add-asg').onclick = () => openAssignmentModal(course);
  container.querySelector('#btn-empty-add-asg')?.addEventListener('click', () => openAssignmentModal(course));
  container.querySelector('#btn-batch-asg').onclick = () => openBatchModal(course, 'assignments');
  container.querySelector('#btn-empty-batch-asg')?.addEventListener('click', () => openBatchModal(course, 'assignments'));

  // Card action handlers
  container.querySelectorAll('[data-asg-status]').forEach(sel => {
    sel.onchange = async () => {
      const id = sel.getAttribute('data-asg-status');
      const a = store.state.assignments.find(x => x.id === id);
      if (a) {
        await store.upsert('assignments', { ...a, status: sel.value });
        renderCourseDetail(document.getElementById('main-content'));
      }
    };
  });

  container.querySelectorAll('[data-toggle-subq]').forEach(btn => {
    btn.onclick = async () => {
      const [id, idxStr] = btn.getAttribute('data-toggle-subq').split(':');
      const idx = parseInt(idxStr, 10);
      const a = store.state.assignments.find(x => x.id === id);
      if (!a || !a.subQuestions) return;
      const updated = a.subQuestions.map((q, i) => i === idx ? { ...q, done: !q.done } : q);
      const allDone = updated.length > 0 && updated.every(q => q.done);
      await store.upsert('assignments', {
        ...a,
        subQuestions: updated,
        status: allDone && a.status !== 'submitted' ? 'ready' : a.status
      });
      renderCourseDetail(document.getElementById('main-content'));
    };
  });

  container.querySelectorAll('[data-edit-asg]').forEach(btn => {
    btn.onclick = () => {
      const a = store.state.assignments.find(x => x.id === btn.getAttribute('data-edit-asg'));
      if (a) openAssignmentModal(course, a);
    };
  });

  container.querySelectorAll('[data-del-asg]').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.getAttribute('data-del-asg');
      const a = store.state.assignments.find(x => x.id === id);
      if (!a) return;
      if (await confirmDialog('מחיקת מטלה', `למחוק את "${a.title}"?`, 'מחק', true)) {
        if (a.mediaId) await store.deleteMedia(a.mediaId);
        await store.remove('assignments', id);
        renderCourseDetail(document.getElementById('main-content'));
      }
    };
  });

  container.querySelectorAll('[data-wa-asg]').forEach(btn => {
    btn.onclick = () => {
      const a = store.state.assignments.find(x => x.id === btn.getAttribute('data-wa-asg'));
      if (a) shareAssignmentWhatsApp(a, course);
    };
  });

  container.querySelectorAll('[data-ai-asg]').forEach(btn => {
    btn.onclick = () => {
      const a = store.state.assignments.find(x => x.id === btn.getAttribute('data-ai-asg'));
      if (a) openAssignmentHintModal(a, course);
    };
  });

  container.querySelectorAll('[data-preview-asg]').forEach(btn => {
    btn.onclick = () => {
      const a = store.state.assignments.find(x => x.id === btn.getAttribute('data-preview-asg'));
      if (a && a.url) openDrivePreviewModal(`${a.title} — ${course.name}`, a.url);
    };
  });

  container.querySelectorAll('[data-jump-lesson]').forEach(btn => {
    btn.onclick = () => {
      ui.courseTab = 'lessons';
      renderCourseDetail(document.getElementById('main-content'));
      updateChrome();
    };
  });

  container.querySelectorAll('[data-zoom-media]').forEach(img => {
    img.onclick = () => openImageLightbox(img.src, 'צילום מצורף למטלה');
  });
}

function renderAssignmentCard(a, course) {
  const st = STATUS_META[a.status] || STATUS_META.not_started;
  const linkedLesson = a.linkedLessonId ? store.state.lessons.find(l => l.id === a.linkedLessonId) : null;
  const lessonPending = linkedLesson && linkedLesson.status !== 'done';
  const def = DEFERRAL_META[a.deferralStatus || 'none'];
  const untouched = a.status !== 'submitted' ? daysSince(a.updatedAt) : 0;

  return `
    <div class="item-card ${a.status === 'stuck' ? 'stuck' : ''} ${a.status === 'submitted' ? 'done' : ''}">
      <div class="item-top">
        <div class="item-title-group">
          <h3 class="item-title ${a.status === 'submitted' ? 'done-text' : ''}">
            <span>${esc(a.title)}</span>
          </h3>
          <div class="item-badges">
            <span class="badge ${st.badge}">${esc(st.label)}</span>
            <span class="badge badge-neutral">${esc(ASG_TYPES[a.type] || 'מטלה')}</span>
            ${renderDueBadge(a)}
            ${a.deferralStatus && a.deferralStatus !== 'none' && a.deferralStatus !== 'exempt' ? `<span class="badge ${def.badge}">${esc(def.label)}</span>` : ''}
            ${a.estMinutes ? `<span class="badge badge-neutral">${icon('clock')} ~${a.estMinutes} דק'</span>` : ''}
            ${untouched >= 7 ? `<span class="badge badge-neutral">לא נגעתי ${untouched} ימים</span>` : ''}
          </div>
        </div>
        <select class="status-select" data-asg-status="${esc(a.id)}" aria-label="סטטוס מטלה">
          ${Object.entries(STATUS_META).map(([k, v]) => `<option value="${k}" ${a.status === k ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}
        </select>
      </div>

      ${a.deferralNote ? `<div class="muted small"><strong>הערת דחייה/מילואים:</strong> ${esc(a.deferralNote)} ${a.dueDate && a.deferredDate ? `(מקורי: ${formatHebrewDate(a.dueDate)})` : ''}</div>` : ''}

      ${linkedLesson ? `
        <div class="flex-wrap">
          <button class="badge ${lessonPending ? 'badge-warning' : 'badge-success'}" style="cursor:pointer;" data-jump-lesson="${esc(linkedLesson.id)}">
            ${icon(lessonPending ? 'alert' : 'check')}
            ${lessonPending ? 'תלוי בשיעור שטרם הושלם:' : 'שיעור מקדם הושלם:'} ${esc(linkedLesson.title)}
          </button>
        </div>
      ` : ''}

      ${a.returnPoint ? `
        <div class="return-point ${a.status === 'stuck' ? 'warning' : ''}">
          <span class="return-point-label">${icon('pin')} נקודת חזרה:</span>
          <span>${esc(a.returnPoint)}</span>
        </div>
      ` : ''}

      ${a.subQuestions && a.subQuestions.length ? `
        <div class="subq-row">
          <span class="muted small" style="font-weight:600;">שאלות:</span>
          ${a.subQuestions.map((q, i) => `
            <button class="subq-btn ${q.done ? 'checked' : ''}" data-toggle-subq="${esc(a.id)}:${i}">
              ${q.done ? '✓ ' : ''}${esc(q.label)}
            </button>
          `).join('')}
        </div>
      ` : ''}

      ${a.mediaId ? `<img class="snapshot-thumb" data-media-id="${esc(a.mediaId)}" data-zoom-media="1" alt="צילום מטלה" hidden />` : ''}

      <div class="item-actions">
        ${a.url && buildDrivePreviewUrl(a.url) ? `<button class="btn btn-xs btn-primary" data-preview-asg="${esc(a.id)}">${icon('eye')} פתח פתרון (Drive)</button>` : ''}
        ${a.url && safeUrl(a.url) && !buildDrivePreviewUrl(a.url) ? `<a class="btn btn-xs btn-primary" href="${esc(safeUrl(a.url))}" target="_blank" rel="noopener noreferrer">${icon('external')} פתח פתרון (Drive)</a>` : ''}
        <button class="btn btn-xs btn-accent" data-ai-asg="${esc(a.id)}">${icon('sparkle')} רמז AI</button>
        <button class="btn btn-xs btn-whatsapp" data-wa-asg="${esc(a.id)}">${icon('share')} וואטסאפ</button>
        <button class="btn btn-xs" data-edit-asg="${esc(a.id)}">${icon('edit')} ערוך</button>
        <button class="btn btn-xs btn-danger" style="margin-right:auto;" data-del-asg="${esc(a.id)}" title="מחק">${icon('trash')}</button>
      </div>
    </div>
  `;
}

// ---------- Tab B: Lessons ----------
function renderLessonsTab(container, course) {
  let list = store.state.lessons
    .filter(l => l.courseId === course.id)
    .sort((a, b) => (a.type || '').localeCompare(b.type || '') || (a.number || 999) - (b.number || 999));

  if (ui.lessonFilter !== 'all') list = list.filter(l => l.type === ui.lessonFilter);

  container.innerHTML = `
    <div class="space-between" style="flex-wrap:wrap;margin-bottom:12px;">
      <div class="chips-row">
        <button class="chip ${ui.lessonFilter === 'all' ? 'active' : ''}" data-lf="all">הכל</button>
        <button class="chip ${ui.lessonFilter === 'lecture' ? 'active' : ''}" data-lf="lecture">הרצאות</button>
        <button class="chip ${ui.lessonFilter === 'tutorial' ? 'active' : ''}" data-lf="tutorial">תרגולים</button>
        <button class="chip ${ui.lessonFilter === 'lab' ? 'active' : ''}" data-lf="lab">מעבדות</button>
      </div>
      <div class="flex-wrap">
        <button class="btn btn-sm" id="btn-batch-les">${icon('zap')} הוספה המונית</button>
        <button class="btn btn-sm btn-primary" id="btn-add-les">${icon('plus')} שיעור חדש</button>
      </div>
    </div>

    ${list.length ? `<div class="items-list">${list.map(renderLessonCard).join('')}</div>`
      : `<div class="empty-state">
          ${icon('play')}
          <h3>עדיין לא הוספת שיעורים להשלמה</h3>
          <p>אפשר לייצר בלחיצה הרצאות 1–14 ולעקוב אחרי הדקה המדויקת בכל הקלטה.</p>
          <div class="flex-wrap" style="justify-content:center;">
            <button class="btn btn-sm" id="btn-empty-batch-les">${icon('zap')} יצירה המונית</button>
            <button class="btn btn-sm btn-primary" id="btn-empty-add-les">${icon('plus')} הוסף שיעור</button>
          </div>
        </div>`
    }
  `;

  container.querySelectorAll('[data-lf]').forEach(ch => {
    ch.onclick = () => { ui.lessonFilter = ch.getAttribute('data-lf'); renderLessonsTab(container, course); };
  });
  container.querySelector('#btn-add-les').onclick = () => openLessonModal(course);
  container.querySelector('#btn-empty-add-les')?.addEventListener('click', () => openLessonModal(course));
  container.querySelector('#btn-batch-les').onclick = () => openBatchModal(course, 'lessons');
  container.querySelector('#btn-empty-batch-les')?.addEventListener('click', () => openBatchModal(course, 'lessons'));

  container.querySelectorAll('[data-les-status]').forEach(sel => {
    sel.onchange = async () => {
      const l = store.state.lessons.find(x => x.id === sel.getAttribute('data-les-status'));
      if (!l) return;
      const patch = { status: sel.value };
      if (sel.value === 'done' && l.totalSec) patch.timestampSec = l.totalSec;
      await store.upsert('lessons', { ...l, ...patch });
      renderCourseDetail(document.getElementById('main-content'));
    };
  });

  container.querySelectorAll('[data-ts-step]').forEach(btn => {
    btn.onclick = async () => {
      const [id, deltaStr] = btn.getAttribute('data-ts-step').split(':');
      const delta = parseInt(deltaStr, 10);
      const l = store.state.lessons.find(x => x.id === id);
      if (!l) return;
      let next = Math.max(0, (Number(l.timestampSec) || 0) + delta);
      if (l.totalSec) next = Math.min(l.totalSec, next);
      const status = next > 0 && l.status === 'not_started' ? 'in_progress' : l.status;
      await store.upsert('lessons', { ...l, timestampSec: next, status });
      renderLessonsTab(container, course);
    };
  });

  container.querySelectorAll('[data-edit-les]').forEach(btn => {
    btn.onclick = () => {
      const l = store.state.lessons.find(x => x.id === btn.getAttribute('data-edit-les'));
      if (l) openLessonModal(course, l);
    };
  });

  container.querySelectorAll('[data-del-les]').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.getAttribute('data-del-les');
      if (await confirmDialog('מחיקת שיעור', 'למחוק את השיעור הזה?', 'מחק', true)) {
        await store.remove('lessons', id);
        renderCourseDetail(document.getElementById('main-content'));
      }
    };
  });
}

function renderLessonCard(l) {
  const st = LESSON_STATUS_META[l.status] || LESSON_STATUS_META.not_started;
  const pct = l.totalSec ? Math.min(100, Math.round(((l.timestampSec || 0) / l.totalSec) * 100)) : 0;
  const watchUrl = buildYouTubeTimestampUrl(l.url, l.timestampSec || 0);

  return `
    <div class="item-card ${l.status === 'done' ? 'done' : ''}">
      <div class="item-top">
        <div class="item-title-group">
          <h3 class="item-title ${l.status === 'done' ? 'done-text' : ''}">${esc(l.title)}</h3>
          <div class="item-badges">
            <span class="badge badge-neutral">${esc(LESSON_TYPES[l.type] || 'הרצאה')}</span>
            <span class="badge ${st.badge}">${esc(st.label)}</span>
            ${l.totalSec ? `<span class="badge badge-accent">${pct}%</span>` : ''}
          </div>
        </div>
        <select class="status-select" data-les-status="${esc(l.id)}" aria-label="סטטוס שיעור">
          ${Object.entries(LESSON_STATUS_META).map(([k, v]) => `<option value="${k}" ${l.status === k ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}
        </select>
      </div>

      <div class="timestamp-bar">
        <span class="muted small" style="font-weight:600;">עצרתי בדקה:</span>
        <span class="timestamp-display">${formatSec(l.timestampSec)}${l.totalSec ? ` / ${formatSec(l.totalSec)}` : ''}</span>
        <button class="btn btn-xs" data-ts-step="${esc(l.id)}:-300">-5 דק'</button>
        <button class="btn btn-xs" data-ts-step="${esc(l.id)}:-60">-1 דק'</button>
        <button class="btn btn-xs" data-ts-step="${esc(l.id)}:60">+1 דק'</button>
        <button class="btn btn-xs" data-ts-step="${esc(l.id)}:300">+5 דק'</button>
      </div>

      ${l.totalSec ? `<div class="progress-track"><div class="progress-fill ${pct === 100 ? 'success' : ''}" style="width:${pct}%;"></div></div>` : ''}

      ${l.returnPoint ? `
        <div class="return-point">
          <span class="return-point-label">${icon('pin')} הערה:</span>
          <span>${esc(l.returnPoint)}</span>
        </div>
      ` : ''}

      <div class="item-actions">
        ${watchUrl ? `<a class="btn btn-xs btn-primary" href="${esc(watchUrl)}" target="_blank" rel="noopener noreferrer">${icon('play')} המשך מצפייה (${formatSec(l.timestampSec)})</a>` : ''}
        <button class="btn btn-xs" data-edit-les="${esc(l.id)}">${icon('edit')} ערוך</button>
        <button class="btn btn-xs btn-danger" style="margin-right:auto;" data-del-les="${esc(l.id)}">${icon('trash')}</button>
      </div>
    </div>
  `;
}

// ---------- Tab C: Summaries & Resources ----------
function renderResourcesTab(container, course) {
  const list = store.state.resources
    .filter(r => r.courseId === course.id)
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  container.innerHTML = `
    <div class="space-between" style="flex-wrap:wrap;margin-bottom:12px;">
      <div class="muted small">כרטיסיות נקיות ל-Notability, Drive PDF, קיצורי Apple Shortcuts וסיכומי AI</div>
      <div class="flex-wrap">
        <button class="btn btn-sm btn-accent" id="btn-go-ai-sum">${icon('sparkle')} סכם חומר עם AI</button>
        <button class="btn btn-sm btn-primary" id="btn-add-res">${icon('plus')} סיכום / קישור</button>
      </div>
    </div>

    ${list.length ? `<div class="grid-2">${list.map(renderResourceCard).join('')}</div>`
      : `<div class="empty-state">
          ${icon('drive')}
          <h3>עדיין אין סיכומים או מחברות מחוברות</h3>
          <p>חבר את גיבוי ה-PDF מ-Notability ב-Drive, צור כרטיס להרצאה או הפעל Apple Shortcut בלחיצה אחת.</p>
          <button class="btn btn-primary" id="btn-empty-add-res">${icon('plus')} הוסף משאב ראשון</button>
        </div>`
    }
  `;

  container.querySelector('#btn-add-res').onclick = () => openResourceModal(course);
  container.querySelector('#btn-empty-add-res')?.addEventListener('click', () => openResourceModal(course));
  container.querySelector('#btn-go-ai-sum').onclick = () => {
    ui.aiToolTab = 'summarize';
    navigate('ai');
  };

  container.querySelectorAll('[data-preview-drive]').forEach(btn => {
    btn.onclick = () => {
      const r = store.state.resources.find(x => x.id === btn.getAttribute('data-preview-drive'));
      if (r) openDrivePreviewModal(r.title, r.url);
    };
  });

  container.querySelectorAll('[data-edit-res]').forEach(btn => {
    btn.onclick = () => {
      const r = store.state.resources.find(x => x.id === btn.getAttribute('data-edit-res'));
      if (r) openResourceModal(course, r);
    };
  });

  container.querySelectorAll('[data-del-res]').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.getAttribute('data-del-res');
      if (await confirmDialog('מחיקת משאב', 'למחוק את הכרטיסייה הזו?', 'מחק', true)) {
        await store.remove('resources', id);
        renderCourseDetail(document.getElementById('main-content'));
      }
    };
  });

  container.querySelectorAll('[data-jump-target-course]').forEach(btn => {
    btn.onclick = () => navigate('course', { courseId: btn.getAttribute('data-jump-target-course'), courseTab: 'resources' });
  });
}

function renderResourceCard(r) {
  const meta = RESOURCE_META[r.type] || RESOURCE_META.link;
  const href = safeUrl(r.url);
  const canEmbedDrive = Boolean(buildDrivePreviewUrl(r.url));
  const targetCourse = r.targetCourseId ? getCourse(r.targetCourseId) : null;

  return `
    <div class="card resource-card">
      <div class="resource-head">
        <div class="resource-icon-box ${meta.cls}">${icon(meta.icon)}</div>
        <div style="min-width:0;flex:1;">
          <div style="font-weight:700;font-size:0.96rem;">${esc(r.title)}</div>
          <div class="muted small">${esc(meta.label)}${canEmbedDrive ? ' · כולל תצוגה מקדימה' : ''}</div>
        </div>
      </div>

      ${r.content ? `<div class="resource-summary-text ai-md" dir="rtl">${renderAiMarkdown(r.content)}</div>` : ''}

      <div class="item-actions">
        ${canEmbedDrive ? `<button class="btn btn-xs btn-primary" data-preview-drive="${esc(r.id)}">${icon('eye')} תצוגה מקדימה</button>` : ''}
        ${href ? `<a class="btn btn-xs ${canEmbedDrive ? '' : 'btn-primary'}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${icon('external')} ${r.type === 'shortcut' ? 'הפעל קיצור דרך' : r.type === 'notability' ? 'פתח מחברת' : 'פתח קישור'}</a>` : ''}
        ${targetCourse ? `<button class="btn btn-xs btn-accent" data-jump-target-course="${esc(targetCourse.id)}">${icon('link')} ${esc(targetCourse.name)}</button>` : ''}
        <button class="btn btn-xs" data-edit-res="${esc(r.id)}">${icon('edit')}</button>
        <button class="btn btn-xs btn-danger" style="margin-right:auto;" data-del-res="${esc(r.id)}">${icon('trash')}</button>
      </div>
    </div>
  `;
}

// ---------- Tab D: Formula Sheet ----------
function renderFormulasTab(container, course, inDrawer = false) {
  const allCourseFormulas = store.state.formulas.filter(f => f.courseId === course.id);
  const categories = ['all', ...new Set(allCourseFormulas.map(f => f.category || 'כללי'))];
  const q = ui.formulaQuery.trim().toLowerCase();
  const list = allCourseFormulas.filter(f => {
    const catOk = ui.formulaCategory === 'all' || (f.category || 'כללי') === ui.formulaCategory;
    const qOk = !q || (f.title || '').toLowerCase().includes(q) || (f.variables || '').toLowerCase().includes(q) || (f.latex || '').toLowerCase().includes(q);
    return catOk && qOk;
  });

  const pinnedPreview = buildDrivePreviewUrl(course.pinnedFormulaUrl) || isBundledFormulaUrl(course.pinnedFormulaUrl);
  const pinnedHref = safeUrl(course.pinnedFormulaUrl);
  const prereq = course.prereqCourseId ? getCourse(course.prereqCourseId) : null;

  container.innerHTML = `
    <div class="card" style="margin-bottom:12px;background:var(--primary-soft);border-color:rgba(99,102,241,0.28);">
      <div class="space-between" style="flex-wrap:wrap;">
        <div>
          <div class="pinned-formula-title">${icon('pin')} דף נוסחאות ראשי / קובץ PDF נעוץ</div>
          <div class="muted small">${pinnedHref ? 'דף נוסחאות מחובר ונגיש מכאן.' : 'חברו PDF של דף נוסחאות מ-Drive או Notability לגישה מהירה.'}</div>
        </div>
        <div class="flex-wrap">
          ${pinnedPreview ? `<button class="btn btn-xs btn-primary" data-open-pinned-pdf="1">${icon('eye')} פתח PDF</button>` : ''}
          ${pinnedHref && !pinnedPreview ? `<a class="btn btn-xs btn-primary" href="${esc(pinnedHref)}" target="_blank" rel="noopener noreferrer">${icon('external')} פתח קובץ</a>` : ''}
          <button class="btn btn-xs" data-set-pinned-pdf="1">${pinnedHref ? 'עדכן קישור' : 'חבר PDF'}</button>
          ${prereq ? `<button class="btn btn-xs btn-accent" data-prereq-formulas="${esc(prereq.id)}">${icon('sigma')} נוסחאות ${esc(prereq.name)}</button>` : ''}
        </div>
      </div>
    </div>

    <div class="space-between" style="flex-wrap:wrap;margin-bottom:10px;">
      <input class="input" style="max-width:260px;padding:8px 11px;" id="formula-search-input" placeholder="חפש נוסחה או משתנה..." value="${esc(ui.formulaQuery)}" />
      <div class="flex-wrap">
        ${!inDrawer ? `<button class="btn btn-sm btn-accent" id="btn-go-ai-frm">${icon('sparkle')} חלץ מסיכום AI</button>` : ''}
        <button class="btn btn-sm btn-primary" id="btn-add-formula">${icon('plus')} נוסחה</button>
      </div>
    </div>

    ${categories.length > 2 ? `
      <div class="chips-row" style="margin-bottom:12px;">
        ${categories.map(cat => `<button class="chip ${ui.formulaCategory === cat ? 'active' : ''}" data-fcat="${esc(cat)}">${cat === 'all' ? 'הכל' : esc(cat)}</button>`).join('')}
      </div>
    ` : ''}

    ${list.length ? `<div class="grid-2">${list.map(renderFormulaCard).join('')}</div>`
      : `<div class="empty-state">
          ${icon('sigma')}
          <h3>לא נמצאו נוסחאות</h3>
          <p>הוסיפו נוסחה ב-LaTeX נקי (עם מקלדת סמלים מובנית) או חלצו אוטומטית מצילום של Notability בעזרת AI.</p>
          <button class="btn btn-sm btn-primary" id="btn-empty-add-frm">${icon('plus')} הוסף נוסחה ראשונה</button>
        </div>`
    }
  `;

  container.querySelector('#formula-search-input').oninput = (e) => {
    ui.formulaQuery = e.target.value;
    renderFormulasTab(container, course, inDrawer);
    const inp = container.querySelector('#formula-search-input');
    inp.focus();
    inp.setSelectionRange(inp.value.length, inp.value.length);
  };

  container.querySelectorAll('[data-fcat]').forEach(ch => {
    ch.onclick = () => { ui.formulaCategory = ch.getAttribute('data-fcat'); renderFormulasTab(container, course, inDrawer); };
  });

  container.querySelector('#btn-add-formula').onclick = () => openFormulaModal(course, null, () => {
    if (inDrawer) openFloatingFormulaDrawer(course);
    else renderCourseDetail(document.getElementById('main-content'));
  });
  container.querySelector('#btn-empty-add-frm')?.addEventListener('click', () => openFormulaModal(course));
  container.querySelector('#btn-go-ai-frm')?.addEventListener('click', () => {
    ui.aiToolTab = 'formulas';
    navigate('ai');
  });

  container.querySelector('[data-open-pinned-pdf]')?.addEventListener('click', () => {
    openDrivePreviewModal(`דף נוסחאות — ${course.name}`, course.pinnedFormulaUrl);
  });
  container.querySelector('[data-set-pinned-pdf]')?.addEventListener('click', () => {
    openCourseModal(course);
  });
  container.querySelector('[data-prereq-formulas]')?.addEventListener('click', () => {
    if (inDrawer) closeModal();
    navigate('course', { courseId: prereq.id, courseTab: 'formulas' });
  });

  container.querySelectorAll('[data-copy-latex]').forEach(btn => {
    btn.onclick = () => {
      const f = store.state.formulas.find(x => x.id === btn.getAttribute('data-copy-latex'));
      if (f) copyText(f.latex, 'LaTeX הועתק');
    };
  });

  container.querySelectorAll('[data-edit-frm]').forEach(btn => {
    btn.onclick = () => {
      const f = store.state.formulas.find(x => x.id === btn.getAttribute('data-edit-frm'));
      if (f) openFormulaModal(course, f, () => {
        if (inDrawer) openFloatingFormulaDrawer(course);
        else renderCourseDetail(document.getElementById('main-content'));
      });
    };
  });

  container.querySelectorAll('[data-del-frm]').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.getAttribute('data-del-frm');
      if (await confirmDialog('מחיקת נוסחה', 'למחוק את הנוסחה מדף הנוסחאות?', 'מחק', true)) {
        await store.remove('formulas', id);
        if (inDrawer) openFloatingFormulaDrawer(course);
        else renderCourseDetail(document.getElementById('main-content'));
      }
    };
  });
}

function renderFormulaCard(f) {
  return `
    <div class="formula-card">
      <div class="space-between">
        <div>
          <div style="font-weight:700;font-size:0.95rem;">${esc(f.title)}</div>
          <span class="badge badge-neutral" style="margin-top:3px;">${esc(f.category || 'כללי')}</span>
        </div>
        <div class="flex-wrap" style="gap:4px;">
          <button class="icon-btn" style="width:30px;height:30px;" data-copy-latex="${esc(f.id)}" title="העתק LaTeX">${icon('copy')}</button>
          <button class="icon-btn" style="width:30px;height:30px;" data-edit-frm="${esc(f.id)}" title="ערוך">${icon('edit')}</button>
          <button class="icon-btn danger" style="width:30px;height:30px;" data-del-frm="${esc(f.id)}" title="מחק">${icon('trash')}</button>
        </div>
      </div>
      <div class="formula-math">${renderLatex(f.latex, true)}</div>
      ${f.variables ? `<div class="formula-vars">${esc(f.variables)}</div>` : ''}
    </div>
  `;
}

function openFloatingFormulaDrawer(course) {
  openModal(`דף נוסחאות מהיר — ${course.name}`, `<div id="drawer-formulas-host"></div>`, {
    wide: true,
    onMount: (root) => {
      renderFormulasTab(root.querySelector('#drawer-formulas-host'), course, true);
    }
  });
}

// =====================================================
// VIEW 4: Stuck / Help Batch Page
// =====================================================
function renderStuckPage(container) {
  const list = getAllStuckAssignments(ui.stuckAllSemesters);

  container.innerHTML = `
    <div class="section-header">
      <div>
        <h2 class="section-title" style="color:var(--warning);">${icon('alert')} ריכוז שאלות ומטלות שנתקעתי בהן</h2>
        <div class="muted small">כדי לשאול חבר או מתרגל על הכול במכה אחת במקום לחפש קורס-קורס.</div>
      </div>
      <div class="flex-wrap">
        <button class="chip ${!ui.stuckAllSemesters ? 'active' : ''}" id="stk-sem-cur">סמסטר פעיל</button>
        <button class="chip ${ui.stuckAllSemesters ? 'active' : ''}" id="stk-sem-all">כל הסמסטרים</button>
        ${list.length ? `<button class="btn btn-sm btn-whatsapp" id="btn-wa-all-stuck">${icon('share')} שלח הכול לוואטסאפ</button>` : ''}
      </div>
    </div>

    ${list.length
      ? `<div class="items-list">${list.map(a => renderCompactAssignmentRow(a)).join('')}</div>`
      : `<div class="empty-state">
          ${icon('check')}
          <h3>אין כרגע אף מטלה תקועה!</h3>
          <p>כשתסמן מטלה בסטטוס "תקוע / צריך עזרה", היא תעלה אוטומטית לרשימה המרוכזת הזו.</p>
        </div>`
    }
  `;

  container.querySelector('#stk-sem-cur').onclick = () => { ui.stuckAllSemesters = false; renderStuckPage(container); };
  container.querySelector('#stk-sem-all').onclick = () => { ui.stuckAllSemesters = true; renderStuckPage(container); };
  container.querySelector('#btn-wa-all-stuck')?.addEventListener('click', () => {
    const lines = list.map((a, i) => {
      const c = getCourse(a.courseId);
      const openSub = (a.subQuestions || []).filter(q => !q.done).map(q => q.label).join(', ');
      return `${i + 1}. *${c?.name || 'קורס'} — ${a.title}*${openSub ? ` (סעיפים: ${openSub})` : ''}${a.returnPoint ? `\n   ← ${a.returnPoint}` : ''}`;
    });
    const text = `היי! יש לי כמה דברים שנתקעתי בהם:\n\n${lines.join('\n\n')}\n\nאשמח לעזרה כשיהיה לך רגע 🙏`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  });

  wireCompactRows(container);
}

// =====================================================
// VIEW 5: Built-In AI Studio (BYOK Gemini)
// =====================================================
// Resources of a course that the AI can summarize directly: Drive file links
// (the seeded lesson summaries). Folders / plain links / notes are excluded.
function getCourseDriveResources(courseId) {
  return store.state.resources
    .filter(r => r.courseId === courseId && parseDriveFileId(r.url))
    .sort((a, b) => String(a.title || '').localeCompare(String(b.title || ''), 'he', { numeric: true }));
}

function aiResourceOptionsHtml(courseId) {
  const list = getCourseDriveResources(courseId);
  return `<option value="">ללא — אדביק/אעלה בעצמי</option>` +
    list.map(r => `<option value="${esc(r.id)}" ${r.id === ui.aiSourceResourceId ? 'selected' : ''}>${esc(r.title)}</option>`).join('');
}

function buildAiSummaryTitle(sourceTitle) {
  return sourceTitle
    ? `סיכום AI — ${sourceTitle}`
    : `סיכום AI — ${new Date().toLocaleDateString('he-IL')}`;
}

function renderAiPage(container) {
  const aiCfg = getAiConfig();
  const courses = store.state.courses;
  const activeCourses = getActiveCourses();
  const defaultCourseId = (activeCourses[0] || courses[0] || {}).id || '';

  container.innerHTML = `
    ${!aiCfg.apiKey ? `
      <div class="banner warn">
        <div class="banner-text">
          <span>${icon('shield')}</span>
          <div><strong>מפתח Gemini API עדיין לא הוזן</strong> — עדיין אפשר להשתמש בכפתור ״העתק פרומפט מוכן״ לכל צ׳אט, או להגדיר מפתח אישי פעם אחת בהגדרות.</div>
        </div>
        <button class="btn btn-sm btn-primary" id="btn-ai-goto-settings">הגדר מפתח</button>
      </div>
    ` : `
      <div class="space-between" style="margin-bottom:12px;flex-wrap:wrap;">
        <span class="badge badge-success">${icon('sparkle')} AI מחובר · מודל: ${esc(aiCfg.model)}</span>
        <button class="btn btn-xs" id="btn-ai-goto-settings">הגדרות מפתח ומודל</button>
      </div>
    `}

    <div class="tabs-bar">
      <button class="tab-btn ${ui.aiToolTab === 'summarize' ? 'active' : ''}" data-aitab="summarize">${icon('file')} סכם חומר / תמונה</button>
      <button class="tab-btn ${ui.aiToolTab === 'formulas' ? 'active' : ''}" data-aitab="formulas">${icon('sigma')} חלץ נוסחאות לדף</button>
    </div>

    <div class="card form-grid">
      <div class="form-row cols-2">
        <div class="field">
          <label>לאיזה קורס לשמור את התוצאה?</label>
          <select class="select" id="ai-course-select">
            ${courses.map(c => `<option value="${esc(c.id)}" ${c.id === defaultCourseId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>צילום דף מ-Notability / לוח (אופציונלי)</label>
          <input type="file" accept="image/*" class="input" id="ai-image-input" style="padding:7px;" />
          <div id="ai-image-preview" class="small muted">${ui.lastAiImage ? 'תמונה נטענה ומוכנה לניתוח ✓' : 'אפשר להעלות צילום מסך או לצלם דף'}</div>
        </div>
      </div>

      <div class="field">
        <label>בחר סיכום קיים מהאפליקציה (מהדרייב) — בלי להעלות כלום</label>
        <select class="select" id="ai-resource-select">
          ${aiResourceOptionsHtml(defaultCourseId)}
        </select>
        <div class="small muted" id="ai-resource-hint">${getCourseDriveResources(defaultCourseId).length ? 'ה־AI יוריד את הקובץ מהדרייב ויסכם אותו ישירות.' : 'אין עדיין סיכומי דרייב בקורס הזה — אפשר להדביק טקסט או להעלות תמונה למטה.'}</div>
      </div>

      <div class="field">
        <label>${ui.aiToolTab === 'summarize' ? 'הדבק טקסט מסיכום / תמלול הרצאה (או צרף תמונה בלבד)' : 'הדבק טקסט של הרצאה / סיכום עם נוסחאות (או צרף תמונה)'}</label>
        <textarea class="textarea" id="ai-raw-text" style="min-height:130px;" placeholder="הדבק כאן קטע מהשיעור, ממצגת או מהמחברת..."></textarea>
      </div>

      <div class="flex-wrap">
        <button class="btn btn-primary" id="btn-ai-run">${icon('sparkle')} ${ui.aiToolTab === 'summarize' ? 'סכם עכשיו' : 'חלץ נוסחאות'}</button>
        <button class="btn" id="btn-ai-copy-prompt">${icon('copy')} העתק פרומפט מוכן (ללא מפתח)</button>
        ${ui.lastAiImage ? `<button class="btn btn-xs btn-danger" id="btn-ai-clear-img">הסר תמונה</button>` : ''}
      </div>
    </div>

    <div id="ai-result-zone" style="margin-top:16px;"></div>
  `;

  container.querySelector('#btn-ai-goto-settings')?.addEventListener('click', () => navigate('settings'));
  container.querySelectorAll('[data-aitab]').forEach(btn => {
    btn.onclick = () => { ui.aiToolTab = btn.getAttribute('data-aitab'); renderAiPage(container); };
  });

  container.querySelector('#ai-image-input').onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      ui.lastAiImage = await compressImageFile(file, 1280, 0.78);
      toast('התמונה נטענה ומוכנה לניתוח', 'success');
      renderAiPage(container);
    } catch (_) {
      toast('לא ניתן היה לקרוא את התמונה', 'error');
    }
  };
  container.querySelector('#btn-ai-clear-img')?.addEventListener('click', () => {
    ui.lastAiImage = null;
    renderAiPage(container);
  });

  const getCourseObj = () => getCourse(container.querySelector('#ai-course-select').value);
  const getSourceResource = () => {
    const id = container.querySelector('#ai-resource-select')?.value || '';
    return id ? store.state.resources.find(r => r.id === id) || null : null;
  };

  container.querySelector('#ai-course-select').onchange = (e) => {
    ui.aiSourceResourceId = '';
    const sel = container.querySelector('#ai-resource-select');
    sel.innerHTML = aiResourceOptionsHtml(e.target.value);
    const hint = container.querySelector('#ai-resource-hint');
    if (hint) hint.textContent = getCourseDriveResources(e.target.value).length
      ? 'ה־AI יוריד את הקובץ מהדרייב ויסכם אותו ישירות.'
      : 'אין עדיין סיכומי דרייב בקורס הזה — אפשר להדביק טקסט או להעלות תמונה למטה.';
  };
  container.querySelector('#ai-resource-select').onchange = (e) => {
    ui.aiSourceResourceId = e.target.value;
  };

  container.querySelector('#btn-ai-copy-prompt').onclick = () => {
    const c = getCourseObj();
    const raw = container.querySelector('#ai-raw-text').value.trim();
    const src = getSourceResource();
    const rawWithSrc = raw || (src ? `(מצורף קובץ הסיכום ״${src.title}״ מהדרייב: ${src.url})` : '');
    const p = ui.aiToolTab === 'summarize'
      ? buildSummarizePrompt({ courseName: c?.name, rawText: rawWithSrc })
      : buildExtractFormulasPrompt({ courseName: c?.name, rawText: rawWithSrc });
    copyText(p, 'הפרומפט הועתק — הדבק בכל צ׳אט AI!');
  };

  container.querySelector('#btn-ai-run').onclick = async () => {
    const c = getCourseObj();
    const raw = container.querySelector('#ai-raw-text').value.trim();
    const src = getSourceResource();
    if (!raw && !ui.lastAiImage && !src) {
      toast('בחר סיכום קיים מהאפליקציה, הדבק טקסט או העלה תמונה תחילה', 'warning');
      return;
    }
    const btn = container.querySelector('#btn-ai-run');
    let retryTimer = null;
    const onRetry = ({ attempt, maxRetries, waitMs, status }) => {
      let remain = Math.round(waitMs / 1000);
      const paint = () => {
        btn.innerHTML = `${icon('sparkle')} Gemini עמוס (${status}) — מנסה שוב בעוד ${remain} שניות (${attempt}/${maxRetries})...`;
      };
      paint();
      clearInterval(retryTimer);
      retryTimer = setInterval(() => {
        remain -= 1;
        if (remain <= 0) {
          clearInterval(retryTimer);
          btn.innerHTML = `${icon('sparkle')} מנתח...`;
        } else paint();
      }, 1000);
    };
    btn.disabled = true;
    btn.innerHTML = `${icon('sparkle')} ${src ? 'מוריד את הסיכום מהדרייב...' : 'מנתח...'}`;

    try {
      const fileParts = src ? [await fetchDriveFilePart(parseDriveFileId(src.url), { onProgress: (p) => {
        if (p.phase === 'large') btn.innerHTML = `${icon('sparkle')} קובץ גדול (${(p.total / 1048576).toFixed(1)}MB) — מוריד מהדרייב, יכול לקחת זמן...`;
        else if (p.phase === 'download' && p.total) btn.innerHTML = `${icon('sparkle')} מוריד מהדרייב... ${Math.round(p.received / p.total * 100)}%`;
        else if (p.phase === 'download') btn.innerHTML = `${icon('sparkle')} מוריד מהדרייב...`;
        else if (p.phase === 'encode') btn.innerHTML = `${icon('sparkle')} מכין את הקובץ ל-AI...`;
        else if (p.phase === 'direct') btn.innerHTML = `${icon('sparkle')} שולח ל-Gemini ישירות מהדרייב...`;
      } })] : [];
      if (src && fileParts[0]?.via !== 'file_uri') btn.innerHTML = `${icon('sparkle')} מנתח...`;
      const rawWithSrc = raw || (src ? `(מצורף קובץ הסיכום ״${src.title}״ — סכם אותו)` : '');
      if (ui.aiToolTab === 'summarize') {
        const out = await callGemini({
          prompt: buildSummarizePrompt({ courseName: c?.name, rawText: rawWithSrc }),
          imageDataUrl: ui.lastAiImage,
          fileParts,
          onRetry
        });
        ui.aiSummaryResult = out;
        ui.aiSummarySourceTitle = src ? src.title : '';
        renderAiResults(container.querySelector('#ai-result-zone'), c);
      } else {
        const out = await callGemini({
          prompt: buildExtractFormulasPrompt({ courseName: c?.name, rawText: rawWithSrc }),
          imageDataUrl: ui.lastAiImage,
          fileParts,
          jsonMode: true,
          onRetry
        });
        ui.aiExtractedFormulas = parseFormulaJson(out);
        renderAiResults(container.querySelector('#ai-result-zone'), c);
      }
    } catch (err) {
      if (err.message === 'NO_KEY') {
        toast('הזן מפתח Gemini API בהגדרות או השתמש ב״העתק פרומפט מוכן״', 'warning');
      } else {
        toast(err.message || 'שגיאה בקריאה ל-AI', 'error');
      }
    } finally {
      clearInterval(retryTimer);
      btn.disabled = false;
      btn.innerHTML = `${icon('sparkle')} ${ui.aiToolTab === 'summarize' ? 'סכם עכשיו' : 'חלץ נוסחאות'}`;
    }
  };

  renderAiResults(container.querySelector('#ai-result-zone'), getCourseObj());
}

function renderAiResults(zone, course) {
  if (!zone) return;
  if (ui.aiToolTab === 'summarize' && ui.aiSummaryResult) {
    zone.innerHTML = `
      <div class="card form-grid">
        <div class="space-between">
          <h3 style="margin:0;">סיכום מוכן</h3>
          <div class="flex-wrap">
            <button class="btn btn-xs" id="btn-copy-sum">${icon('copy')} העתק</button>
            <button class="btn btn-xs btn-primary" id="btn-save-sum">${icon('plus')} שמור בקורס ${esc(course?.name || '')}</button>
          </div>
        </div>
        <div class="ai-output ai-md" dir="rtl">${renderAiMarkdown(ui.aiSummaryResult)}</div>
      </div>
    `;
    zone.querySelector('#btn-copy-sum').onclick = () => copyText(ui.aiSummaryResult);
    zone.querySelector('#btn-save-sum').onclick = async () => {
      if (!course) return;
      await store.upsert('resources', {
        courseId: course.id,
        type: 'ai',
        title: buildAiSummaryTitle(ui.aiSummarySourceTitle),
        url: '',
        content: ui.aiSummaryResult,
        targetCourseId: ''
      });
      toast('הסיכום נשמר בלשונית סיכומים של הקורס!', 'success');
      ui.aiSummaryResult = '';
      ui.aiSummarySourceTitle = '';
      navigate('course', { courseId: course.id, courseTab: 'resources' });
    };
  } else if (ui.aiToolTab === 'formulas' && ui.aiExtractedFormulas.length) {
    zone.innerHTML = `
      <div class="card form-grid">
        <div class="space-between" style="flex-wrap:wrap;">
          <h3 style="margin:0;">נמצאו ${ui.aiExtractedFormulas.length} נוסחאות</h3>
          <button class="btn btn-sm btn-primary" id="btn-save-selected-frm">${icon('plus')} שמור נבחרים לדף הנוסחאות</button>
        </div>
        <div class="grid-2">
          ${ui.aiExtractedFormulas.map((f, i) => `
            <div class="formula-card">
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:700;">
                <input type="checkbox" class="ai-frm-check" data-idx="${i}" checked />
                <span>${esc(f.title)}</span>
                <span class="badge badge-neutral" style="margin-right:auto;">${esc(f.category)}</span>
              </label>
              <div class="formula-math">${renderLatex(f.latex, true)}</div>
              <div class="formula-vars">${esc(f.variables)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
    zone.querySelector('#btn-save-selected-frm').onclick = async () => {
      if (!course) return;
      const chosen = [];
      zone.querySelectorAll('.ai-frm-check:checked').forEach(chk => {
        const idx = parseInt(chk.getAttribute('data-idx'), 10);
        const f = ui.aiExtractedFormulas[idx];
        if (f) chosen.push({ ...f, courseId: course.id });
      });
      if (!chosen.length) {
        toast('בחר לפחות נוסחה אחת', 'warning');
        return;
      }
      await store.upsertMany('formulas', chosen);
      toast(`${chosen.length} נוסחאות נוספו לדף הנוסחאות!`, 'success');
      ui.aiExtractedFormulas = [];
      navigate('course', { courseId: course.id, courseTab: 'formulas' });
    };
  } else {
    zone.innerHTML = '';
  }
}

// =====================================================
// VIEW 6: Settings, Firebase Cloud Sync & AI Keys
// =====================================================
function renderSettingsPage(container) {
  const shareMode = isShareMode();
  const customFbCfg = getCustomFirebaseConfig();
  const fbCfg = getSavedFirebaseConfig();
  const aiCfg = getAiConfig();
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';
  const rulesText = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}`;

  container.innerHTML = `
    <div class="form-grid" style="gap:16px;">
      <!-- Firebase Cloud Sync -->
      <div class="card form-grid">
        <div class="space-between" style="flex-wrap:wrap;">
          <h3 class="section-title">${icon('cloud')} סנכרון ענן Firebase (אייפון ↔ אייפד ↔ מחשב)</h3>
          <span class="badge ${store.syncStatus === 'online' ? 'badge-success' : store.syncStatus === 'error' ? 'badge-danger' : 'badge-neutral'}">${esc(store.syncMessage)}</span>
        </div>
        ${shareMode ? `<div class="banner" style="margin:0;"><div class="banner-text"><span>${icon('shield')}</span><div><strong>מצב שיתוף</strong> — הענן של בעל האפליקציה לא מחובר. הנתונים נשמרים רק במכשיר הזה, אלא אם תחברו פרויקט Firebase משלכם כאן למטה.</div></div></div>` : ''}

        ${store.user ? `
          <div class="banner" style="margin-bottom:0;">
            <div class="banner-text">
              <span>${icon('check')}</span>
              <div>מחובר בתור <strong>${esc(store.user.email || store.user.displayName || 'משתמש מחובר')}</strong> — הנתונים מסונכרנים בזמן אמת ונשמרים גם אופליין.</div>
            </div>
            <button class="btn btn-sm btn-danger" id="btn-fb-signout">התנתק</button>
          </div>
          <div class="flex-wrap">
            <button class="btn btn-sm" id="btn-fb-force-push">דחוף נתונים מקומיים לענן</button>
          </div>
        ` : fbCfg ? `
          <div class="muted small">${shareMode || customFbCfg ? 'פרויקט Firebase האישי שלך מחובר' : 'פרויקט Firebase מחובר'}: <strong>${esc(fbCfg.projectId)}</strong>. התחבר כדי לסנכרן בין כל המכשירים שלך.</div>
          <div class="banner warn" style="margin:4px 0;">
            <div class="banner-text">
              <span>${icon('shield')}</span>
              <div><strong>טיפ לאייפון ואייפד:</strong> באפליקציה שמותקנת על מסך הבית, התחברות עם <strong>אימייל וסיסמה</strong> עובדת הכי חלק ויציב.</div>
            </div>
          </div>
          <div class="form-row cols-2">
            <div class="field">
              <label>אימייל</label>
              <input class="input ltr-input" type="email" id="fb-email" placeholder="you@example.com" />
            </div>
            <div class="field">
              <label>סיסמה</label>
              <input class="input ltr-input" type="password" id="fb-pass" placeholder="לפחות 6 תווים" />
            </div>
          </div>
          <div class="flex-wrap">
            <button class="btn btn-primary" id="btn-fb-signin">התחבר</button>
            <button class="btn" id="btn-fb-signup">צור חשבון חדש</button>
            <button class="btn btn-xs" id="btn-fb-reset-pw">איפוס סיסמה</button>
            <button class="btn btn-accent" id="btn-fb-google">התחבר עם Google</button>
          </div>
          <div class="divider"></div>
          <button class="btn btn-xs btn-danger" id="btn-fb-clear-cfg">החלף / נקה הגדרות Firebase במכשיר</button>
        ` : `
          <div class="muted small">${shareMode
            ? 'כרגע האפליקציה פועלת במצב מקומי על המכשיר הזה בלבד — בלי הענן של בעל האפליקציה. רוצים סנכרון בין המכשירים שלכם? פתחו פרויקט Firebase חינמי משלכם ב-<a href="https://console.firebase.google.com" target="_blank" rel="noopener noreferrer">console.firebase.google.com</a>, הפעילו Authentication (אימייל/סיסמה) ו-Firestore, והדביקו כאן את קטע ה-<code>firebaseConfig</code> שלכם. הוא יישמר רק במכשיר הזה.'
            : 'כרגע האפליקציה פועלת במצב מקומי על המכשיר הזה. כדי לסנכרן בין אייפון, אייפד ומחשב — הדביקו כאן את קטע ה-<code>firebaseConfig</code> מפרויקט Firebase שלכם:'}</div>
          <div class="field">
            <label>הדבק אובייקט firebaseConfig (JSON או קוד JS מהאתר של Firebase)</label>
            <textarea class="textarea ltr-input" id="fb-cfg-input" placeholder='const firebaseConfig = { apiKey: "...", authDomain: "...", projectId: "...", appId: "..." };'></textarea>
          </div>
          <div class="flex-wrap">
            <button class="btn btn-primary" id="btn-fb-save-cfg">${icon('cloud')} שמור וחבר Firebase</button>
          </div>
        `}

        <details style="margin-top:4px;">
          <summary style="cursor:pointer;font-size:0.84rem;font-weight:600;color:var(--accent);">חוקי אבטחה מומלצים ל-Firestore (העתק והדבק בלשונית Rules)</summary>
          <div style="margin-top:8px;">
            <pre class="code-block">${esc(rulesText)}</pre>
            <button class="btn btn-xs" style="margin-top:6px;" id="btn-copy-rules">${icon('copy')} העתק חוקי אבטחה</button>
          </div>
        </details>
      </div>

      <!-- AI BYOK Settings -->
      <div class="card form-grid">
        <h3 class="section-title">${icon('sparkle')} מפתח AI אישי (Google Gemini — BYOK)</h3>
        <div class="muted small">המפתח נשמר <strong>אך ורק בזיכרון המקומי של המכשיר הזה</strong> — הוא לא נכנס לקוד ב-GitHub ולא נשלח ל-Firebase. <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer">להנפקת מפתח ב-Google AI Studio</a>.</div>
        <div class="form-row cols-2">
          <div class="field">
            <label>Gemini API Key</label>
            <input class="input ltr-input" type="password" id="ai-key-input" value="${esc(aiCfg.apiKey)}" placeholder="AIza..." />
          </div>
          <div class="field">
            <label>מודל (Model ID)</label>
            <input class="input ltr-input" id="ai-model-input" value="${esc(aiCfg.model)}" placeholder="gemini-2.5-flash" />
          </div>
        </div>
        <div id="ai-models-picker"></div>
        <div class="flex-wrap">
          <button class="btn btn-primary btn-sm" id="btn-ai-save">שמור הגדרות AI</button>
          <button class="btn btn-sm btn-accent" id="btn-ai-test">בדוק מפתח וטען מודלים זמינים</button>
        </div>
      </div>

      <!-- Years / Semesters / Appearance / Backup -->
      <div class="grid-2">
        <div class="card form-grid">
          <h3 class="section-title">${icon('archive')} ניהול שנים וסמסטרים</h3>
          <div class="muted small">סמסטר פעיל: <strong>${esc(getSemesterFullLabel(getActiveSemester()))}</strong></div>
          <div class="flex-wrap">
            <button class="btn btn-sm btn-primary" id="btn-set-semesters">פתח ניהול שנים וסמסטרים</button>
            <button class="btn btn-sm" id="btn-set-theme">${isLight ? icon('moon') : icon('sun')} עבור למצב ${isLight ? 'כהה' : 'בהיר'}</button>
          </div>
        </div>

        <div class="card form-grid">
          <h3 class="section-title">${icon('download')} גיבוי ושחזור ידני (JSON)</h3>
          <label class="small muted" style="display:flex;align-items:center;gap:6px;cursor:pointer;">
            <input type="checkbox" id="chk-include-media" /> כלול גם תמונות צילום (קובץ גדול יותר)
          </label>
          <div class="flex-wrap">
            <button class="btn btn-sm btn-primary" id="btn-export-json">${icon('download')} ייצוא גיבוי</button>
            <label class="btn btn-sm" style="cursor:pointer;">
              ${icon('upload')} ייבוא גיבוי
              <input type="file" accept=".json,application/json" id="inp-import-json" hidden />
            </label>
            <button class="btn btn-sm btn-danger" id="btn-wipe-clean">איפוס לנתונים נקיים</button>
          </div>
        </div>
      </div>

      <!-- Home Screen Tip -->
      <div class="card">
        <h3 class="section-title">${icon('pin')} הוספה למסך הבית (אייפון / אייפד)</h3>
        <ol class="muted small" style="margin:8px 0 0 0;padding-right:18px;line-height:1.8;">
          <li>פתח את כתובת ה-GitHub Pages שלך ב-<strong>Safari</strong>.</li>
          <li>לחץ על כפתור השיתוף (ריבוע עם חץ למעלה).</li>
          <li>בחר <strong>"הוסף למסך הבית" (Add to Home Screen)</strong> ואשר.</li>
          <li>ייפתח כאפליקציה עצמאית על מסך מלא עם אייקון StudyTrack ותמיכה באופליין!</li>
        </ol>
      </div>
    </div>
  `;

  // Wire listeners
  container.querySelector('#btn-copy-rules')?.addEventListener('click', () => copyText(rulesText, 'חוקי האבטחה הועתקו'));
  container.querySelector('#btn-set-semesters').onclick = openSemesterManagerModal;
  container.querySelector('#btn-set-theme').onclick = () => { toggleTheme(); renderSettingsPage(container); };

  // Firebase setup
  container.querySelector('#btn-fb-save-cfg')?.addEventListener('click', async () => {
    const raw = container.querySelector('#fb-cfg-input').value;
    const parsed = parseFirebaseConfig(raw);
    if (!parsed) {
      toast('לא הצלחתי לזהות firebaseConfig תקין — בדוק שהעתקת את כל האובייקט כולל apiKey ו-projectId', 'error');
      return;
    }
    saveFirebaseConfigLocal(parsed);
    toast('הגדרות Firebase נשמרו — מתחבר...', 'success');
    await store.initFirebase(parsed);
    renderSettingsPage(container);
  });

  container.querySelector('#btn-fb-clear-cfg')?.addEventListener('click', async () => {
    if (await confirmDialog('ניתוק פרויקט Firebase', 'להסיר את הגדרות ה-Firebase מהמכשיר הזה? הנתונים בענן לא יימחקו.', 'הסר', true)) {
      await store.signOutCloud();
      saveFirebaseConfigLocal(null);
      store.setStatus('offline', 'מצב מקומי');
      renderSettingsPage(container);
    }
  });

  container.querySelector('#btn-fb-signin')?.addEventListener('click', async () => {
    const email = container.querySelector('#fb-email').value.trim();
    const pass = container.querySelector('#fb-pass').value;
    try {
      await store.signInEmail(email, pass);
      toast('התחברת בהצלחה לענן!', 'success');
    } catch (e) { toast(e.message || 'שגיאת התחברות', 'error'); }
  });

  container.querySelector('#btn-fb-signup')?.addEventListener('click', async () => {
    const email = container.querySelector('#fb-email').value.trim();
    const pass = container.querySelector('#fb-pass').value;
    try {
      await store.signUpEmail(email, pass);
      toast('החשבון נוצר והסנכרון פעיל!', 'success');
    } catch (e) { toast(e.message || 'שגיאת יצירת חשבון', 'error'); }
  });

  container.querySelector('#btn-fb-reset-pw')?.addEventListener('click', async () => {
    const email = container.querySelector('#fb-email').value.trim();
    if (!email) { toast('הזן כתובת אימייל תחילה', 'warning'); return; }
    try {
      await store.resetPassword(email);
      toast('נשלח מייל לאיפוס סיסמה', 'success');
    } catch (e) { toast(e.message || 'שגיאה בשליחה', 'error'); }
  });

  container.querySelector('#btn-fb-google')?.addEventListener('click', async () => {
    try {
      await store.signInGoogle();
      toast('התחברת עם Google!', 'success');
    } catch (e) { toast(e.message || 'שגיאת Google Sign-In (באייפון מומלץ אימייל וסיסמה)', 'error'); }
  });

  container.querySelector('#btn-fb-signout')?.addEventListener('click', async () => {
    await store.signOutCloud();
    toast('התנתקת מהענן', 'info');
    renderSettingsPage(container);
  });

  container.querySelector('#btn-fb-force-push')?.addEventListener('click', async () => {
    try {
      await store.pushFullStateToCloud(store.state);
      toast('כל הנתונים המקומיים הועלו לענן!', 'success');
    } catch (e) { toast('שגיאה בהעלאה: ' + e.message, 'error'); }
  });

  // AI settings
  container.querySelector('#btn-ai-save').onclick = () => {
    saveAiConfig({
      apiKey: container.querySelector('#ai-key-input').value,
      model: container.querySelector('#ai-model-input').value
    });
    toast('הגדרות ה-AI נשמרו מקומית במכשיר', 'success');
  };

  container.querySelector('#btn-ai-test').onclick = async () => {
    const key = container.querySelector('#ai-key-input').value.trim();
    if (!key) { toast('הזן מפתח תחילה', 'warning'); return; }
    const picker = container.querySelector('#ai-models-picker');
    picker.innerHTML = `<div class="muted small">טוען מודלים זמינים מהחשבון שלך...</div>`;
    try {
      const models = await fetchAvailableModels(key);
      if (!models.length) {
        picker.innerHTML = `<div class="muted small">המפתח תקין אבל לא נמצאו מודלי טקסט.</div>`;
        return;
      }
      saveAiConfig({ apiKey: key, model: models[0].name });
      container.querySelector('#ai-model-input').value = models[0].name;
      picker.innerHTML = `
        <div class="field">
          <label>מודלים זמינים (נבחר אוטומטית המומלץ):</label>
          <select class="select ltr-input" id="ai-model-select-live">
            ${models.map(m => `<option value="${esc(m.name)}">${esc(m.name)} — ${esc(m.displayName)}</option>`).join('')}
          </select>
        </div>
      `;
      picker.querySelector('#ai-model-select-live').onchange = (e) => {
        container.querySelector('#ai-model-input').value = e.target.value;
        saveAiConfig({ model: e.target.value });
      };
      toast('המפתח תקין! המודלים נטענו ונבחרו', 'success');
    } catch (e) {
      picker.innerHTML = `<div class="small" style="color:var(--danger);">שגיאה: ${esc(e.message)}</div>`;
    }
  };

  // Backup Export / Import
  container.querySelector('#btn-export-json').onclick = async () => {
    const includeMedia = container.querySelector('#chk-include-media').checked;
    const json = await store.exportBackupJSON(includeMedia);
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `studytrack-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast('קובץ הגיבוי ירד למכשיר', 'success');
  };

  container.querySelector('#inp-import-json').onchange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const txt = await f.text();
      if (await confirmDialog('ייבוא גיבוי', 'ייבוא הגיבוי יחליף את הנתונים הנוכחיים במכשיר (ובענן אם מחובר). להמשיך?', 'ייבא והחלף', true)) {
        await store.importBackupJSON(txt);
        toast('הגיבוי שוחזר בהצלחה!', 'success');
        navigate('home');
      }
    } catch (err) {
      toast(err.message || 'קובץ גיבוי לא תקין', 'error');
    }
  };

  container.querySelector('#btn-wipe-clean').onclick = async () => {
    if (await confirmDialog('איפוס האפליקציה', 'למחוק את כל הקורסים והמטלות ולהתחיל מדף חלק?', 'מחק הכל והתחל נקי', true)) {
      await store.clearDemoData();
      toast('האפליקציה אופסה בהצלחה', 'info');
      navigate('home');
    }
  };
}

// =====================================================
// AI Actions Helpers
// =====================================================
async function handleAiBriefing() {
  const sem = getActiveSemester();
  const courses = getActiveCourses();
  const activeIds = new Set(courses.map(c => c.id));
  const openAsgs = store.state.assignments.filter(a => activeIds.has(a.courseId) && a.status !== 'submitted');
  const openLessons = store.state.lessons.filter(l => activeIds.has(l.courseId) && l.status !== 'done');

  const lines = openAsgs.map(a => {
    const c = getCourse(a.courseId);
    const due = getEffectiveDue(a);
    return `- [${STATUS_META[a.status]?.label}] ${c?.name}: ${a.title} | יעד: ${due || 'ללא'} | הערכה: ${a.estMinutes || '?'} דק' ${a.returnPoint ? `| הערה: ${a.returnPoint}` : ''}`;
  });
  const lLines = openLessons.slice(0, 12).map(l => {
    const c = getCourse(l.courseId);
    return `- [שיעור ${LESSON_STATUS_META[l.status]?.label}] ${c?.name}: ${l.title} (דקה ${formatSec(l.timestampSec)})`;
  });

  const prompt = buildBriefingPrompt({
    semesterLabel: getSemesterFullLabel(sem),
    overviewText: `מטלות פתוחות:\n${lines.join('\n') || 'אין'}\n\nשיעורים להשלמה:\n${lLines.join('\n') || 'אין'}`
  });

  if (!getAiConfig().apiKey) {
    copyText(prompt, 'אין מפתח AI — הפרומפט הועתק ללוח!');
    return;
  }

  toast('מכין לך תקציר מצב...', 'info');
  try {
    ui.aiBriefingText = await callGemini({
      prompt,
      onRetry: ({ attempt, maxRetries, waitMs, status }) =>
        toast(`Gemini עמוס (${status}) — מנסה שוב בעוד ${Math.round(waitMs / 1000)} שניות (${attempt}/${maxRetries})`, 'info')
    });
    render();
  } catch (e) {
    toast(e.message || 'שגיאה ב-AI', 'error');
  }
}

function shareAssignmentWhatsApp(a, course) {
  const openSubs = (a.subQuestions || []).filter(q => !q.done).map(q => q.label).join(', ');
  const lines = [
    `היי! לגבי *${course.name} — ${a.title}*${openSubs ? ` (סעיפים שנשארו: ${openSubs})` : ''}:`,
    a.returnPoint ? `איפה נתקעתי: ${a.returnPoint}` : 'יש לך רגע לעבור איתי על זה?',
    'תודה! 🙏'
  ];
  window.open(`https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
}

function openAssignmentHintModal(a, course) {
  const formulas = store.state.formulas.filter(f => f.courseId === course.id);
  openModal(`רמז AI — ${a.title}`, `
    <div class="form-grid">
      <div class="field">
        <label>סוג עזרה</label>
        <select class="select" id="hint-mode">
          <option value="hint">רמז לצעד הבא (בלי לפתור עד הסוף)</option>
          <option value="formula">איזו נוסחה מדף הנוסחאות שלי מתאימה?</option>
          <option value="explain">הסבר פשוט למושג</option>
        </select>
      </div>
      <div class="field">
        <label>תיאור השאלה / איפה נתקעתי</label>
        <textarea class="textarea" id="hint-text">${esc(a.returnPoint || '')}</textarea>
      </div>
      ${a.mediaId ? `<div class="muted small">${icon('camera')} התמונה שצירפת למטלה תישלח אוטומטית עם הבקשה.</div>` : ''}
      <div class="flex-wrap">
        <button class="btn btn-primary" id="btn-run-hint">${icon('sparkle')} קבל עזרה</button>
        <button class="btn" id="btn-copy-hint">${icon('copy')} העתק פרומפט מוכן</button>
      </div>
      <div id="hint-output"></div>
    </div>
  `, {
    onMount: (root) => {
      const getPrompt = () => buildHintPrompt({
        courseName: course.name,
        assignmentTitle: a.title,
        questionText: root.querySelector('#hint-text').value.trim(),
        formulasList: formulas,
        mode: root.querySelector('#hint-mode').value
      });
      root.querySelector('#btn-copy-hint').onclick = () => copyText(getPrompt(), 'פרומפט העזרה הועתק!');
      root.querySelector('#btn-run-hint').onclick = async () => {
        const btn = root.querySelector('#btn-run-hint');
        const out = root.querySelector('#hint-output');
        btn.disabled = true;
        out.innerHTML = `<div class="muted small">חושב...</div>`;
        try {
          const mediaUrl = a.mediaId ? await store.getMedia(a.mediaId) : null;
          const reply = await callGemini({
            prompt: getPrompt(),
            imageDataUrl: mediaUrl,
            onRetry: ({ attempt, maxRetries, waitMs, status }) => {
              out.innerHTML = `<div class="muted small">Gemini עמוס (${status}) — מנסה שוב בעוד ${Math.round(waitMs / 1000)} שניות (${attempt}/${maxRetries})...</div>`;
            }
          });
          out.innerHTML = `<div class="ai-output ai-md" dir="rtl">${renderAiMarkdown(reply)}</div>`;
        } catch (err) {
          out.innerHTML = err.message === 'NO_KEY'
            ? `<div class="small" style="color:var(--warning);">לא הוגדר מפתח API — לחץ ״העתק פרומפט מוכן״ או הוסף מפתח בהגדרות.</div>`
            : `<div class="small" style="color:var(--danger);">${esc(err.message)}</div>`;
        } finally {
          btn.disabled = false;
        }
      };
    }
  });
}

// =====================================================
// MODALS: Semesters, Courses, Assignments, Batch, Lessons, Resources, Formulas, Search, Drive PDF
// =====================================================
function openSemesterManagerModal() {
  const years = [...store.state.years].sort((a, b) => (a.order || 0) - (b.order || 0));
  const activeId = store.state.prefs.activeSemesterId;

  openModal('שנים וסמסטרים ("ארון התואר")', `
    <div class="form-grid">
      ${years.map(yr => {
        const sems = store.state.semesters.filter(s => s.yearId === yr.id).sort((a, b) => (a.order || 0) - (b.order || 0));
        return `
          <div class="card" style="padding:12px;">
            <div class="space-between" style="margin-bottom:8px;">
              <strong>${esc(yr.name)}</strong>
              <button class="btn btn-xs" data-add-sem-yr="${esc(yr.id)}">${icon('plus')} סמסטר</button>
            </div>
            <div class="form-grid" style="gap:6px;">
              ${sems.length ? sems.map(s => {
                const cnt = store.state.courses.filter(c => c.semesterId === s.id).length;
                const isAct = s.id === activeId;
                return `
                  <div class="space-between" style="padding:8px 10px;border-radius:10px;background:${isAct ? 'var(--primary-soft)' : 'var(--surface-soft)'};border:1px solid ${isAct ? 'var(--primary)' : 'var(--border)'};">
                    <div style="cursor:pointer;flex:1;" data-pick-sem="${esc(s.id)}">
                      <strong>${esc(s.name)}</strong>
                      <span class="muted small"> · ${cnt} קורסים ${s.isArchived ? '· ארכיון' : ''}</span>
                    </div>
                    <div class="flex-wrap" style="gap:4px;">
                      ${isAct ? `<span class="badge badge-success">פעיל</span>` : `<button class="btn btn-xs btn-primary" data-pick-sem="${esc(s.id)}">פתח</button>`}
                      <button class="btn btn-xs" data-toggle-arch="${esc(s.id)}" title="ארכיון">${icon('archive')}</button>
                    </div>
                  </div>
                `;
              }).join('') : `<div class="muted small">אין סמסטרים בשנה זו</div>`}
            </div>
          </div>
        `;
      }).join('')}

      <div class="divider"></div>
      <div class="form-row cols-2">
        <input class="input" id="new-year-name" placeholder="הוסף שנה (למשל: שנה ג׳)" />
        <button class="btn btn-primary" id="btn-create-year">${icon('plus')} צור שנה חדשה</button>
      </div>
    </div>
  `, {
    onMount: (root) => {
      root.querySelectorAll('[data-pick-sem]').forEach(el => {
        el.onclick = async () => {
          await store.updatePrefs({ activeSemesterId: el.getAttribute('data-pick-sem') });
          closeModal();
          render();
          toast('הסמסטר הוחלף', 'success');
        };
      });
      root.querySelectorAll('[data-toggle-arch]').forEach(el => {
        el.onclick = async () => {
          const s = store.state.semesters.find(x => x.id === el.getAttribute('data-toggle-arch'));
          if (s) {
            await store.upsert('semesters', { ...s, isArchived: !s.isArchived });
            openSemesterManagerModal();
          }
        };
      });
      root.querySelectorAll('[data-add-sem-yr]').forEach(btn => {
        btn.onclick = async () => {
          const yrId = btn.getAttribute('data-add-sem-yr');
          const name = prompt('שם הסמסטר החדש (למשל: סמסטר קיץ / סמסטר א׳):');
          if (!name || !name.trim()) return;
          const s = await store.upsert('semesters', {
            yearId: yrId,
            name: name.trim(),
            order: store.state.semesters.filter(x => x.yearId === yrId).length + 1,
            isArchived: false
          });
          await store.updatePrefs({ activeSemesterId: s.id });
          openSemesterManagerModal();
          render();
        };
      });
      root.querySelector('#btn-create-year').onclick = async () => {
        const name = root.querySelector('#new-year-name').value.trim();
        if (!name) return;
        const yr = await store.upsert('years', { name, order: store.state.years.length + 1 });
        const sem = await store.upsert('semesters', { yearId: yr.id, name: "סמסטר א'", order: 1, isArchived: false });
        await store.updatePrefs({ activeSemesterId: sem.id });
        openSemesterManagerModal();
        render();
      };
    }
  });
}

function openCourseModal(existing = null) {
  const sem = getActiveSemester();
  if (!sem && !existing) {
    toast('צור סמסטר תחילה', 'warning');
    return;
  }
  let chosenColor = existing?.color || COURSE_COLORS[store.state.courses.length % COURSE_COLORS.length];
  const otherCourses = store.state.courses.filter(c => c.id !== existing?.id);

  openModal(existing ? 'עריכת קורס' : 'קורס חדש', `
    <form class="form-grid" id="course-form">
      <div class="field">
        <label>שם הקורס *</label>
        <input class="input" name="name" required value="${esc(existing?.name || '')}" placeholder="למשל: פיזיקה 2 (חשמל ומגנטיות)" />
      </div>
      <div class="form-row cols-3">
        <div class="field">
          <label>מספר קורס</label>
          <input class="input ltr-input" name="code" value="${esc(existing?.code || '')}" placeholder="114075" />
        </div>
        <div class="field">
          <label>מרצה / מתרגל</label>
          <input class="input" name="lecturer" value="${esc(existing?.lecturer || '')}" placeholder="ד״ר כהן" />
        </div>
        <div class="field">
          <label>נק״ז</label>
          <input class="input" type="number" step="0.5" name="credits" value="${esc(existing?.credits || '')}" placeholder="4" />
        </div>
      </div>
      <div class="field">
        <label>צבע זיהוי</label>
        <div class="color-swatches">
          ${COURSE_COLORS.map(col => `<button type="button" class="color-swatch ${col === chosenColor ? 'selected' : ''}" style="background:${col};" data-col="${col}"></button>`).join('')}
        </div>
      </div>
      <div class="form-row cols-2">
        <div class="field">
          <label>תאריך מבחן מועד א׳</label>
          <input class="input" type="date" name="examDate" value="${esc(existing?.examDate || '')}" />
        </div>
        <div class="field">
          <label>תאריך מבחן מועד ב׳</label>
          <input class="input" type="date" name="examDateB" value="${esc(existing?.examDateB || '')}" />
        </div>
      </div>
      <div class="field">
        <label>קישור PDF לדף נוסחאות נעוץ (אופציונלי — Drive / Notability Auto-Backup)</label>
        <input class="input ltr-input" name="pinnedFormulaUrl" value="${esc(existing?.pinnedFormulaUrl || '')}" placeholder="https://drive.google.com/file/d/..." />
      </div>
      <div class="field">
        <label>קורס קדם מקושר (מכל סמסטר/שנה — קפיצה מהירה לסיכומים ונוסחאות)</label>
        <select class="select" name="prereqCourseId">
          <option value="">ללא קורס קדם</option>
          ${otherCourses.map(oc => {
            const s = store.state.semesters.find(x => x.id === oc.semesterId);
            return `<option value="${esc(oc.id)}" ${existing?.prereqCourseId === oc.id ? 'selected' : ''}>${esc(oc.name)} (${esc(getSemesterFullLabel(s))})</option>`;
          }).join('')}
        </select>
      </div>
      <div class="form-actions">
        <button type="button" class="btn" id="btn-cancel-m">ביטול</button>
        <button type="submit" class="btn btn-primary">${existing ? 'שמור שינויים' : 'צור קורס'}</button>
      </div>
    </form>
  `, {
    onMount: (root) => {
      root.querySelectorAll('[data-col]').forEach(sw => {
        sw.onclick = () => {
          chosenColor = sw.getAttribute('data-col');
          root.querySelectorAll('[data-col]').forEach(x => x.classList.toggle('selected', x === sw));
        };
      });
      root.querySelector('#btn-cancel-m').onclick = closeModal;
      root.querySelector('#course-form').onsubmit = async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const saved = await store.upsert('courses', {
          ...(existing || {}),
          semesterId: existing?.semesterId || sem.id,
          name: fd.get('name').trim(),
          code: fd.get('code').trim(),
          lecturer: fd.get('lecturer').trim(),
          credits: fd.get('credits') ? Number(fd.get('credits')) : '',
          color: chosenColor,
          pinnedFormulaUrl: fd.get('pinnedFormulaUrl').trim(),
          examDate: fd.get('examDate') || '',
          examDateB: fd.get('examDateB') || '',
          prereqCourseId: fd.get('prereqCourseId')
        });
        closeModal();
        toast(existing ? 'הקורס עודכן' : 'הקורס נוצר!', 'success');
        if (!existing) navigate('course', { courseId: saved.id, courseTab: 'assignments' });
        else render();
      };
    }
  });
}

function openAssignmentModal(course, existing = null) {
  const lessons = store.state.lessons.filter(l => l.courseId === course.id);
  let pendingMediaDataUrl = null;
  let removeMedia = false;

  openModal(existing ? 'עריכת מטלה' : `מטלה חדשה — ${course.name}`, `
    <form class="form-grid" id="asg-form">
      <div class="form-row cols-3">
        <div class="field" style="grid-column:span 2;">
          <label>כותרת המטלה *</label>
          <input class="input" name="title" required value="${esc(existing?.title || '')}" placeholder="למשל: מטלה 4 — פוטנציאל חשמלי" />
        </div>
        <div class="field">
          <label>סוג</label>
          <select class="select" name="type">
            ${Object.entries(ASG_TYPES).map(([k, v]) => `<option value="${k}" ${(existing?.type || 'assignment') === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="form-row cols-3">
        <div class="field">
          <label>סטטוס</label>
          <select class="select" name="status">
            ${Object.entries(STATUS_META).map(([k, v]) => `<option value="${k}" ${(existing?.status || 'not_started') === k ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>זמן משוער (דק')</label>
          <input class="input" type="number" name="estMinutes" min="5" step="5" value="${esc(existing?.estMinutes ?? 45)}" />
        </div>
        <div class="field">
          <label>מספר סידורי</label>
          <input class="input" type="number" name="number" value="${esc(existing?.number ?? (store.state.assignments.filter(a => a.courseId === course.id).length + 1))}" />
        </div>
      </div>

      <div class="form-row cols-2">
        <div class="field">
          <label>תאריך הגשה מקורי</label>
          <input class="input ltr-input" type="date" name="dueDate" value="${esc(existing?.dueDate || '')}" />
        </div>
        <div class="field">
          <label>תאריך אחרי דחיית מילואים</label>
          <input class="input ltr-input" type="date" name="deferredDate" value="${esc(existing?.deferredDate || '')}" />
        </div>
      </div>

      <div class="form-row cols-2">
        <div class="field">
          <label>סטטוס דחייה / הקלת מילואים</label>
          <select class="select" name="deferralStatus">
            ${Object.entries(DEFERRAL_META).map(([k, v]) => `<option value="${k}" ${(existing?.deferralStatus || 'none') === k ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>הערת אישור דחייה</label>
          <input class="input" name="deferralNote" value="${esc(existing?.deferralNote || '')}" placeholder="למשל: אישור מתרגל במייל" />
        </div>
      </div>

      <div class="field">
        <label>${icon('pin')} נקודת חזרה (איפה בדיוק עצרת?)</label>
        <textarea class="textarea" name="returnPoint" style="min-height:66px;" placeholder="למשל: סיימתי שאלות 1–2, נתקעתי בסימן המינוס בשאלה 3ב׳">${esc(existing?.returnPoint || '')}</textarea>
      </div>

      <div class="form-row cols-2">
        <div class="field">
          <label>רשימת שאלות/סעיפים (מופרד בפסיק)</label>
          <input class="input" name="subQuestions" value="${esc((existing?.subQuestions || []).map(q => q.label).join(', '))}" placeholder="1, 2, 3א, 3ב, 4" />
        </div>
        <div class="field">
          <label>שיעור מקדם תלוי (אופציונלי)</label>
          <select class="select" name="linkedLessonId">
            <option value="">ללא תלות</option>
            ${lessons.map(l => `<option value="${esc(l.id)}" ${existing?.linkedLessonId === l.id ? 'selected' : ''}>${esc(l.title)}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="field">
        <label>קישור לפתרון (Drive / Notability — אופציונלי)</label>
        <input class="input ltr-input" name="url" value="${esc(existing?.url || '')}" placeholder="https://drive.google.com/file/d/..." />
      </div>

      <div class="field">
        <label>${icon('camera')} צילום "איפה נתקעתי" (דף / לוח / מסך)</label>
        <input class="input" type="file" accept="image/*" id="asg-photo-input" style="padding:7px;" />
        <div id="asg-photo-status" class="small muted">
          ${existing?.mediaId ? 'קיימת תמונה שמורה. <button type="button" class="btn btn-xs btn-danger" id="btn-rm-photo">הסר תמונה</button>' : 'דחיסה אוטומטית לחיסכון במקום ובסנכרון.'}
        </div>
      </div>

      <div class="form-actions">
        <button type="button" class="btn" id="btn-cancel-m">ביטול</button>
        <button type="submit" class="btn btn-primary">${existing ? 'שמור מטלה' : 'הוסף מטלה'}</button>
      </div>
    </form>
  `, {
    onMount: (root) => {
      root.querySelector('#btn-cancel-m').onclick = closeModal;
      root.querySelector('#btn-rm-photo')?.addEventListener('click', () => {
        removeMedia = true;
        pendingMediaDataUrl = null;
        root.querySelector('#asg-photo-status').textContent = 'התמונה תוסר בשמירה.';
      });
      root.querySelector('#asg-photo-input').onchange = async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        try {
          pendingMediaDataUrl = await compressImageFile(f, 960, 0.68);
          removeMedia = false;
          root.querySelector('#asg-photo-status').textContent = 'התמונה החדשה נדחסה ומוכנה לשמירה ✓';
        } catch (_) {
          toast('שגיאה בטעינת התמונה', 'error');
        }
      };

      root.querySelector('#asg-form').onsubmit = async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const existingMap = new Map((existing?.subQuestions || []).map(q => [q.label, q.done]));
        const subRaw = fd.get('subQuestions').trim();
        const subQuestions = subRaw
          ? subRaw.split(',').map(s => s.trim()).filter(Boolean).map(label => ({ label, done: Boolean(existingMap.get(label)) }))
          : [];

        let mediaId = existing?.mediaId || '';
        if (removeMedia && mediaId) {
          await store.deleteMedia(mediaId);
          mediaId = '';
        }
        if (pendingMediaDataUrl) {
          mediaId = await store.saveMedia(pendingMediaDataUrl, mediaId || null);
          ui.mediaCache.set(mediaId, pendingMediaDataUrl);
        }

        await store.upsert('assignments', {
          ...(existing || {}),
          courseId: course.id,
          title: fd.get('title').trim(),
          type: fd.get('type'),
          status: fd.get('status'),
          number: Number(fd.get('number')) || 1,
          estMinutes: Number(fd.get('estMinutes')) || 45,
          dueDate: fd.get('dueDate'),
          deferredDate: fd.get('deferredDate'),
          deferralStatus: fd.get('deferralStatus'),
          deferralNote: fd.get('deferralNote').trim(),
          returnPoint: fd.get('returnPoint').trim(),
          subQuestions,
          linkedLessonId: fd.get('linkedLessonId'),
          url: fd.get('url').trim(),
          mediaId
        });
        closeModal();
        toast(existing ? 'המטלה עודכנה' : 'המטלה נוספה!', 'success');
        renderCourseDetail(document.getElementById('main-content'));
      };
    }
  });
}

function openBatchModal(course, kind) {
  const isAsg = kind === 'assignments';
  openModal(isAsg ? `יצירת מטלות המונית — ${course.name}` : `יצירת שיעורים המונית — ${course.name}`, `
    <form class="form-grid" id="batch-form">
      <div class="form-row cols-2">
        <div class="field">
          <label>קידומת לשם</label>
          <input class="input" name="prefix" value="${isAsg ? 'מטלה' : 'הרצאה'}" required />
        </div>
        <div class="field">
          <label>סוג</label>
          <select class="select" name="type">
            ${Object.entries(isAsg ? ASG_TYPES : LESSON_TYPES).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-row cols-2">
        <div class="field">
          <label>ממספר</label>
          <input class="input" type="number" name="from" min="1" value="1" required />
        </div>
        <div class="field">
          <label>עד מספר</label>
          <input class="input" type="number" name="to" min="1" max="40" value="${isAsg ? '12' : '14'}" required />
        </div>
      </div>
      ${isAsg ? `
        <div class="form-row cols-2">
          <div class="field">
            <label>כמות שאלות בכל מטלה (אופציונלי)</label>
            <input class="input" type="number" name="subCount" min="0" max="15" value="4" />
          </div>
          <div class="field">
            <label>תאריך הגשה ראשון (לא חובה — יקפוץ בשבוע כל פעם)</label>
            <input class="input ltr-input" type="date" name="startDate" />
          </div>
        </div>
      ` : `
        <div class="field">
          <label>אורך שיעור משוער בדקות (לא חובה)</label>
          <input class="input" type="number" name="durMin" min="0" value="90" />
        </div>
      `}
      <div class="form-actions">
        <button type="button" class="btn" id="btn-cancel-m">ביטול</button>
        <button type="submit" class="btn btn-primary">${icon('zap')} צור הכל בלחיצה</button>
      </div>
    </form>
  `, {
    onMount: (root) => {
      root.querySelector('#btn-cancel-m').onclick = closeModal;
      root.querySelector('#batch-form').onsubmit = async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const prefix = fd.get('prefix').trim();
        const type = fd.get('type');
        const from = parseInt(fd.get('from'), 10) || 1;
        const to = Math.min(40, parseInt(fd.get('to'), 10) || from);
        if (to < from) { toast('טווח המספרים לא תקין', 'warning'); return; }

        const items = [];
        if (isAsg) {
          const subCount = Math.min(15, parseInt(fd.get('subCount'), 10) || 0);
          const startDate = fd.get('startDate');
          for (let n = from; n <= to; n++) {
            let dueDate = '';
            if (startDate) {
              const d = new Date(startDate + 'T00:00:00');
              d.setDate(d.getDate() + (n - from) * 7);
              dueDate = d.toISOString().slice(0, 10);
            }
            items.push({
              courseId: course.id,
              type,
              number: n,
              title: `${prefix} ${n}`,
              status: 'not_started',
              dueDate,
              deferredDate: '',
              deferralStatus: 'none',
              deferralNote: '',
              estMinutes: 45,
              returnPoint: '',
              linkedLessonId: '',
              mediaId: '',
              subQuestions: Array.from({ length: subCount }, (_, idx) => ({ label: String(idx + 1), done: false }))
            });
          }
          await store.upsertMany('assignments', items);
        } else {
          const totalSec = (parseInt(fd.get('durMin'), 10) || 0) * 60;
          for (let n = from; n <= to; n++) {
            items.push({
              courseId: course.id,
              type,
              number: n,
              title: `${prefix} ${n}`,
              status: 'not_started',
              timestampSec: 0,
              totalSec,
              url: '',
              returnPoint: ''
            });
          }
          await store.upsertMany('lessons', items);
        }
        closeModal();
        toast(`נוצרו ${items.length} פריטים בבת אחת!`, 'success');
        renderCourseDetail(document.getElementById('main-content'));
      };
    }
  });
}

function openLessonModal(course, existing = null) {
  openModal(existing ? 'עריכת שיעור' : `שיעור חדש — ${course.name}`, `
    <form class="form-grid" id="les-form">
      <div class="form-row cols-3">
        <div class="field" style="grid-column:span 2;">
          <label>כותרת השיעור *</label>
          <input class="input" name="title" required value="${esc(existing?.title || '')}" placeholder="למשל: הרצאה 5 — פוטנציאל חשמלי" />
        </div>
        <div class="field">
          <label>סוג</label>
          <select class="select" name="type">
            ${Object.entries(LESSON_TYPES).map(([k, v]) => `<option value="${k}" ${(existing?.type || 'lecture') === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="form-row cols-3">
        <div class="field">
          <label>סטטוס</label>
          <select class="select" name="status">
            ${Object.entries(LESSON_STATUS_META).map(([k, v]) => `<option value="${k}" ${(existing?.status || 'not_started') === k ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>עצרתי בדקה (HH:MM:SS)</label>
          <input class="input ltr-input" name="tsStr" value="${formatSec(existing?.timestampSec || 0)}" placeholder="00:42:15" />
        </div>
        <div class="field">
          <label>אורך כולל (HH:MM:SS)</label>
          <input class="input ltr-input" name="totStr" value="${existing?.totalSec ? formatSec(existing.totalSec) : ''}" placeholder="01:30:00" />
        </div>
      </div>

      <div class="field">
        <label>קישור להקלטה (YouTube יקפוץ אוטומטית לשנייה ששמרת!)</label>
        <input class="input ltr-input" name="url" value="${esc(existing?.url || '')}" placeholder="https://youtube.com/watch?v=..." />
      </div>

      <div class="field">
        <label>הערה / איפה עצרתי</label>
        <textarea class="textarea" name="returnPoint" style="min-height:66px;" placeholder="למשל: לחזור על דוגמה 3 לפני מטלה 2">${esc(existing?.returnPoint || '')}</textarea>
      </div>

      <div class="form-actions">
        <button type="button" class="btn" id="btn-cancel-m">ביטול</button>
        <button type="submit" class="btn btn-primary">${existing ? 'שמור שיעור' : 'הוסף שיעור'}</button>
      </div>
    </form>
  `, {
    onMount: (root) => {
      root.querySelector('#btn-cancel-m').onclick = closeModal;
      root.querySelector('#les-form').onsubmit = async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        await store.upsert('lessons', {
          ...(existing || {}),
          courseId: course.id,
          title: fd.get('title').trim(),
          type: fd.get('type'),
          number: existing?.number ?? (store.state.lessons.filter(l => l.courseId === course.id).length + 1),
          status: fd.get('status'),
          timestampSec: parseTimeStr(fd.get('tsStr')),
          totalSec: fd.get('totStr').trim() ? parseTimeStr(fd.get('totStr')) : 0,
          url: fd.get('url').trim(),
          returnPoint: fd.get('returnPoint').trim()
        });
        closeModal();
        toast(existing ? 'השיעור עודכן' : 'השיעור נוסף!', 'success');
        renderCourseDetail(document.getElementById('main-content'));
      };
    }
  });
}

function openResourceModal(course, existing = null) {
  const otherCourses = store.state.courses.filter(c => c.id !== course.id);
  openModal(existing ? 'עריכת סיכום / משאב' : `סיכום או קישור חדש — ${course.name}`, `
    <form class="form-grid" id="res-form">
      <div class="form-row cols-2">
        <div class="field">
          <label>שם נקי לכרטיסייה *</label>
          <input class="input" name="title" required value="${esc(existing?.title || '')}" placeholder="למשל: מחברת Notability — הרצאות 1–6" />
        </div>
        <div class="field">
          <label>סוג</label>
          <select class="select" name="type" id="res-type-sel">
            ${Object.entries(RESOURCE_META).map(([k, v]) => `<option value="${k}" ${(existing?.type || 'drive') === k ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="field">
        <label id="res-url-label">קישור (הקישור יוסתר מאחורי הכרטיסייה הנקייה)</label>
        <input class="input ltr-input" name="url" id="res-url-inp" value="${esc(existing?.url || '')}" placeholder="https://drive.google.com/file/d/..." />
        <div class="field-hint" id="res-url-hint">טיפ: קישור לקובץ PDF ב-Google Drive יקבל אוטומטית כפתור ״תצוגה מקדימה״ בתוך האפליקציה!</div>
      </div>

      <div class="field">
        <label>תוכן סיכום / הערה (אופציונלי)</label>
        <textarea class="textarea" name="content" placeholder="נקודות עיקריות, הערה על העמוד במחברת...">${esc(existing?.content || '')}</textarea>
      </div>

      <div class="field">
        <label>קישור לקורס קדם / סמסטר אחר (אופציונלי)</label>
        <select class="select" name="targetCourseId">
          <option value="">ללא</option>
          ${otherCourses.map(oc => `<option value="${esc(oc.id)}" ${existing?.targetCourseId === oc.id ? 'selected' : ''}>${esc(oc.name)}</option>`).join('')}
        </select>
      </div>

      <div class="form-actions">
        <button type="button" class="btn" id="btn-cancel-m">ביטול</button>
        <button type="submit" class="btn btn-primary">${existing ? 'שמור שינויים' : 'הוסף כרטיסייה'}</button>
      </div>
    </form>
  `, {
    onMount: (root) => {
      const sel = root.querySelector('#res-type-sel');
      const hint = root.querySelector('#res-url-hint');
      const inp = root.querySelector('#res-url-inp');
      const updateHint = () => {
        if (sel.value === 'shortcut') {
          hint.textContent = 'טיפ ל-Apple Shortcuts: רשום רק את שם הקיצור דרך ואנו נבנה את הקישור shortcuts://run-shortcut?name=... אוטומטית!';
          inp.placeholder = 'Open Physics Notebook';
        } else if (sel.value === 'notability') {
          hint.textContent = 'הדביקו קישור שיתוף של המחברת או קובץ הגיבוי האוטומטי (PDF) ב-Google Drive לתצוגה מקדימה באייפון.';
          inp.placeholder = 'https://drive.google.com/file/d/...';
        } else {
          hint.textContent = 'קישור לקובץ PDF ב-Google Drive יקבל אוטומטית כפתור תצוגה מקדימה בתוך StudyTrack.';
          inp.placeholder = 'https://...';
        }
      };
      sel.onchange = updateHint;
      updateHint();

      root.querySelector('#btn-cancel-m').onclick = closeModal;
      root.querySelector('#res-form').onsubmit = async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const type = fd.get('type');
        let url = fd.get('url').trim();
        if (type === 'shortcut' && url && !url.startsWith('shortcuts://')) {
          url = `shortcuts://run-shortcut?name=${encodeURIComponent(url)}`;
        }
        await store.upsert('resources', {
          ...(existing || {}),
          courseId: course.id,
          title: fd.get('title').trim(),
          type,
          url,
          content: fd.get('content').trim(),
          targetCourseId: fd.get('targetCourseId')
        });
        closeModal();
        toast(existing ? 'הכרטיסייה עודכנה' : 'הכרטיסייה נוספה!', 'success');
        renderCourseDetail(document.getElementById('main-content'));
      };
    }
  });
}

function openFormulaModal(course, existing = null, onDone = null) {
  openModal(existing ? 'עריכת נוסחה' : `נוסחה חדשה — ${course.name}`, `
    <form class="form-grid" id="frm-form">
      <div class="form-row cols-2">
        <div class="field">
          <label>שם הנוסחה *</label>
          <input class="input" name="title" required value="${esc(existing?.title || '')}" placeholder="למשל: חוק גאוס" />
        </div>
        <div class="field">
          <label>קטגוריה / נושא</label>
          <input class="input" name="category" value="${esc(existing?.category || 'כללי')}" placeholder="אלקטרוסטטיקה" />
        </div>
      </div>

      <div class="field">
        <label>ביטוי מתמטי (LaTeX)</label>
        <div class="latex-toolbar">
          ${LATEX_SNIPPETS.map(s => `<button type="button" class="latex-chip" data-ins="${esc(s.insert)}">${esc(s.label)}</button>`).join('')}
        </div>
        <textarea class="textarea ltr-input" id="frm-latex-inp" name="latex" required style="min-height:68px;" placeholder="\\oint_S \\vec{E} \\cdot d\\vec{A} = \\frac{Q_{enc}}{\\varepsilon_0}">${esc(existing?.latex || '')}</textarea>
      </div>

      <div class="field">
        <label>תצוגה מקדימה חיה</label>
        <div class="formula-math" id="frm-live-preview">${renderLatex(existing?.latex || 'E = mc^2', true)}</div>
      </div>

      <div class="field">
        <label>הגדרת משתנים / יחידות / תנאי שימוש</label>
        <input class="input" name="variables" value="${esc(existing?.variables || '')}" placeholder="E = שדה חשמלי | ε₀ = קבוע הריק" />
      </div>

      <div class="form-actions">
        <button type="button" class="btn" id="btn-cancel-m">ביטול</button>
        <button type="submit" class="btn btn-primary">${existing ? 'שמור נוסחה' : 'הוסף לדף הנוסחאות'}</button>
      </div>
    </form>
  `, {
    onMount: (root) => {
      const inp = root.querySelector('#frm-latex-inp');
      const prev = root.querySelector('#frm-live-preview');
      const updatePrev = () => {
        prev.innerHTML = renderLatex(inp.value || '...', true);
      };
      inp.oninput = updatePrev;
      root.querySelectorAll('[data-ins]').forEach(btn => {
        btn.onclick = () => {
          const ins = btn.getAttribute('data-ins');
          const start = inp.selectionStart ?? inp.value.length;
          const end = inp.selectionEnd ?? inp.value.length;
          inp.value = inp.value.slice(0, start) + ins + inp.value.slice(end);
          inp.focus();
          updatePrev();
        };
      });
      root.querySelector('#btn-cancel-m').onclick = closeModal;
      root.querySelector('#frm-form').onsubmit = async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        await store.upsert('formulas', {
          ...(existing || {}),
          courseId: course.id,
          title: fd.get('title').trim(),
          category: fd.get('category').trim() || 'כללי',
          latex: fd.get('latex').replace(/^\$\$?|\$\$?$/g, '').trim(),
          variables: fd.get('variables').trim()
        });
        closeModal();
        toast(existing ? 'הנוסחה עודכנה' : 'הנוסחה נוספה לדף!', 'success');
        if (onDone) onDone();
        else renderCourseDetail(document.getElementById('main-content'));
      };
    }
  });
}

function openDrivePreviewModal(title, url) {
  if (isBundledFormulaUrl(url)) { openBundledFormulaPdf(title, url); return; }
  const preview = buildDrivePreviewUrl(url);
  const href = safeUrl(url);
  if (!preview) {
    if (href) window.open(href, '_blank', 'noopener');
    return;
  }
  openModal(title || 'תצוגה מקדימה', `
    <div class="space-between" style="margin-bottom:10px;flex-wrap:wrap;">
      <span class="muted small">אם המסמך לא נטען, ודאו שב-Google Drive הרשאת השיתוף מוגדרת ל-"כל מי שבידו הקישור" או שאתם מחוברים בדפדפן.</span>
      <a class="btn btn-xs btn-primary" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${icon('external')} פתח ב-Drive / Notability</a>
    </div>
    <iframe class="pdf-frame" src="${esc(preview)}" allow="autoplay"></iframe>
  `, { wide: true });
}

function openImageLightbox(src, title = 'תצוגת תמונה') {
  openModal(title, `<img src="${esc(src)}" style="width:100%;height:auto;border-radius:12px;" alt="${esc(title)}" />`, { wide: true });
}

function openSearchModal() {
  openModal('חיפוש מהיר בכל התואר', `
    <div class="form-grid">
      <input class="input" id="global-search-inp" placeholder="חפש קורס, מטלה, שיעור, סיכום או נוסחה..." autofocus />
      <div id="global-search-results" class="items-list"></div>
    </div>
  `, {
    onMount: (root) => {
      const inp = root.querySelector('#global-search-inp');
      const res = root.querySelector('#global-search-results');
      const run = () => {
        const q = inp.value.trim().toLowerCase();
        if (!q) {
          res.innerHTML = `<div class="muted small" style="text-align:center;padding:18px;">התחל להקליד כדי לחפש בכל השנים והסמסטרים...</div>`;
          return;
        }
        const hits = [];
        for (const c of store.state.courses) {
          if (c.name.toLowerCase().includes(q) || (c.code || '').toLowerCase().includes(q)) {
            hits.push({ label: c.name, sub: 'קורס', cid: c.id, tab: 'assignments' });
          }
        }
        for (const a of store.state.assignments) {
          if (a.title.toLowerCase().includes(q) || (a.returnPoint || '').toLowerCase().includes(q)) {
            hits.push({ label: a.title, sub: `מטלה · ${getCourse(a.courseId)?.name || ''}`, cid: a.courseId, tab: 'assignments' });
          }
        }
        for (const l of store.state.lessons) {
          if (l.title.toLowerCase().includes(q) || (l.returnPoint || '').toLowerCase().includes(q)) {
            hits.push({ label: l.title, sub: `שיעור · ${getCourse(l.courseId)?.name || ''}`, cid: l.courseId, tab: 'lessons' });
          }
        }
        for (const r of store.state.resources) {
          if (r.title.toLowerCase().includes(q) || (r.content || '').toLowerCase().includes(q)) {
            hits.push({ label: r.title, sub: `סיכום · ${getCourse(r.courseId)?.name || ''}`, cid: r.courseId, tab: 'resources' });
          }
        }
        for (const f of store.state.formulas) {
          if (f.title.toLowerCase().includes(q) || (f.variables || '').toLowerCase().includes(q) || (f.latex || '').toLowerCase().includes(q)) {
            hits.push({ label: f.title, sub: `נוסחה · ${getCourse(f.courseId)?.name || ''}`, cid: f.courseId, tab: 'formulas' });
          }
        }

        res.innerHTML = hits.length
          ? hits.slice(0, 20).map(h => `
              <button class="card card-interactive" style="text-align:right;padding:11px 14px;" data-hit-c="${esc(h.cid)}" data-hit-t="${esc(h.tab)}">
                <div style="font-weight:700;">${esc(h.label)}</div>
                <div class="muted small">${esc(h.sub)}</div>
              </button>
            `).join('')
          : `<div class="muted small" style="text-align:center;padding:18px;">לא נמצאו תוצאות עבור "${esc(q)}"</div>`;

        res.querySelectorAll('[data-hit-c]').forEach(btn => {
          btn.onclick = () => {
            closeModal();
            navigate('course', { courseId: btn.getAttribute('data-hit-c'), courseTab: btn.getAttribute('data-hit-t') });
          };
        });
      };
      inp.oninput = run;
      run();
      setTimeout(() => inp.focus(), 60);
    }
  });
}

// =====================================================
// Boot & Global Wiring
// =====================================================
function init() {
  hydrateStaticIcons();
  applyTheme(store.state.prefs?.theme || localStorage.getItem('studytrack_theme') || 'dark');

  // Wire nav buttons
  document.querySelectorAll('[data-view]').forEach(btn => {
    btn.addEventListener('click', () => navigate(btn.getAttribute('data-view')));
  });
  document.getElementById('topbar-back').onclick = () => navigate('courses');
  document.getElementById('sidebar-semester-btn').onclick = openSemesterManagerModal;
  document.getElementById('topbar-semester-btn').onclick = openSemesterManagerModal;
  document.getElementById('theme-toggle-side').onclick = toggleTheme;
  document.getElementById('theme-toggle-top').onclick = toggleTheme;
  document.getElementById('topbar-search-btn').onclick = openSearchModal;
  document.getElementById('sidebar-sync-pill').onclick = () => navigate('settings');
  document.getElementById('topbar-sync-pill').onclick = () => navigate('settings');
  document.getElementById('fab-formula').onclick = () => {
    const c = getCourse(ui.selectedCourseId);
    if (c) openFloatingFormulaDrawer(c);
  };

  // Store reactivity
  let renderTimer = null;
  store.subscribe(() => {
    clearTimeout(renderTimer);
    renderTimer = setTimeout(() => {
      // Only full re-render on background sync when no modal input is focused
      if (modalBackdrop.hidden) render();
      else updateChrome();
    }, 60);
  });

  store.subscribeStatus(({ status, message }) => {
    updateSyncBadges(status, message);
    if (ui.view === 'settings' && modalBackdrop.hidden) {
      renderSettingsPage(document.getElementById('main-content'));
    }
  });

  // First-time cloud sign-in prompt
  store.onCloudPrompt = async (isDemo, hasRealData) => {
    // Only pure demo data starts clean silently; real courses (including
    // the seeded year-2 semester-A ones) always get asked about.
    if (isDemo && !hasRealData) return false;
    return await confirmDialog(
      'העלאת הנתונים מהמכשיר לענן',
      'חשבון הענן שלך עדיין ריק, אבל יש נתונים שמורים על המכשיר הזה. האם להעלות אותם לענן כדי שיסונכרנו לכל המכשירים?',
      'כן, העלה לענן',
      false
    );
  };

  // Initial render
  render();

  // Re-render math after KaTeX deferred script loads
  window.addEventListener('load', () => {
    if (ui.courseTab === 'formulas' || ui.courseTab === 'resources' || ui.view === 'ai' || ui.view === 'home') render();
  });

  // Register Service Worker (for Offline PWA)
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  // Lazy-connect Firebase if configured
  store.initFirebase();
}

init();
