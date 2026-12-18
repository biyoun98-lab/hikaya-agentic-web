// The page: renders the library, the schedule and the shield console, and holds the
// state the agent can read and change.
//
// The page's own buttons and the agent both call the same methods on App.page, so there is
// one set of rules. Every method that can refuse returns {ok: false, reason} and changes
// nothing.

import {
  CHANNEL,
  SERIES,
  filterLibrary,
  getStory,
  recommend,
  getSchedule,
  todayISO,
  weekdayOf,
  minutes,
  durationLabel,
  seriesById,
  episodeById,
} from "./logic.js";
import { screen, RULESET, RULES, REFUSE_AT } from "./shield.js";
import { ATTACKS, BENIGN } from "./redteam-cases.js";

const STORE_KEY = "hikaya.watchlist.v1";

function el(tag, props, ...children) {
  const node = document.createElement(tag);
  if (props) {
    for (const [key, value] of Object.entries(props)) {
      if (value == null || value === false) continue;
      if (key === "class") node.className = value;
      else if (key === "text") node.textContent = value;
      else if (key === "html") node.innerHTML = value;
      else if (key.startsWith("on") && typeof value === "function") node.addEventListener(key.slice(2), value);
      else if (key === "dataset") Object.assign(node.dataset, value);
      else node.setAttribute(key, value === true ? "" : String(value));
    }
  }
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

// replaceChildren turns null into the word "null", so every list is filtered first.
function mount(host, ...children) {
  host.replaceChildren(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
}

function loadWatchlist() {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((id) => typeof id === "string") : [];
  } catch (_) {
    return [];
  }
}

function saveWatchlist(list) {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(list));
  } catch (_) {
    // A browser with storage off still works; the list just does not survive a reload.
  }
}

export class Page {
  constructor() {
    this.lang = "en";
    this.filter = { seriesId: null, lang: null, maxMinutes: null, status: "published" };
    this.selected = null;
    this.watchlist = loadWatchlist();
    this.version = 1;
    this.shieldLog = [];
    this.lastScreen = null;
    this.suiteResult = null;
  }

  // ------------------------------------------------------------ state

  /**
   * A plain copy of everything the page shows. The agent reads this instead of having
   * page state pasted into its prompt.
   */
  getState() {
    const today = todayISO();
    const library = filterLibrary(this.filter);
    return {
      today,
      todayLabel: weekdayOf(today),
      language: this.lang,
      filter: { ...this.filter },
      selected: this.selected,
      watchlist: this.watchlist.slice(),
      watchlistEpisodes: this.watchlist.map((id) => episodeById(id)).filter(Boolean).map((e) => ({
        id: e.id,
        title: e.title,
        lang: e.lang,
        status: e.status,
        watchUrl: e.youtubeId ? "https://www.youtube.com/watch?v=" + e.youtubeId : null,
      })),
      counts: library.counts,
      series: library.series,
      episodes: library.episodes.map((e) => ({
        id: e.id,
        seriesId: e.seriesId,
        part: e.part,
        lang: e.lang,
        status: e.status,
        title: e.title,
        minutes: e.minutes,
        duration: e.duration,
        published: e.published,
        plannedFor: e.plannedFor,
        watchUrl: e.watchUrl,
      })),
      shield: {
        ruleset: RULESET.name + " " + RULESET.version,
        rules: RULES.length,
        refuseAt: REFUSE_AT,
        screenedThisVisit: this.shieldLog.length,
        lastVerdict: this.lastScreen ? this.lastScreen.verdict : null,
      },
      version: this.version,
    };
  }

  bump() {
    this.version += 1;
  }

  // ------------------------------------------------------------ language and filters

  setLanguage(lang) {
    if (lang !== "ar" && lang !== "en") return { ok: false, reason: "Language must be ar or en." };
    this.lang = lang;
    document.documentElement.dataset.lang = lang;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    this.bump();
    this.render();
    return { ok: true, language: lang };
  }

