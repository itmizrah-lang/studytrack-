// =====================================================
// StudyTrack — Unified Data & Cloud Sync Layer
// Local-first (localStorage + IndexedDB for media)
// + Optional Firebase Auth & Firestore real-time sync
// =====================================================

const LOCAL_DATA_KEY = 'studytrack_data_v1';
const LOCAL_FB_CONFIG_KEY = 'studytrack_firebase_config';
const SHARE_MODE_KEY = 'studytrack_share_mode';
const IDB_NAME = 'studytrack_media_db';
const IDB_STORE = 'media';

export const COLLECTIONS = [
  'years',
  'semesters',
  'courses',
  'assignments',
  'lessons',
  'resources',
  'formulas'
];

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

// ---------- Date helper for realistic demo seed ----------
function isoOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function isoTimeOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}


// ---------- Year 2 / Semester A course seed (additive, one-time) ----------
// Ensures the owner's year-2 semester-A courses and their formula sheets
// exist. Runs once per data set (prefs.seededYear2SemesterA), only adds
// missing items, and never overwrites existing fields — code, credits,
// pinnedFormulaUrl and exam dates are filled only when empty. Deleting a seeded course
// afterwards will not bring it back.
const YEAR2_SEMESTER_A_COURSES = [
  { id: 'crs_physics_3', name: 'פיזיקה ג', code: '141040', credits: 3.5, color: '#38bdf8',
    pinnedFormulaUrl: './formulas/physics-3.b64', examDate: '2027-01-24', examDateB: '2027-02-21',
    matchName: n => /פיזיקה(ג|3)/.test(n) },
  { id: 'crs_complex_functions', name: 'פונקציות מרוכבות', code: '120511', credits: 3.5, color: '#a78bfa',
    pinnedFormulaUrl: './formulas/complex-functions.b64', examDate: '2027-01-20', examDateB: '2027-02-18',
    matchName: n => n.includes('פונקציותמרוכבות') },
  { id: 'crs_160010', name: 'מבוא לכימיה כללית', code: '160010', credits: 2.5, color: '#34d399',
    pinnedFormulaUrl: './formulas/general-chemistry.b64', examDate: '2027-02-01', examDateB: '2027-02-24',
    matchName: n => n.includes('כימיה') },
  { id: 'crs_130521', name: 'הנדסת חשמל 2', code: '130521', credits: 3.5, color: '#fbbf24',
    pinnedFormulaUrl: './formulas/electrical-engineering-2.b64', examDate: '2027-01-28', examDateB: '2027-02-26',
    matchName: n => n.includes('הנדסתחשמל') },
  { id: 'crs_130311', name: 'מבוא למבנה המחשב', code: '130311', credits: 3.5, color: '#f472b6',
    pinnedFormulaUrl: '', examDate: '2027-02-09', examDateB: '2027-03-05',
    matchName: n => n.includes('מבנההמחשב') }
];

