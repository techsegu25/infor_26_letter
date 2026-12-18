(function () {
const db = window.DB;
const { ORNAMENTS, ornamentSVG, treeSVG, slotAt } = window.Tree;

/* ================= 설정 ================= */
const CLASSES = [1, 2, 3, 4, 5, 6, 7, 8];
const MAX_LEN = 500;
const TEACHER_TITLE = "정보 선생님";
const PROMPTS = [
  { icon: "🎮", text: "1년 동안 가장 재밌었던 활동" },
  { icon: "💡", text: "가장 기억에 남는 활동" },
  { icon: "😅", text: "아쉬웠던 점" },
  { icon: "💌", text: "선생님께 감사한 점" },
  { icon: "🙏", text: "선생님께 죄송한 점" },
  { icon: "🌱", text: "내년에 해 보고 싶은 것" },
];

/* ================= 도우미 ================= */
const $app = document.getElementById("app");
const $modal = document.getElementById("modal");
const $modalBody = $modal.querySelector(".modal-body");
const $toast = document.getElementById("toast");
let cleanups = [];
let modalKeyHandler = null;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const h = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content; };
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
const byTime = (a, b) => a.createdAt - b.createdAt || String(a.id).localeCompare(String(b.id));

function toast(msg, ms = 2600) {
  $toast.textContent = msg;
  $toast.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => $toast.classList.remove("show"), ms);
}

function openModal(html, { onKey, wide } = {}) {
  $modalBody.innerHTML = html;
  $modalBody.classList.toggle("wide", !!wide);
  $modal.hidden = false;
  document.body.classList.add("no-scroll");
  if (modalKeyHandler) document.removeEventListener("keydown", modalKeyHandler);
  modalKeyHandler = (e) => { if (e.key === "Escape") closeModal(); else onKey?.(e); };
  document.addEventListener("keydown", modalKeyHandler);
}
function closeModal() {
  $modal.hidden = true;
  $modalBody.innerHTML = "";
  document.body.classList.remove("no-scroll");
  if (modalKeyHandler) document.removeEventListener("keydown", modalKeyHandler);
  modalKeyHandler = null;
}
$modal.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) closeModal(); });

/* ================= 트리 그리기 ================= */
/**
 * @param el  .tree 요소
 * @param items 오너먼트 목록 (createdAt 순서대로 자리 배정)
 * @param opts { onPick(item, index), mine:Set, read:Set, mini:boolean }
 */
function renderTree(el, items, opts = {}) {
  if (!el.querySelector(".tree-svg")) {
    el.innerHTML = treeSVG() + `<div class="orn-layer"></div>`;
  }
  const layer = el.querySelector(".orn-layer");
  const seen = new Set((el.dataset.seen || "").split(",").filter(Boolean));
  const first = !el.dataset.seen;
  layer.innerHTML = "";
  const crowded = !opts.mini && items.length > 31;
  el.style.setProperty("--orn-size", crowded ? "7.2cqw" : "9cqw");
  el.style.setProperty("--nick-size", crowded ? "1.9cqw" : "2.3cqw");
  items.forEach((it, i) => {
    const { x, y } = slotAt(i);
    const b = document.createElement(opts.mini ? "span" : "button");
    b.className = "orn";
    if (opts.mine?.has(it.id)) b.classList.add("mine");
    if (opts.read?.has(it.id)) b.classList.add("read");
    if (!first && !seen.has(it.id)) b.classList.add("pop");
    b.style.left = (x / 400) * 100 + "%";
    b.style.top = (y / 500) * 100 + "%";
    b.style.setProperty("--sway", ((i * 37) % 7) * 0.3 + "s");
    if (opts.mini) {
      b.innerHTML = ornamentSVG(it.ornament);
    } else {
      b.type = "button";
      b.title = it.nickname;
      b.setAttribute("aria-label", `${it.nickname}의 오너먼트`);
      b.innerHTML = `${ornamentSVG(it.ornament)}<span class="nick">${esc(it.nickname)}</span>`;
      b.addEventListener("click", () => opts.onPick?.(it, i));
    }
    layer.appendChild(b);
  });
  el.dataset.seen = items.map((i) => i.id).join(",") || " ";
}