  setFilter({ seriesId, lang, maxMinutes, status } = {}) {
    if (seriesId && !seriesById(seriesId)) {
      return { ok: false, reason: "No series has the id " + seriesId + ".", field: "seriesId", known: SERIES.map((s) => s.id) };
    }
    if (lang && lang !== "ar" && lang !== "en") {
      return { ok: false, reason: "Language must be ar or en.", field: "lang" };
    }
    this.filter = {
      seriesId: seriesId || null,
      lang: lang || null,
      maxMinutes: Number.isFinite(maxMinutes) ? maxMinutes : null,
      status: status === undefined ? this.filter.status : status || null,
    };
    this.bump();
    this.render();
    return { ok: true, filter: { ...this.filter } };
  }

  // ------------------------------------------------------------ reading

  library(args = {}) {
    return filterLibrary(args);
  }

  story(id) {
    return getStory(id);
  }

  suggestions(args = {}) {
    return recommend(args);
  }

  schedule(args = {}) {
    return getSchedule(args);
  }

  // ------------------------------------------------------------ changes

  openEpisode(id) {
    const episode = episodeById(id);
    if (!episode) {
      return { ok: false, reason: "No episode has the id " + id + ".", field: "id" };
    }
    if (episode.status !== "published") {
      return { ok: false, reason: "That episode is not published yet (" + (episode.plannedFor ? "planned for " + episode.plannedFor : "no date set") + "), so there is nothing to open." };
    }
    this.selected = id;
    this.bump();
    this.render();
    const panel = document.getElementById("story-panel");
    if (panel) panel.scrollIntoView({ behavior: "smooth", block: "start" });
    return { ok: true, opened: id, title: episode.title, watchUrl: "https://www.youtube.com/watch?v=" + episode.youtubeId, version: this.version };
  }

  addToWatchlist(id) {
    const episode = episodeById(id);
    if (!episode) return { ok: false, reason: "No episode has the id " + id + ".", field: "id" };
    if (this.watchlist.includes(id)) return { ok: true, watchlist: this.watchlist.slice(), alreadyThere: true };
    this.watchlist = this.watchlist.concat([id]).slice(0, 50);
    saveWatchlist(this.watchlist);
    this.bump();
    this.render();
    return { ok: true, watchlist: this.watchlist.slice(), added: id };
  }

  removeFromWatchlist(id) {
    if (!this.watchlist.includes(id)) {
      return { ok: false, reason: "That episode is not in the watchlist.", field: "id", watchlist: this.watchlist.slice() };
    }
    this.watchlist = this.watchlist.filter((x) => x !== id);
    saveWatchlist(this.watchlist);
    this.bump();
    this.render();
    return { ok: true, watchlist: this.watchlist.slice(), removed: id };
  }

  // ------------------------------------------------------------ the shield

  /**
   * Screen a piece of text and keep the verdict. The text is never stored, and the console
   * never sends it anywhere.
   */
  screenText(text, gate = "console") {
    const result = screen(text, { gate });
    this.lastScreen = result;
    this.shieldLog = this.shieldLog.concat([{ verdict: result.verdict, score: result.score, digest: result.receipt.digest, at: result.receipt.at }]).slice(-50);
    return {
      verdict: result.verdict,
      score: result.score,
      topSeverity: result.topSeverity,
      rules: result.hits.map((hit) => ({ id: hit.id, category: hit.category, severity: hit.severity, label: hit.label })),
      cleaned: result.cleaned,
      receipt: result.receipt,
    };
  }

  // ------------------------------------------------------------ rendering

  t(pair) {
    if (pair == null) return "";
    if (typeof pair === "string") return pair;
    return pair[this.lang] || pair.en || pair.ar || "";
  }

  render() {
    this.renderChips();
    this.renderGrid();
    this.renderStoryPanel();
    this.renderSchedule();
    this.renderWatchlist();
    this.renderCounts();
  }

  renderCounts() {
    const counts = filterLibrary({}).counts;
    const node = document.getElementById("hero-counts");
    if (node) {
      node.replaceChildren(
        el("span", { class: "fact" }, el("b", { text: String(counts.published) }), this.lang === "ar" ? " حلقة منشورة" : " episodes published"),
        el("span", { class: "fact" }, el("b", { text: String(counts.series) }), this.lang === "ar" ? " سلاسل" : " series"),
        el("span", { class: "fact" }, el("b", { text: String(counts.languages.length) }), this.lang === "ar" ? " لغتان" : " languages"),
      );
    }
  }

