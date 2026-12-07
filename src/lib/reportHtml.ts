import { readFileSync } from "node:fs";
import path from "node:path";
import type { ArchetypeId } from "./archetypes";
import type { FocusArea, GeneratedReportV2, WholePatternSection } from "./generatedReportV2";

/**
 * HTML template for the v2 report, printed to PDF with Playwright (see reportPdf.ts).
 * Matches the design Imane approved: white page, blush cards, rose accent,
 * Cormorant Garamond + Jost (EN) / Amiri + IBM Plex Sans Arabic (AR), logo, nerve lines.
 *
 * Fonts + logo are read from /public and embedded as base64, so the PDF never
 * depends on the network. Put these files in public/fonts and public/brand:
 *   CormorantGaramond-Variable.ttf, CormorantGaramond-Italic-Variable.ttf, Jost-Variable.ttf,
 *   Amiri-Regular.ttf, Amiri-Bold.ttf, IBMPlexSansArabic-Light.ttf,
 *   IBMPlexSansArabic-Regular.ttf, IBMPlexSansArabic-Medium.ttf, brand/logo.png
 */

type Lang = "en" | "ar";
type Scores = Record<ArchetypeId, number>;

export type ReportHtmlInput = {
  content: GeneratedReportV2;
  locale: string;
  dominant: ArchetypeId;
  secondary: ArchetypeId;
  scores: Scores;
  roleNames: Record<ArchetypeId, string>; // localizedArchetype(locale, id).name
  rolePromises: Record<ArchetypeId, string>; // localizedArchetype(locale, id).promise
  firstName?: string | null;
  bookingUrl: string; // TidyCal link for this language
};

const pub = (...p: string[]) => path.join(process.cwd(), "public", ...p);
const b64 = (file: string) => readFileSync(file).toString("base64");
let fontCache: Record<Lang, string> | null = null;

const fontFaces = (lang: Lang) => {
  if (!fontCache) {
    const face = (family: string, file: string, weight: string, style = "normal") =>
      `@font-face{font-family:'${family}';src:url(data:font/ttf;base64,${b64(pub("fonts", file))}) format('truetype');font-weight:${weight};font-style:${style}}`;
    fontCache = {
      en: [
        face("Cormorant Garamond", "CormorantGaramond-Variable.ttf", "300 700"),
        face("Cormorant Garamond", "CormorantGaramond-Italic-Variable.ttf", "300 700", "italic"),
        face("Jost", "Jost-Variable.ttf", "100 900"),
      ].join("\n"),
      ar: [
        face("Amiri", "Amiri-Regular.ttf", "400"),
        face("Amiri", "Amiri-Bold.ttf", "700"),
        face("IBM Plex Sans Arabic", "IBMPlexSansArabic-Light.ttf", "300"),
        face("IBM Plex Sans Arabic", "IBMPlexSansArabic-Regular.ttf", "400"),
        face("IBM Plex Sans Arabic", "IBMPlexSansArabic-Medium.ttf", "500"),
        // Latin fallback inside Arabic text (e.g. "SakanBody")
        face("Jost", "Jost-Variable.ttf", "100 900"),
      ].join("\n"),
    };
  }
  return fontCache[lang];
};

