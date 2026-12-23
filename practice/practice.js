// الاختبارات التدريبية — صفحات مستقلة بلا تسجيل دخول ولا قاعدة بيانات.
// البنوك: ملفات question_bank_chNN.csv (أو .json) في هذا المجلد، بأعمدة:
// id, chapter, objective, form, section, question, option_a, option_b, option_c, option_d, correct, explanation
// لإضافة فصل جديد: ضع ملفه هنا باسمه نفسه، فيظهر تلقائيًّا. لا يُعدَّل أي سطر من الكود.
(function () {
  const MAXCH = 10;
  const TITLES = { 1: "الإدارة المالية والمشروع الريادي", 2: "الأسواق المالية وتمويل المشروع الجديد", 3: "أساسيات المحاسبة: لغة الأعمال",
    4: "القوائم المالية: قراءة قصة المنشأة", 5: "التحليل المالي: استخدام النسب لتشخيص الأداء", 6: "تحليل التعادل: كم يجب أن تبيع؟",
    7: "إدارة رأس المال العامل: سد الفجوة النقدية", 8: "القيمة الزمنية للنقود", 9: "الموازنة الرأسمالية والجدوى المالية", 10: "التخطيط المالي والخطة المالية" };
  const FORM_AR = { A: "أ", B: "ب", C: "ج", D: "د", E: "هـ" };
  const KEY_AR = ["أ", "ب", "ج", "د"];
  const COLS = ["id", "chapter", "objective", "form", "section", "question", "option_a", "option_b", "option_c", "option_d", "correct", "explanation"];
  const pad = (n) => String(n).padStart(2, "0");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (id) => document.getElementById(id);

  // قراءة CSV (RFC 4180): حقول بين علامتي تنصيص، وفواصل وأسطر داخلها
  function parseCSV(t) {
    t = t.replace(/^\uFEFF/, ""); const rows = []; let row = [], f = "", q = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === ",") { row.push(f); f = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; row.push(f); f = ""; if (row.length > 1 || row[0] !== "") rows.push(row); row = []; }
      else f += c;
    }
    if (f !== "" || row.length) { row.push(f); rows.push(row); }
    const head = rows.shift().map((h) => h.trim());
    return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] == null ? "" : r[i]])));
  }
  function clean(list) {
    return list.map((x) => { const o = {}; COLS.forEach((k) => (o[k] = x[k] == null ? "" : String(x[k]))); o.form = o.form.trim().toUpperCase(); o.correct = o.correct.trim().toLowerCase(); return o; })
      .filter((x) => x.question && x.option_a && "abcd".includes(x.correct) && x.correct);
  }
  async function getBank(n) {
    const base = "question_bank_ch" + pad(n);
    try { const r = await fetch(base + ".csv", { cache: "no-cache" }); if (r.ok) return clean(parseCSV(await r.text())); } catch (e) { }
    try { const r = await fetch(base + ".json", { cache: "no-cache" }); if (r.ok) return clean(await r.json()); } catch (e) { }
    return null;
  }
  async function hasBank(n) {
    for (const ext of [".csv", ".json"]) { try { const r = await fetch("question_bank_ch" + pad(n) + ext, { method: "HEAD", cache: "no-cache" }); if (r.ok) return true; } catch (e) { } }
    return false;
  }
  // ما حلّه الطالب يُحفظ على جهازه فقط
  const store = (n) => { try { return JSON.parse(localStorage.getItem("fgu_practice_ch" + pad(n)) || "{}"); } catch (e) { return {}; } };
  const save = (n, v) => { try { localStorage.setItem("fgu_practice_ch" + pad(n), JSON.stringify(v)); } catch (e) { } };
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const formsOf = (bank) => [...new Set(bank.map((x) => x.form))].sort();

  // ── صفحة الفصول ──
  async function index() {
    const box = $("list");
    const found = (await Promise.all(Array.from({ length: MAXCH }, (_, i) => hasBank(i + 1)))).map((ok, i) => ok && i + 1).filter(Boolean);
    if (!found.length) { box.innerHTML = '<div class="card muted">لا اختبارات تدريبية بعد.</div>'; return; }
    const banks = await Promise.all(found.map(getBank));
    box.innerHTML = found.map((n, k) => {
      const b = banks[k] || [], F = formsOf(b), st = store(n).done || {};
      return `<a class="card ch" href="quiz.html?c=${n}"><span class="n">${n}</span><span class="b"><b>الفصل ${n}: ${esc(TITLES[n] || "")}</b>
        <small>${b.length} سؤالًا في ${F.length} نماذج، ${F.length ? Math.round(b.length / F.length) : 0} أسئلة لكل نموذج</small>
        <span class="chips">${F.map((f) => `<span class="chip${st[f] ? " done" : ""}">النموذج ${FORM_AR[f] || f}${st[f] ? ": " + st[f].s + "/" + st[f].t : ""}</span>`).join("")}</span></span><span class="go">ابدأ ←</span></a>`;
    }).join("");
  }

  // ── صفحة الاختبار ──
  async function quiz() {
    const n = +(new URLSearchParams(location.search).get("c") || 0);
    const root = $("quiz");
    if (!n) { location.href = "index.html"; return; }
    $("chT").textContent = "الفصل " + n + ": " + (TITLES[n] || "");
    document.title = "اختبار تدريبي — الفصل " + n + " · الإدارة المالية";
    const bank = await getBank(n);
    if (!bank || !bank.length) { root.innerHTML = '<div class="card">لم يُرفع بنك أسئلة هذا الفصل بعد. <a href="index.html">كل الفصول</a></div>'; return; }
    const F = formsOf(bank);
    let S = null;
    function pickForm(prefer) {
      const st = store(n), done = st.done || {};
      let left = F.filter((f) => !done[f]);
      if (!left.length) left = F.filter((f) => f !== st.last).length ? F.filter((f) => f !== st.last) : F;   // حلّ النماذج كلها: يبدأ دورة جديدة
      return prefer && F.includes(prefer) ? prefer : left[Math.floor(Math.random() * left.length)];
    }
    function start(form) {
      const qs = bank.filter((x) => x.form === form);
      S = { form, qs: qs.map((x) => ({ x, order: shuffle([0, 1, 2, 3]) })), i: 0, ans: [] };
      draw();
    }
    function draw() {
      const k = S.i, it = S.qs[k], x = it.x, opts = ["a", "b", "c", "d"].map((l) => ({ l, t: x["option_" + l] }));
      root.innerHTML = `<div class="card">
        <div class="row sp meta"><span>النموذج <b>${FORM_AR[S.form] || S.form}</b> · السؤال <b>${k + 1}</b> من ${S.qs.length}</span><span>${esc(x.objective)} · القسم <span class="ltr">${esc(x.section)}</span></span></div>
        <div class="prog"><i style="width:${(k / S.qs.length) * 100}%"></i></div>
        <div class="q">${esc(x.question)}</div>
        <div class="opts">${it.order.map((j, p) => `<button class="opt" data-l="${opts[j].l}"><span class="k">${KEY_AR[p]}</span><span>${esc(opts[j].t)}</span></button>`).join("")}</div>
        <div id="fb"></div></div>`;
      root.querySelectorAll(".opt").forEach((b) => (b.onclick = () => answer(b.dataset.l)));
      window.scrollTo(0, 0);
    }
    function answer(l) {
      const it = S.qs[S.i], x = it.x, ok = l === x.correct;
      S.ans[S.i] = { l, ok };
      root.querySelectorAll(".opt").forEach((b) => { b.disabled = true; if (b.dataset.l === x.correct) b.classList.add("right"); else if (b.dataset.l === l) b.classList.add("wrong"); });
      const last = S.i === S.qs.length - 1;
      $("fb").innerHTML = `<div class="why"><div class="verdict ${ok ? "ok" : "no"}">${ok ? "إجابة صحيحة" : "إجابة غير صحيحة"}</div>${x.explanation ? `<div><b>الشرح:</b> ${esc(x.explanation)}</div>` : ""}</div>
        <div class="row" style="margin-top:14px;justify-content:flex-end"><button class="btn" id="nx">${last ? "النتيجة" : "السؤال التالي"}</button></div>`;
      $("nx").onclick = () => { if (last) result(); else { S.i++; draw(); } };
      $("nx").focus();
    }
    function result() {
      const t = S.qs.length, s = S.ans.filter((a) => a && a.ok).length;
      const st = store(n); st.done = st.done || {}; const prev = st.done[S.form];
      st.done[S.form] = { s: Math.max(s, prev ? prev.s : 0), t, last: s }; st.last = S.form;
      save(n, st);
      const by = {};
      S.qs.forEach((it, k) => { const o = it.x.objective; by[o] = by[o] || { r: 0, t: 0, sec: new Set() }; by[o].t++; if (S.ans[k] && S.ans[k].ok) by[o].r++; by[o].sec.add(it.x.section); });
      const rows = Object.keys(by).sort((a, b) => a.localeCompare(b, "en", { numeric: true })).map((o) => { const v = by[o], full = v.r === v.t;
        return `<tr><td><span class="ltr">${esc(o)}</span></td><td class="c">${v.r} / ${v.t}</td><td>${full ? '<span class="st-ok">أتقنته</span>' : `<span class="st-no">راجِع القسم</span> <span class="ltr">${[...v.sec].map(esc).join("، ")}</span>`}</td></tr>`; }).join("");
      const left = F.filter((f) => !st.done[f]);
      root.innerHTML = `<div class="card"><div class="row sp"><div><div class="muted">النموذج ${FORM_AR[S.form] || S.form} · الفصل ${n}</div><div class="score"><span class="ltr">${s} / ${t}</span></div></div>
        <div class="muted" style="text-align:left">${left.length ? "بقي لك " + left.map((f) => "النموذج " + (FORM_AR[f] || f)).join(" و") : "حللت نماذج هذا الفصل كلها"}</div></div>
        <table><thead><tr><th>هدف التعلّم</th><th class="c">صحيح</th><th>الحالة</th></tr></thead><tbody>${rows}</tbody></table>
        <p class="muted" style="margin:12px 0 0">هذا اختبار تدريبي: لا تُرصد نتيجته في علاماتك، وتُحفظ على هذا الجهاز فقط.</p>
        <div class="row" style="margin-top:16px"><button class="btn" id="again">${left.length ? "نموذج آخر" : "ابدأ من جديد"}</button><a class="btn o" href="index.html">كل الفصول</a></div></div>`;
      $("again").onclick = () => start(pickForm());
      window.scrollTo(0, 0);
    }
    start(pickForm(new URLSearchParams(location.search).get("f")));
  }
  window.FGUPractice = { index, quiz, parseCSV, getBank, hasBank };
  document.addEventListener("DOMContentLoaded", () => { if ($("list")) index(); if ($("quiz")) quiz(); });
})();