/* ================= 라우터 ================= */
function route() {
  cleanups.forEach((f) => { try { f(); } catch {} });
  cleanups = [];
  closeModal();
  window.scrollTo(0, 0);
  const [page, arg] = location.hash.replace(/^#\/?/, "").split("/");
  const n = Number(arg);
  const okClass = CLASSES.includes(n);
  if (page === "class" && okClass) return viewClass(n);
  if (page === "write" && okClass) return viewWrite(n);
  if (page === "teacher") return viewTeacher(okClass ? n : null);
  return viewHome();
}

/* ================= 첫 화면 ================= */
function viewHome() {
  $app.replaceChildren(h(`
    <header class="hero">
      <p class="eyebrow">2026 정보 시간 · 한 해 마무리</p>
      <h1>우리 반 편지 트리 🎄</h1>
      <p class="lead">1년 동안의 정보 시간을 돌아보며 선생님께 편지를 써 주세요.<br/>
        편지를 보내면 우리 반 트리에 <b>내 오너먼트</b>가 하나 달려요!</p>
    </header>
    <section class="class-grid" aria-label="반 고르기">
      ${CLASSES.map((c) => `
        <a class="class-card" href="#/class/${c}">
          <span class="class-no">${c}<small>반</small></span>
          <span class="class-count" data-count="${c}">🎁 …</span>
        </a>`).join("")}
    </section>
    <footer class="home-foot"><a class="teacher-link" href="#/teacher">👩‍🏫 선생님 화면</a></footer>
  `));
  const unsub = db.watchOrnaments(null, (list) => {
    CLASSES.forEach((c) => {
      const el = $app.querySelector(`[data-count="${c}"]`);
      if (el) el.textContent = `🎁 오너먼트 ${list.filter((o) => o.classNo === c).length}개`;
    });
  }, () => {});
  cleanups.push(unsub);
}

/* ================= 반 트리 (학생) ================= */
function viewClass(n) {
  $app.replaceChildren(h(`
    <nav class="topbar">
      <a class="back" href="#/">← 반 고르기</a>
      <span class="topbar-title">${n}반 트리</span>
      <span></span>
    </nav>
    <section class="tree-stage">
      <p class="tree-count" id="count">오너먼트를 불러오는 중…</p>
      <div class="tree" id="tree"></div>
    </section>
    <div class="cta-wrap">
      <a class="btn btn-primary btn-big" href="#/write/${n}">✉️ 선생님께 편지 쓰기</a>
      <p class="hint">트리에는 <b>닉네임</b>만 보여요. 편지 내용은 선생님만 볼 수 있어요.</p>
    </div>
  `));
  const tree = $app.querySelector("#tree");
  const count = $app.querySelector("#count");
  const mine = new Set(store.get("infor26-mine", []));
  const unsub = db.watchOrnaments(n, (list) => {
    list.sort(byTime);
    count.textContent = list.length ? `🎁 ${list.length}개의 마음이 모였어요` : "아직 오너먼트가 없어요. 첫 번째로 달아 볼까요?";
    renderTree(tree, list, {
      mine,
      onPick: (it) => toast(mine.has(it.id)
        ? `⭐ ${it.nickname} — 내가 단 오너먼트예요! 선생님이 함께 읽어 주실 거예요.`
        : `🔒 ${it.nickname}의 편지는 선생님이 함께 읽어 주실 거예요.`),
    });
  }, (e) => { count.textContent = e.message; });
  cleanups.push(unsub);
}

/* ================= 편지 쓰기 ================= */
function viewWrite(n) {
  const draftKey = `infor26-draft-${n}`;
  const draft = store.get(draftKey, {});
  const sentBefore = store.get("infor26-sent", []).includes(n);
  $app.replaceChildren(h(`
    <nav class="topbar">
      <a class="back" href="#/class/${n}">← ${n}반 트리</a>
      <span class="topbar-title">편지 쓰기</span>
      <span></span>
    </nav>
    <form class="write" id="form" autocomplete="off" novalidate>
      ${sentBefore ? `<p class="notice">이 기기에서 이미 ${n}반 편지를 보냈어요. 한 번 더 보내면 오너먼트가 하나 더 달려요.</p>` : ""}
      <div class="who">
        <label class="field">
          <span class="field-label">닉네임 <em>트리에 보여요</em></span>
          <input id="nickname" maxlength="8" placeholder="예) 코딩왕, 별빛토끼" value="${esc(draft.nickname)}" required />
          <span class="field-help">최대 8자</span>
        </label>
        <label class="field">
          <span class="field-label">내 이름 <em>편지 맨 아래에 가려져요</em></span>
          <input id="name" maxlength="20" placeholder="예) 홍길동" value="${esc(draft.name)}" required />
          <span class="field-help">선생님만 열어 볼 수 있어요</span>
        </label>
      </div>

      <fieldset class="field">
        <legend class="field-label">오너먼트 고르기</legend>
        <div class="orn-pick">
          ${ORNAMENTS.map((o, i) => `
            <label class="orn-opt" title="${o.label}">
              <input type="radio" name="ornament" value="${o.id}" ${(draft.ornament ? draft.ornament === o.id : i === 0) ? "checked" : ""} />
              <span class="orn-face">${ornamentSVG(o.id)}</span>
              <span class="orn-name">${o.label}</span>
            </label>`).join("")}
        </div>
      </fieldset>

      <div class="field">
        <span class="field-label">이런 이야기를 써 보세요 <em>누르면 편지에 제목이 들어가요</em></span>
        <div class="prompts">
          ${PROMPTS.map((p, i) => `<button type="button" class="chip" data-p="${i}">${p.icon} ${p.text}</button>`).join("")}
        </div>
      </div>

      <div class="paper">
        <div class="paper-head">To. ${TEACHER_TITLE}께</div>
        <textarea id="content" maxlength="${MAX_LEN}" rows="11"
          placeholder="1년 동안 정보 시간은 어땠나요?&#10;재밌었던 활동, 기억에 남는 순간, 아쉬웠던 점, 선생님께 하고 싶은 말을 자유롭게 써 주세요.">${esc(draft.content)}</textarea>
        <div class="paper-foot">
          <span class="from">From. <span class="from-box">이름은 가려져요</span></span>
          <span class="counter" id="counter">0 / ${MAX_LEN}</span>
        </div>
      </div>

      <p class="error" id="error" role="alert"></p>
      <button class="btn btn-primary btn-big" id="submit" type="submit">🎄 트리에 달기</button>
      <p class="hint">작성 중인 내용은 이 기기에 자동으로 임시 저장돼요.</p>
    </form>
  `));

  const form = $app.querySelector("#form");
  const $nick = form.querySelector("#nickname");
  const $name = form.querySelector("#name");
  const $content = form.querySelector("#content");
  const $counter = form.querySelector("#counter");
  const $error = form.querySelector("#error");
  const $submit = form.querySelector("#submit");
  const ornament = () => form.querySelector('input[name="ornament"]:checked')?.value || "red";

  const saveDraft = () => store.set(draftKey, { nickname: $nick.value, name: $name.value, content: $content.value, ornament: ornament() });
  const updateCount = () => {
    const len = $content.value.length;
    $counter.textContent = `${len} / ${MAX_LEN}`;
    $counter.classList.toggle("near", len >= MAX_LEN * 0.9);
  };
  updateCount();
  form.addEventListener("input", () => { updateCount(); saveDraft(); $error.textContent = ""; });
  form.addEventListener("change", saveDraft);

  form.querySelectorAll(".chip").forEach((chip) => chip.addEventListener("click", () => {
    const p = PROMPTS[Number(chip.dataset.p)];
    const v = $content.value;
    const pos = $content.selectionStart ?? v.length;
    const before = v.slice(0, pos), after = v.slice(pos);
    const insert = `${before && !before.endsWith("\n") ? "\n" : ""}${p.icon} ${p.text}\n`;
    if (v.length + insert.length > MAX_LEN) { toast("글자 수가 꽉 찼어요!"); return; }
    $content.value = before + insert + after;
    const caret = (before + insert).length;
    $content.focus();
    $content.setSelectionRange(caret, caret);
    chip.classList.add("used");
    updateCount(); saveDraft();
  }));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nickname = $nick.value.trim();
    const name = $name.value.trim();
    const content = $content.value.trim();
    if (!nickname) { $error.textContent = "트리에 보일 닉네임을 써 주세요."; $nick.focus(); return; }
    if (!name) { $error.textContent = "내 이름을 써 주세요. (선생님만 볼 수 있어요)"; $name.focus(); return; }
    if (content.length < 10) { $error.textContent = "편지를 조금만 더 써 주세요. (10자 이상)"; $content.focus(); return; }
    if (!confirm(`${n}반 트리에 '${nickname}' 오너먼트로 편지를 보낼까요?\n보낸 뒤에는 고칠 수 없어요.`)) return;
    $submit.disabled = true;
    $submit.textContent = "보내는 중… 🎁";
    try {
      const id = await db.submitLetter({ classNo: n, name, nickname, ornament: ornament(), content });
      store.set("infor26-mine", [...store.get("infor26-mine", []), id]);
      store.set("infor26-sent", [...new Set([...store.get("infor26-sent", []), n])]);
      store.del(draftKey);
      location.hash = `#/class/${n}`;
      setTimeout(() => toast("🎉 트리에 내 오너먼트가 달렸어요! 반짝이는 게 내 거예요."), 200);
    } catch (err) {
      $error.textContent = err.message || "보내지 못했어요. 다시 시도해 주세요.";
      $submit.disabled = false;
      $submit.textContent = "🎄 트리에 달기";
    }
  });
}

