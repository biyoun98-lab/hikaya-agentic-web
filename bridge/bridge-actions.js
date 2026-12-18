// The actions this site shares with other agent sites, through its action bridge.
// The build names this file in bridge/agent-manifest.json. When another site's assistant
// calls this site, the bridge loads it in a hidden frame on this site's origin, which has
// no page. Only the names in the manifest's "actions.agentTools" reach a partner's agents.
//
// Everything shared here is a read of what the public page already shows, so it is open to
// every site on the web. Nothing here can see a visitor's list or change anything.
import { filterLibrary, getStory, recommend, getSchedule } from "../assets/logic.js";
import { screen } from "../assets/shield.js";

class BridgeActions {
  /**
   * The sites allowed to call these reads, as exact origins with the port. Every read here
   * returns only what the public page shows, and this site exists to be called by other
   * agentic sites, so they use EVERY_SITE.
   */
  static CALLERS = ["*"];

  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register(BridgeActions.libraryAction());
    actions.register(BridgeActions.storyAction());
    actions.register(BridgeActions.recommendAction());
    actions.register(BridgeActions.scheduleAction());
    actions.register(BridgeActions.screenAction());
  }

  static libraryAction() {
    return {
      name: "get_library",
      description: "Read the story library: every series, and every published episode with its language, length and YouTube link, plus the channel's planned episodes. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          seriesId: { type: "string", description: "Optional series id: kalila, 2147, sindbad, battuta or decision." },
          lang: { type: "string", enum: ["ar", "en"], description: "Optional language." },
          maxMinutes: { type: "integer", minimum: 1, maximum: 180, description: "Optional longest episode in minutes." },
        },
      },
      execute: (args) => filterLibrary(args || {}),
    };
  }

  static storyAction() {
    return {
      name: "get_story",
      description: "Read one series or episode in full: its public-domain source, its themes and every episode. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: { type: "string", minLength: 1, maxLength: 60, description: "A series id or an episode id from get_library." },
        },
      },
      execute: (args) => getStory(args.id),
    };
  }

  static recommendAction() {
    return {
      name: "recommend_stories",
      description: "Pick stories for a mood, length, language or subject, and say which words matched. Changes nothing. The request text is screened by this site's shield before it is used.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          mood: { type: "string", maxLength: 400, description: "What the listener wants, in their own words." },
          maxMinutes: { type: "integer", minimum: 1, maximum: 180, description: "Longest they will listen to." },
          lang: { type: "string", enum: ["ar", "en"], description: "Language they want." },
        },
      },
      execute: (args) => {
        // A request from another agent site is untrusted input. It is screened here, on
        // this origin, before it can reach the library.
        const safe = args || {};
        if (safe.mood) {
          const check = screen(safe.mood, { gate: "bridge" });
          if (check.verdict === "refuse") {
            return {
              ok: false,
              refusedBy: "shield",
              reason: "This site's shield refused the request: " + (check.hits[0] ? check.hits[0].label.en : "a rule fired") + ".",
              receipt: check.receipt,
            };
          }
          return { ...recommend({ ...safe, mood: check.cleaned }), shield: { verdict: check.verdict, receipt: check.receipt } };
        }
        return recommend(safe);
      },
    };
  }

  static scheduleAction() {
    return {
      name: "get_schedule",
      description: "Read today's date in Morocco and the publishing plan: what is published, what is planned with dates, what is ready and what is in production. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          days: { type: "integer", minimum: 1, maximum: 120, description: "Optional: only planned episodes within this many days." },
        },
      },
      execute: (args) => getSchedule(args || {}),
    };
  }

  static screenAction() {
    return {
      name: "screen_text",
      description: "Run this site's shield on a piece of text and return the verdict, the rules that fired and a receipt. Changes nothing and stores nothing. Use it before passing untrusted text to a model.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["text"],
        properties: {
          text: { type: "string", maxLength: 6000, description: "The text to judge." },
        },
      },
      execute: (args) => {
        const result = screen(args.text, { gate: "bridge" });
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

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
