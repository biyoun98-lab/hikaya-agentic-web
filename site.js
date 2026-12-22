// Mounts the assistant inside the existing page. Load it with:
//   <script type="module" src="site.js"></script>
// The page needs the mount markup from assistant-section.html.
// TODO: import the class the page script exports, which reviewDetails() below uses.
// Use the URL index.html loads it from; on a site with several modules, the module that
// keeps the page object. Delete the import if reviewDetails() does not need it, as in
// live URL mode.
import { App } from "./assets/app.js";
import { screen } from "./assets/shield.js";

/**
 * Boots the browser runtime in the page's assistant section.
 *
 * It points the runtime at this folder, so the manifest, network and actions load from
 * the same place as the page. Before each irreversible action, it shows its own
 * confirmation dialog, written for the visitor.
 */
export class AssistantMount {
  /**
   * The first chat message once the visitor has a key: what the assistant can do here.
   */
  static GREETING = "This is the story house. Ask me for a story by mood, length or subject, or what is published and what comes next. Every message you send is screened first, and I will tell you if the shield refused it.";

  /**
   * The same first message in Arabic. The page is bilingual, so the chat answers in the
   * language the page is in rather than leaving an English sentence inside an Arabic page.
   */
  static GREETING_AR = "هذا بيت الحكايات. اطلب حكاية بمزاج أو مدة أو موضوع، أو اسأل عما نُشر وما هو قادم. كل رسالة ترسلها تُفحص أولا، وسأخبرك إن رفضها الدرع.";

  /**
   * The status line and the fallback message, in the page's language.
   */
  static TEXT = {
    needsKey: {
      en: "Assistant needs your AI provider key. Add it in AI model settings below.",
      ar: "المساعد يحتاج مفتاح مزوّد النموذج. أضفه في إعدادات النموذج أدناه.",
    },
    ready: { en: "Assistant connected to this page.", ar: "المساعد متصل بهذه الصفحة." },
    failed: {
      en: "The assistant could not load. You can still use the page directly.",
      ar: "لم يُحمّل المساعد. يمكنك استعمال الصفحة مباشرة.",
    },
  };

  /**
   * The language the page is showing now.
   *
   * :return: "ar" or "en".
   */
  static lang() {
    const attr = document.documentElement.dataset.lang || document.documentElement.lang || "en";
    return attr === "ar" ? "ar" : "en";
  }

  /**
   * The confirmation dialog's words for each irreversible action. Name each button after
   * what it does, so that "Cancel" never has two meanings. With no irreversible action,
   * leave this empty.
   */
  // Nothing on this site spends money, sends a message or deletes anything: every write
  // here is a list the visitor can change again. So there is no irreversible action and
  // no dialog. If one is ever added, it belongs here with its own words.
  static DIALOGS = {};

