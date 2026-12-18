// Pure catalog logic: filtering, lookup, recommendation and the schedule.
//
// No DOM here, so the same functions serve the page, the site actions and the bridge
// frame that other agent sites call. Everything returns plain JSON.

import { SERIES, EPISODES, CHANNEL, STATUS_LABEL, watchUrl, thumbnailUrl } from "./library.js";

export const LANG_LABEL = { ar: "Arabic", en: "English" };

export function todayISO(now = new Date()) {
  const d = now instanceof Date ? now : new Date(now);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Casablanca",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);
  const get = (type) => parts.find((p) => p.type === type)?.value || "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function weekdayOf(iso) {
  const d = new Date(iso + "T12:00:00Z");
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(d);
}

export function minutes(durationSec) {
  return Math.max(1, Math.round(durationSec / 60));
}

export function durationLabel(durationSec) {
  const h = Math.floor(durationSec / 3600);
  const m = Math.floor((durationSec % 3600) / 60);
  const s = durationSec % 60;
  if (h > 0) return h + "h " + String(m).padStart(2, "0") + "m";
  return m + "m " + String(s).padStart(2, "0") + "s";
}

export function seriesById(id) {
  return SERIES.find((s) => s.id === id) || null;
}

export function episodeById(id) {
  return EPISODES.find((e) => e.id === id) || null;
}

export function seriesIds() {
  return SERIES.map((s) => s.id);
}

export function episodeIds() {
  return EPISODES.map((e) => e.id);
}

function seriesCard(series) {
  const eps = EPISODES.filter((e) => e.seriesId === series.id);
  const published = eps.filter((e) => e.status === "published");
  const langs = [...new Set(published.map((e) => e.lang))].sort();
  return {
    id: series.id,
    title: series.title,
    kind: series.kind,
    blurb: series.blurb,
    source: series.source,
    themes: series.themes,
    publishedCount: published.length,
    plannedCount: eps.filter((e) => e.status !== "published").length,
    languages: langs,
    totalMinutes: published.reduce((sum, e) => sum + minutes(e.durationSec || 0), 0),
  };
}

function episodeCard(episode) {
  const series = seriesById(episode.seriesId);
  return {
    id: episode.id,
    seriesId: episode.seriesId,
    seriesTitle: series ? series.title : { ar: episode.seriesId, en: episode.seriesId },
    part: episode.part,
    lang: episode.lang,
    status: episode.status,
    statusLabel: STATUS_LABEL[episode.status] || STATUS_LABEL.planned,
    title: episode.title,
    hook: episode.hook || null,
    published: episode.published || null,
    plannedFor: episode.plannedFor || null,
    plannedTime: episode.plannedTime || null,
    minutes: episode.durationSec ? minutes(episode.durationSec) : null,
    duration: episode.durationSec ? durationLabel(episode.durationSec) : null,
    watchUrl: episode.youtubeId ? watchUrl(episode.youtubeId) : null,
    thumbnail: episode.youtubeId ? thumbnailUrl(episode.youtubeId) : null,
  };
}

/**
 * The library, filtered. Only what the public channel page shows, plus the channel's own
 * plan for what comes next.
 */
const STATUS_RANK = { published: 0, planned: 1, ready: 2, "in-production": 3 };

export function filterLibrary({ seriesId, lang, maxMinutes, status } = {}) {
  const episodes = EPISODES
    .filter((e) => (seriesId ? e.seriesId === seriesId : true))
    .filter((e) => (lang ? e.lang === lang : true))
    .filter((e) => (status ? e.status === status : true))
    .filter((e) => (maxMinutes ? e.status === "published" && minutes(e.durationSec || 0) <= maxMinutes : true))
    .map(episodeCard)
    .sort((a, b) => {
      // Published first, newest first. Then what is scheduled, soonest first. Then what is
      // ready with no date, then what is still in production.
      const rank = (STATUS_RANK[a.status] ?? 9) - (STATUS_RANK[b.status] ?? 9);
      if (rank !== 0) return rank;
      if (a.status === "published") return a.published < b.published ? 1 : a.published > b.published ? -1 : 0;
      const aDate = a.plannedFor || "9999";
      const bDate = b.plannedFor || "9999";
      return aDate < bDate ? -1 : aDate > bDate ? 1 : 0;
    });
  return {
    ok: true,
    today: todayISO(),
    channel: CHANNEL,
    series: SERIES.map(seriesCard),
    episodes,
    counts: {
      published: EPISODES.filter((e) => e.status === "published").length,
      planned: EPISODES.filter((e) => e.status === "planned").length,
      series: SERIES.length,
      languages: [...new Set(EPISODES.filter((e) => e.status === "published").map((e) => e.lang))].sort(),
    },
  };
}

/**
 * One series, with its episodes.
 */
