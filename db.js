// 저장소 모듈
// - firebase-config.js에 값이 있으면 Firebase(Firestore)에 저장합니다.
// - 값이 없으면 "체험 모드": 이 브라우저(localStorage)에만 저장합니다.
//
// Firestore 구조
//   ornaments/{id} : { classNo, nickname, ornament, createdAt }          ← 누구나 읽기 (트리 표시용)
//   letters/{id}   : { classNo, name, nickname, ornament, content, createdAt } ← 선생님만 읽기
const SDK = "https://www.gstatic.com/firebasejs/10.14.1";
const DEMO_KEY = "infor26-letters-demo";
const DEMO_TEACHER = "infor26-demo-teacher";

let mode = null;          // "firebase" | "demo"
let F = null;             // { db, auth, fs, au }
let user = null;
const authListeners = new Set();

class PlaceholderConfig extends Error {}

async function readConfig() {
  let text;
  try {
    const res = await fetch("./firebase-config.js", { cache: "no-store" });
    if (!res.ok) throw new Error(res.status);
    text = await res.text();
  } catch {
    throw new PlaceholderConfig();
  }
  const m = text.match(/\{[^{}]*apiKey[^{}]*\}/);
  if (!m) throw new PlaceholderConfig();
  let cfg;
  try { cfg = new Function(`return (${m[0]});`)(); } catch { throw new PlaceholderConfig(); }
  if (!cfg.projectId || /붙여넣기/.test(cfg.apiKey || "")) throw new PlaceholderConfig();
  return cfg;
}

export async function init() {
  if (mode) return mode;
  let cfg;
  try { cfg = await readConfig(); }
  catch (e) {
    if (e instanceof PlaceholderConfig) { mode = "demo"; user = demoUser(); return mode; }
    throw e;
  }
  let appMod, fs, au;
  try {
    [appMod, fs, au] = await Promise.all([
      import(`${SDK}/firebase-app.js`),
      import(`${SDK}/firebase-firestore.js`),
      import(`${SDK}/firebase-auth.js`),
    ]);
  } catch {
    throw new Error("Firebase에 연결하지 못했어요. 인터넷 연결을 확인하거나, 학교망에서 gstatic.com이 막혀 있는지 확인해 주세요.");
  }
  const app = appMod.initializeApp(cfg);
  F = { db: fs.getFirestore(app), auth: au.getAuth(app), fs, au };
  mode = "firebase";
  au.onAuthStateChanged(F.auth, (u) => { user = u; authListeners.forEach((cb) => cb(u)); });
  return mode;
}

export const getMode = () => mode;

export function friendly(e) {
  if (e?.code === "permission-denied") {
    return new Error(user
      ? "이 계정은 선생님 계정으로 등록되어 있지 않아요. firestore.rules의 이메일을 확인해 주세요."
      : "저장 권한이 없어요. 글자 수(이름 20자, 닉네임 8자, 편지 500자)를 확인해 주세요.");
  }
  if (e?.code === "unavailable") return new Error("인터넷 연결을 확인하고 다시 시도해 주세요.");
  if (e?.code === "auth/popup-closed-by-user") return new Error("로그인 창이 닫혔어요. 다시 시도해 주세요.");
  if (e?.code === "auth/unauthorized-domain") {
    return new Error("이 주소가 Firebase 승인된 도메인에 없어요. Authentication → 설정 → 승인된 도메인에 추가해 주세요.");
  }
  return e instanceof Error ? e : new Error(String(e));
}

/* ---------- 체험 모드(localStorage) ---------- */
function demoAll() {
  try { return JSON.parse(localStorage.getItem(DEMO_KEY)) || []; } catch { return []; }
}
function demoSave(list) {
  localStorage.setItem(DEMO_KEY, JSON.stringify(list));
  window.dispatchEvent(new Event("demo-change"));
}
function demoWatch(fn) {
  const run = () => fn(demoAll());
  run();
  const onStorage = (e) => { if (!e.key || e.key === DEMO_KEY) run(); };
  window.addEventListener("storage", onStorage);
  window.addEventListener("demo-change", run);
  return () => { window.removeEventListener("storage", onStorage); window.removeEventListener("demo-change", run); };
}
function demoUser() {
  return sessionStorage.getItem(DEMO_TEACHER) ? { email: "체험 모드 선생님", demo: true } : null;
}
const publicPart = ({ id, classNo, nickname, ornament, createdAt }) => ({ id, classNo, nickname, ornament, createdAt });