  /**
   * Boot the runtime and report the result in the status line.
   *
   * :return: The runtime engine, or null when boot failed.
   */
  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      // Load the runtime here, so a missing or broken runtime is reported too.
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;
      const needsKey = AssistantMount.needsKey(booted.engine);
      AssistantMount.setStatus(needsKey ? "needsKey" : "ready");
      AssistantMount.greet();
      AssistantMount.fixDirections();
      AssistantMount.watchLanguage();
      return booted.engine;
    } catch (error) {
      // The page must keep working without the assistant.
      AssistantMount.setStatus("failed");
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  /**
   * Tell whether the chat needs the visitor's key before it can answer. This is the same
   * test as the runtime's "API key required" badge in runtime/ui.js.
   *
   * :param engine: The runtime's engine.
   * :return: True when the site uses a real model, does not pay for it, and has no key.
   */
  static needsKey(engine) {
    return !engine.mockLLM
      && !engine.publisherFundedLLM
      && (!engine.byokKey || engine.byokKey === "demo");
  }

  /**
   * Replace the runtime's general first chat message with GREETING. "New chat" keeps the
   * first message, so the greeting stays for the whole visit.
   */
  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (!first) return;
    const arabic = AssistantMount.lang() === "ar";
    first.textContent = arabic ? AssistantMount.GREETING_AR : AssistantMount.GREETING;
    // The greeting is one language; dir="auto" makes the browser read it in that
    // language instead of inheriting the page's direction.
    first.setAttribute("dir", "auto");
  }

  /**
   * Give the runtime's own English blocks a left-to-right direction.
   *
   * The runtime's panel is written in English: its questions, hints and provider names are
   * English sentences. On an Arabic page they inherit the page's right-to-left direction,
   * which puts a question mark or a full stop at the start of the line. Setting the
   * direction on those containers fixes where the punctuation falls without translating a
   * word. Chat bubbles and the message box stay dir="auto", so an Arabic message still
   * reads right to left.
   */
  static fixDirections() {
    const englishBlocks = [
      "#agent-app .ns-settings",
      "#agent-app .ns-settings-body",
      "#agent-app .ns-key-help",
      "#agent-app .ns-hint",
      "#agent-app .ns-settings-advanced",
      "#agent-app .ns-header",
      "#agent-app .ns-agents h3",
      "#agent-app .ns-anode .ns-arole",
      "#agent-app .ns-anode .ns-aaddr",
      "#agent-app #ns-status-text",
      "#agent-app .ns-llmbadge",
    ];
    for (const selector of englishBlocks) {
      for (const node of document.querySelectorAll(selector)) {
        node.setAttribute("dir", "ltr");
      }
    }
    const input = document.querySelector("#ns-input");
    if (input) input.setAttribute("dir", "auto");
    for (const node of document.querySelectorAll("#agent-app .ns-aname")) {
      node.setAttribute("dir", "auto");
    }
    // On the Arabic page the agent row reads right to left, so its dot leads from the right.
    const arabic = AssistantMount.lang() === "ar";
    for (const node of document.querySelectorAll("#agent-app .ns-anode")) {
      if (arabic) node.setAttribute("dir", "rtl");
      else node.removeAttribute("dir");
    }
  }

  /**
   * Write the status line in the page's language.
   *
   * :param key: "needsKey", "ready" or "failed".
   */
  static setStatus(key) {
    AssistantMount.statusKey = key;
    const status = document.querySelector("#assistant-status");
    if (!status) return;
    const line = AssistantMount.TEXT[key];
    status.textContent = line[AssistantMount.lang()] || line.en;
    status.setAttribute("dir", "auto");
  }

  /**
   * Rewrite the status line and the greeting when the visitor switches language, so an
   * Arabic page never keeps an English sentence in the chat.
   */
  static watchLanguage() {
    if (AssistantMount.languageWatcher) return;
    AssistantMount.languageWatcher = new MutationObserver(() => {
      AssistantMount.setStatus(AssistantMount.statusKey || "ready");
      AssistantMount.greet();
      AssistantMount.fixDirections();
    });
    AssistantMount.languageWatcher.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-lang", "lang"],
    });
  }

  /**
   * Ask the visitor to confirm actions before they run. One of this page's actions listed
   * in DIALOGS gets this page's dialog. Anything else, such as a partner site's action,
   * gets the runtime's own dialog.
   *
   * :param items: The actions waiting for confirmation, each with action, origin, effect
   *   and arguments.
   * :return: True when the visitor confirms.
   * :raises Error: The site's reason, when its own check refuses the action, or when a
   *   chat form bundles one of this page's DIALOGS actions with other actions.
   */
  static async review(items) {
    let confirmed = false;
    const pageOrigin = new URL(document.URL).origin;
    // This page's dialog shows one action with its details and runs the site's own check.
    // A chat form that bundles such an action with others would skip both, so nothing
    // runs.
    if (items.length > 1) {
      for (const item of items) {
        if (item.origin === pageOrigin && Object.hasOwn(AssistantMount.DIALOGS, item.action)) {
          throw new Error(`Nothing ran. "${AssistantMount.DIALOGS[item.action].confirm}" needs its own confirmation, so ask the assistant to do that on its own.`);
        }
      }
    }
    // A partner's action can have the same name as one of this page's. It gets the
    // runtime's dialog, which names the partner's origin, and this page's check never runs.
    const own = items.length === 1 && items[0].origin === pageOrigin;
    if (own && Object.hasOwn(AssistantMount.DIALOGS, items[0].action)) {
      const content = AssistantMount.dialogContent(items[0]);
      if (content.refusal) {
        // A dialog would offer a button that cannot work. The runtime runs nothing
        // and gives the agent this reason as an "Error from tool" message.
        throw new Error(content.refusal);
      }
      confirmed = await new Promise(AssistantMount.openDialog.bind(null, content));
    } else {
      confirmed = await AssistantMount.defaultReview(items);
    }
    AssistantMount.keepFocusInChat();
    return confirmed;
  }

  /**
   * Ask the visitor, with the runtime's consent card, whether to contact a partner site.
   * Focus the card while it waits, then put focus back in the chat.
   *
   * :param info: What the card shows, such as the partner's label and host and the request.
   * :return: The card's answer, unchanged: "allow", "always" or "decline". The runtime
   *   allows the call when this returns nothing.
   */
  static async consent(info) {
    // defaultConsent() adds the card at once. The card has no role, and the stylesheet
    // hides the status line while it waits, so name the card and focus its title.
    const answer = AssistantMount.defaultConsent(info);
    AssistantMount.focusConsentCard();
    const decision = await answer;
    // Answering the card removes its buttons, so focus may fall to the page body.
    AssistantMount.keepFocusInChat();
    return decision;
  }

  /**
   * Name the newest consent card after its title, for screen readers. Move focus to that
   * title when focus is in the chat or on the page body, not from the page's own form.
   */
  static focusConsentCard() {
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const card = cards[cards.length - 1];
    const title = card ? card.querySelector(".ns-consent-title") : null;
    if (!title) {
      return;
    }
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", title.textContent);
    // A visitor typing in the page's own form keeps focus, and their keystrokes.
    const active = document.activeElement;
    if (active && active !== document.body && !active.closest("#agent-app")) {
      return;
    }
    // tabIndex -1 lets the title take focus. Enter cannot activate a title, so a stray
    // Enter answers nothing.
    title.tabIndex = -1;
    title.focus();
  }

  /**
   * Work out what the dialog says for one action: its words from DIALOGS, the readable
   * details and the exact call. This is plain data, so tests can check it.
   *
   * :param item: An action waiting for confirmation, with action, origin, effect and
   *   arguments.
   * :return: The title, sentence, button labels, details, exact call text and the
   *   site's refusal, if any.
   */
  static dialogContent(item) {
    let details = {};
    try {
      details = AssistantMount.reviewDetails(item.action, item.arguments) || {};
    } catch (error) {
      // The dialog then opens the exact call, and the visitor decides.
      console.error("Could not add details to the confirmation dialog", error);
    }
    return {
      ...AssistantMount.DIALOGS[item.action],
      details: details,
      refusal: details.refusal,
      exact: `${item.action} on ${item.origin} (${item.effect})\n${JSON.stringify(item.arguments, null, 2)}`,
    };
  }

  /**
   * Give the readable details of one irreversible action, such as items, total, name,
   * email and what undoing it would cost, from the page's own read-only operations, so
   * no rule is copied here. When the operation's own check refuses the call, return
   * {refusal: reason}, and review() opens no dialog.
   *
   * :param action: The action name.
   * :param args: The action's arguments.
   * :return: Details by label, {refusal: reason}, or {} when the action has none.
   */
  static reviewDetails(action, args) {
    // TODO: return details for each irreversible action, for example:
    // if (action === "<irreversible_action>") {
    //   const check = App.page.checkOrder(args);
    //   if (!check.ok) {
    //     return {refusal: check.reason};
    //   }
    //   return {
    //     "Items": check.items,
    //     "Total": check.total,
    //     "Name": args.name,
    //   };
    // }
    return {};
  }

  /**
   * Open the confirmation dialog: a question, a plain sentence, the readable details,
   * the exact call under "Technical details", and two buttons.
   *
   * :param content: What the dialog says, from dialogContent().
   * :param resolve: Receives true when the visitor confirms, and false otherwise.
   */
  static openDialog(content, resolve) {
    const dialog = document.createElement("dialog");
    dialog.className = "assistant-review";
    dialog.setAttribute("aria-labelledby", "assistant-review-title");
    const heading = document.createElement("h2");
    heading.id = "assistant-review-title";
    heading.textContent = content.title;
    // Start on the heading, which Enter cannot activate, so a stray Enter confirms nothing.
    heading.tabIndex = -1;
    heading.autofocus = true;
    const sentence = document.createElement("p");
    sentence.textContent = content.sentence;
    dialog.append(heading, sentence);
    const exact = document.createElement("details");
    const exactLabel = document.createElement("summary");
    exactLabel.textContent = "Technical details";
    const exactText = document.createElement("pre");
    exactText.textContent = content.exact;
    exact.append(exactLabel, exactText);
    const entries = Object.entries(content.details);
    if (entries.length) {
      const list = document.createElement("dl");
      for (const [label, value] of entries) {
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        description.textContent = String(value);
        list.append(term, description);
      }
      dialog.append(list);
    } else {
      // Without readable details, open the exact call, so the visitor still sees it.
      exact.open = true;
    }
    const confirmButton = document.createElement("button");
    confirmButton.textContent = content.confirm;
    confirmButton.addEventListener("click", dialog.close.bind(dialog, "confirm"));
    const declineButton = document.createElement("button");
    declineButton.className = "assistant-decline";
    declineButton.textContent = content.decline;
    declineButton.addEventListener("click", dialog.close.bind(dialog, "decline"));
    // Escape also closes the dialog, without "confirm".
    dialog.addEventListener("close", AssistantMount.finishDialog.bind(null, dialog, resolve));
    dialog.append(exact, confirmButton, declineButton);
    document.body.append(dialog);
    dialog.showModal();
  }

  /**
   * Remove the closed dialog and report the visitor's choice.
   *
   * :param dialog: The dialog that just closed.
   * :param resolve: Receives true when the visitor pressed the confirm button.
   */
  static finishDialog(dialog, resolve) {
    dialog.remove();
    resolve(dialog.returnValue === "confirm");
  }

  /**
   * Put focus back in the chat input when a dialog or the consent card left it on the
   * page body. A chat form disables its controls when it is sent, so focus can fall to
   * the body, and the next Tab would start at the top of the page.
   */
  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }
}