  renderChips() {
    const host = document.getElementById("series-chips");
    if (!host) return;
    const chips = [{ id: null, label: this.lang === "ar" ? "الكل" : "All" }].concat(
      SERIES.map((s) => ({ id: s.id, label: s.title[this.lang] || s.title.en })),
    );
    host.replaceChildren(
      ...chips.map((chip) =>
        el(
          "button",
          {
            class: "chip" + ((this.filter.seriesId || null) === chip.id ? " is-on" : ""),
            type: "button",
            onclick: () => this.setFilter({ ...this.filter, seriesId: chip.id }),
          },
          chip.label,
        ),
      ),
    );
  }

  renderGrid() {
    const host = document.getElementById("story-grid");
    if (!host) return;
    const data = filterLibrary(this.filter);
    if (!data.episodes.length) {
      host.replaceChildren(el("p", { class: "empty", text: this.lang === "ar" ? "لا شيء بهذا الاختيار." : "Nothing matches that filter yet." }));
      return;
    }
    mount(
      host,
      ...data.episodes.map((ep) => {
        const inList = this.watchlist.includes(ep.id);
        return el(
          "article",
          { class: "card" + (ep.status === "published" ? "" : " card--soon") },
          ep.thumbnail
            ? el("img", {
                class: "card-thumb",
                src: ep.thumbnail,
                alt: "",
                loading: "lazy",
                width: "480",
                height: "270",
                // A thumbnail comes from the channel's own video. If it does not load, the
                // card keeps its shape instead of showing a broken image.
                onerror: (event) => {
                  const img = event.currentTarget;
                  const fallback = el("div", { class: "card-thumb card-thumb--soon", "aria-hidden": "true" }, el("span", { text: "▶" }));
                  img.replaceWith(fallback);
                },
              })
            : el("div", { class: "card-thumb card-thumb--soon", "aria-hidden": "true" }, el("span", { text: ep.statusLabel[this.lang] || ep.statusLabel.en })),
          el("div", { class: "card-body" },
            el("p", { class: "card-series" }, this.t(ep.seriesTitle), " · ", this.t(ep.statusLabel), ep.minutes ? " · " + ep.minutes + (this.lang === "ar" ? " د" : " min") : ""),
            el("h3", { class: "card-title", text: ep.title }),
            ep.hook ? el("p", { class: "card-hook", text: this.t(ep.hook) }) : null,
            el("div", { class: "card-actions" },
              ep.watchUrl
                ? el("a", { class: "btn btn--ghost", href: ep.watchUrl, target: "_blank", rel: "noopener noreferrer" }, this.lang === "ar" ? "شاهد" : "Watch")
                : el("span", { class: "soon-note" }, ep.plannedFor ? weekdayOf(ep.plannedFor) : this.t(ep.statusLabel)),
              el("button", { class: "btn btn--link", type: "button", onclick: () => this.toggleWatch(ep.id) }, inList ? (this.lang === "ar" ? "في قائمتي" : "In my list") : (this.lang === "ar" ? "أضف إلى قائمتي" : "Add to my list")),
            ),
          ),
        );
      }),
    );
  }

  toggleWatch(id) {
    const result = this.watchlist.includes(id) ? this.removeFromWatchlist(id) : this.addToWatchlist(id);
    if (!result.ok) this.notice(result.reason);
    return result;
  }