/* ================= 선생님 화면 ================= */
function viewTeacher(n) {
  const user = db.currentTeacher();
  if (!user) return teacherLogin();

  $app.replaceChildren(h(`
    <nav class="topbar">
      <a class="back" href="${n ? "#/teacher" : "#/"}">← ${n ? "전체 반" : "처음으로"}</a>
      <span class="topbar-title">👩‍🏫 선생님 화면</span>
      <span class="topbar-right">
        <button class="btn btn-ghost btn-sm" id="csv" type="button">CSV 내려받기</button>
        <button class="btn btn-ghost btn-sm" id="logout" type="button">로그아웃</button>
      </span>
    </nav>
    <div class="tabs" role="tablist">
      <a class="tab ${n ? "" : "on"}" href="#/teacher">전체</a>
      ${CLASSES.map((c) => `<a class="tab ${n === c ? "on" : ""}" href="#/teacher/${c}">${c}반 <b data-tc="${c}">0</b></a>`).join("")}
    </div>
    <div id="teacher-main"></div>
  `));
  const main = $app.querySelector("#teacher-main");
  let letters = [];
  const readKey = "infor26-read";
  const read = new Set(store.get(readKey, []));

  $app.querySelector("#logout").addEventListener("click", async () => { await db.teacherSignOut(); route(); });
  $app.querySelector("#csv").addEventListener("click", () => downloadCSV(letters));

  if (n) {
    main.replaceChildren(h(`
      <section class="tree-stage teacher">
        <p class="tree-count" id="count"></p>
        <div class="tree" id="tree"></div>
        <p class="hint">오너먼트를 누르면 편지가 열려요 · 편지 창에서 ← → 키로 넘길 수 있어요</p>
      </section>`));
  } else {
    main.replaceChildren(h(`
      <p class="overview-lead" id="total"></p>
      <section class="overview">
        ${CLASSES.map((c) => `
          <a class="mini-card" href="#/teacher/${c}">
            <div class="tree mini" data-mini="${c}"></div>
            <div class="mini-info"><b>${c}반</b><span data-mc="${c}">0통</span></div>
          </a>`).join("")}
      </section>
      ${db.getMode() === "demo" ? `
        <div class="demo-tools">
          <button class="btn btn-ghost btn-sm" id="fill" type="button">예시 편지 채우기</button>
          <button class="btn btn-ghost btn-sm" id="clear" type="button">체험 편지 모두 지우기</button>
        </div>` : ""}
    `));
    main.querySelector("#fill")?.addEventListener("click", () => db.demoFill(sampleLetters()));
    main.querySelector("#clear")?.addEventListener("click", () => { if (confirm("체험 모드 편지를 모두 지울까요?")) db.demoClear(); });
  }

  const draw = () => {
    CLASSES.forEach((c) => {
      const k = letters.filter((l) => l.classNo === c).length;
      const tc = $app.querySelector(`[data-tc="${c}"]`); if (tc) tc.textContent = k;
      const mc = $app.querySelector(`[data-mc="${c}"]`); if (mc) mc.textContent = `${k}통`;
      const mini = $app.querySelector(`[data-mini="${c}"]`);
      if (mini) renderTree(mini, letters.filter((l) => l.classNo === c), { mini: true });
    });
    const total = $app.querySelector("#total");
    if (total) total.textContent = `지금까지 모두 ${letters.length}통의 편지가 도착했어요 💌`;
    if (n) {
      const list = letters.filter((l) => l.classNo === n);
      const readCount = list.filter((l) => read.has(l.id)).length;
      $app.querySelector("#count").textContent = list.length
        ? `${n}반 · 편지 ${list.length}통 (읽은 편지 ${readCount}통)`
        : `${n}반에는 아직 편지가 없어요.`;
      renderTree($app.querySelector("#tree"), list, {
        read,
        onPick: (_, i) => openLetter(list, i, read, readKey, draw),
      });
    }
  };

  const unsub = db.watchLetters((list) => {
    letters = list.sort(byTime);
    draw();
  }, (e) => {
    main.replaceChildren(h(`<div class="panel"><p class="error">${esc(e.message)}</p>
      <button class="btn btn-ghost" id="relogin" type="button">다른 계정으로 로그인</button></div>`));
    main.querySelector("#relogin").addEventListener("click", async () => { await db.teacherSignOut(); route(); });
  });
  cleanups.push(unsub);
}