const esc = (s: string) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const T = {
  en: {
    brand: "Sakan eRouh",
    areaEyebrow: "Your area",
    area: { body: "Your body", money: "Money", family: "Family", place: "A place", relationships: "Relationships", dream: "Your dream" } as Record<FocusArea, string>,
    areaIn: { body: "in your body.", money: "in money.", family: "in your family.", place: "in the place you live.", relationships: "in your relationships.", dream: "in your dream." } as Record<FocusArea, string>,
    hello: (n?: string | null) => (n ? `${esc(n)}, here is your pattern —` : "Here is your pattern —"),
    part1: ["Part one · Your focus", "Your area, and your first step there. Start here."],
    part2: ["Part two · Your whole pattern", "The bigger picture, for when you want to go deeper."],
    s1: ["01 · Your pattern, in brief", "Four protectors. Two are driving."],
    gift: "Gift",
    cost: "Cost",
    s2: ["02 · The silent promises you keep to belong", "Promises you never chose to make"],
    s2note: "Taken from your own answers, in your words or close to them.",
    s3: (a: string) => [`03 · How it shows up · ${a}`, "The promises walk into every moment"],
    fourProtectors: "One moment, four protectors",
    whyArea: { body: "Why your body, of all places", money: "Why money, of all places", family: "Why family, of all places", place: "Why this place, of all places", relationships: "Why relationships, of all places", dream: "Why your dream, of all places" } as Record<FocusArea, string>,
    costs: "What it costs you",
    s4: ["04 · Your first shift", "One practice. Seven days."],
    whyItWorks: "Why it works",
    notice: "What you may notice",
    hard: "When it feels hard",
    evening: "Each evening",
    day: "Day",
    s5: ["05 · The ripple", "When this softens, you'll feel it here next"],
    s6: ["06 · Before our conversation", "Three questions to bring with you"],
    book: "Book your 45-minute conversation",
    p2: ["Part two", "Your whole pattern", "The bigger picture behind your pattern. Read it slowly, all at once or a piece at a time, and come back to it whenever another part of your life asks for attention."],
    beats: { answersShow: "What your answers show", livesInYou: "How it lives in you", giftCost: "Gift and cost", lineToKeep: "A line to keep", toSitWith: "To sit with" },
    closing: "A closing note",
    travels: ["Your pattern travels with you", "When another part of your life asks for attention, come back to these pages. The same promises are at work there, and now you know their names."],
    quote: "The way you learned to see yourself doesn't have to be the only way you see yourself.",
    disclaimer: "This report is for self-reflection only. It is not a diagnosis, therapy, medical care or crisis support. If anything here feels overwhelming, please reach out to a qualified professional.",
  },
  ar: {
    brand: "سكن الروح",
    areaEyebrow: "مجالكِ",
    area: { body: "جسدكِ", money: "المال", family: "العائلة", place: "المكان", relationships: "العلاقات", dream: "حلمكِ" } as Record<FocusArea, string>,
    areaIn: { body: "في جسدكِ.", money: "في المال.", family: "في عائلتكِ.", place: "في المكان الذي تعيشين فيه.", relationships: "في علاقاتكِ.", dream: "في حلمكِ." } as Record<FocusArea, string>,
    hello: (n?: string | null) => (n ? `${esc(n)}، هذا هو نمطكِ —` : "هذا هو نمطكِ —"),
    part1: ["الجزء الأول · تركيزكِ", "مجالكِ، وخطوتكِ الأولى فيه. ابدئي من هنا."],
    part2: ["الجزء الثاني · نمطكِ كاملاً", "الصورة الأكبر، لمتى أردتِ التعمّق."],
    s1: ["01 · نمطكِ باختصار", "أربعة حُماة. اثنان في القيادة."],
    gift: "الهديّة",
    cost: "الثمن",
    s2: ["02 · الوعود الصامتة التي تحفظينها كي تنتمي", "وعودٌ لم تختاري أن تقطعيها"],
    s2note: "مأخوذة من إجاباتكِ، بكلماتكِ أو قريباً منها.",
    s3: (a: string) => [`03 · كيف يظهر · ${a}`, "الوعود ترافقكِ إلى كل لحظة"],
    fourProtectors: "لحظة واحدة، أربعة حُماة",
    whyArea: { body: "لماذا جسدكِ بالذات", money: "لماذا المال بالذات", family: "لماذا العائلة بالذات", place: "لماذا هذا المكان بالذات", relationships: "لماذا العلاقات بالذات", dream: "لماذا حلمكِ بالذات" } as Record<FocusArea, string>,
    costs: "ما يكلّفكِ إياه",
    s4: ["04 · خطوتكِ الأولى", "ممارسة واحدة. سبعة أيام."],
    whyItWorks: "لماذا تنجح",
    notice: "ما قد تلاحظينه",
    hard: "حين يصعب الأمر",
    evening: "كل مساء",
    day: "اليوم",
    s5: ["05 · الأثر الممتد", "حين يلين هذا، ستشعرين به هنا أولاً"],
    s6: ["06 · قبل محادثتنا", "ثلاثة أسئلة تحضرينها معكِ"],
    book: "احجزي محادثتكِ لمدة 45 دقيقة",
    p2: ["الجزء الثاني", "نمطكِ كاملاً", "الصورة الأكبر خلف نمطكِ. اقرئيها على مهل، دفعة واحدة أو جزءاً بعد جزء، وعودي إليها كلّما طلب جانبٌ آخر من حياتكِ انتباهكِ."],
    beats: { answersShow: "ما تُظهره إجاباتكِ", livesInYou: "كيف يعيش فيكِ", giftCost: "الهديّة والثمن", lineToKeep: "جملة تحتفظين بها", toSitWith: "للتأمّل" },
    closing: "كلمة أخيرة",
    travels: ["نمطكِ يرافقكِ", "حين يطلب جانبٌ آخر من حياتكِ انتباهكِ، عودي إلى هذه الصفحات. الوعود نفسها تعمل هناك، والآن تعرفين أسماءها."],
    quote: "الطريقة التي تعلّمتِ بها أن تري نفسكِ، ليست بالضرورة الطريقة الوحيدة لرؤيتها.",
    disclaimer: "هذا التقرير للتأمّل الذاتي فقط. ليس تشخيصاً، ولا علاجاً نفسياً، ولا رعاية طبية، ولا دعماً في حالات الأزمات. إن شعرتِ أن شيئاً هنا يُثقل عليكِ، تواصلي من فضلكِ مع مختصّ مؤهَّل.",
  },
};