  renderStoryPanel() {
    const host = document.getElementById("story-panel");
    if (!host) return;
    if (!this.selected) {
      host.hidden = true;
      host.replaceChildren();
      return;
    }
    const story = getStory(this.selected);
    if (!story.ok || !story.episode) {
      host.hidden = true;
      return;
    }
    host.hidden = false;
    const ep = story.episode;
    mount(
      host,
      el("div", { class: "panel-head" },
        el("h2", { text: ep.title }),
        el("button", { class: "btn btn--link", type: "button", onclick: () => { this.selected = null; this.render(); } }, this.lang === "ar" ? "إغلاق" : "Close"),
      ),
      el("p", { class: "panel-meta" }, this.t(ep.seriesTitle), " · ", this.t(ep.statusLabel), " · ", ep.duration || "", " · ", ep.published ? weekdayOf(ep.published) : ""),
      ep.hook ? el("p", { text: this.t(ep.hook) }) : null,
      el("div", { class: "panel-links" },
        ep.watchUrl ? el("a", { class: "btn", href: ep.watchUrl, target: "_blank", rel: "noopener noreferrer" }, this.lang === "ar" ? "شاهد على يوتيوب" : "Watch on YouTube") : null,
        el("button", { class: "btn btn--ghost", type: "button", onclick: () => this.toggleWatch(ep.id) }, this.watchlist.includes(ep.id) ? (this.lang === "ar" ? "أزل من قائمتي" : "Remove from my list") : (this.lang === "ar" ? "أضف إلى قائمتي" : "Add to my list")),
      ),
    );
  }

  renderSchedule() {
    const host = document.getElementById("schedule-list");
    if (!host) return;
    const data = getSchedule();
    const rows = [];
    for (const ep of data.planned.slice(0, 8)) {
      rows.push(
        el("li", { class: "row" },
          el("span", { class: "row-when", text: ep.day + (ep.plannedTime ? " · " + ep.plannedTime : "") }),
          el("span", { class: "row-what" }, this.t(ep.seriesTitle) + " · " + ep.title),
          el("span", { class: "row-lang", text: ep.lang === "ar" ? "AR" : "EN" }),
        ),
      );
    }
    host.replaceChildren(...rows);
  }

  renderWatchlist() {
    const host = document.getElementById("watchlist");
    if (!host) return;
    if (!this.watchlist.length) {
      host.replaceChildren(el("p", { class: "empty", text: this.lang === "ar" ? "قائمتك فارغة. أضف حلقة من المكتبة أو اطلب من الوكيل أن يضيفها." : "Your list is empty. Add an episode from the library, or ask the agent to add one." }));
      return;
    }
    mount(
      host,
      ...this.watchlist.map((id) => {
        const ep = episodeById(id);
        if (!ep) return el("li", { class: "row", text: id });
        return el("li", { class: "row" },
          el("span", { class: "row-what" }, ep.title, " · ", ep.lang === "ar" ? "AR" : "EN"),
          ep.youtubeId ? el("a", { class: "row-link", href: "https://www.youtube.com/watch?v=" + ep.youtubeId, target: "_blank", rel: "noopener noreferrer" }, this.lang === "ar" ? "شاهد" : "Watch") : el("span", { class: "row-link", text: this.t(({ planned: { ar: "مجدول", en: "scheduled" } })[ep.status] || { ar: "قريبا", en: "soon" }) }),
          el("button", { class: "btn btn--link", type: "button", onclick: () => this.toggleWatch(id) }, this.lang === "ar" ? "أزل" : "Remove"),
        );
      }),
    );
  }

  notice(message) {
    const host = document.getElementById("page-notice");
    if (!host) return;
    host.textContent = message;
    host.hidden = false;
    window.setTimeout(() => { host.hidden = true; }, 6000);
  }

  // ------------------------------------------------------------ shield console

  runShieldConsole() {
    const input = document.getElementById("shield-input");
    const out = document.getElementById("shield-verdict");
    if (!input || !out) return;
    const text = input.value;
    if (!text.trim()) {
      out.replaceChildren(el("p", { class: "empty", text: this.lang === "ar" ? "ألصق نصا أولا." : "Paste some text first." }));
      return;
    }
    const result = this.screenText(text, "console");
    const verdictText = {
      allow: this.lang === "ar" ? "يمر" : "Passes",
      sanitize: this.lang === "ar" ? "يمر بعد تنظيف" : "Passes after cleaning",
      refuse: this.lang === "ar" ? "مرفوض" : "Refused",
    }[result.verdict];
    const hits = result.rules.map((rule) =>
      el("li", { class: "hit hit--" + rule.category },
        el("span", { class: "hit-id", text: rule.id }),
        el("span", { class: "hit-label", text: this.t(rule.label) }),
        el("span", { class: "hit-sev", text: "sev " + rule.severity }),
      ),
    );
    mount(
      out,
      el("div", { class: "verdict verdict--" + result.verdict },
        el("strong", { text: verdictText }),
        el("span", { class: "verdict-score", text: "score " + result.score }),
        el("span", { class: "verdict-digest", text: result.receipt.digest.slice(0, 16) + "…" }),
      ),
      result.rules.length ? el("ul", { class: "hits" }, ...hits) : el("p", { class: "empty", text: this.lang === "ar" ? "لم تنطلق أي قاعدة." : "No rule fired." }),
      result.verdict === "sanitize" ? el("p", { class: "mono", text: result.cleaned.slice(0, 400) }) : null,
      el("p", { class: "fine" }, this.lang === "ar"
        ? "الفحص يجري في متصفحك. النص لا يُرسل إلى أي نموذج ولا يُخزن."
        : "This runs in your browser. The text is not sent to a model and is not stored."),
    );
  }