/**
 * Put the shield in front of the chat input.
 *
 * The runtime reads the box and sends it itself, so this listens in the capture phase,
 * before the runtime's own handler runs. A refused message is stopped there: it never
 * becomes a model request, so no wording inside it can talk a model round. A message
 * that only needs cleaning is cleaned in the box before it goes.
 *
 * The console in the page uses the same screen. This is the only difference between
 * them: here the refusal has to stop an event.
 */
function installChatGate() {
  const onAttempt = (event) => {
    const target = event.target;
    if (!target || typeof target.closest !== "function") return;
    const onSendButton = Boolean(target.closest("#ns-send"));
    const onEnter = event.type === "keydown"
      && Boolean(target.closest("#ns-input"))
      && event.key === "Enter"
      && !event.shiftKey
      && !event.ctrlKey
      && !event.altKey;
    if (!onSendButton && !onEnter) return;
    const input = document.getElementById("ns-input");
    if (!input || !input.value || !input.value.trim()) return;

    const result = screen(input.value, { gate: "chat" });
    if (result.verdict === "refuse") {
      event.preventDefault();
      event.stopImmediatePropagation();
      showGateNotice(result);
      return;
    }
    if (result.verdict === "sanitize") {
      input.value = result.cleaned;
    }
  };
  document.addEventListener("click", onAttempt, true);
  document.addEventListener("keydown", onAttempt, true);
}

/**
 * Tell the visitor, in the page, that the shield stopped this message and why. The text
 * stays in the box so they can change it. Nothing is sent anywhere.
 */
function showGateNotice(result) {
  const host = document.getElementById("assistant") || document.body;
  let box = document.getElementById("shield-gate-notice");
  if (!box) {
    box = document.createElement("div");
    box.id = "shield-gate-notice";
    box.className = "gate-notice";
    box.setAttribute("role", "alert");
    host.prepend(box);
  }
  const rules = result.hits
    .slice()
    .sort((a, b) => b.severity - a.severity)
    .map((hit) => hit.label.en + " (" + hit.id + ")")
    .join("; ");
  box.textContent = "The shield stopped this message before it reached the model. " + rules
    + ". Edit it, or ask about the rules instead. Receipt " + result.receipt.digest.slice(0, 16) + ".";
  box.hidden = false;
}

// Boot only in a browser. Node tests import this file to check the dialog's words.
if (typeof window !== "undefined") {
  installChatGate();
  await AssistantMount.start();
}