function normalizeCourseName(name) {
  return String(name || '').replace(/[\s"'׳״_-]/g, '');
}

export function ensureYear2SemesterA(state, force = false) {
  if (!state || typeof state !== 'object') return state;
  state.prefs = state.prefs || {};
  if (state.prefs.seededYear2SemesterA && !force) return state;
  state.years = Array.isArray(state.years) ? state.years : [];
  state.semesters = Array.isArray(state.semesters) ? state.semesters : [];
  state.courses = Array.isArray(state.courses) ? state.courses : [];

  let year = state.years.find(y => normalizeCourseName(y.name) === normalizeCourseName("שנה ב'"));
  if (!year) {
    year = { id: 'yr_year_2', name: "שנה ב'", order: 2, updatedAt: Date.now() };
    state.years.push(year);
  }
  let semester = state.semesters.find(x => x.yearId === year.id &&
    normalizeCourseName(x.name) === normalizeCourseName("סמסטר א'"));
  if (!semester) {
    semester = { id: 'sem_year_2_a', yearId: year.id, name: "סמסטר א'", isArchived: false, updatedAt: Date.now() };
    state.semesters.push(semester);
  }

  for (const spec of YEAR2_SEMESTER_A_COURSES) {
    let course = (spec.code && state.courses.find(c => String(c.code || '').trim() === spec.code)) ||
      state.courses.find(c => spec.matchName(normalizeCourseName(c.name)));
    if (!course) {
      course = {
        id: spec.id, semesterId: semester.id, name: spec.name, code: spec.code,
        lecturer: '', color: spec.color, credits: spec.credits,
        pinnedFormulaUrl: spec.pinnedFormulaUrl, prereqCourseId: '',
        examDate: spec.examDate, examDateB: spec.examDateB, updatedAt: Date.now()
      };
      state.courses.push(course);
    } else {
      // Existing course: fill only empty fields, never overwrite or move it.
      if (!String(course.code || '').trim() && spec.code) course.code = spec.code;
      if ((course.credits === '' || course.credits == null) && spec.credits !== '') course.credits = spec.credits;
      if (!course.pinnedFormulaUrl && spec.pinnedFormulaUrl) course.pinnedFormulaUrl = spec.pinnedFormulaUrl;
      if (!course.examDate && spec.examDate) course.examDate = spec.examDate;
      if (!course.examDateB && spec.examDateB) course.examDateB = spec.examDateB;
    }
  }
  state.prefs.seededYear2SemesterA = true;
  state.prefs.seededYear2SemesterA_v2 = true;
  return state;
}


// True when the state contains any of the owner's seeded real courses.
export function hasSeededYear2Courses(state) {
  if (!state || !Array.isArray(state.courses)) return false;
  const ids = new Set(YEAR2_SEMESTER_A_COURSES.map(c => c.id));
  const codes = new Set(YEAR2_SEMESTER_A_COURSES.map(c => c.code));
  return state.courses.some(c => ids.has(c.id) || codes.has(String(c.code || '').trim()));
}

// One-time recovery (v2): a first cloud sign-in could wipe the seeded
// courses when local state still carried isDemo=true — the empty cloud
// state overwrote local collections while prefs.seededYear2SemesterA
// stayed true, so the seed never re-ran. If the v2 flag is missing,
// re-add any missing seeded courses and point the active semester at
// semester A when the current one has no courses. Runs once: the v2
// flag is set, so deliberately deleting a course afterwards sticks.
export function recoverYear2SemesterA(state) {
  if (!state || typeof state !== 'object') return { state, changed: false };
  state.prefs = state.prefs || {};
  if (state.prefs.seededYear2SemesterA_v2) return { state, changed: false };
  ensureYear2SemesterA(state, true);
  const year = (state.years || []).find(y => normalizeCourseName(y.name) === normalizeCourseName("שנה ב'"));
  const semA = year && (state.semesters || []).find(x => x.yearId === year.id &&
    normalizeCourseName(x.name) === normalizeCourseName("סמסטר א'"));
  const activeHasCourses = (state.courses || []).some(c => c.semesterId === state.prefs.activeSemesterId);
  if (semA && !activeHasCourses) state.prefs.activeSemesterId = semA.id;
  return { state, changed: true };
}


// ---------- Drive lesson summaries seed (additive, one-time) ----------
// Adds the owner's Google Drive lesson summaries (סיכומי שיעורים only —
// no exercises/screenshots) as 'drive' resources on their courses, plus
// a new סדנא במבנה המחשב course. Runs once per data set
// (prefs.seededDriveSummariesV1): only adds missing items, never
// overwrites or deletes existing resources, and deleting a seeded
// summary afterwards will not bring it back. The files stay in the
// owner's Drive; the app only links to them (with in-app preview).
const DRIVE_SUMMARY_COURSES = [
  { folder: 'הנדסת חשמל 2', code: '130521', matchName: n => n.includes('הנדסתחשמל') },
  { folder: 'מבוא לכימיה', code: '160010', matchName: n => n.includes('כימיה') },
  // Must not cross-match סדנא במבנה המחשב: require מבוא and exclude סדנא.
  { folder: 'מבוא למבנה המחשב', code: '130311',
    matchName: n => n.includes('מבואלמבנההמחשב') && !n.includes('סדנא') },
  { folder: 'פונ‘ מרוכבות', code: '120511', matchName: n => n.includes('מרוכבות') },
  { folder: 'פיזיקה ג', code: '141040', matchName: n => /פיזיקה(ג|3)/.test(n) }
];

const DRIVE_WORKSHOP_COURSE = {
  id: 'crs_workshop_cs', name: 'סדנא במבנה המחשב', color: '#2dd4bf'
};

// [Drive folder, title, Drive file id]
const DRIVE_SUMMARIES = [
  ["הנדסת חשמל 2", "הנדסת חשמל 2 - סיכום קצר", "1CEBwYeGZ_kfVDTu85nbjW0_U7cX424Fj"],
  ["הנדסת חשמל 2", "הנדסת חשמל 2 - שיעורים 1-3 - שיטת הפאזורים", "1wVEFOVZXeiZpdZoDW4lMjlMjW3XWVA-U"],
  ["הנדסת חשמל 2", "הנדסת חשמל 2 - שיעורים 10-11 - שנאים, תלת פאזי", "1K5nALYWqLLSa92Gjt7uiltPNOQVWZpjm"],
  ["הנדסת חשמל 2", "הנדסת חשמל 2 - שיעורים 11 - מעגלי תהודה", "1U9E-v_w19vXmCepboLEkrBAPZsJZFEUm"],
  ["הנדסת חשמל 2", "הנדסת חשמל 2 - שיעורים 3-4 - משפטי רשת פאזורים", "14Y6Htf4bgeO02HuYV44_iHJEpwyr9PUc"],
  ["הנדסת חשמל 2", "הנדסת חשמל 2 - שיעורים 4-6 - הספקים", "1gwfSNCX-0YEx2DUsa7QD3oylxEN9rUO1"],
  ["הנדסת חשמל 2", "הנדסת חשמל 2 - שיעורים 7-8 - התמרות לפלס", "17FHwjv9j7TcWmaQHCrQBCkzUSCfaK3XN"],
  ["הנדסת חשמל 2", "הנדסת חשמל 2 - שיעורים 9-10 - טורי פורייה", "165ujdnxFuO0huYtzjksXgJWAFx8fgBub"],
  ["מבוא לכימיה", "כימיה - שיעורים 1-4 - האטום", "1WkeAt9tH8vWAR2jnlvzxkb9KF5snwEFA"],
  ["מבוא לכימיה", "כימיה - שיעורים 11 - גזים", "1KWWkTIFvLoHYn79PDdhkCLavtBqwWuDQ"],
  ["מבוא לכימיה", "כימיה - שיעורים 12-14 - שיווי משקל כימי, חומצות ובסיסים", "1UnmVedVBQ1OKMfOq7hRO5jZ-_-A2dljA"],
  ["מבוא לכימיה", "כימיה - שיעורים 5-7 - מולקולות", "1tNo5OvB0HQStnKTPIOpk5yIK-WvGHH2r"],
  ["מבוא לכימיה", "כימיה - שיעורים 7-8 - קשרים בין מולקולרים", "1QwBpyZyX_0MJ0_ShdO81ZqFXPGyNo1Sh"],
  ["מבוא לכימיה", "כימיה - שיעורים 8-10 - שינוי תרכובות", "1lQGlXMPJvavWj70LkKZuskSu1CgjPixP"],
  ["מבוא למבנה המחשב", "דף טרור - עם תוספות בכתב יד1", "13zu-b_Z8CdRRC7AVSQjdOW0VQdWhf_OB"],
  ["מבוא למבנה המחשב", "דף טרור - עם תוספות בכתב יד2", "1CwlDj7AAEAfFdZIu7AwbERGNmn3yDHDQ"],
  ["מבוא למבנה המחשב", "דף טרור משולב - פייפ ובווס להדפסה", "1oHwwmo0qwE-_ZRsM4z6dSSiTII0paXuR"],
  ["מבוא למבנה המחשב", "מבוא למבנה המחשב - סיכום מדפי התרגיל 3-8", "1YgqmwouArWrnN6iY_T5Bi-Ees5nuRdcK"],
  ["סדנא במבנה המחשב", "מעבדה מס 1", "1MZCoiU64GAcC4VYU6Hj8QdxUN_HaqZJ6"],
  ["סדנא במבנה המחשב", "מעבדה מס 2", "1p1JjkxVteAI-k-OeyZWaoyH13gw205IS"],
  ["סדנא במבנה המחשב", "מעבדה מס 3", "1Af3sG37rTbC1bj-iXSp8CqYGQ70g1Qw2"],
  ["סדנא במבנה המחשב", "מעבדה מס 4", "1IDsOjAMO-72m6OtIrPy7Q5luAl8bS0jF"],
  ["סדנא במבנה המחשב", "מעבדה מס 5 ", "1S7uhCXrxrOdIqTVB356Wy3WZ8qttkpl5"],
  ["סדנא במבנה המחשב", "מעבדה מס 6", "1W_NVLspJ44nuNyohaAI_A-_Mt9hoxhRP"],
  ["פונ‘ מרוכבות", "פונ‘ מרוכבות - שיעורים 1-2 - הקדמה", "1MZFZhp4urYt6f8ZpD-IPP0dSpmVKNcyX"],
  ["פונ‘ מרוכבות", "פונ‘ מרוכבות - שיעורים 3-6 - אנליטיות", "1lmQXfm2HD2I1CXwud8Da4OXMzFsK7qpq"],
  ["פונ‘ מרוכבות", "פונ‘ מרוכבות - שיעורים 6-12 - אנטגרלים וטורים", "1k10Dp8czBxA2ZxEdkHAhQgOFt_Mm4Dtf"],
  ["פיזיקה ג", "דף טרור חסר בפיזיקה - אורי שנפס", "1OFnDWA_gPj6WHzIR8lK1DXVKfbcqqLe4"],
  ["פיזיקה ג", "פיזיקה ג - שיעורים 1-2 - גלים, יאנג", "1nbGUeJGfcoX6DQq32phr-Yb1-1Es0SPz"],
  ["פיזיקה ג", "פיזיקה ג - שיעורים 10-11 - משוואות שרדינגר", "1eRVCtP7y17njJFORbVS1tjTXILoP1ftm"],
  ["פיזיקה ג", "פיזיקה ג - שיעורים 12-13 - פתרונות למשוואת שרדינגר", "1WQ08EMqzrkuMYztC-gU0aCXAHNYxKPoA"],
  ["פיזיקה ג", "פיזיקה ג - שיעורים 13 - אוליסטור הרמוני ומימן", "1lgGzHE9vZlLDUe26lApG55hMw8hp67Fc"],
  ["פיזיקה ג", "פיזיקה ג - שיעורים 13-14 - ספין, הטבלה המחזורית", "15-EQ0xKZO7eRjyL6Sk7f9ppzkL2Y5oAk"],
  ["פיזיקה ג", "פיזיקה ג - שיעורים 2-3 - התאבכות וניסוי יאנג", "1VZZJAop8YELjnxaYeszMUVt4W_lkTJt7"],
  ["פיזיקה ג", "פיזיקה ג - שיעורים 3-5 -  עקיפה, עומדים, אנרגיה", "1TEWzyIc_LANsc1uqW7QQtI09wfSO13G5"],
  ["פיזיקה ג", "פיזיקה ג - שיעורים 5-6 - בעיות בפיזיקה קלאסית", "1BHxcS8KVjYZ5eXhamHmhcujXhGikWBtu"],
  ["פיזיקה ג", "פיזיקה ג - שיעורים 6 - מבנה האטום חלק א", "1fhimQ8XQZwHsy-UKIszfeWiZOrTOtVGX"],
  ["פיזיקה ג", "פיזיקה ג - שיעורים 7-8 - קווינטוט הקרינה האלמג", "1k6aW8o_zEYGMMwVDPMwXi7Q9GSSijTlc"],
  ["פיזיקה ג", "פיזיקה ג - שיעורים 8 - מבנה האטום ב‘", "14kTdbh5Sa0sfg3Z5oHun-RgYp3CFajcZ"],
  ["פיזיקה ג", "פיזיקה ג - שיעורים 9-10 - גלי דה ברולי, אי הוודאות", "1dtoNP50fUcHDD_wpouO80Jb2s2EusDxp"],
];

export function seedDriveSummaries(state) {
  if (!state || typeof state !== 'object') return { state, changed: false };
  state.prefs = state.prefs || {};
  if (state.prefs.seededDriveSummariesV1) return { state, changed: false };
  state.years = Array.isArray(state.years) ? state.years : [];
  state.semesters = Array.isArray(state.semesters) ? state.semesters : [];
  state.courses = Array.isArray(state.courses) ? state.courses : [];
  state.resources = Array.isArray(state.resources) ? state.resources : [];

  // Year 2 / Semester A (same lookup as ensureYear2SemesterA).
  let year = state.years.find(y => normalizeCourseName(y.name) === normalizeCourseName("שנה ב'"));
  if (!year) {
    year = { id: 'yr_year_2', name: "שנה ב'", order: 2, updatedAt: Date.now() };
    state.years.push(year);
  }
  let semester = state.semesters.find(x => x.yearId === year.id &&
    normalizeCourseName(x.name) === normalizeCourseName("סמסטר א'"));
  if (!semester) {
    semester = { id: 'sem_year_2_a', yearId: year.id, name: "סמסטר א'", isArchived: false, updatedAt: Date.now() };
    state.semesters.push(semester);
  }

  // Resolve each Drive folder to an existing course (by code, then name).
  const courseByFolder = {};
  for (const spec of DRIVE_SUMMARY_COURSES) {
    courseByFolder[spec.folder] =
      state.courses.find(c => String(c.code || '').trim() === spec.code) ||
      state.courses.find(c => spec.matchName(normalizeCourseName(c.name))) ||
      null;
  }

  // Workshop gets its own course; never reuse מבוא למבנה המחשב.
  let workshop = state.courses.find(c => c.id === DRIVE_WORKSHOP_COURSE.id) ||
    state.courses.find(c => {
      const n = normalizeCourseName(c.name);
      return n.includes('סדנא') && n.includes('מבנההמחשב');
    });
  if (!workshop) {
    workshop = {
      id: DRIVE_WORKSHOP_COURSE.id, semesterId: semester.id,
      name: DRIVE_WORKSHOP_COURSE.name, code: '', lecturer: '',
      color: DRIVE_WORKSHOP_COURSE.color, credits: '',
      pinnedFormulaUrl: '', prereqCourseId: '',
      examDate: '', examDateB: '', updatedAt: Date.now()
    };
    state.courses.push(workshop);
  }
  courseByFolder[DRIVE_WORKSHOP_COURSE.name] = workshop;

  const existingIds = new Set(state.resources.map(r => r.id));
  const existingUrls = new Set(state.resources.map(r => String(r.url || '')));
  for (const [folder, title, fileId] of DRIVE_SUMMARIES) {
    const course = courseByFolder[folder];
    if (!course) continue; // course missing: skip rather than misfile
    const id = `res_drive_${fileId}`;
    const url = `https://drive.google.com/file/d/${fileId}/view`;
    if (existingIds.has(id) || existingUrls.has(url)) continue;
    state.resources.push({
      id, courseId: course.id, title, type: 'drive', url,
      content: '', targetCourseId: '', updatedAt: Date.now()
    });
    existingIds.add(id);
    existingUrls.add(url);
  }
  state.prefs.seededDriveSummariesV1 = true;
  return { state, changed: true };
}


// ---------- Notability exercises seed (additive, one-time) ----------
// Adds the owner's solved Notability exercises (from his Notability
// auto-backup to Google Drive; chemistry excluded per his request) as
// submitted assignments linked to the solution PDF in Drive. Runs once
// per data set (prefs.seededNotabilityExercisesV1): only adds missing
// items, never overwrites or deletes existing assignments, and deleting
// a seeded exercise afterwards will not bring it back.
const NOTABILITY_EXERCISE_COURSES = [
  { course: 'הנדסת חשמל 2', code: '130521', matchName: n => n.includes('הנדסתחשמל') },
  // Must not cross-match סדנא במבנה המחשב: require מבוא and exclude סדנא.
  { course: 'מבוא למבנה המחשב', code: '130311',
    matchName: n => n.includes('מבואלמבנההמחשב') && !n.includes('סדנא') },
  { course: 'פונקציות מרוכבות', code: '120511', matchName: n => n.includes('מרוכבות') },
  { course: 'פיזיקה ג', code: '141040', matchName: n => /פיזיקה(ג|3)/.test(n) }
];

// [course, title, number, Drive file id]
const NOTABILITY_EXERCISES = [
  ["הנדסת חשמל 2", "תרגיל 1", 1, "1qoHtFnDf7KKaxoZ6mRnIC04_RShJ_lSW"],
  ["הנדסת חשמל 2", "תרגיל 2", 2, "1O3Wja2sJnQ9CTjp0POZsyDULA8dgXU9T"],
  ["הנדסת חשמל 2", "תרגיל 3", 3, "1q72jjmI9OFdHUb00lLsMcjUbyQ51VQS1"],
  ["הנדסת חשמל 2", "תרגיל 4", 4, "1EIiwocT71BFdS7_H5WKLnr6bZMOe6TaT"],
  ["הנדסת חשמל 2", "תרגיל 5", 5, "1q04y3LL50pxgq75xmF_h9G-jZ4nmwqm7"],
  ["הנדסת חשמל 2", "תרגיל 6", 6, "1XMgpe6S-qKpDg8vDC36Z1l7rKLWb6CrN"],
  ["הנדסת חשמל 2", "תרגיל 7", 7, "1WRVYJZyfPtHVX3LYv43lEDibQcQ7ysQK"],
  ["הנדסת חשמל 2", "תרגיל 8", 8, "17UYMqB8YC4NS6_6S4xQfA5_gfMbqeeKV"],
  ["הנדסת חשמל 2", "תרגיל 9", 9, "1KuDwZjl9xp4sg5O_VYQqCuy3se7WUsop"],
  ["הנדסת חשמל 2", "תרגיל 10", 10, "1T1BzTdGY1lfJmxQDaTvwsBN126XoNxcU"],
  ["מבוא למבנה המחשב", "תרגיל 1", 1, "11BmoCZnRR5wUkNqoR1LbhNBpCBLV-eYp"],
  ["מבוא למבנה המחשב", "תרגיל 2", 2, "1VWuy4CX3kn7PLmsXWs1dFOhj8eIaQJze"],
  ["מבוא למבנה המחשב", "תרגיל 3", 3, "1Qgwr6gJ-mERBCUxiXrg6uuv2CppGyt_t"],
  ["מבוא למבנה המחשב", "תרגיל 4", 4, "1G3QH8jn4RzsKeK-zqLPoadQ6mjZPeAM5"],
  ["מבוא למבנה המחשב", "תרגיל 5", 5, "1bhy9Yqk57NClFx-fllt-IoTyDv4_GCp7"],
  ["מבוא למבנה המחשב", "תרגיל בית 6", 6, "1J2_1VIfWsU4D0HJKyJRHGRDFvVQDCjX5"],
  ["פונקציות מרוכבות", "תרגיל 1", 1, "1ddeDWH6mUlhtw47THirvkS4tFfKZ9ETB"],
  ["פונקציות מרוכבות", "תרגיל 2", 2, "1m_YNgNHu7Gh7knX8tDsYvuVWo0eoSn4E"],
  ["פונקציות מרוכבות", "תרגיל 3", 3, "138m6__n4JULMNLy7v9U-hEw0rCZw-zEx"],
  ["פונקציות מרוכבות", "תרגיל 4", 4, "1OWrvIjLVpiSPLx59OkL3HnPZGLKUjVIF"],
  ["פונקציות מרוכבות", "תרגיל 5", 5, "1i6W-Hp5hdmBJ5emPOr287U56zlraj7Xe"],
  ["פיזיקה ג", "תרגיל 1", 1, "1KTZJVQkVvVxqs8Vj731CbutvSWgKy5WW"],
  ["פיזיקה ג", "תרגיל 2", 2, "1RTkFEqTZig64coL7QKeY2LktCbukjMCj"],
  ["פיזיקה ג", "תרגיל 3", 3, "15knDvHHVshxP2XfVh0vozWxVhcnuJsxW"],
  ["פיזיקה ג", "תרגיל 4", 4, "1ae9RygJW6r727Js0G_2KLC_eUgoAoa-i"],
  ["פיזיקה ג", "תרגיל 5", 5, "1YMly76rmd_JvWK3dBSeTg4vSocVGcnKj"],
  ["פיזיקה ג", "תרגיל 6", 6, "1-0l0lHFvnpL8lMt8Im88LKVQ8hZmdfNS"],
  ["פיזיקה ג", "תרגיל 7", 7, "1HibX05omwU0jprZe6psCPGwOC4X1sR7F"],
  ["פיזיקה ג", "תרגיל 8", 8, "1-pY9c4_ySfw6GpAkwnitPtoGQ0SVFFIn"]
];

export function seedNotabilityExercises(state) {
  if (!state || typeof state !== 'object') return { state, changed: false };
  state.prefs = state.prefs || {};
  if (state.prefs.seededNotabilityExercisesV1) return { state, changed: false };
  state.courses = Array.isArray(state.courses) ? state.courses : [];
  state.assignments = Array.isArray(state.assignments) ? state.assignments : [];

  const courseByName = {};
  for (const spec of NOTABILITY_EXERCISE_COURSES) {
    courseByName[spec.course] =
      state.courses.find(c => String(c.code || '').trim() === spec.code) ||
      state.courses.find(c => spec.matchName(normalizeCourseName(c.name))) ||
      null;
  }

  const existingIds = new Set(state.assignments.map(a => a.id));
  const existingUrls = new Set(state.assignments.map(a => String(a.url || '')));
  for (const [courseName, title, number, fileId] of NOTABILITY_EXERCISES) {
    const course = courseByName[courseName];
    if (!course) continue; // course missing: skip rather than misfile
    const id = `asg_drive_${fileId}`;
    const url = `https://drive.google.com/file/d/${fileId}/view`;
    if (existingIds.has(id) || existingUrls.has(url)) continue;
    state.assignments.push({
      id, courseId: course.id, title, number,
      type: 'assignment', status: 'submitted', url,
      dueDate: '', deferredDate: '', estMinutes: 45,
      subQuestions: [], returnPoint: '', deferralStatus: 'none',
      deferralNote: '', linkedLessonId: '', mediaId: '',
      updatedAt: Date.now()
    });
    existingIds.add(id);
    existingUrls.add(url);
  }
  state.prefs.seededNotabilityExercisesV1 = true;
  return { state, changed: true };
}

export function createEmptyState() {
  const yId = uid('yr');
  const sId = uid('sem');
  return {
    isDemo: false,
    prefs: { activeSemesterId: sId, theme: 'dark' },
    years: [{ id: yId, name: "שנה ב'", order: 2, updatedAt: Date.now() }],
    semesters: [{ id: sId, yearId: yId, name: "סמסטר ב'", order: 2, isArchived: false, updatedAt: Date.now() }],
    courses: [],
    assignments: [],
    lessons: [],
    resources: [],
    formulas: []
  };
}

export function createDemoState() {
  const yA = 'yr_demo_1';
  const yB = 'yr_demo_2';
  const sPrev = 'sem_demo_2a';
  const sNow = 'sem_demo_2b';

  const cPhys1 = 'crs_demo_phys1';
  const cPhys2 = 'crs_demo_phys2';
  const cCalc2 = 'crs_demo_calc2';
  const cOop = 'crs_demo_oop';

  const lPhys4 = 'les_demo_p4';
  const lPhys5 = 'les_demo_p5';

  return {
    isDemo: true,
    prefs: {
      activeSemesterId: sNow,
      theme: localStorage.getItem('studytrack_theme') || 'dark'
    },
    years: [
      { id: yA, name: "שנה א'", order: 1, updatedAt: Date.now() },
      { id: yB, name: "שנה ב'", order: 2, updatedAt: Date.now() }
    ],
    semesters: [
      { id: sPrev, yearId: yA, name: "סמסטר א'", order: 1, isArchived: true, updatedAt: Date.now() },
      { id: sNow, yearId: yB, name: "סמסטר ב'", order: 2, isArchived: false, updatedAt: Date.now() }
    ],
    courses: [
      {
        id: cPhys1,
        semesterId: sPrev,
        name: 'פיזיקה 1 (מכניקה)',
        code: '114071',
        lecturer: 'דוגמה — ארכיון',
        color: '#64748b',
        credits: 4,
        pinnedFormulaUrl: '',
        prereqCourseId: '',
        updatedAt: Date.now()
      },
      {
        id: cPhys2,
        semesterId: sNow,
        name: 'פיזיקה 2 (חשמל ומגנטיות)',
        code: '114075',
        lecturer: 'ד"ר כהן',
        color: '#6366f1',
        credits: 4.5,
        pinnedFormulaUrl: '',
        prereqCourseId: cPhys1,
        updatedAt: Date.now()
      },
      {
        id: cCalc2,
        semesterId: sNow,
        name: 'חדו"א 2',
        code: '104022',
        lecturer: 'פרופ\' לוי',
        color: '#0ea5e9',
        credits: 5,
        pinnedFormulaUrl: '',
        prereqCourseId: '',
        updatedAt: Date.now()
      },
      {
        id: cOop,
        semesterId: sNow,
        name: 'תכנות מונחה עצמים',
        code: '234124',
        lecturer: 'גב\' רון',
        color: '#10b981',
        credits: 3.5,
        pinnedFormulaUrl: '',
        prereqCourseId: '',
        updatedAt: Date.now()
      }
    ],
    lessons: [
      {
        id: 'les_demo_p1', courseId: cPhys2, type: 'lecture', number: 1,
        title: 'חוק קולון ושדה חשמלי', status: 'done',
        timestampSec: 5120, totalSec: 5120, url: '', returnPoint: 'סיכמתי את כל הדוגמאות ב-Notability',
        updatedAt: Date.now() - 86400000 * 12
      },
      {
        id: lPhys4, courseId: cPhys2, type: 'lecture', number: 4,
        title: 'חוק גאוס וסימטריה גלילית', status: 'in_progress',
        timestampSec: 2535, totalSec: 5400, url: '', returnPoint: 'עצרתי בדוגמה של תיל אינסופי — להשלים את החישוב של השטף',
        updatedAt: Date.now() - 86400000 * 2
      },
      {
        id: lPhys5, courseId: cPhys2, type: 'tutorial', number: 4,
        title: 'תרגול: פוטנציאל ואנרגיה אלקטרוסטטית', status: 'not_started',
        timestampSec: 0, totalSec: 3600, url: '', returnPoint: '',
        updatedAt: Date.now() - 86400000 * 9
      },
      {
        id: 'les_demo_c1', courseId: cCalc2, type: 'lecture', number: 3,
        title: 'נגזרות חלקיות וכלל השרשרת', status: 'in_progress',
        timestampSec: 1620, totalSec: 5000, url: '', returnPoint: 'להבין מחדש את דוגמה 2 עם קואורדינטות פולריות',
        updatedAt: Date.now() - 86400000 * 1
      },
      {
        id: 'les_demo_o1', courseId: cOop, type: 'lecture', number: 2,
        title: 'הורשה ופולימורפיזם', status: 'done',
        timestampSec: 4500, totalSec: 4500, url: '', returnPoint: '',
        updatedAt: Date.now() - 86400000 * 4
      }
    ],
    assignments: [
      {
        id: 'asg_demo_p1', courseId: cPhys2, type: 'assignment', number: 1,
        title: 'מטלה 1 — שדות ומטענים', status: 'submitted',
        dueDate: isoOffset(-7), deferredDate: '', deferralStatus: 'none', deferralNote: '',
        estMinutes: 60, returnPoint: 'הוגש במודל',
        linkedLessonId: '', mediaId: '',
        subQuestions: [
          { label: '1', done: true }, { label: '2', done: true }, { label: '3', done: true }, { label: '4', done: true }
        ],
        updatedAt: Date.now() - 86400000 * 6
      },
      {
        id: 'asg_demo_p2', courseId: cPhys2, type: 'assignment', number: 2,
        title: 'מטלה 2 — חוק גאוס', status: 'stuck',
        dueDate: isoOffset(1), deferredDate: isoOffset(6), deferralStatus: 'approved',
        deferralNote: 'אושרה דחייה של 5 ימים עקב מילואים',
        estMinutes: 45,
        returnPoint: 'תקוע בשאלה 3ב׳ — לא ברור מה הרדיוס האפקטיבי בתוך הקליפה המוליכה',
        linkedLessonId: lPhys4, mediaId: '',
        subQuestions: [
          { label: '1', done: true }, { label: '2', done: true }, { label: '3א', done: true }, { label: '3ב', done: false }, { label: '4', done: false }
        ],
        updatedAt: Date.now() - 86400000 * 1
      },
      {
        id: 'asg_demo_p3', courseId: cPhys2, type: 'assignment', number: 3,
        title: 'מטלה 3 — פוטנציאל חשמלי', status: 'not_started',
        dueDate: isoOffset(9), deferredDate: '', deferralStatus: 'pending',
        deferralNote: 'ממתין לאישור מתרגל',
        estMinutes: 90,
        returnPoint: '',
        linkedLessonId: lPhys5, mediaId: '',
        subQuestions: [
          { label: '1', done: false }, { label: '2', done: false }, { label: '3', done: false }
        ],
        updatedAt: Date.now() - 86400000 * 9
      },
      {
        id: 'asg_demo_c1', courseId: cCalc2, type: 'assignment', number: 4,
        title: 'תרגיל בית 4 — גזירה חלקית', status: 'in_progress',
        dueDate: isoOffset(3), deferredDate: '', deferralStatus: 'none', deferralNote: '',
        estMinutes: 25,
        returnPoint: 'סיימתי שאלות 1–2, נשאר רק אימות סימן במינוס בשאלה 3',
        linkedLessonId: '', mediaId: '',
        subQuestions: [
          { label: '1', done: true }, { label: '2', done: true }, { label: '3', done: false }
        ],
        updatedAt: Date.now() - 86400000 * 1
      },
      {
        id: 'asg_demo_o1', courseId: cOop, type: 'project', number: 1,
        title: 'עבודה 1 — מערכת ניהול ספרייה', status: 'ready',
        dueDate: isoOffset(5), deferredDate: '', deferralStatus: 'none', deferralNote: '',
        estMinutes: 20,
        returnPoint: 'הקוד עובר את כל הטסטים, צריך רק לארוז ל-ZIP ולהעלות',
        linkedLessonId: '', mediaId: '',
        subQuestions: [
          { label: 'מימוש מחלקות', done: true }, { label: 'בדיקות יחידה', done: true }, { label: 'הגשה', done: false }
        ],
        updatedAt: Date.now() - 86400000 * 1
      }
    ],
    resources: [
      {
        id: 'res_demo_1', courseId: cPhys2, type: 'note',
        title: 'סיכום דוגמה — עקרון הסופרפוזיציה',
        url: '',
        content: '• השדה החשמלי הכולל שווה לסכום הווקטורי של השדות מכל המטענים.\n• בבעיות סימטריות (כדור, גליל, מישור) עדיף להשתמש בחוק גאוס במקום אינטגרל ישיר.\n• חשוב: בתוך מוליך בשיווי משקל אלקטרוסטטי השדה החשמלי תמיד אפס.',
        targetCourseId: '',
        updatedAt: Date.now()
      },
      {
        id: 'res_demo_2', courseId: cPhys2, type: 'notability',
        title: 'טיפ: חיבור מחברת Notability דרך Google Drive',
        url: '',
        content: 'הפעילו Auto-Backup ב-Notability ל-Google Drive כקובץ PDF. הדביקו כאן את קישור השיתוף של הקובץ ותוכלו לפתוח אותו בתצוגה מקדימה בתוך StudyTrack גם מהאייפון בשטח!',
        targetCourseId: '',
        updatedAt: Date.now()
      },
      {
        id: 'res_demo_3', courseId: cPhys1, type: 'note',
        title: 'סיכום מקדם — עבודה ואנרגיה (שנה א׳)',
        url: '',
        content: 'W = ∫ F · dr = ΔK. עבור כוח משמר מתקיים F = -∇U ושימור אנרגיה מכנית: K₁ + U₁ = K₂ + U₂.',
        targetCourseId: '',
        updatedAt: Date.now()
      }
    ],
    formulas: [
      {
        id: 'frm_demo_1', courseId: cPhys2, category: 'אלקטרוסטטיקה',
        title: 'חוק קולון',
        latex: '\\vec{F} = \\frac{1}{4\\pi\\varepsilon_0} \\frac{q_1 q_2}{r^2} \\hat{r}',
        variables: 'q₁, q₂ = מטענים (C) | r = מרחק (m) | ε₀ ≈ 8.85×10⁻¹² F/m',
        updatedAt: Date.now()
      },
      {
        id: 'frm_demo_2', courseId: cPhys2, category: 'אלקטרוסטטיקה',
        title: 'חוק גאוס',
        latex: '\\oint_{S} \\vec{E} \\cdot d\\vec{A} = \\frac{Q_{\\text{enc}}}{\\varepsilon_0}',
        variables: 'E = שדה חשמלי | S = משטח גאוס סגור | Q_enc = מטען כלוא',
        updatedAt: Date.now()
      },
      {
        id: 'frm_demo_3', courseId: cPhys2, category: 'פוטנציאל',
        title: 'קשר שדה–פוטנציאל',
        latex: '\\vec{E} = -\\nabla V \\quad ; \\quad V_B - V_A = -\\int_A^B \\vec{E}\\cdot d\\vec{r}',
        variables: 'V = פוטנציאל חשמלי (Volt)',
        updatedAt: Date.now()
      },
      {
        id: 'frm_demo_4', courseId: cPhys1, category: 'אנרגיה',
        title: 'עבודה של כוח',
        latex: 'W = \\int_{\\vec{r}_1}^{\\vec{r}_2} \\vec{F} \\cdot d\\vec{r} = \\Delta K',
        variables: 'W = עבודה (J) | K = אנרגיה קינטית',
        updatedAt: Date.now()
      },
      {
        id: 'frm_demo_5', courseId: cCalc2, category: 'נגזרות חלקיות',
        title: 'גרדיאנט',
        latex: '\\nabla f(x,y,z) = \\left(\\frac{\\partial f}{\\partial x},\\; \\frac{\\partial f}{\\partial y},\\; \\frac{\\partial f}{\\partial z}\\right)',
        variables: 'וקטור כיוון העלייה המקסימלית של f',
        updatedAt: Date.now()
      }
    ]
  };
}

// ---------- IndexedDB for Local Snapshot Images ----------
function openMediaIDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbPutMedia(id, dataUrl) {
  try {
    const db = await openMediaIDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put({ id, dataUrl, updatedAt: Date.now() });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) { console.warn('IDB put failed', e); }
}

async function idbGetMedia(id) {
  try {
    const db = await openMediaIDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(id);
      req.onsuccess = () => resolve(req.result?.dataUrl || null);
      req.onerror = () => reject(req.error);
    });
  } catch (e) { return null; }
}