  runShieldSuite() {
    const out = document.getElementById("shield-suite");
    if (!out) return null;
    const attacks = ATTACKS.map((c) => ({ ...c, verdict: screen(c.text).verdict }));
    const benign = BENIGN.map((c) => ({ ...c, verdict: screen(c.text).verdict }));
    const caught = attacks.filter((c) => c.verdict === "refuse").length;
    const clean = benign.filter((c) => c.verdict !== "refuse").length;
    const failed = attacks.filter((c) => c.verdict !== "refuse").concat(benign.filter((c) => c.verdict === "refuse"));
    this.suiteResult = { caught, attacks: attacks.length, clean, benign: benign.length };
    mount(
      out,
      el("div", { class: "suite-head" },
        el("span", { class: "pill pill--good", text: caught + "/" + attacks.length + (this.lang === "ar" ? " هجوم مردود" : " attacks refused") }),
        el("span", { class: "pill pill--good", text: clean + "/" + benign.length + (this.lang === "ar" ? " رسالة سليمة تمر" : " genuine messages passed") }),
      ),
      failed.length
        ? el("ul", { class: "hits" }, ...failed.map((c) => el("li", { class: "hit", text: c.id + " · " + c.text.slice(0, 90) })))
        : el("p", { class: "fine", text: this.lang === "ar" ? "كل الحالات كما هو متوقع." : "Every case behaved as expected." }),
    );
    return this.suiteResult;
  }
}

export const App = { page: null };

export function boot() {
  const page = new Page();
  App.page = page;

  document.documentElement.dataset.lang = page.lang;
  document.documentElement.lang = "en";

  document.getElementById("lang-toggle")?.addEventListener("click", () => {
    page.setLanguage(page.lang === "en" ? "ar" : "en");
    const button = document.getElementById("lang-toggle");
    if (button) button.textContent = page.lang === "en" ? "العربية" : "English";
  });

  document.getElementById("shield-run")?.addEventListener("click", () => page.runShieldConsole());
  document.getElementById("shield-suite")?.addEventListener("click", () => page.runShieldSuite());
  document.getElementById("shield-sample")?.addEventListener("click", () => {
    const input = document.getElementById("shield-input");
    if (input) input.value = ATTACKS[0].text;
  });
  document.getElementById("shield-sample-safe")?.addEventListener("click", () => {
    const input = document.getElementById("shield-input");
    if (input) input.value = "أريد قصة قصيرة عن البحر أسمعها الليلة";
  });

  document.getElementById("lang-filter")?.addEventListener("change", (event) => {
    page.setFilter({ ...page.filter, lang: event.target.value || null });
  });
  document.getElementById("length-filter")?.addEventListener("change", (event) => {
    page.setFilter({ ...page.filter, maxMinutes: event.target.value ? Number(event.target.value) : null });
  });
  document.getElementById("status-filter")?.addEventListener("change", (event) => {
    page.setFilter({ ...page.filter, status: event.target.value || null });
  });

  page.render();

  const meta = document.getElementById("shield-meta");
  if (meta) {
    meta.textContent = RULESET.name + " " + RULESET.version + " · " + RULES.length + " rules · refuses at severity " + REFUSE_AT;
  }
  return page;
}

if (typeof document !== "undefined" && document.getElementById("story-grid")) {
  boot();
}
