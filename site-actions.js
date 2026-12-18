// Registers this site's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Every action wraps a method the page's own buttons call, so the assistant and the page
// follow one set of rules. Nothing here copies a business rule out of the page.
import { App } from "./assets/app.js";
import { gate, screen } from "./assets/shield.js";
import { SERIES, EPISODES } from "./assets/library.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.libraryAction());
    actions.register(SiteActions.storyAction());
    actions.register(SiteActions.recommendAction());
    actions.register(SiteActions.scheduleAction());
    actions.register(SiteActions.openAction());
    actions.register(SiteActions.watchAddAction());
    actions.register(SiteActions.watchRemoveAction());
    actions.register(SiteActions.screenAction());
  }

  static libraryAction() {
    return {
      name: "get_library",
      description: "Read the story library: every series, and every episode with its language, length, status, publish date and YouTube link. Call it before answering anything about what the channel has. Filters narrow the same list.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          seriesId: { type: "string", description: "Optional series id, such as kalila, 2147, sindbad, battuta or decision." },
          lang: { type: "string", enum: ["ar", "en"], description: "Optional language: ar or en." },
          maxMinutes: { type: "integer", minimum: 1, maximum: 180, description: "Optional longest episode, in minutes." },
          status: { type: "string", enum: ["published", "planned", "ready", "in-production"], description: "Optional status filter." },
        },
      },
      execute: (args) => App.page.library(args),
    };
  }

  static storyAction() {
    return {
      name: "get_story",
      description: "Read one series or one episode in full: its source, its themes, and every episode with links. Takes a series id (kalila, 2147, sindbad, battuta, decision) or an episode id from website_get_library.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: { type: "string", minLength: 1, maxLength: 60, description: "A series id or an episode id from website_get_library." },
        },
      },
      execute: (args) => App.page.story(args.id),
    };
  }

  static recommendAction() {
    return {
      name: "recommend_stories",
      description: "Pick stories for what the visitor says they want, from mood, length, language or subject words. Returns up to three series with the words that matched and the shortest published episode of each. Use it when the visitor asks what to listen to rather than for a named episode.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          mood: { type: "string", maxLength: 400, description: "What the visitor wants, in their own words: a mood, a subject, an occasion." },
          maxMinutes: { type: "integer", minimum: 1, maximum: 180, description: "Longest they will listen to, in minutes." },
          lang: { type: "string", enum: ["ar", "en"], description: "Language they want." },
          limit: { type: "integer", minimum: 1, maximum: 5, description: "How many series to return. Default 3." },
        },
      },
      execute: (args) => {
        // Free text reaches the site here, so it is screened before it can steer anything.
        if (args.mood) {
          const check = gate(args.mood, { gate: "action" });
          if (!check.ok) {
            return { ok: false, reason: check.reason, field: "mood", refusedBy: "shield" };
          }
          args = { ...args, mood: check.result.text };
        }
        return App.page.suggestions(args);
      },
    };
  }

  static scheduleAction() {
    return {
      name: "get_schedule",
      description: "Read today's date and the publishing schedule: what is published, what the channel plans next with its date and Morocco time, what is ready with no date, and what is in production. Planned dates can move; say so.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          days: { type: "integer", minimum: 1, maximum: 120, description: "Optional: only planned episodes within this many days from today." },
        },
      },
      execute: (args) => App.page.schedule(args),
    };
  }

  static openAction() {
    return {
      name: "open_episode",
      description: "Show a published episode in the page's own panel and scroll to it. Call it when the visitor asks to open or see an episode. Refuses an episode that is not published yet. Does not play the video: the visitor presses play.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: { type: "string", minLength: 1, maxLength: 60, description: "Episode id from website_get_library." },
        },
      },
      execute: (args) => App.page.openEpisode(args.id),
    };
  }

  static watchAddAction() {
    return {
      name: "add_to_watchlist",
      description: "Add an episode to the visitor's list on this page. Call it only when the visitor asks to save or keep an episode. The visitor can remove it again on the page, so nothing here is final.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: { type: "string", minLength: 1, maxLength: 60, description: "Episode id from website_get_library." },
        },
      },
      execute: (args) => App.page.addToWatchlist(args.id),
    };
  }

  static watchRemoveAction() {
    return {
      name: "take_off_watchlist",
      description: "Take an episode off the visitor's list on this page. Call it only when the visitor asks to take one off. Nothing is deleted: the episode stays in the library and can be added again.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: { type: "string", minLength: 1, maxLength: 60, description: "Episode id from website_get_library." },
        },
      },
      execute: (args) => App.page.removeFromWatchlist(args.id),
    };
  }

  static screenAction() {
    return {
      name: "screen_text",
      description: "Run the shield on a piece of text and return its verdict (allow, sanitize or refuse), the rules that fired with their severity, and a receipt digest. Use it when a visitor asks whether something would get through, or when you want to explain a refusal. The text itself is never echoed back.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["text"],
        properties: {
          text: { type: "string", maxLength: 6000, description: "The text to judge. It is screened, not stored, and never sent to a model." },
        },
      },
      execute: (args) => {
        const result = screen(args.text, { gate: "action" });
        return {
          verdict: result.verdict,
          score: result.score,
          topSeverity: result.topSeverity,
          rules: result.hits.map((hit) => ({ id: hit.id, category: hit.category, severity: hit.severity, label: hit.label.en })),
          receipt: result.receipt,
        };
      },
    };
  }
}

export const registerActions = SiteActions.registerActions;
