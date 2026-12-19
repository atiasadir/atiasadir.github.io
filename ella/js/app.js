(() => {
  "use strict";
  const U = window.EllaUtil;
  const Q = window.EllaQuestions;
  const { esc, shuffle, formatTime, daysUntil } = U;
  const KEY = "ella-shlav-b-space-v1";
  const app = document.getElementById("app");

  const PLAN = [
    { phase: "שבועות 1–4: היכרות ובניית בסיס", note: "20 דקות, 3–4 פעמים בשבוע — מעבר רגוע על 5 הפרקים ואוצר מילים.", weeks: [
      { id: "w1", title: "שבוע 1", tasks: ["לתרגל אנלוגיות במפת הכוכבים", "לתרגל השלמת משפטים", "לעבור על אוצר מילים"] },
      { id: "w2", title: "שבוע 2", tasks: ["לתרגל בעיות מילוליות", "לתרגל מספרים בצורות", "לחזור על אנלוגיות"] },
      { id: "w3", title: "שבוע 3", tasks: ["לתרגל צורות ודפוסים", "לתרגל יוצא דופן", "לחזור על השלמת משפטים"] },
      { id: "w4", title: "שבוע 4", tasks: ["לעבור על כל 5 הפרקים המרכזיים", "לתרגל ידע כללי", "לחגוג את סיום שלב הבסיס"] }
    ]},
    { phase: "שבועות 5–7: העמקה, טכניקות וזמנים", note: "25 דקות — משפט קשר באנלוגיות, אסטרטגיות צורות ומספרים, ומיני־סימולציה שבועית.", weeks: [
      { id: "w5", title: "שבוע 5", tasks: ["לתרגל אנלוגיות עם משפט קשר", "לעשות מיני־סימולציה אחת", "לחזור על טעויות"] },
      { id: "w6", title: "שבוע 6", tasks: ["לתרגל מספרים בצורות", "לתרגל בעיות מילוליות בזמן קצר", "לעשות מיני־סימולציה"] },
      { id: "w7", title: "שבוע 7", tasks: ["לתרגל צורות, מטריצות ושטיחים", "לעשות מיני־סימולציה", "לסמן נושא אחד לחיזוק"] }
    ]},
    { phase: "שבועות 8–10: סימולציות וביטחון עצמי", note: "סימולציה מלאה אחת בשבוע, חיזוק נקודות חלשות, והכנה רגשית רגועה.", weeks: [
      { id: "w8", title: "שבוע 8", tasks: ["לעשות סימולציה מלאה", "לחזק את הפרק החלש", "לנוח ולשחק בלי לחץ"] },
      { id: "w9", title: "שבוע 9", tasks: ["לעשות סימולציה מלאה", "לחזור על הסברים לטעויות", "לתרגל נשימות רגועות לפני תרגול"] },
      { id: "w10", title: "שבוע 10", tasks: ["סימולציה אחרונה בקצב רגוע", "לחזור רק על מה שעדיין מאתגר", "להגיע לאתגר הגדול עם ביטחון ושינה טובה"] }
    ]}
  ];

  const fresh = () => ({
    best: {},
    crystals: {},
    stats: {},
    sims: [],
    plan: {},
    examDate: "2027-03-15"
  });

  let save = fresh();
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || "null");
    if (p && p.examDate) save = Object.assign(fresh(), p);
  } catch {}

  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {}
  }

  const starsTotal = () => Q.PLANETS.reduce((a, p) => a + (save.best[p.id] || 0), 0);
  const crystals = () => Q.PLANETS.filter((p) => save.crystals[p.id]).length;
  const planetById = (id) => Q.PLANETS.find((p) => p.id === id);

  let view = "map";
  let practice = null;
  let sim = null;
  let timerId = null;

  function topbar() {
    const items = [["map", "מפת הכוכבים"], ["sim", "אתגר הגלקסיה"], ["plan", "התוכנית שלי"], ["parents", "אזור הורים"]];
    const active = (id) => view === id || (view === "practice" && id === "map") || ((view === "sim" || view === "simrun") && id === "sim");
    return `<header class="topbar"><div class="brand"><span>🚀</span><b>מסע החלל של אלה</b></div><div class="stats"><span class="chip">⭐ ${starsTotal()}</span><span class="chip">💎 ${crystals()} / 8</span></div></header>
      <nav class="nav">${items.map(([id, label]) => `<button class="${active(id) ? "active" : ""}" data-nav="${id}">${label}</button>`).join("")}</nav>`;
  }

  function bindNav() {
    document.querySelectorAll("[data-nav]").forEach((b) => {
      b.onclick = () => {
        if (sim && sim.active && !confirm("לצאת מהסימולציה? ההתקדמות הנוכחית לא תישמר.")) return;
        stopTimer();
        sim = null;
        practice = null;
        view = b.dataset.nav;
        render();
      };
    });
  }

  function scrollTop() { window.scrollTo({ top: 0, behavior: "instant" }); }

  function confetti(n) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const palette = ["#ffd66f", "#85e9d2", "#b5a6ff", "#f4a0d8"];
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

  function renderMap() {
    view = "map";
    app.innerHTML = topbar() + `
      <section class="hero"><div class="hero-copy"><div class="small">אתגרי חשיבה וחשבון • כיתה ב׳</div><h1>מוכנה להמריא, אלה?</h1><p>שמונה כוכבי לכת, שאלות שמתחדשות בכל סבב, ואתגר גלקסיה עם שעון. צברי כוכבים וגבישים בקצב שלך.</p><div class="hero-actions"><button class="btn" id="goSim">🛰️ אתגר הגלקסיה</button><button class="btn secondary" id="goPlan">📅 התוכנית שלי</button></div></div><div class="rocket-scene" aria-hidden="true"><div class="planet-large"></div><div class="rocket">🚀</div></div></section>
      <div class="section-head"><h2>מפת הכוכבים</h2><span class="muted">${crystals()} מתוך 8 הושלמו</span></div>
      <div class="map-grid">${Q.PLANETS.map((w) => {
        const done = !!save.crystals[w.id];
        const best = save.best[w.id] || 0;
        return `<button class="world ${done ? "done" : ""}" data-world="${w.id}" style="--p1:${w.color[0]};--p2:${w.color[1]};--glow:${w.color[2]}"><div class="orb" aria-hidden="true">${w.symbol}</div><span class="badge ${w.official ? "official" : ""}">${w.official ? "מסלול מרכזי" : "חיזוק והעשרה"}</span><strong>${w.name}</strong><div class="desc">${esc(w.desc)}</div><span class="status">${done ? "💎 הושלם · ⭐ " + best : "תרגול · ⭐ " + best}</span></button>`;
      }).join("")}</div>
      <p class="map-note">אפשר לבחור כוכב בכל סדר. ההישגים נשמרים במכשיר. סיום כוכב מעניק גביש, וחזרה מאפשרת לשפר כוכבים.</p>`;
    bindNav();
    document.querySelectorAll("[data-world]").forEach((b) => b.onclick = () => startPractice(b.dataset.world));
    document.getElementById("goSim").onclick = () => { view = "sim"; render(); };
    document.getElementById("goPlan").onclick = () => { view = "plan"; render(); };
    scrollTop();
  }

  function startPractice(id) {
    const questions = Q.roundFor(id, 12).map(prepareQuestion);
    practice = { id, questions, qi: 0, runStars: 0, attempts: 0, hinted: false, hintShown: false, completed: false, chosen: null, feedback: "", scored: false };
    view = "practice";
    renderPractice();
  }

  function prepareQuestion(q) {
    const copy = Object.assign({}, q, { opts: q.opts.slice(), optSvg: q.optSvg ? q.optSvg.slice() : null });
    if (copy.optSvg) {
      const mixed = shuffle(copy.opts.map((label, i) => ({ label, svg: copy.optSvg[i] })));
      copy.opts = mixed.map((x) => x.label);
      copy.optSvg = mixed.map((x) => x.svg);
    } else {
      copy.opts = shuffle(copy.opts);
    }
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
      const inner = q.optSvg ? q.optSvg[i] : esc(v);
      const disabled = completed && !testMode ? "disabled" : "";
      return `<button class="${cls}" data-opt="${i}" ${disabled}>${inner}</button>`;
    }).join("");
    return `<section class="question-card">
      <div class="qhead"><span class="qtag">${esc(q.tag)}</span><span style="color:#6b5299;font-weight:900">${testMode ? "סימולציה" : "⭐ עד 2 כוכבים"}</span></div>
      <h2>${esc(q.text)}</h2>
      ${q.pair ? `<div class="pair">${esc(q.pair)}</div>` : ""}
      ${q.eq ? `<div class="equation" dir="ltr">${esc(q.eq)}</div>` : ""}
      ${q.visual ? `<div class="visual">${q.visual}</div>` : ""}
      <div class="options">${options}</div>
      ${opts.hintShown ? `<div class="hint">💡 ${esc(q.hint)}</div>` : ""}
      ${opts.feedback ? `<div role="status" class="feedback ${completed ? "good" : "bad"}">${esc(opts.feedback)}</div>` : ""}
      <div class="actions">
        ${testMode ? `<button id="skip" class="hintbtn">דלגי על השאלה</button>` : `<button id="hint" class="hintbtn" ${completed || opts.hintShown ? "disabled" : ""}>💡 רמז</button>`}
        ${!testMode && completed ? `<button class="btn" id="next">${opts.last ? "סיום הכוכב 🎉" : "למשימה הבאה"}</button>` : ""}
        ${!testMode && !completed ? `<span style="color:#55648e;font-size:.9rem">אפשר לנסות שוב!</span>` : ""}
        ${testMode ? `<button class="btn" id="nextSim">${opts.last ? "סיום" : "השאלה הבאה"}</button>` : ""}
      </div>
    </section>`;
  }

  function renderPractice() {
    const q = currentPractice();
    const w = planetById(practice.id);
    const len = practice.questions.length;
    app.innerHTML = topbar() + `
      <div class="mission-header"><h2>${w.symbol} ${w.name}</h2><button id="back" class="btn secondary smallbtn">מפת כוכבים</button></div>
      <div class="bar"><div style="width:${((practice.qi + (practice.completed ? 1 : 0)) / len * 100)}%"></div></div>
      <div class="muted">משימה ${practice.qi + 1} מתוך ${len}</div>
      ${renderQuestionCard(q, { completed: practice.completed, chosen: practice.chosen, hintShown: practice.hintShown, feedback: practice.feedback, last: practice.qi === len - 1, testMode: false })}`;
    bindNav();
    document.getElementById("back").onclick = renderMap;
    document.getElementById("hint").onclick = () => { practice.hinted = true; practice.hintShown = true; renderPractice(); };
    document.querySelectorAll("[data-opt]").forEach((b) => b.onclick = () => checkPractice(q.opts[+b.dataset.opt]));
    if (practice.completed) document.getElementById("next").onclick = () => {
      if (practice.qi === len - 1) finishPlanet();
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
      practice.feedback = "מעולה! " + (star === 2 ? "⭐⭐" : "⭐") + " " + q.why;
      if (!practice.scored) { bumpStat(practice.id, true, first); practice.scored = true; }
      persist();
      renderPractice();
      confetti(10);
    } else {
      practice.attempts += 1;
      practice.hinted = true;
      practice.hintShown = true;
      practice.feedback = "כמעט! בואי ננסה שוב.";
      if (!practice.scored) { bumpStat(practice.id, false, false); practice.scored = true; }
      persist();
      renderPractice();
    }
  }

  function finishPlanet() {
    save.crystals[practice.id] = true;
    save.best[practice.id] = Math.max(save.best[practice.id] || 0, practice.runStars);
    persist();
    const w = planetById(practice.id);
    app.innerHTML = topbar() + `<section class="result"><div class="trophy">💎</div><h1>גביש אנרגיה נמצא!</h1><p>השלמת את כוכב ${esc(w.name)}! כל הכבוד על ${practice.questions.length} משימות.</p><div class="cardstats"><div><strong>${practice.runStars}/${practice.questions.length * 2}</strong>כוכבים בסבב</div><div><strong>${crystals()}/8</strong>גבישים</div></div><button class="btn" id="again">תרגול חדש בנושא</button><button class="btn secondary" id="map">מפת כוכבים</button></section>`;
    bindNav();
    document.getElementById("again").onclick = () => startPractice(practice.id);
    document.getElementById("map").onclick = renderMap;
    confetti(35);
    scrollTop();
  }

  function renderSimHome() {
    view = "sim";
    const last = save.sims[0];
    app.innerHTML = topbar() + `
      <section class="sim-card"><h2>🛰️ מיני־סימולציה</h2><p>15 דקות, 20 שאלות — 4 מכל אחד מ־5 הפרקים המרכזיים. מתאימה לתרגול באמצע השבוע.</p><button class="btn" id="mini">התחילי מיני־סימולציה</button></section>
      <section class="sim-card"><h2>🌌 סימולציה מלאה</h2><p>5 פרקים × 12 דקות = 60 דקות, 50 שאלות. אתגר מלא בקצב רגוע וממוקד.</p><button class="btn" id="full">התחילי סימולציה מלאה</button></section>
      ${last ? `<div class="panel"><h2>ניסיון אחרון</h2><p>${esc(last.label)} · ${last.score}% · ${last.correct}/${last.total}</p></div>` : ""}
      <p class="map-note">בסימולציה אין רמזים. אפשר לדלג, לחזור לשאלות, לעצור את הטיימר או להסתיר אותו.</p>`;
    bindNav();
    document.getElementById("mini").onclick = () => startSim("mini");
    document.getElementById("full").onclick = () => startSim("full");
    scrollTop();
  }

  function startSim(type) {
    const official = Q.PLANETS.filter((p) => p.official);
    const per = type === "mini" ? 4 : 10;
    const sections = official.map((p) => ({
      id: p.id,
      name: p.name,
      questions: Q.officialRound(p.id, per).map(prepareQuestion),
      answers: Array(per).fill(null)
    }));
    sim = {
      type,
      label: type === "mini" ? "מיני־סימולציה" : "סימולציה מלאה",
      sections,
      si: 0,
      qi: 0,
      active: true,
      paused: false,
      hideTimer: false,
      remaining: type === "mini" ? 15 * 60 : 12 * 60,
      sectionMode: type === "full"
    };
    view = "simrun";
    startTimer();
    renderSim();
  }

  function startTimer() {
    stopTimer();
    timerId = setInterval(() => {
      if (!sim || !sim.active || sim.paused) return;
      sim.remaining -= 1;
      const clock = document.getElementById("clock");
      if (clock && !sim.hideTimer) clock.textContent = formatTime(sim.remaining);
      if (sim.remaining <= 0) onTimeUp();
    }, 1000);
  }
  function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }

  function onTimeUp() {
    if (!sim) return;
    if (sim.sectionMode && sim.si < sim.sections.length - 1) {
      sim.si += 1;
      sim.qi = 0;
      sim.remaining = 12 * 60;
      renderSim();
    } else {
      finishSim();
    }
  }

  function currentSimQ() {
    return sim.sections[sim.si].questions[sim.qi];
  }

  function renderSim() {
    const sec = sim.sections[sim.si];
    const q = currentSimQ();
    const chosen = sec.answers[sim.qi];
    const totalQ = sim.sections.reduce((a, s) => a + s.questions.length, 0);
    const answered = sim.sections.reduce((a, s) => a + s.answers.filter((x) => x !== null).length, 0);
    const last = sim.si === sim.sections.length - 1 && sim.qi === sec.questions.length - 1;
    app.innerHTML = topbar() + `
      <div class="timerbar"><span>${esc(sim.label)}${sim.sectionMode ? " · פרק " + (sim.si + 1) + "/5" : ""}</span><span class="clock" id="clock">${sim.hideTimer ? "הטיימר מוסתר" : formatTime(sim.remaining)}</span><span class="timer-actions"><button class="btn secondary smallbtn" id="pause">${sim.paused ? "המשיכי" : "עצרי"}</button><button class="btn secondary smallbtn" id="hideT">${sim.hideTimer ? "הציגי זמן" : "הסתירי זמן"}</button></span></div>
      <div class="muted">${esc(sec.name)} · שאלה ${sim.qi + 1} מתוך ${sec.questions.length} · נענו ${answered}/${totalQ}</div>
      <div class="qnav">${sec.questions.map((_, i) => `<button class="${i === sim.qi ? "current" : ""} ${sec.answers[i] !== null ? "answered" : ""}" data-jump="${i}">${i + 1}</button>`).join("")}</div>
      ${renderQuestionCard(q, { completed: false, chosen, hintShown: false, feedback: "", last, testMode: true })}`;
    bindNav();
    document.getElementById("pause").onclick = () => { sim.paused = !sim.paused; renderSim(); };
    document.getElementById("hideT").onclick = () => { sim.hideTimer = !sim.hideTimer; renderSim(); };
    document.querySelectorAll("[data-jump]").forEach((b) => b.onclick = () => { sim.qi = +b.dataset.jump; renderSim(); });
    document.querySelectorAll("[data-opt]").forEach((b) => b.onclick = () => {
      sec.answers[sim.qi] = q.opts[+b.dataset.opt];
      renderSim();
    });
    document.getElementById("skip").onclick = () => advanceSim();
    document.getElementById("nextSim").onclick = () => advanceSim();
    scrollTop();
  }

  function advanceSim() {
    const sec = sim.sections[sim.si];
    if (sim.qi < sec.questions.length - 1) {
      sim.qi += 1;
      renderSim();
      return;
    }
    if (sim.si < sim.sections.length - 1) {
      if (sim.sectionMode && !confirm("לעבור לפרק הבא? אי אפשר לחזור לפרק הקודם.")) return;
      sim.si += 1;
      sim.qi = 0;
      if (sim.sectionMode) sim.remaining = 12 * 60;
      renderSim();
      return;
    }
    finishSim();
  }

  function finishSim() {
    stopTimer();
    sim.active = false;
    const rows = [];
    sim.sections.forEach((sec) => {
      sec.questions.forEach((q, i) => {
        const v = sec.answers[i];
        rows.push({ q, section: sec.id, sectionName: sec.name, v: v || "", ok: v === q.ans });
      });
    });
    const correct = rows.filter((r) => r.ok).length;
    const score = Math.round(correct / rows.length * 100);
    const breakdown = sim.sections.map((sec) => {
      const n = sec.questions.filter((q, i) => sec.answers[i] === q.ans).length;
      return { id: sec.id, name: sec.name, n, total: sec.questions.length };
    });
    save.sims.unshift({
      date: new Date().toISOString(),
      type: sim.type,
      label: sim.label,
      score, correct, total: rows.length, breakdown
    });
    save.sims = save.sims.slice(0, 20);
    persist();
    const review = rows.filter((r) => !r.ok);
    app.innerHTML = topbar() + `<section class="result"><div class="trophy">${score >= 80 ? "🏆" : "🌟"}</div><h1>סיימת את ${esc(sim.label)}!</h1><div class="cardstats"><div><strong>${score}%</strong>ציון</div><div><strong>${correct}/${rows.length}</strong>תשובות נכונות</div></div>
      <div class="panel review"><h2>תוצאות לפי פרק</h2>${breakdown.map((g) => `<div class="stat-row"><span>${esc(g.name)}</span><span style="color:${g.n === g.total ? "#98e6b4" : "#ffc2aa"};font-weight:800">${g.n}/${g.total}</span>${g.n < g.total ? `<button class="btn smallbtn secondary" data-review="${g.id}">תרגלי עכשיו</button>` : ""}</div>`).join("")}</div>
      <div class="panel review"><h2>${review.length ? "בדיקת טעויות" : "כל התשובות נכונות!"}</h2>${review.map((a) => `<details><summary>${esc(a.sectionName)} — ${esc(a.q.text)}</summary>${a.q.pair ? `<p>${esc(a.q.pair)}</p>` : ""}${a.q.visual ? `<div class="visual">${a.q.visual}</div>` : ""}<p class="wrongtext">התשובה שלך: ${esc(a.v || "דילוג")}</p><p class="correcttext">התשובה הנכונה: ${esc(a.q.ans)}</p>${a.q.ansSvg ? `<div class="visual">${a.q.ansSvg}</div>` : ""}<p>${esc(a.q.why)}</p></details>`).join("")}</div>
      <button class="btn" id="againSim">סימולציה חדשה</button><button class="btn secondary" id="map">מפת כוכבים</button></section>`;
    bindNav();
    document.querySelectorAll("[data-review]").forEach((b) => b.onclick = () => startPractice(b.dataset.review));
    document.getElementById("againSim").onclick = renderSimHome;
    document.getElementById("map").onclick = renderMap;
    confetti(30);
    scrollTop();
  }

  function renderPlan() {
    view = "plan";
    const days = daysUntil(save.examDate);
    const dayText = days > 0 ? days + " ימים עד האתגר הגדול" : days === 0 ? "האתגר הגדול היום!" : "התאריך עבר — אפשר לעדכן אותו";
    app.innerHTML = topbar() + `
      <section class="countdown"><div class="small">ספירה לאחור לאתגר הגדול</div><strong>${dayText}</strong><p>תאריך היעד: ${esc(save.examDate)}. אפשר לעדכן את התאריך בכל עת.</p><div class="date-row"><label>עדכון תאריך <input type="date" id="examDate" value="${esc(save.examDate)}"></label></div></section>
      <p class="map-note">תוכנית אתגר ל־10 שבועות לכיתה ב׳ — חשיבה, שפה וחשבון.</p>
      ${PLAN.map((phase) => `<section class="phase"><h3>${esc(phase.phase)}</h3><p class="muted">${esc(phase.note)}</p>${phase.weeks.map((w) => `<div class="week"><strong>${esc(w.title)}</strong>${w.tasks.map((t, i) => {
        const key = w.id + "-" + i;
        return `<label><input type="checkbox" data-plan="${key}" ${save.plan[key] ? "checked" : ""}> ${esc(t)}</label>`;
      }).join("")}</div>`).join("")}</section>`).join("")}`;
    bindNav();
    document.getElementById("examDate").onchange = (e) => { save.examDate = e.target.value || "2027-03-15"; persist(); renderPlan(); };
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
    const weak = Q.PLANETS.map((p) => ({ p, acc: accuracy(p.id) })).filter((x) => x.acc !== null).sort((a, b) => a.acc - b.acc);
    app.innerHTML = topbar() + `
      <section class="panel"><h2>תוכנית אתגר ל־10 שבועות לכיתה ב׳</h2><p>מעקב אחרי תרגול חשיבה, שפה וחשבון: כוכבים, גבישים, דיוק וסימולציות.</p></section>
      <section class="panel"><h2>התקדמות לפי כוכב</h2>${Q.PLANETS.map((p) => {
        const acc = accuracy(p.id);
        return `<div class="stat-row"><span>${p.symbol} ${esc(p.name)}</span><span>⭐ ${save.best[p.id] || 0} · ${acc === null ? "עדיין לא תורגל" : acc + "% דיוק"}</span></div>`;
      }).join("")}</section>
      <section class="panel"><h2>המלצות לחיזוק</h2>${weak.length ? `<p>כדאי לחזק קודם את: ${weak.slice(0, 3).map((x) => esc(x.p.name) + " (" + x.acc + "%)").join(" · ")}</p>` : `<p>עדיין אין מספיק נתונים. אחרי כמה סבבי תרגול יופיעו כאן המלצות.</p>`}</section>
      <section class="panel"><h2>היסטוריית סימולציות</h2>${save.sims.length ? save.sims.map((s) => `<div class="stat-row"><span>${esc(s.label)}</span><span>${s.score}% · ${s.correct}/${s.total}</span></div>`).join("") : `<p>עדיין לא בוצעה סימולציה.</p>`}</section>
      <button class="reset" id="reset">איפוס כל ההתקדמות</button>`;
    bindNav();
    document.getElementById("reset").onclick = () => {
      if (confirm("לאפס את כל הכוכבים, הגבישים, הסימולציות והתוכנית של אלה?")) {
        save = fresh();
        persist();
        renderParents();
      }
    };
    scrollTop();
  }

  function render() {
    if (view === "map") renderMap();
    else if (view === "sim") renderSimHome();
    else if (view === "plan") renderPlan();
    else if (view === "parents") renderParents();
    else if (view === "practice") renderPractice();
    else if (view === "simrun") renderSim();
    else renderMap();
  }

  renderMap();
})();
