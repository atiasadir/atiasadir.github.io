(() => {
  "use strict";
  const U = window.EitanUtil;
  const Q = window.EitanQuestions;
  const S = window.EitanSvg;
  const { esc, shuffle, formatTime, todayISO, yesterdayISO } = U;
  const KEY = "eitan_enrichment_v1";
  const app = document.getElementById("app");

  const FISH = [
    { id: "gold", name: "דג זהב", need: "סיום סבב תרגול ראשון" },
    { id: "carp", name: "קרפיון האגם", need: "השלמת תחנת השברים" },
    { id: "salmon", name: "סלמון הים", need: "השלמת תחנת האחוזים" },
    { id: "sail", name: "דג המפרש", need: "השלמת ליגת השברים והאחוזים" },
    { id: "eel", name: "צלופח החידות", need: "השלמת תחנת החידות" },
    { id: "reef", name: "דג השונית", need: "השלמת מדעי הים" },
    { id: "matter", name: "דג החומרים", need: "השלמת חומרים, פיזיקה וכוחות" },
    { id: "heart", name: "דג הלב", need: "השלמת גוף האדם" },
    { id: "geo", name: "דג הגיאומטריה", need: "השלמת גיאומטריה וסטטיסטיקה" },
    { id: "sword", name: "דג החרב", need: "סיום גמר הגביע" }
  ];

  const PLAN = [
    { phase: "שבועות 1–4: חיזוק עיקרי וחידות", note: "20–25 דקות, 3–4 פעמים בשבוע. שברים, אחוזים וחידות לפני הכול.", weeks: [
      { id: "w1", title: "שבוע 1 — שברים", tasks: ["לתרגל זיהוי שברים באיורים", "לתרגל שברים שווים והשוואה", "לפתור 3 בעיות מילוליות של גולים ודגים"] },
      { id: "w2", title: "שבוע 2 — אחוזים", tasks: ["לתרגל לוח מאה ומד דיוק", "לחשב 10%, 25% ו־50% ממספרים", "לפתור בעיית הנחה או סטטיסטיקת משחק"] },
      { id: "w3", title: "שבוע 3 — שברים ואחוזים", tasks: ["להמיר בין שבר, אחוז ועשרוני", "להשוות 3/4 מול 70%", "לעשות מחצית מהירה אחת"] },
      { id: "w4", title: "שבוע 4 — חידות", tasks: ["לפתור חידות דירוג ומאזניים", "לתרגל סדרות והסקה", "לחזור על טעויות מהשבועות הקודמים"] }
    ]},
    { phase: "שבועות 5–8: מדעים, חומרים והעשרה", note: "25 דקות. ים, חומרים ותכונות חומרים, גוף האדם, גיאומטריה וגמר גביע.", weeks: [
      { id: "w5", title: "שבוע 5 — ים ודגים", tasks: ["ללמוד זימים, סנפירים ושלפוחית שחייה", "להשוות דג לדולפין וללווייתן", "לעבור על מחזור המים ושרשרת המזון"] },
      { id: "w6", title: "שבוע 6 — חומרים ופיזיקה", tasks: ["לתרגל מוצק, נוזל, גז ושינויי מצב", "לבדוק ציפה: מצוף מול משקולת", "לתרגל מוליכות, מסיסות ומגנטיות"] },
      { id: "w7", title: "שבוע 7 — גוף וחשיבה מדעית", tasks: ["לחזור על לב, ריאות ושרירים", "לקרוא גרף עמודות", "לתכנן ניסוי מבוקר עם משתנה אחד"] },
      { id: "w8", title: "שבוע 8 — גיאומטריה וגמר", tasks: ["לחשב היקף ושטח של מגרש ואגם", "לפתור טורניר של 4 קבוצות", "לסיים גמר גביע ולחזק נושא חלש"] }
    ]}
  ];

  const fresh = () => ({
    stars: 0,
    goals: 0,
    trophies: 0,
    streak: 0,
    lastPlay: "",
    best: {},
    done: {},
    fish: {},
    stats: {},
    sessions: [],
    plan: {}
  });

  let save = fresh();
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || "null");
    if (p && typeof p === "object") save = Object.assign(fresh(), p);
  } catch {}

  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {}
  }

  function touchStreak() {
    const today = todayISO();
    if (save.lastPlay === today) return;
    save.streak = save.lastPlay === yesterdayISO() ? (save.streak || 0) + 1 : 1;
    save.lastPlay = today;
  }

  function unlockFish() {
    if (save.sessions.some((s) => s.kind === "practice")) save.fish.gold = true;
    if (save.done.fractions) save.fish.carp = true;
    if (save.done.percentages) save.fish.salmon = true;
    if (save.done.bridge) save.fish.sail = true;
    if (save.done.riddles) save.fish.eel = true;
    if (save.done.ocean) save.fish.reef = true;
    if (save.done.physics) save.fish.matter = true;
    if (save.done.body) save.fish.heart = true;
    if (save.done.geometry) save.fish.geo = true;
  }

  const fishCount = () => FISH.filter((f) => save.fish[f.id]).length;
  const stationById = (id) => Q.STATIONS.find((s) => s.id === id);

  let view = "home";
  let practice = null;
  let tourney = null;
  let timerId = null;

  function topbar() {
    const items = [["home", "תחנות האתגר"], ["tourney", "טורניר האלופים"], ["track", "המסלול שלי"], ["parents", "אזור הורים"]];
    const active = (id) => view === id || (view === "practice" && id === "home") || ((view === "tourney" || view === "tourneyrun") && id === "tourney");
    return `<header class="topbar"><div class="brand"><span>⚽</span><b>המסע של איתן</b></div><div class="stats"><span class="chip">⭐ ${save.stars}</span><span class="chip">⚽ ${save.goals}</span><span class="chip">🏆 ${save.trophies}</span><span class="chip">🔥 ${save.streak || 0}</span></div></header>
      <nav class="nav">${items.map(([id, label]) => `<button class="${active(id) ? "active" : ""}" data-nav="${id}">${label}</button>`).join("")}</nav>`;
  }

  function bindNav() {
    document.querySelectorAll("[data-nav]").forEach((b) => {
      b.onclick = () => {
        if (tourney && tourney.active && !confirm("לצאת מהטורניר? ההתקדמות הנוכחית לא תישמר.")) return;
        stopTimer();
        tourney = null;
        practice = null;
        view = b.dataset.nav;
        render();
      };
    });
  }

  function scrollTop() { window.scrollTo({ top: 0, behavior: "instant" }); }

  function confetti(n) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const palette = ["#f0c14b", "#1f8a4c", "#4aa3c7", "#e85d4c"];
    for (let i = 0; i < n; i++) {
      const el = document.createElement("i");
      el.className = "confetti";
      el.style.left = Math.random() * 100 + "vw";
      el.style.setProperty("--cc", palette[i % 4]);
      el.style.animationDelay = Math.random() * 0.4 + "s";
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 2300);
    }
  }

  function renderHome() {
    view = "home";
    const doneN = Q.STATIONS.filter((s) => save.done[s.id]).length;
    app.innerHTML = topbar() + `
      <section class="hero"><div class="hero-copy"><div class="small">כיתה ג׳ • מחונן • כדורגל, דיג ואתגר</div><h1>מוכן למסע, איתן?</h1><p>שמונה תחנות אתגר: שברים, אחוזים, חידות, מדעי הים, חומרים ותכונות חומרים, גוף האדם וגיאומטריה. צוברים כוכבים, גולים, גביעים ודגים נדירים.</p><div class="hero-actions"><button class="btn" id="goTourney">🏆 טורניר האלופים</button><button class="btn secondary" id="goTrack">📅 המסלול שלי</button></div></div><div class="hero-art">${S.heroScene()}</div></section>
      <div class="section-head"><h2>תחנות האתגר</h2><span class="muted">${doneN} מתוך 8 הושלמו</span></div>
      <div class="map-grid">${Q.STATIONS.map((w) => {
        const done = !!save.done[w.id];
        const best = save.best[w.id] || 0;
        const core = w.badge === "חיזוק עיקרי";
        return `<button class="world ${done ? "done" : ""}" data-world="${w.id}" style="--p1:${w.color[0]};--p2:${w.color[1]};--glow:${w.color[2]}"><div class="orb" aria-hidden="true">${w.symbol}</div><span class="badge ${core ? "core" : ""}">${esc(w.badge)}</span><strong>${esc(w.name)}</strong><div class="desc">${esc(w.desc)}</div><span class="status">${done ? "🏆 הושלם · ⭐ " + best : "תרגול · ⭐ " + best}</span></button>`;
      }).join("")}</div>
      <section class="panel"><h2>אוסף הדגים הנדירים</h2><div class="fish-row">${FISH.map((f) => `<span class="collect ${save.fish[f.id] ? "" : "locked"}">${save.fish[f.id] ? "🐟" : "❔"} ${esc(f.name)}</span>`).join("")}</div><p class="muted">${fishCount()} מתוך ${FISH.length} דגים נאספו. רצף ימים: ${save.streak || 0}.</p></section>
      <p class="map-note">אפשר לבחור תחנה בכל סדר. ההישגים נשמרים במכשיר. סיום תחנה מעניק גול, וטורניר מוצלח מעניק גביע.</p>`;
    bindNav();
    document.querySelectorAll("[data-world]").forEach((b) => b.onclick = () => startPractice(b.dataset.world));
    document.getElementById("goTourney").onclick = () => { view = "tourney"; render(); };
    document.getElementById("goTrack").onclick = () => { view = "track"; render(); };
    scrollTop();
  }

  function startPractice(id) {
    const questions = Q.roundFor(id, 12).map(prepareQuestion);
    practice = { id, questions, qi: 0, runStars: 0, attempts: 0, hinted: false, hintShown: false, completed: false, chosen: null, feedback: "", scored: false };
    view = "practice";
    renderPractice();
  }

  function prepareQuestion(q) {
    const copy = Object.assign({}, q, { opts: q.opts.slice() });
    copy.opts = shuffle(copy.opts);
    return copy;
  }

  function currentPractice() { return practice.questions[practice.qi]; }

  function renderQuestionCard(q, opts) {
    const completed = opts.completed;
    const chosen = opts.chosen;
    const testMode = opts.testMode;
    const options = q.opts.map((v, i) => {
      let cls = "opt";
      if (chosen === v) cls += completed ? (v === q.ans ? " correct" : " wrong") : " selected";
      if (completed && v === q.ans) cls += " correct";
      const disabled = completed && !testMode ? "disabled" : "";
      return `<button class="${cls}" data-opt="${i}" ${disabled}>${esc(v)}</button>`;
    }).join("");
    const hard = q.difficulty === "אתגר מחוננים";
    return `<section class="question-card">
      <div class="qhead"><span class="qtag">${esc(q.tag)}</span><span class="diff ${hard ? "hard" : ""}">${esc(q.difficulty)}</span></div>
      <h2>${esc(q.text)}</h2>
      ${q.visual ? `<div class="visual">${q.visual}</div>` : ""}
      <div class="options">${options}</div>
      ${opts.hintShown ? `<div class="hint">💡 ${esc(q.hint)}</div>` : ""}
      ${opts.feedback ? `<div role="status" class="feedback ${completed ? "good" : "bad"}">${esc(opts.feedback)}</div>` : ""}
      <div class="actions">
        ${testMode ? `<button id="skip" class="hintbtn">דלג על השאלה</button>` : `<button id="hint" class="hintbtn" ${completed || opts.hintShown ? "disabled" : ""}>💡 רמז</button>`}
        ${!testMode && completed ? `<button class="btn" id="next">${opts.last ? "סיום התחנה 🎉" : "לאתגר הבא"}</button>` : ""}
        ${!testMode && !completed ? `<span style="color:#3d6a52;font-size:.9rem">אפשר לנסות שוב!</span>` : ""}
        ${testMode ? `<button class="btn" id="nextT">${opts.last ? "סיום" : "השאלה הבאה"}</button>` : ""}
      </div>
    </section>`;
  }

  function renderPractice() {
    const q = currentPractice();
    const w = stationById(practice.id);
    const len = practice.questions.length;
    app.innerHTML = topbar() + `
      <div class="mission-header"><h2>${w.symbol} ${esc(w.name)}</h2><button id="back" class="btn secondary smallbtn">לתחנות</button></div>
      <div class="bar"><div style="width:${((practice.qi + (practice.completed ? 1 : 0)) / len * 100)}%"></div></div>
      <div class="muted">אתגר ${practice.qi + 1} מתוך ${len}</div>
      ${renderQuestionCard(q, { completed: practice.completed, chosen: practice.chosen, hintShown: practice.hintShown, feedback: practice.feedback, last: practice.qi === len - 1, testMode: false })}`;
    bindNav();
    document.getElementById("back").onclick = renderHome;
    document.getElementById("hint").onclick = () => { practice.hinted = true; practice.hintShown = true; renderPractice(); };
    document.querySelectorAll("[data-opt]").forEach((b) => b.onclick = () => checkPractice(q.opts[+b.dataset.opt]));
    if (practice.completed) document.getElementById("next").onclick = () => {
      if (practice.qi === len - 1) finishStation();
      else { practice.qi++; resetPracticeQ(); renderPractice(); }
    };
    scrollTop();
  }

  function resetPracticeQ() {
    practice.attempts = 0;
    practice.hinted = false;
    practice.hintShown = false;
    practice.completed = false;
    practice.chosen = null;
    practice.feedback = "";
    practice.scored = false;
  }

  function bumpStat(id, correct, firstTry) {
    if (!save.stats[id]) save.stats[id] = { correct: 0, total: 0, firstTry: 0 };
    save.stats[id].total += 1;
    if (correct) save.stats[id].correct += 1;
    if (firstTry) save.stats[id].firstTry += 1;
  }

  function checkPractice(v) {
    if (practice.completed) return;
    const q = currentPractice();
    practice.chosen = v;
    if (v === q.ans) {
      practice.completed = true;
      const first = !practice.hinted && practice.attempts === 0;
      const star = first ? 2 : 1;
      practice.runStars += star;
      save.stars += star;
      practice.feedback = "מעולה! " + (star === 2 ? "⭐⭐" : "⭐") + " " + q.why;
      if (!practice.scored) { bumpStat(practice.id, true, first); practice.scored = true; }
      persist();
      renderPractice();
      confetti(10);
    } else {
      practice.attempts += 1;
      practice.hinted = true;
      practice.hintShown = true;
      practice.feedback = "כמעט! נסה שוב. " + q.hint;
      if (!practice.scored) { bumpStat(practice.id, false, false); practice.scored = true; }
      persist();
      renderPractice();
    }
  }

  function finishStation() {
    touchStreak();
    save.done[practice.id] = true;
    save.best[practice.id] = Math.max(save.best[practice.id] || 0, practice.runStars);
    save.goals += 1;
    save.sessions.unshift({
      date: new Date().toISOString(),
      kind: "practice",
      label: stationById(practice.id).name,
      station: practice.id,
      stars: practice.runStars,
      total: practice.questions.length
    });
    save.sessions = save.sessions.slice(0, 30);
    unlockFish();
    persist();
    const w = stationById(practice.id);
    app.innerHTML = topbar() + `<section class="result"><div class="trophy">⚽</div><h1>גול לתחנה!</h1><p>השלמת את ${esc(w.name)}. כל הכבוד על ${practice.questions.length} אתגרים.</p><div class="cardstats"><div><strong>${practice.runStars}/${practice.questions.length * 2}</strong>כוכבים בסבב</div><div><strong>${save.goals}</strong>גולים</div></div><button class="btn" id="again">תרגול חדש בנושא</button><button class="btn secondary" id="home">תחנות האתגר</button></section>`;
    bindNav();
    document.getElementById("again").onclick = () => startPractice(practice.id);
    document.getElementById("home").onclick = renderHome;
    confetti(35);
    scrollTop();
  }

  function renderTourneyHome() {
    view = "tourney";
    const last = save.sessions.find((s) => s.kind === "tourney");
    app.innerHTML = topbar() + `
      <section class="sim-card"><h2>⏱️ מחצית מהירה</h2><p>10 דקות, 15 שאלות מעורבות מכל התחנות. ספרינט קצר כמו מחצית אימון.</p><button class="btn" id="sprint">התחל מחצית מהירה</button></section>
      <section class="sim-card"><h2>🏆 גמר הגביע</h2><p>25 דקות, 30 שאלות עם דגש על שברים, אחוזים, חידות ומדעים — כולל חומרים ותכונות חומרים.</p><button class="btn" id="cup">התחל גמר גביע</button></section>
      ${last ? `<div class="panel"><h2>ניסיון אחרון</h2><p>${esc(last.label)} · ${last.score}% · ${last.correct}/${last.total}</p></div>` : ""}
      <p class="map-note">בטורניר אין רמזים. אפשר לדלג, לחזור לשאלות, לעצור את השעון או להסתיר אותו.</p>`;
    bindNav();
    document.getElementById("sprint").onclick = () => startTourney("sprint");
    document.getElementById("cup").onclick = () => startTourney("cup");
    scrollTop();
  }

  function startTourney(type) {
    const weights = type === "cup"
      ? { fractions: 5, percentages: 5, bridge: 4, riddles: 5, ocean: 3, physics: 4, body: 2, geometry: 2 }
      : { fractions: 2, percentages: 2, bridge: 2, riddles: 2, ocean: 2, physics: 2, body: 2, geometry: 1 };
    const count = type === "cup" ? 30 : 15;
    const questions = Q.mixedRound(count, weights).map(prepareQuestion);
    tourney = {
      type,
      label: type === "cup" ? "גמר הגביע" : "מחצית מהירה",
      questions,
      answers: Array(questions.length).fill(null),
      qi: 0,
      active: true,
      paused: false,
      hideTimer: false,
      remaining: type === "cup" ? 25 * 60 : 10 * 60
    };
    view = "tourneyrun";
    startTimer();
    renderTourney();
  }

  function startTimer() {
    stopTimer();
    timerId = setInterval(() => {
      if (!tourney || !tourney.active || tourney.paused) return;
      tourney.remaining -= 1;
      const clock = document.getElementById("clock");
      if (clock && !tourney.hideTimer) clock.textContent = formatTime(tourney.remaining);
      if (tourney.remaining <= 0) finishTourney();
    }, 1000);
  }
  function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }

  function currentTourneyQ() { return tourney.questions[tourney.qi]; }

  function renderTourney() {
    const q = currentTourneyQ();
    const chosen = tourney.answers[tourney.qi];
    const answered = tourney.answers.filter((x) => x !== null).length;
    const last = tourney.qi === tourney.questions.length - 1;
    app.innerHTML = topbar() + `
      <div class="timerbar"><span>${esc(tourney.label)}</span><span class="clock" id="clock">${tourney.hideTimer ? "השעון מוסתר" : formatTime(tourney.remaining)}</span><span class="timer-actions"><button class="btn secondary smallbtn" id="pause">${tourney.paused ? "המשך" : "עצור"}</button><button class="btn secondary smallbtn" id="hideT">${tourney.hideTimer ? "הצג זמן" : "הסתר זמן"}</button></span></div>
      <div class="muted">שאלה ${tourney.qi + 1} מתוך ${tourney.questions.length} · נענו ${answered}/${tourney.questions.length}</div>
      <div class="qnav">${tourney.questions.map((_, i) => `<button class="${i === tourney.qi ? "current" : ""} ${tourney.answers[i] !== null ? "answered" : ""}" data-jump="${i}">${i + 1}</button>`).join("")}</div>
      ${renderQuestionCard(q, { completed: false, chosen, hintShown: false, feedback: "", last, testMode: true })}`;
    bindNav();
    document.getElementById("pause").onclick = () => { tourney.paused = !tourney.paused; renderTourney(); };
    document.getElementById("hideT").onclick = () => { tourney.hideTimer = !tourney.hideTimer; renderTourney(); };
    document.querySelectorAll("[data-jump]").forEach((b) => b.onclick = () => { tourney.qi = +b.dataset.jump; renderTourney(); });
    document.querySelectorAll("[data-opt]").forEach((b) => b.onclick = () => {
      tourney.answers[tourney.qi] = q.opts[+b.dataset.opt];
      renderTourney();
    });
    document.getElementById("skip").onclick = () => advanceTourney();
    document.getElementById("nextT").onclick = () => advanceTourney();
    scrollTop();
  }

  function advanceTourney() {
    if (tourney.qi < tourney.questions.length - 1) {
      tourney.qi += 1;
      renderTourney();
      return;
    }
    finishTourney();
  }

  function finishTourney() {
    stopTimer();
    tourney.active = false;
    const rows = tourney.questions.map((q, i) => {
      const v = tourney.answers[i];
      return { q, v: v || "", ok: v === q.ans };
    });
    const correct = rows.filter((r) => r.ok).length;
    const score = Math.round(correct / rows.length * 100);
    const breakdown = Q.STATIONS.map((st) => {
      const items = rows.filter((r) => r.q.station === st.id);
      const n = items.filter((r) => r.ok).length;
      return { id: st.id, name: st.name, n, total: items.length };
    }).filter((g) => g.total);
    touchStreak();
    save.stars += correct;
    if (score >= 70) save.trophies += 1;
    if (tourney.type === "cup") save.fish.sword = true;
    save.sessions.unshift({
      date: new Date().toISOString(),
      kind: "tourney",
      type: tourney.type,
      label: tourney.label,
      score, correct, total: rows.length, breakdown
    });
    save.sessions = save.sessions.slice(0, 30);
    rows.forEach((r) => bumpStat(r.q.station, r.ok, r.ok));
    unlockFish();
    persist();
    const review = rows.filter((r) => !r.ok);
    const weak = breakdown.filter((g) => g.n < g.total);
    app.innerHTML = topbar() + `<section class="result"><div class="trophy">${score >= 80 ? "🏆" : "🌟"}</div><h1>סיימת את ${esc(tourney.label)}!</h1><div class="cardstats"><div><strong>${score}%</strong>ציון</div><div><strong>${correct}/${rows.length}</strong>תשובות נכונות</div></div>
      <div class="panel review"><h2>תוצאות לפי נושא</h2>${breakdown.map((g) => `<div class="stat-row"><span>${esc(g.name)}</span><span style="color:${g.n === g.total ? "#98e6b4" : "#ffc2aa"};font-weight:800">${g.n}/${g.total}</span>${g.n < g.total ? `<button class="btn smallbtn secondary" data-review="${g.id}">תרגל עכשיו</button>` : ""}</div>`).join("")}</div>
      ${weak.length ? `<p class="muted">כדאי לחזק: ${weak.map((g) => esc(g.name)).join(" · ")}</p>` : ""}
      <div class="panel review"><h2>${review.length ? "בדיקת טעויות" : "כל התשובות נכונות!"}</h2>${review.map((a) => `<details><summary>${esc(stationById(a.q.station).name)} — ${esc(a.q.text)}</summary>${a.q.visual ? `<div class="visual">${a.q.visual}</div>` : ""}<p class="wrongtext">התשובה שלך: ${esc(a.v || "דילוג")}</p><p class="correcttext">התשובה הנכונה: ${esc(a.q.ans)}</p><p>${esc(a.q.why)}</p></details>`).join("")}</div>
      <button class="btn" id="againT">טורניר חדש</button><button class="btn secondary" id="home">תחנות האתגר</button></section>`;
    bindNav();
    document.querySelectorAll("[data-review]").forEach((b) => b.onclick = () => startPractice(b.dataset.review));
    document.getElementById("againT").onclick = renderTourneyHome;
    document.getElementById("home").onclick = renderHome;
    confetti(30);
    scrollTop();
  }

  function renderTrack() {
    view = "track";
    const total = PLAN.reduce((a, p) => a + p.weeks.reduce((b, w) => b + w.tasks.length, 0), 0);
    const done = Object.keys(save.plan).filter((k) => save.plan[k]).length;
    app.innerHTML = topbar() + `
      <section class="panel"><div class="small">מסלול העשרה ל־8 שבועות</div><h2>המסלול שלי</h2><p>איזון בין שברים, אחוזים, חידות ומדעים — כולל חומרים ותכונות חומרים. סומנו ${done} מתוך ${total} משימות.</p></section>
      ${PLAN.map((phase) => `<section class="phase"><h3>${esc(phase.phase)}</h3><p class="muted">${esc(phase.note)}</p>${phase.weeks.map((w) => `<div class="week"><strong>${esc(w.title)}</strong>${w.tasks.map((t, i) => {
        const key = w.id + "-" + i;
        return `<label><input type="checkbox" data-plan="${key}" ${save.plan[key] ? "checked" : ""}> ${esc(t)}</label>`;
      }).join("")}</div>`).join("")}</section>`).join("")}`;
    bindNav();
    document.querySelectorAll("[data-plan]").forEach((inp) => inp.onchange = () => { save.plan[inp.dataset.plan] = inp.checked; persist(); });
    scrollTop();
  }

  function accuracy(id) {
    const s = save.stats[id];
    if (!s || !s.total) return null;
    return Math.round(s.correct / s.total * 100);
  }

  function renderParents() {
    view = "parents";
    const practiced = Q.STATIONS.map((p) => ({ p, acc: accuracy(p.id) })).filter((x) => x.acc !== null).sort((a, b) => a.acc - b.acc);
    const weak = practiced.filter((x) => x.acc < 80);
    const history = save.sessions;
    app.innerHTML = topbar() + `
      <section class="panel"><h2>דיוק לפי נושא</h2>${Q.STATIONS.map((p) => {
        const acc = accuracy(p.id);
        return `<div class="stat-row"><span>${p.symbol} ${esc(p.name)}</span><span>⭐ ${save.best[p.id] || 0} · ${acc === null ? "עדיין לא תורגל" : acc + "% דיוק"}</span></div>`;
      }).join("")}</section>
      <section class="panel"><h2>נושאים לחיזוק</h2>${weak.length ? `<p>כדאי לחזק קודם את: ${weak.slice(0, 3).map((x) => esc(x.p.name) + " (" + x.acc + "%)").join(" · ")}</p>` : practiced.length ? `<p>כל הנושאים שתורגלו עד עכשיו חזקים. אפשר להמשיך לאתגר הבא.</p>` : `<p>עדיין אין מספיק נתונים. אחרי כמה סבבי תרגול יופיעו כאן המלצות.</p>`}</section>
      <section class="panel"><h2>היסטוריית מפגשים</h2>${history.length ? history.map((s) => `<div class="stat-row"><span>${esc(s.label)}</span><span>${s.kind === "tourney" ? s.score + "% · " + s.correct + "/" + s.total : "⭐ " + s.stars}</span></div>`).join("") : `<p>עדיין לא הושלם מפגש.</p>`}</section>
      <button class="reset" id="reset">איפוס כל ההתקדמות</button>`;
    bindNav();
    document.getElementById("reset").onclick = () => {
      if (confirm("לאפס את כל הכוכבים, הגולים, הגביעים, הדגים, הטורנירים והמסלול של איתן?")) {
        save = fresh();
        persist();
        renderParents();
      }
    };
    scrollTop();
  }

  function render() {
    if (view === "home") renderHome();
    else if (view === "tourney") renderTourneyHome();
    else if (view === "track") renderTrack();
    else if (view === "parents") renderParents();
    else if (view === "practice") renderPractice();
    else if (view === "tourneyrun") renderTourney();
    else renderHome();
  }

  renderHome();
})();