const ORDER: ArchetypeId[] = ["anticipator", "harmonizer", "performer", "quiter"];

export function renderReportHtml(input: ReportHtmlInput): string {
  const lang: Lang = input.locale === "ar" ? "ar" : "en";
  const t = T[lang];
  const c = input.content;
  const rtl = lang === "ar";
  const serif = rtl ? "'Amiri', serif" : "'Cormorant Garamond', serif";
  const sans = rtl ? "'IBM Plex Sans Arabic', 'Jost', sans-serif" : "'Jost', sans-serif";
  const logo = `data:image/png;base64,${b64(pub("brand", "logo.png"))}`;
  const areaName = t.area[c.focusArea];
  const eye = (s: string) => `<div class="eye">${esc(s)}</div>`;
  const bdi = (s: string) => esc(s).replace(/SakanBody/g, "<bdi>SakanBody</bdi>");
  // Same quote marks as the page (ReportReady's quoted()): «» in Arabic, “” in English.
  const quote = (s: string) => (rtl ? `«${esc(s)}»` : `“${esc(s)}”`);

  const bars = ORDER.map((id) => {
    const strong = id === input.dominant || id === input.secondary;
    const v = Math.max(0, Math.min(100, Math.round(input.scores[id] ?? 0)));
    return `<div class="bar"><div class="barhead"><span class="${strong ? "strong" : ""}">${esc(input.roleNames[id])}</span><span dir="ltr">${v}</span></div>
<div class="track"><div class="fill${strong ? "" : " soft"}" style="width:${v}%"></div></div><span class="key">${quote(input.rolePromises[id])}</span></div>`;
  }).join("");

  // Blank lines inside a field start a new paragraph.
  const paras = (s: string, cls = "") =>
    String(s ?? "").split(/\n\s*\n/).filter((p) => p.trim()).map((p) => `<p${cls ? ` class="${cls}"` : ""}>${bdi(p.trim())}</p>`).join("");
  // 01: the two driving protectors first, then the other two.
  const cardOrder = [input.dominant, input.secondary, ...ORDER.filter((id) => id !== input.dominant && id !== input.secondary)];
  // The promise is on the score bar above, so the card carries the name and the area line.
  const protectorCard = (id: ArchetypeId) =>
    `<div class="card"><span class="role">${esc(input.roleNames[id])}</span><p>${bdi(c.protectorsInArea[id])}</p></div>`;
  const beat = (label: string, body: string) => `<div class="beat"><span class="bl">${esc(label)}</span>${body}</div>`;
  const theme = (w: WholePatternSection, i: number) => `<div class="theme"><div class="lab">${String(i + 1).padStart(2, "0")} · ${bdi(w.label)}</div><h3>${bdi(w.title)}</h3>
${beat(t.beats.answersShow, paras(w.answersShow))}
${beat(t.beats.livesInYou, paras(w.livesInYou))}
${beat(t.beats.giftCost, `<p><b>${esc(t.gift)}:</b> ${bdi(w.gift)}</p><p><b>${esc(t.cost)}:</b> ${bdi(w.cost)}</p>`)}
<div class="keep"><span class="bl">${esc(t.beats.lineToKeep)}</span><p class="serif">${bdi(w.lineToKeep)}</p></div>
${beat(t.beats.toSitWith, `<p class="q">${bdi(w.toSitWith)}</p>`)}</div>`;

  return `<!doctype html><html lang="${lang}" dir="${rtl ? "rtl" : "ltr"}"><head><meta charset="utf-8"><title>SakanBody</title><style>
${fontFaces(lang)}
@page{size:A4;margin:16mm 0}
html,body{margin:0;background:#fff}
body{font-family:${sans};font-weight:${rtl ? 300 : 400};font-size:${rtl ? "15.5px" : "16px"};line-height:${rtl ? 1.85 : 1.6};color:#2E2226}
.page{width:794px;box-sizing:border-box;padding:8px 72px;display:flex;flex-direction:column;gap:44px}
h1,h2,h3{font-family:${serif};margin:0;text-wrap:balance;break-after:avoid}
h1{font-weight:400;font-size:${rtl ? "40px" : "46px"};line-height:${rtl ? 1.4 : 1.08}}
h2{font-weight:${rtl ? 700 : 500};font-size:${rtl ? "26px" : "30px"};line-height:1.3}
h3{font-weight:${rtl ? 700 : 500};font-size:${rtl ? "22px" : "25px"};line-height:1.3}
p{margin:0;text-wrap:pretty;orphans:3;widows:3}
em{font-style:${rtl ? "normal" : "italic"};color:#9A4A55}
b{font-weight:500}
.eye{font-size:13px;${rtl ? "" : "letter-spacing:.2em;text-transform:uppercase;"}color:#9A4A55;font-weight:500}
.muted{color:#5E4A51;font-size:15px}
.serif{font-family:${serif};font-size:${rtl ? "21px" : "22px"};line-height:1.5}
section{display:flex;flex-direction:column;gap:16px}
section>div:first-child{break-after:avoid}
.card,.row,li,.bar,.box,.beat,.keep,.sub{break-inside:avoid}
.top{display:flex;justify-content:space-between;align-items:center}
.brand{display:flex;align-items:center;gap:12px;font-family:${serif};font-size:21px}
.brand img{height:46px}
.pill{border:1px solid #E3C4C9;border-radius:999px;padding:5px 16px;font-size:14px}
.pills{display:flex;flex-wrap:wrap;gap:10px}
.grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.outline{border:1px solid #EED7D6;border-radius:16px;padding:16px 20px;display:flex;flex-direction:column;gap:4px}
.bar{display:flex;flex-direction:column;gap:6px}
.barhead{display:flex;justify-content:space-between;font-size:14px}.barhead .strong{font-weight:500}
.track{height:6px;border-radius:3px;background:#F4E4E1}.fill{height:6px;border-radius:3px;background:#9A4A55}.fill.soft{background:#C98592}
.key{font-size:13px;color:#5E4A51}
.card{background:#FBF3F1;border-radius:16px;padding:20px 22px;display:flex;flex-direction:column;gap:6px}
.role{color:#9A4A55;font-size:14px;font-weight:500}
.sub{display:flex;flex-direction:column;gap:8px}
.cost{display:flex;flex-direction:column;gap:2px}
.beat{display:flex;flex-direction:column;gap:6px}
.bl{font-size:12px;color:#9A4A55;font-weight:500;${rtl ? "" : "letter-spacing:.14em;text-transform:uppercase;"}}
.keep{display:flex;flex-direction:column;gap:6px;border-${rtl ? "right" : "left"}:2px solid #C98592;padding-${rtl ? "right" : "left"}:18px;margin:4px 0}
.closing{display:flex;flex-direction:column;gap:12px;align-items:center;text-align:center;padding:8px 0}
.closing p{max-width:560px}
ul.promises{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px}
ul.promises li{display:flex;gap:14px;align-items:baseline}
.dot{flex:none;width:9px;height:9px;border-radius:50%;background:#C98592}
.rows{border-top:1px solid #EED7D6}
.row{display:grid;grid-template-columns:170px minmax(0,1fr);gap:20px;padding:14px 0;border-bottom:1px solid #EED7D6}
.box{background:#FBF3F1;border-radius:16px;padding:22px 24px;display:flex;flex-direction:column;gap:10px}
ol.steps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}
ol.steps li{display:flex;gap:14px;align-items:flex-start}
.num{flex:none;width:28px;height:28px;border-radius:50%;border:1px solid #C98592;color:#9A4A55;display:inline-flex;align-items:center;justify-content:center;font-size:14px}
.tracker{border:1px solid #EED7D6;border-radius:16px;padding:18px 22px;display:flex;flex-direction:column;gap:12px}
.days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px;text-align:center;font-size:13px;color:#5E4A51}
.days div{display:flex;flex-direction:column;align-items:center;gap:6px}.days span{width:26px;height:26px;border-radius:50%;border:1px solid #C98592}
.call{background:#FBF3F1;border-radius:22px;padding:30px 32px}
.call ol{margin:0;padding-${rtl ? "right" : "left"}:22px;display:flex;flex-direction:column;gap:8px}
.btn{align-self:flex-start;background:#9A4A55;color:#fff;text-decoration:none;padding:12px 26px;border-radius:999px;font-weight:500;font-size:15px}
.p2head{display:flex;flex-direction:column;gap:12px;align-items:center;text-align:center;padding:26px 0 6px;break-before:page}
.theme{border-top:1px solid #EED7D6;padding-top:18px;display:flex;flex-direction:column;gap:14px}
.theme .lab{font-size:13px;color:#9A4A55;font-weight:500;break-after:avoid}
.q{font-family:${serif};${rtl ? "" : "font-style:italic;"}font-size:19px;color:#7A3542}
.center{text-align:center;align-items:center}
footer{display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;padding-top:8px}
bdi{font-family:'Jost',sans-serif}
</style></head><body><div class="page">

<header style="display:flex;flex-direction:column;gap:18px">
<div class="top"><div class="brand"><img src="${logo}" alt=""><span>${esc(t.brand)}</span></div><span class="eye">${esc(t.areaEyebrow)} · ${esc(areaName)}</span></div>
<svg viewBox="0 0 650 28" style="width:100%;height:28px" fill="none" stroke="#E3BCC2" stroke-width="1.1" stroke-linecap="round"><path d="M0 14 C90 14 130 6 200 10 S330 22 420 14 S560 6 650 14 M420 14 C428 6 438 3 450 2 M420 14 C430 21 440 25 454 26"/><g fill="#C98592" stroke="none"><circle cx="200" cy="10" r="2.6"/><circle cx="420" cy="14" r="3.4"/><circle cx="450" cy="2" r="1.8"/></g></svg>
<h1>${t.hello(input.firstName)} <em>${esc(t.areaIn[c.focusArea])}</em></h1>
<div class="pills"><span class="pill">${esc(input.roleNames[input.dominant])}</span><span class="pill">${esc(input.roleNames[input.secondary])}</span></div>
${c.openingLetter.map((p) => paras(p, "serif")).join("")}
<div class="grid2"><div class="outline"><b>${esc(t.part1[0])}</b><span class="muted">${esc(t.part1[1])}</span></div><div class="outline"><b>${esc(t.part2[0])}</b><span class="muted">${esc(t.part2[1])}</span></div></div>
</header>

<section>${eye(t.s1[0])}<h2>${esc(t.s1[1])}</h2>
<div class="grid2" style="gap:14px 28px">${bars}</div>
<div class="grid2">${cardOrder.map(protectorCard).join("")}</div></section>

<section>${eye(t.s2[0])}<h2>${esc(t.s2[1])}</h2>
<ul class="promises">${c.silentPromises.map((p) => `<li><span class="dot"></span><span class="serif">${bdi(p)}</span></li>`).join("")}</ul>
<p class="muted" style="font-size:14px">${esc(t.s2note)}</p>
${paras(c.promisesTogether)}</section>

<section>${eye(t.s3(areaName)[0])}<h2>${esc(t.s3(areaName)[1])}</h2>
<div class="rows">${c.areaMoments.map((m) => `<div class="row"><b>${bdi(m.moment)}</b><span>${bdi(m.text)}</span></div>`).join("")}</div>
<div class="box">${eye(t.fourProtectors)}<b>${bdi(c.fourProtectorsMoment.moment)}</b>${paras(c.fourProtectorsMoment.scene)}</div>
<div class="sub">${eye(t.whyArea[c.focusArea])}${paras(c.whyThisArea)}</div>
<div class="box">${eye(t.costs)}${c.areaCosts.map((x) => `<div class="cost"><b>${bdi(x.cost)}</b><span>${bdi(x.explanation)}</span></div>`).join("")}
<div class="q" style="color:#2E2226">${bdi(c.areaQuestion)}</div></div></section>

<section>${eye(t.s4[0])}<h2>${esc(t.s4[1])} <em>${bdi(c.firstShift.name)}</em></h2>
<p>${bdi(c.firstShift.intro)}</p>
<ol class="steps">${c.firstShift.steps.map((s, i) => `<li><span class="num">${i + 1}</span><span>${bdi(s)}</span></li>`).join("")}</ol>
<div class="rows">${[[t.whyItWorks, c.firstShift.whyItWorks], [t.notice, c.firstShift.whatYouMayNotice], [t.hard, c.firstShift.whenItFeelsHard]]
  .map(([label, text]) => `<div class="row"><b>${esc(label)}</b><span>${bdi(text)}</span></div>`).join("")}</div>
<div class="tracker"><div class="muted">${bdi(c.firstShift.tracker)}</div><div class="days">${[1, 2, 3, 4, 5, 6, 7].map((d) => `<div><span></span>${esc(t.day)} ${d}</div>`).join("")}</div>
<div class="muted"><b>${esc(t.evening)}:</b> ${bdi(c.firstShift.eveningQuestion)}</div></div></section>

<section>${eye(t.s5[0])}<h2>${esc(t.s5[1])}</h2>
<div class="grid3">${c.ripple.map((r) => `<div style="display:flex;flex-direction:column;gap:6px"><b>${bdi(r.area)}</b><span class="muted">${bdi(r.text)}</span></div>`).join("")}</div></section>

<section class="call">${eye(t.s6[0])}<h2>${esc(t.s6[1])}</h2>
<ol>${c.callQuestions.map((q) => `<li>${bdi(q)}</li>`).join("")}</ol>
<a class="btn" href="${esc(input.bookingUrl)}">${esc(t.book)}</a></section>

<section style="gap:26px">
<div class="p2head"><svg viewBox="0 0 120 40" style="width:120px;height:40px" fill="none" stroke="#DDB0B7" stroke-width="1.1" stroke-linecap="round"><path d="M60 40 V6 M60 26 C52 22 46 16 40 14 M60 26 C68 22 74 16 80 14 M60 16 C56 12 54 8 52 4 M60 16 C64 12 66 8 68 4"/><g fill="#C98592" stroke="none"><circle cx="60" cy="6" r="2.6"/><circle cx="40" cy="14" r="2"/><circle cx="80" cy="14" r="2"/></g></svg>
${eye(t.p2[0])}<h2 style="font-size:38px;font-weight:400">${esc(t.p2[1])}</h2><p class="muted" style="max-width:520px;font-size:16px">${esc(t.p2[2])}</p></div>
${c.wholePattern.map(theme).join("")}
<div class="closing">${eye(t.closing)}${paras(c.closingNote, "serif")}</div>
<div class="box center">${eye(t.travels[0])}<p style="max-width:520px">${esc(t.travels[1])}</p></div>
</section>

<footer><img src="${logo}" alt="" style="width:72px"><p class="serif" style="${rtl ? "" : "font-style:italic;"}font-size:20px">${esc(t.quote)}</p>
<p style="font-size:12px;color:#6B5860;max-width:560px">${esc(t.disclaimer)}</p></footer>
</div></body></html>`;
}