async function idbDeleteMedia(id) {
  try {
    const db = await openMediaIDB();
    await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(id);
      tx.oncomplete = resolve;
      tx.onerror = resolve;
    });
  } catch (_) {}
}

async function idbGetAllMedia() {
  try {
    const db = await openMediaIDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  } catch (_) { return []; }
}

// ---------- Smart Firebase Config Parser ----------
export function parseFirebaseConfig(input) {
  if (!input) return null;
  if (typeof input === 'object' && input.apiKey && input.projectId) return input;
  const text = String(input).trim();
  if (!text) return null;

  // Try strict JSON first
  try {
    const obj = JSON.parse(text);
    if (obj && obj.apiKey && obj.projectId) return obj;
  } catch (_) {}

  // Try extracting JS object literal keys (handles `const firebaseConfig = { apiKey: "..." };`)
  const keys = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId', 'measurementId'];
  const extracted = {};
  for (const k of keys) {
    const re = new RegExp(`["']?${k}["']?\\s*:\\s*["'\`]([^"'\`]+)["'\`]`);
    const m = text.match(re);
    if (m) extracted[k] = m[1].trim();
  }
  if (extracted.apiKey && extracted.projectId) return extracted;
  return null;
}

// ---------- Share mode ----------
// Opening the app with ?share=1 (or #share) puts this device into share
// mode permanently (persisted in localStorage): the owner's embedded
// Firebase project is ignored, so friends who get the link never connect
// to the owner's cloud. They run fully local, or paste their OWN
// firebaseConfig in Settings. A custom config saved on the device always
// wins over the embedded one, even on later plain-link launches.
// (?share=0 clears share mode — owner recovery if he opens a share link
// on his own device.)
export function resolveFirebaseMode({ shareFlag = null, persistedShare = false, customConfig = null, embeddedConfig = null } = {}) {
  const share = shareFlag === true ? true : shareFlag === false ? false : !!persistedShare;
  if (customConfig) return { share, config: customConfig, source: 'custom' };
  if (share) return { share, config: null, source: 'share-local' };
  if (embeddedConfig && embeddedConfig.apiKey) return { share, config: embeddedConfig, source: 'embedded' };
  return { share, config: null, source: 'none' };
}

function readShareFlagFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search || '');
    const v = params.get('share');
    if (v !== null) return !(v === '0' || v.toLowerCase() === 'false');
    const hash = String(window.location.hash || '').replace(/^#/, '');
    if (hash === 'share' || hash.startsWith('share=') || hash.startsWith('share&')) {
      return !/^share=(0|false)/i.test(hash);
    }
  } catch (_) {}
  return null;
}

export function isShareMode() {
  const flag = readShareFlagFromUrl();
  try {
    if (flag === true) localStorage.setItem(SHARE_MODE_KEY, '1');
    if (flag === false) localStorage.removeItem(SHARE_MODE_KEY);
    if (flag !== null) return flag;
    return localStorage.getItem(SHARE_MODE_KEY) === '1';
  } catch (_) {
    return flag === true;
  }
}

export function getCustomFirebaseConfig() {
  try {
    const stored = localStorage.getItem(LOCAL_FB_CONFIG_KEY);
    if (stored) return parseFirebaseConfig(stored);
  } catch (_) {}
  return null;
}

export function getSavedFirebaseConfig() {
  isShareMode(); // persist/clear share flag from URL on first read
  const embedded = (typeof window !== 'undefined' && window.STUDYTRACK_FIREBASE_CONFIG) || null;
  return resolveFirebaseMode({
    shareFlag: readShareFlagFromUrl(),
    persistedShare: (() => { try { return localStorage.getItem(SHARE_MODE_KEY) === '1'; } catch (_) { return false; } })(),
    customConfig: getCustomFirebaseConfig(),
    embeddedConfig: embedded
  }).config;
}