function teacherLogin() {
  const demo = db.getMode() === "demo";
  $app.replaceChildren(h(`
    <nav class="topbar"><a class="back" href="#/">← 처음으로</a><span class="topbar-title">👩‍🏫 선생님 화면</span><span></span></nav>
    <div class="panel login">
      <div class="login-icon">🎄</div>
      <h2>선생님 로그인</h2>
      <p>편지 내용과 학생 이름은 선생님만 볼 수 있어요.</p>
      <button class="btn btn-primary btn-big" id="login" type="button">${demo ? "체험 모드로 들어가기" : "Google 계정으로 로그인"}</button>
      <p class="error" id="login-error"></p>
    </div>
  `));
  $app.querySelector("#login").addEventListener("click", async () => {
    try { await db.teacherSignIn(); } catch (e) { $app.querySelector("#login-error").textContent = e.message; }
  });
  const off = db.onAuth((u) => { if (u) route(); });
  cleanups.push(off);
}

/* ---------- 편지 읽기 ---------- */
function openLetter(list, index, read, readKey, redraw) {
  let i = index;
  const show = () => {
    const l = list[i];
    if (!l) { closeModal(); return; }
    read.add(l.id);
    store.set(readKey, [...read]);
    openModal(`
      <button class="modal-x" data-close aria-label="닫기">✕</button>
      <article class="letter">
        <header class="letter-head">
          <span class="letter-orn">${ornamentSVG(l.ornament)}</span>
          <span class="letter-nick">${esc(l.nickname)}</span>
          <span class="letter-meta">${l.classNo}반 · ${i + 1} / ${list.length}</span>
        </header>
        <p class="letter-to">To. ${TEACHER_TITLE}께</p>
        <div class="letter-content">${esc(l.content)}</div>
        <footer class="letter-from">
          <span>From.</span>
          <button class="name-box" type="button" aria-pressed="false" title="클릭하면 이름이 보여요">
            <span class="name-cover">🎁 눌러서 이름 보기</span>
            <span class="name-real">${esc(l.name)}</span>
          </button>
        </footer>
      </article>
      <div class="letter-nav">
        <button class="btn btn-ghost" id="prev" type="button" ${i === 0 ? "disabled" : ""}>◀ 이전 편지</button>
        <button class="btn btn-danger btn-sm" id="del" type="button">삭제</button>
        <button class="btn btn-ghost" id="next" type="button" ${i === list.length - 1 ? "disabled" : ""}>다음 편지 ▶</button>
      </div>
    `, {
      wide: true,
      onKey: (e) => {
        if (e.key === "ArrowLeft" && i > 0) { i--; show(); }
        if (e.key === "ArrowRight" && i < list.length - 1) { i++; show(); }
      },
    });
    const box = $modalBody.querySelector(".name-box");
    box.addEventListener("click", () => {
      const on = box.classList.toggle("open");
      box.setAttribute("aria-pressed", String(on));
    });
    $modalBody.querySelector("#prev").addEventListener("click", () => { i--; show(); });
    $modalBody.querySelector("#next").addEventListener("click", () => { i++; show(); });
    $modalBody.querySelector("#del").addEventListener("click", async () => {
      if (!confirm(`'${l.nickname}'의 편지를 삭제할까요? 되돌릴 수 없어요.`)) return;
      try { await db.deleteLetter(l.id); closeModal(); toast("편지를 삭제했어요."); }
      catch (e) { toast(e.message); }
    });
    redraw();
  };
  show();
}