/* ---------- 공통 API ---------- */
const toMillis = (v) => (v && typeof v.toMillis === "function" ? v.toMillis() : (typeof v === "number" ? v : Date.now()));
const fromSnap = (snap) => snap.docs.map((d) => {
  const data = d.data({ serverTimestamps: "estimate" });
  return { id: d.id, ...data, createdAt: toMillis(data.createdAt) };
});

/** 한 반(또는 전체: classNo=null)의 오너먼트를 실시간으로 받아요. */
export function watchOrnaments(classNo, cb, onErr) {
  if (mode === "demo") {
    return demoWatch((all) => cb(all.filter((l) => classNo == null || l.classNo === classNo).map(publicPart)));
  }
  const { fs, db } = F;
  const col = fs.collection(db, "ornaments");
  const q = classNo == null ? col : fs.query(col, fs.where("classNo", "==", classNo));
  return fs.onSnapshot(q, (snap) => cb(fromSnap(snap)), (e) => onErr?.(friendly(e)));
}

export async function submitLetter({ classNo, name, nickname, ornament, content }) {
  if (mode === "demo") {
    const id = "demo-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    demoSave([...demoAll(), { id, classNo, name, nickname, ornament, content, createdAt: Date.now() }]);
    return id;
  }
  const { fs, db } = F;
  try {
    const ref = fs.doc(fs.collection(db, "letters"));
    const batch = fs.writeBatch(db);
    const ts = fs.serverTimestamp();
    batch.set(ref, { classNo, name, nickname, ornament, content, createdAt: ts });
    batch.set(fs.doc(db, "ornaments", ref.id), { classNo, nickname, ornament, createdAt: ts });
    await batch.commit();
    return ref.id;
  } catch (e) { throw friendly(e); }
}

/* ---------- 선생님 ---------- */
export const currentTeacher = () => user;

export function onAuth(cb) {
  authListeners.add(cb);
  return () => authListeners.delete(cb);
}

export async function teacherSignIn() {
  if (mode === "demo") {
    sessionStorage.setItem(DEMO_TEACHER, "1");
    user = demoUser();
    authListeners.forEach((cb) => cb(user));
    return;
  }
  try {
    await F.au.signInWithPopup(F.auth, new F.au.GoogleAuthProvider());
  } catch (e) { throw friendly(e); }
}

export async function teacherSignOut() {
  if (mode === "demo") {
    sessionStorage.removeItem(DEMO_TEACHER);
    user = null;
    authListeners.forEach((cb) => cb(null));
    return;
  }
  await F.au.signOut(F.auth);
}

/** 모든 편지(이름·내용 포함)를 실시간으로 받아요. 선생님만 가능. */
export function watchLetters(cb, onErr) {
  if (mode === "demo") return demoWatch(cb);
  const { fs, db } = F;
  return fs.onSnapshot(fs.collection(db, "letters"), (snap) => cb(fromSnap(snap)), (e) => onErr?.(friendly(e)));
}

export async function deleteLetter(id) {
  if (mode === "demo") { demoSave(demoAll().filter((l) => l.id !== id)); return; }
  const { fs, db } = F;
  try {
    const batch = fs.writeBatch(db);
    batch.delete(fs.doc(db, "letters", id));
    batch.delete(fs.doc(db, "ornaments", id));
    await batch.commit();
  } catch (e) { throw friendly(e); }
}

/** 체험 모드 전용: 예시 편지 채우기 / 모두 지우기 */
export function demoFill(samples) {
  if (mode !== "demo") return;
  const now = Date.now();
  demoSave([...demoAll(), ...samples.map((s, i) => ({
    id: "demo-s" + now.toString(36) + i, createdAt: now + i, ...s,
  }))]);
}
export function demoClear() { if (mode === "demo") demoSave([]); }