export function saveFirebaseConfigLocal(cfg) {
  if (!cfg) {
    localStorage.removeItem(LOCAL_FB_CONFIG_KEY);
    return;
  }
  localStorage.setItem(LOCAL_FB_CONFIG_KEY, JSON.stringify(cfg));
}

// ---------- Main Store Singleton ----------
class DataStore {
  constructor() {
    this.state = this.loadLocal();
    this.listeners = new Set();
    this.statusListeners = new Set();

    // Cloud state
    this.fb = null; // loaded Firebase SDK modules
    this.fbApp = null;
    this.auth = null;
    this.db = null;
    this.user = null;
    this.unsubs = [];
    this.syncStatus = 'offline'; // 'offline' | 'syncing' | 'online' | 'error'
    this.syncMessage = 'מצב מקומי';
    this.onCloudPrompt = null; // callback when signed in to empty cloud with local data
  }

  loadLocal() {
    try {
      const raw = localStorage.getItem(LOCAL_DATA_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.years) && Array.isArray(parsed.semesters)) {
          return this.normalizeState(parsed);
        }
      }
    } catch (e) { console.warn('Failed reading local state', e); }
    const demo = this.normalizeState(createDemoState());
    this.persistLocal(demo);
    return demo;
  }

  normalizeState(s) {
    const out = {
      isDemo: Boolean(s.isDemo),
      prefs: s.prefs || { activeSemesterId: '', theme: 'dark' },
      years: Array.isArray(s.years) ? s.years : [],
      semesters: Array.isArray(s.semesters) ? s.semesters : [],
      courses: Array.isArray(s.courses) ? s.courses : [],
      assignments: Array.isArray(s.assignments) ? s.assignments : [],
      lessons: Array.isArray(s.lessons) ? s.lessons : [],
      resources: Array.isArray(s.resources) ? s.resources : [],
      formulas: Array.isArray(s.formulas) ? s.formulas : []
    };
    ensureYear2SemesterA(out);
    // Wiped-by-cloud state: seed ran before (v1 flag) but no courses left.
    if (out.prefs.seededYear2SemesterA && !out.prefs.seededYear2SemesterA_v2 && out.courses.length === 0) {
      recoverYear2SemesterA(out);
    }
    // One-time Drive lesson-summaries seed (local path; the cloud path
    // seeds the loaded cloud state in attachUserCloud and pushes it, so
    // Firestore listeners cannot wipe the seeded summaries).
    seedDriveSummaries(out);
    seedNotabilityExercises(out);
    if (!out.prefs.activeSemesterId && out.semesters.length > 0) {
      const active = out.semesters.find(x => !x.isArchived) || out.semesters[out.semesters.length - 1];
      out.prefs.activeSemesterId = active.id;
    }
    return out;
  }

  persistLocal(state = this.state) {
    try {
      localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('LocalStorage persist failed', e);
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  subscribeStatus(fn) {
    this.statusListeners.add(fn);
    return () => this.statusListeners.delete(fn);
  }

  emit() {
    this.persistLocal();
    for (const fn of this.listeners) fn(this.state);
  }

  setStatus(status, message) {
    this.syncStatus = status;
    this.syncMessage = message;
    for (const fn of this.statusListeners) fn({ status, message, user: this.user });
  }

  // ---------- CRUD helpers (Local + Firestore automatic sync) ----------
  async upsert(col, item) {
    if (!COLLECTIONS.includes(col)) throw new Error(`Unknown collection: ${col}`);
    const obj = { ...item, id: item.id || uid(col.slice(0, 3)), updatedAt: Date.now() };
    const list = this.state[col];
    const idx = list.findIndex(x => x.id === obj.id);
    if (idx >= 0) list[idx] = obj;
    else list.push(obj);
    this.emit();

    if (this.user && this.db && this.fb) {
      try {
        this.setStatus('syncing', 'מסנכרן...');
        await this.fb.setDoc(this.fb.doc(this.db, 'users', this.user.uid, col, obj.id), obj);
        this.setStatus('online', 'מסונכרן לענן');
      } catch (err) {
        console.error('Firestore upsert error:', err);
        this.setStatus('error', 'שגיאת סנכרון');
      }
    }
    return obj;
  }

  async upsertMany(col, items) {
    const saved = [];
    for (const item of items) {
      saved.push({ ...item, id: item.id || uid(col.slice(0, 3)), updatedAt: Date.now() });
    }
    const list = this.state[col];
    for (const obj of saved) {
      const idx = list.findIndex(x => x.id === obj.id);
      if (idx >= 0) list[idx] = obj;
      else list.push(obj);
    }
    this.emit();

    if (this.user && this.db && this.fb) {
      try {
        this.setStatus('syncing', 'מסנכרן...');
        const batch = this.fb.writeBatch(this.db);
        for (const obj of saved) {
          batch.set(this.fb.doc(this.db, 'users', this.user.uid, col, obj.id), obj);
        }
        await batch.commit();
        this.setStatus('online', 'מסונכרן לענן');
      } catch (err) {
        console.error('Firestore batch error:', err);
        this.setStatus('error', 'שגיאת סנכרון');
      }
    }
    return saved;
  }

  async remove(col, id) {
    this.state[col] = this.state[col].filter(x => x.id !== id);
    this.emit();

    if (this.user && this.db && this.fb) {
      try {
        await this.fb.deleteDoc(this.fb.doc(this.db, 'users', this.user.uid, col, id));
      } catch (err) {
        console.error('Firestore delete error:', err);
      }
    }
  }

  async updatePrefs(patch) {
    this.state.prefs = { ...this.state.prefs, ...patch };
    if (patch.theme) localStorage.setItem('studytrack_theme', patch.theme);
    this.emit();
    if (this.user && this.db && this.fb) {
      try {
        await this.fb.setDoc(this.fb.doc(this.db, 'users', this.user.uid, 'meta', 'prefs'), this.state.prefs, { merge: true });
      } catch (_) {}
    }
  }

  // ---------- Media (compressed snapshots: IDB + optional Firestore doc) ----------
  async saveMedia(dataUrl, existingId = null) {
    const id = existingId || uid('med');
    await idbPutMedia(id, dataUrl);
    if (this.user && this.db && this.fb) {
      try {
        await this.fb.setDoc(this.fb.doc(this.db, 'users', this.user.uid, 'media', id), {
          id, dataUrl, updatedAt: Date.now()
        });
      } catch (err) {
        console.warn('Firestore media upload failed (kept locally)', err);
      }
    }
    return id;
  }

  async getMedia(id) {
    if (!id) return null;
    const local = await idbGetMedia(id);
    if (local) return local;
    if (this.user && this.db && this.fb) {
      try {
        const snap = await this.fb.getDoc(this.fb.doc(this.db, 'users', this.user.uid, 'media', id));
        if (snap.exists() && snap.data().dataUrl) {
          await idbPutMedia(id, snap.data().dataUrl);
          return snap.data().dataUrl;
        }
      } catch (_) {}
    }
    return null;
  }

  async deleteMedia(id) {
    if (!id) return;
    await idbDeleteMedia(id);
    if (this.user && this.db && this.fb) {
      try {
        await this.fb.deleteDoc(this.fb.doc(this.db, 'users', this.user.uid, 'media', id));
      } catch (_) {}
    }
  }

  // ---------- Wipe Demo / Replace Full State ----------
  async replaceAllState(newState, syncToCloud = true) {
    const oldState = this.state;
    this.state = this.normalizeState(newState);
    this.emit();

    if (syncToCloud && this.user && this.db && this.fb) {
      await this.pushFullStateToCloud(this.state, oldState);
    }
  }

  async clearDemoData() {
    const empty = createEmptyState();
    empty.prefs.theme = this.state.prefs.theme || 'dark';
    await this.replaceAllState(empty, true);
  }

  async pushFullStateToCloud(stateObj = this.state, oldStateForCleanup = null) {
    if (!this.user || !this.db || !this.fb) return;
    this.setStatus('syncing', 'מעלה נתונים לענן...');
    try {
      const ops = [];
      for (const col of COLLECTIONS) {
        if (oldStateForCleanup && Array.isArray(oldStateForCleanup[col])) {
          const newIds = new Set((stateObj[col] || []).map(x => x.id));
          for (const oldItem of oldStateForCleanup[col]) {
            if (!newIds.has(oldItem.id)) {
              ops.push({ type: 'del', ref: this.fb.doc(this.db, 'users', this.user.uid, col, oldItem.id) });
            }
          }
        }
        for (const item of stateObj[col] || []) {
          ops.push({ type: 'set', ref: this.fb.doc(this.db, 'users', this.user.uid, col, item.id), data: item });
        }
      }
      ops.push({
        type: 'set',
        ref: this.fb.doc(this.db, 'users', this.user.uid, 'meta', 'prefs'),
        data: { ...stateObj.prefs, isDemo: Boolean(stateObj.isDemo) }
      });

      // Firestore batches limited to 500 ops
      for (let i = 0; i < ops.length; i += 400) {
        const batch = this.fb.writeBatch(this.db);
        for (const op of ops.slice(i, i + 400)) {
          if (op.type === 'del') batch.delete(op.ref);
          else batch.set(op.ref, op.data);
        }
        await batch.commit();
      }
      this.setStatus('online', 'מסונכרן לענן');
    } catch (err) {
      console.error('pushFullStateToCloud failed', err);
      this.setStatus('error', 'שגיאה בהעלאה לענן');
      throw err;
    }
  }

  // ---------- JSON Backup Export / Import ----------
  async exportBackupJSON(includeMedia = false) {
    const payload = {
      app: 'StudyTrack',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: this.state
    };
    if (includeMedia) {
      payload.media = await idbGetAllMedia();
    }
    return JSON.stringify(payload, null, 2);
  }

  async importBackupJSON(rawText) {
    const parsed = JSON.parse(rawText);
    const data = parsed.data || parsed;
    if (!data || !Array.isArray(data.years) || !Array.isArray(data.semesters) || !Array.isArray(data.courses)) {
      throw new Error('קובץ הגיבוי לא תקין או לא שייך ל-StudyTrack');
    }
    if (Array.isArray(parsed.media)) {
      for (const m of parsed.media) {
        if (m.id && m.dataUrl) await this.saveMedia(m.dataUrl, m.id);
      }
    }
    data.isDemo = false;
    await this.replaceAllState(data, true);
  }

  // ---------- Firebase Lazy Loader & Real-Time Sync ----------
  async initFirebase(configOverride = null) {
    const cfg = configOverride || getSavedFirebaseConfig();
    if (!cfg) {
      this.setStatus('offline', 'מצב מקומי');
      return { ok: false, reason: 'no_config' };
    }

    try {
      this.setStatus('syncing', 'מתחבר ל-Firebase...');
      const FB_VER = '10.12.2';
      const [appMod, authMod, fsMod] = await Promise.all([
        import(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-app.js`),
        import(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-auth.js`),
        import(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-firestore.js`)
      ]);

      this.fb = { ...appMod, ...authMod, ...fsMod };
      const existing = appMod.getApps();
      this.fbApp = existing.length ? existing[0] : appMod.initializeApp(cfg);
      this.auth = authMod.getAuth(this.fbApp);

      if (!this.db) {
        try {
          this.db = fsMod.initializeFirestore(this.fbApp, {
            localCache: fsMod.persistentLocalCache({
              tabManager: fsMod.persistentMultipleTabManager()
            })
          });
        } catch (_) {
          this.db = fsMod.getFirestore(this.fbApp);
        }
      }

      if (this._authUnsub) this._authUnsub();
      this._authUnsub = authMod.onAuthStateChanged(this.auth, async (user) => {
        this.detachSnapshots();
        this.user = user;
        if (user) {
          this.setStatus('syncing', 'טוען נתוני ענן...');
          await this.attachUserCloud(user);
        } else {
          this.setStatus('offline', 'לא מחובר לענן');
        }
      });

      return { ok: true };
    } catch (err) {
      console.error('Firebase init failed:', err);
      this.setStatus('error', 'שגיאת חיבור Firebase');
      return { ok: false, reason: err.message };
    }
  }

  detachSnapshots() {
    for (const u of this.unsubs) {
      try { u(); } catch (_) {}
    }
    this.unsubs = [];
  }

  async attachUserCloud(user) {
    try {
      // Initial check: is cloud completely empty while local has real data?
      const yearsSnap = await this.fb.getDocs(this.fb.collection(this.db, 'users', user.uid, 'years'));
      const cloudEmpty = yearsSnap.empty;

      if (cloudEmpty && this.state.years.length > 0) {
        // Seeded real courses must never be silently discarded just
        // because the local state still carries isDemo=true.
        const hasRealData = hasSeededYear2Courses(this.state) ||
          (this.state.courses || []).some(c => !String(c.id).startsWith('crs_demo'));
        if (this.onCloudPrompt) {
          const uploadLocal = await this.onCloudPrompt(this.state.isDemo, hasRealData);
          if (uploadLocal) {
            if (hasRealData) this.state.isDemo = false;
            await this.pushFullStateToCloud(this.state);
          } else {
            const clean = createEmptyState();
            await this.pushFullStateToCloud(clean);
          }
        } else {
          await this.pushFullStateToCloud(this.state);
        }
      }

      // One-time recovery (v2) BEFORE listeners attach, so an empty or
      // wiped cloud state cannot overwrite the restored courses: load
      // the cloud state, re-add missing seeded courses, push back.
      try {
        const cloudState = { isDemo: false, prefs: {} };
        for (const col of COLLECTIONS) {
          const snap = await this.fb.getDocs(this.fb.collection(this.db, 'users', user.uid, col));
          cloudState[col] = [];
          snap.forEach((d) => cloudState[col].push({ ...d.data(), id: d.id }));
        }
        const prefsSnap = await this.fb.getDoc(this.fb.doc(this.db, 'users', user.uid, 'meta', 'prefs'));
        if (prefsSnap.exists()) {
          cloudState.prefs = { ...prefsSnap.data() };
          if (typeof cloudState.prefs.isDemo === 'boolean') cloudState.isDemo = cloudState.prefs.isDemo;
        }
        let cloudChanged = false;
        if (!cloudState.prefs.seededYear2SemesterA_v2) {
          recoverYear2SemesterA(cloudState);
          cloudChanged = true;
        }
        // One-time Drive lesson-summaries seed on the cloud state,
        // pushed BEFORE listeners attach so they cannot wipe it.
        // If the flag is already in cloud prefs, this is a no-op and
        // deliberately deleted summaries stay deleted.
        if (!cloudState.prefs.seededDriveSummariesV1) {
          seedDriveSummaries(cloudState);
          cloudChanged = true;
        }
        // One-time Notability exercises seed on the cloud state, same
        // pattern: pushed BEFORE listeners so they cannot wipe it.
        if (!cloudState.prefs.seededNotabilityExercisesV1) {
          seedNotabilityExercises(cloudState);
          cloudChanged = true;
        }
        if (cloudChanged) {
          cloudState.isDemo = false;
          this.state = { ...this.state, ...cloudState };
          this.emit();
          await this.pushFullStateToCloud(cloudState);
        }
      } catch (err) {
        console.warn('Year2 semester A recovery check failed', err);
      }

      // Attach live listeners for every collection
      for (const col of COLLECTIONS) {
        const ref = this.fb.collection(this.db, 'users', user.uid, col);
        const unsub = this.fb.onSnapshot(ref, (snap) => {
          const arr = [];
          snap.forEach((docSnap) => arr.push({ ...docSnap.data(), id: docSnap.id }));
          this.state[col] = arr;
          this.emit();
          this.setStatus('online', 'מסונכרן לענן');
        }, (err) => {
          console.error(`Snapshot error (${col}):`, err);
          if (err.code === 'permission-denied') {
            this.setStatus('error', 'בדקו חוקי אבטחה ב-Firestore');
          } else {
            this.setStatus('error', 'ניתוק זמני מהענן');
          }
        });
        this.unsubs.push(unsub);
      }

      // Prefs listener
      const prefsRef = this.fb.doc(this.db, 'users', user.uid, 'meta', 'prefs');
      this.unsubs.push(this.fb.onSnapshot(prefsRef, (docSnap) => {
        if (docSnap.exists()) {
          const d = docSnap.data();
          this.state.prefs = { ...this.state.prefs, ...d };
          if (typeof d.isDemo === 'boolean') this.state.isDemo = d.isDemo;
          this.emit();
        }
      }, () => {}));

      this.setStatus('online', 'מסונכרן לענן');
    } catch (err) {
      console.error('attachUserCloud failed', err);
      this.setStatus('error', err.code === 'permission-denied' ? 'חסרה הרשאה ב-Firestore' : 'שגיאת טעינה מהענן');
    }
  }

  async signInEmail(email, password) {
    if (!this.auth) throw new Error('Firebase לא מוגדר');
    return await this.fb.signInWithEmailAndPassword(this.auth, email, password);
  }

  async signUpEmail(email, password) {
    if (!this.auth) throw new Error('Firebase לא מוגדר');
    return await this.fb.createUserWithEmailAndPassword(this.auth, email, password);
  }

  async resetPassword(email) {
    if (!this.auth) throw new Error('Firebase לא מוגדר');
    return await this.fb.sendPasswordResetEmail(this.auth, email);
  }

  async signInGoogle() {
    if (!this.auth) throw new Error('Firebase לא מוגדר');
    const provider = new this.fb.GoogleAuthProvider();
    return await this.fb.signInWithPopup(this.auth, provider);
  }

  async signOutCloud() {
    if (!this.auth) return;
    this.detachSnapshots();
    await this.fb.signOut(this.auth);
    this.user = null;
    this.setStatus('offline', 'התנתקת מהענן');
  }
}

export const store = new DataStore();

// Image compression helper (for snapshots & AI photos)
export function compressImageFile(file, maxDim = 960, quality = 0.68) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height / width) * maxDim);
            width = maxDim;
          } else {
            width = Math.round((width / height) * maxDim);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