export function getStory(id) {
  const series = seriesById(id);
  if (series) {
    return {
      ok: true,
      series: seriesCard(series),
      episodes: EPISODES.filter((e) => e.seriesId === id).map(episodeCard),
    };
  }
  const episode = episodeById(id);
  if (episode) {
    return { ok: true, series: seriesCard(seriesById(episode.seriesId)), episode: episodeCard(episode) };
  }
  return {
    ok: false,
    reason: "No series or episode has the id " + id + ".",
    knownSeries: SERIES.map((s) => s.id),
  };
}

const STOP = new Set(["the", "a", "an", "and", "or", "of", "for", "to", "in", "on", "is", "it", "i", "my", "me", "with", "about", "something", "some", "want", "would", "like", "give", "show", "find", "story", "stories", "episode", "listen", "hear", "please", "can", "you", "what", "which", "that", "this", "قصة", "قصص", "حلقة", "أريد", "اريد", "شيء", "شيئا", "عن", "في", "من", "على", "مع", "هل", "عندكم", "لي", "ليلة", "الليلة"]);

function words(text) {
  return (String(text || "").toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []).filter((w) => !STOP.has(w));
}

/**
 * Pick stories for what the visitor says they want. Deterministic: the same words always
 * give the same picks, and every pick names the words that matched it, so the agent can
 * say why instead of inventing a reason.
 */
export function recommend({ mood, maxMinutes, lang, limit } = {}) {
  const asked = words(mood);
  if (!asked.length && !maxMinutes && !lang) {
    return {
      ok: false,
      reason: "Say what you feel like: a mood, a length in minutes, a language, or a subject such as the sea or betrayal.",
    };
  }
  const scored = SERIES.map((series) => {
    const haystack = [
      ...(series.themes || []),
      ...(series.mood || []),
      series.title.en.toLowerCase(),
      series.title.ar,
      series.kind.en.toLowerCase(),
      series.blurb.en.toLowerCase(),
      ...EPISODES.filter((e) => e.seriesId === series.id).flatMap((e) => [e.title, (e.hook && e.hook.en) || ""]),
    ].join(" ").toLowerCase();
    const matched = asked.filter((w) => haystack.includes(w));
    return { series, matched, score: matched.length * 2 + (series.themes || []).filter((t) => asked.includes(t)).length };
  })
    .filter((row) => (asked.length ? row.matched.length > 0 : true))
    .sort((a, b) => b.score - a.score || a.series.id.localeCompare(b.series.id));

  const picks = [];
  for (const row of scored) {
    const episodes = EPISODES
      .filter((e) => e.seriesId === row.series.id && e.status === "published")
      .filter((e) => (lang ? e.lang === lang : true))
      .filter((e) => (maxMinutes ? minutes(e.durationSec || 0) <= maxMinutes : true))
      .map(episodeCard);
    if (!episodes.length) continue;
    const shortest = episodes.slice().sort((a, b) => (a.minutes || 0) - (b.minutes || 0))[0];
    picks.push({
      seriesId: row.series.id,
      title: row.series.title,
      kind: row.series.kind,
      why: row.matched.length
        ? { en: "Matches: " + [...new Set(row.matched)].join(", "), ar: "يطابق: " + [...new Set(row.matched)].join("، ") }
        : { en: "Fits the length and language you asked for.", ar: "يناسب المدة واللغة التي طلبت." },
      suggestedEpisode: shortest,
      episodes: episodes.slice(0, 4),
    });
    if (picks.length >= (limit || 3)) break;
  }
  if (!picks.length) {
    return {
      ok: false,
      reason: "Nothing in the library fits that yet. Try a shorter length, the other language, or a subject such as the sea, betrayal, history or travel.",
    };
  }
  return { ok: true, today: todayISO(), asked, picks };
}

/**
 * What is published, and what the channel plans next.
 */
export function getSchedule({ days } = {}) {
  const today = todayISO();
  const published = EPISODES.filter((e) => e.status === "published")
    .map(episodeCard)
    .sort((a, b) => (a.published < b.published ? 1 : -1));
  let planned = EPISODES.filter((e) => e.plannedFor)
    .map((e) => ({ ...episodeCard(e), day: weekdayOf(e.plannedFor) }))
    .sort((a, b) => (a.plannedFor < b.plannedFor ? -1 : 1));
  if (days) {
    const until = new Date(new Date(today + "T12:00:00Z").getTime() + days * 86400000).toISOString().slice(0, 10);
    planned = planned.filter((e) => e.plannedFor >= today && e.plannedFor <= until);
  }
  return {
    ok: true,
    today,
    todayLabel: weekdayOf(today),
    timezone: "Africa/Casablanca",
    note: "Planned dates are the channel's own plan and can move. Only published episodes have links.",
    published,
    planned,
    readyNoDate: EPISODES.filter((e) => e.status === "ready").map(episodeCard),
    inProduction: EPISODES.filter((e) => e.status === "in-production").map(episodeCard),
  };
}

export { CHANNEL, SERIES, EPISODES, STATUS_LABEL };
