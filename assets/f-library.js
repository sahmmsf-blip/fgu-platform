// 1.9: مواد المقرر من المستودع نفسه (مجلد materials/) — خمس أيقونات، وكل ملف يُكتشف باسمه.
// لإضافة الفصل 3 أو غيره: انسخ ملفاته إلى المجلد نفسه بالاسم نفسه، فتظهر دون أي تعديل في الصفحات.
(function () {
  const BASE = "materials/";
  const pad = (n) => String(n).padStart(2, "0");
  const CH = Array.from({ length: 10 }, (_, i) => i + 1);
  // عدد النماذج والأسئلة مكتوب فقط للفصول التي تحقّقنا من ملفاتها (3 نماذج × 10 أسئلة)
  const FORMS_KNOWN = [1, 2, 3];
  // المثال المحلول «كوب الصباح» للفصول المعروفة
  const CUP_KNOWN = [1, 2, 3];

  const ICONS = [
    { k: "syllabus", dir: "1_Syllabus", ic: "file", t: ["خطة المقرر", "Course syllabus"] },
    { k: "summaries", dir: "2_Chapter-Summaries", ic: "book", t: ["ملخصات الفصول", "Chapter summaries"] },
    { k: "practice", dir: "3_Practice-Tests", ic: "layers", t: ["الاختبارات التدريبية", "Practice tests"] },
    { k: "project", dir: "4_Your-Project", ic: "pen", t: ["مشروعك", "Your project"] },
    { k: "guides", dir: "5_Guides", ic: "flag", t: ["أدلة", "Guides"] }
  ];
  const icon = (k) => ICONS.find((x) => x.k === k);

  // عنوان الفصل من أهداف المقرر (chapter_title)
  function chTitle(c, n, en) {
    const o = ((c && c.objectives) || []).find((x) => +x.chapter === n);
    return o ? (en && o.chapter_title_en ? o.chapter_title_en : o.chapter_title) : "";
  }
  const proj = (a, b) => b ? { ar: `الفصلان ${a} و${b}`, en: `Chapters ${a}–${b}`, tag: `Ch${a}-${b}`, from: a } : { ar: `الفصل ${a}`, en: `Chapter ${a}`, tag: `Ch${a}`, from: a };

  // قائمة كل ملف محتمل في الأيقونة (يظهر منها الموجود فقط)
  function candidates(k, c) {
    const d = BASE + icon(k).dir + "/";
    if (k === "syllabus") return [{ url: d + "FM-Entrepreneurs_Course-Syllabus.pdf", type: "pdf", ar: "خطة المقرر الدراسية", en: "Course syllabus", subAr: "Course Syllabus", subEn: "" }];
    if (k === "guides") return [{ url: d + "FM_Presentation-Guide_AR.pdf", type: "pdf", ar: "دليل العرض", en: "Presentation guide", subAr: "Presentation Guide · كيف تُعدّ عرضك وتقدّمه", subEn: "How to prepare and deliver your presentation (Arabic)" }];
    if (k === "summaries") return CH.map((n) => ({ url: d + `FM_Ch${pad(n)}_Summary_AR.pdf`, type: "pdf", ch: n,
      ar: `الفصل ${n}` + (chTitle(c, n) ? " · " + chTitle(c, n) : ""), en: `Chapter ${n}` + (chTitle(c, n, true) ? " · " + chTitle(c, n, true) : ""),
      subAr: "ملخص الفصل بالعربية مع المصطلحات الإنجليزية", subEn: "Chapter summary in Arabic with the English terms" }));
    if (k === "practice") return CH.map((n) => ({ url: d + `Practice-Test_Ch${pad(n)}.html`, type: "html", ch: n,
      ar: `اختبار الفصل ${n}` + (FORMS_KNOWN.includes(n) ? " · 3 نماذج · 10 أسئلة لكل نموذج" : ""), en: `Chapter ${n} test` + (FORMS_KNOWN.includes(n) ? " · 3 forms · 10 questions each" : ""),
      subAr: "يفتح بنقرة دون تسجيل دخول، ويُظهر الإجابة والشرح فورًا. للتدريب فقط ولا يُرصد.", subEn: "Opens in one click, no sign-in. Shows the answer and explanation at once. Practice only; not graded." }));
    if (k === "project") {
      const out = [];
      CH.forEach((n) => [proj(n, n + 1 <= 10 ? n + 1 : 0), proj(n)].forEach((p) => {
        if (p.tag === `Ch${n}-0`) return;
        const cup = CUP_KNOWN.includes(p.from);
        out.push({ url: d + `FM_Apply-to-Your-Venture_${p.tag}_Template_AR.docx`, type: "docx", ch: n, grp: p.tag, role: "template", p,
          ar: `طبّق على مشروعك – ${p.ar} · النموذج`, en: `Apply to Your Venture – ${p.en} · Template`,
          subAr: "نموذج Word تملؤه عن مشروعك ثم تسلّمه على المنصة", subEn: "A Word template you fill in for your venture, then submit on the platform" });
        out.push({ url: d + `FM_Apply-to-Your-Venture_${p.tag}_Example_AR.pdf`, type: "pdf", ch: n, grp: p.tag, role: "example", p,
          ar: `طبّق على مشروعك – ${p.ar} · مثال محلول` + (cup ? " (كوب الصباح)" : ""), en: `Apply to Your Venture – ${p.en} · Worked example` + (cup ? " (Morning Cup)" : ""),
          subAr: "النموذج نفسه مملوءًا لترى شكل الإجابة المطلوبة", subEn: "The same template filled in, so you can see what a good answer looks like" });
      }));
      return out;
    }
    return [];
  }

  // فحص وجود الملف (HEAD) — يُحفظ في الذاكرة طوال الجلسة
  const seen = {};
  function probe(url) {
    if (!seen[url]) seen[url] = fetch(url, { method: "HEAD", cache: "no-cache" })
      .then((r) => (r.ok ? { ok: true, size: +r.headers.get("content-length") || null } : { ok: false }))
      .catch(() => ({ ok: false }));
    return seen[url];
  }
  const found = (L) => Promise.all(L.map((x) => probe(x.url).then((r) => (r.ok ? Object.assign({}, x, { size: r.size }) : null)))).then((a) => a.filter(Boolean));
  const cache = {};
  function load(k, c) {
    if (cache[k]) return cache[k];
    const L = candidates(k, c);
    // «مشروعك»: يُفحص النموذج أولًا، ثم المثال المحلول للمجموعات الموجودة فقط
    cache[k] = k !== "project" ? found(L) : found(L.filter((x) => x.role === "template")).then((T) => {
      const tags = T.map((x) => x.grp);
      return found(L.filter((x) => x.role === "example" && tags.includes(x.grp))).then((E) => L.map((x) => T.concat(E).find((y) => y.url === x.url)).filter(Boolean));
    });
    return cache[k];
  }
  const loadAll = (c) => Promise.all(ICONS.map((x) => load(x.k, c))).then((a) => Object.fromEntries(ICONS.map((x, i) => [x.k, a[i]])));
  const fileName = (url) => url.split("/").pop();
  window.LIB = { ICONS, icon, load, loadAll, fileName, BASE };
})();