/* ---------- CSV ---------- */
function downloadCSV(letters) {
  if (!letters.length) { toast("아직 편지가 없어요."); return; }
  const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = [["반", "닉네임", "이름", "오너먼트", "편지", "보낸 시각"]]
    .concat([...letters].sort((a, b) => a.classNo - b.classNo || byTime(a, b))
      .map((l) => [l.classNo, l.nickname, l.name, l.ornament, l.content, new Date(l.createdAt).toLocaleString("ko-KR")]));
  const csv = "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = "정보시간_연말편지.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ---------- 체험 모드 예시 ---------- */
function sampleLetters() {
  const nicks = ["코딩왕", "별빛토끼", "마이크로빗", "버그헌터", "픽셀곰", "엔트리고수", "알고리즘", "눈사람", "와이파이", "초코칩", "깃허브", "배터리"];
  const texts = [
    "🎮 1년 동안 가장 재밌었던 활동\n마이크로비트로 게임 만든 게 제일 재밌었어요! 친구랑 버튼 눌러서 대결했던 게 기억나요.\n💌 선생님께 감사한 점\n코드가 안 돌아갈 때마다 와서 같이 봐 주셔서 감사했어요.",
    "💡 가장 기억에 남는 활동\n데이터 편향 수업이요. AI도 틀릴 수 있다는 게 신기했어요.\n🙏 선생님께 죄송한 점\n수업 시간에 몰래 다른 사이트 들어간 적 있어요… 죄송합니다 😅",
    "😅 아쉬웠던 점\n프로젝트 발표를 더 잘하고 싶었는데 긴장해서 말을 빨리 했어요.\n🌱 내년에 해 보고 싶은 것\n제 웹사이트를 직접 만들어 보고 싶어요!",
    "선생님 1년 동안 감사했습니다! 정보 시간이 제일 기다려지는 시간이었어요. 내년에도 선생님 수업 듣고 싶어요 🎄",
  ];
  const orns = ORNAMENTS.map((o) => o.id);
  const out = [];
  CLASSES.forEach((c) => {
    const k = 3 + ((c * 5) % 9);
    for (let j = 0; j < k; j++) {
      out.push({
        classNo: c,
        nickname: nicks[(c + j * 3) % nicks.length],
        name: `학생${c}-${j + 1}`,
        ornament: orns[(c + j) % orns.length],
        content: texts[(c + j) % texts.length],
      });
    }
  });
  return out;
}

/* ================= 눈 내리기 ================= */
function startSnow() {
  const cv = document.getElementById("snow");
  const ctx = cv.getContext("2d");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let W, H, flakes;
  const resize = () => {
    W = cv.width = innerWidth; H = cv.height = innerHeight;
    flakes = Array.from({ length: Math.min(110, Math.round(W / 12)) }, () => ({
      x: Math.random() * W, y: Math.random() * H, r: 0.8 + Math.random() * 2.4, s: 0.3 + Math.random() * 0.9, d: Math.random() * Math.PI * 2,
    }));
  };
  resize();
  addEventListener("resize", resize);
  const tick = () => {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,.85)";
    for (const f of flakes) {
      f.y += f.s; f.d += 0.01; f.x += Math.sin(f.d) * 0.4;
      if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    }
    requestAnimationFrame(tick);
  };
  tick();
}

/* ================= 시작 ================= */
(async () => {
  startSnow();
  try {
    const mode = await db.init();
    document.getElementById("demo-banner").hidden = mode !== "demo";
  } catch (e) {
    $app.innerHTML = `<div class="panel"><p class="error">${esc(e.message)}</p></div>`;
    return;
  }
  addEventListener("hashchange", route);
  route();
})();
})();
