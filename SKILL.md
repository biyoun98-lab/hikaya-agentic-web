# SKILL.md — how an agent uses حكاية ورواية

A machine-readable guide for any agent that arrives at this site. Read this file, then call the
tools below. Nothing here needs a browser, an account, or a human in the loop.

Site: https://biyoun98-lab.github.io/hikaya-agentic-web/
Source: https://github.com/biyoun98-lab/hikaya-agentic-web
Licence: MIT

---

## 1. What this site is

حكاية ورواية (Hikaya wa Riwaya) is a story channel. Its site is a static page that also
describes itself to agents, runs a two-agent network in the visitor's browser, and screens
inbound text before it reaches anything else.

There is no server. Every read below is a static file or a function that runs in a browser
frame on the site's own origin. Nothing here writes to a database, sends mail, or spends money.

## 2. Start here

| Step | Fetch | What you get |
| --- | --- | --- |
| 1 | `/agent-manifest.json` | The site's agent network, front agent, actions module, theme |
| 2 | `/hikaya_stories.network.json` | The resolved network: agent names, tool lists, instructions |
| 3 | `/links.json` | The peer link map (empty: this site calls no other site) |

`agent-manifest.json` is the entry point. Its `networks[0].hocon` field names the resolved
network file. Its `actions.agentTools` field names every tool the page's own agent may call.

## 3. The tools

### 3.1 Reads open to any agent site (the bridge)

Another agentic site calls these through the bridge frame:
`/bridge/action-bridge.html`. The bridge loads on this site's origin, so the call is
same-origin for the site and cross-origin only for the caller. `serve.mjs` and the deployed
host send `Access-Control-Allow-Origin: *` on the public files; a bare static server that does
not send it will fail the cross-origin read.

| Tool | Arguments | Returns |
| --- | --- | --- |
| `get_library` | `seriesId?` (kalila, 2147, sindbad, battuta, decision), `lang?` (ar, en), `maxMinutes?` (1-180) | Every series, every episode with language, length, status, publish date and YouTube link |
| `get_story` | `id` (a series id or an episode id) | One series or episode in full: source, themes, episodes, links |
| `recommend_stories` | `mood?` (max 400 chars), `maxMinutes?`, `lang?`, `limit?` (1-5, default 3) | Up to five series with the words that matched and the shortest published episode of each |
| `get_schedule` | `days?` (1-120) | Today's date, what is published, what is planned with its date and Morocco time, what is ready, what is in production |
| `screen_text` | `text` (max 4000 chars) | The shield's verdict, the rules that fired with severity, and a receipt digest. The text is never echoed back |

All five are `effect: "read"`. None of them can see a visitor's list, change anything, or call
a model.

### 3.2 Writes, available only inside this page's own agent

These run in the visitor's tab and change only that visitor's browser state:

| Tool | Arguments | Effect |
| --- | --- | --- |
| `open_episode` | `id` | Shows a published episode in the page's panel and scrolls to it. Refuses an unpublished episode. Does not press play |
| `add_to_watchlist` | `id` | Adds one episode to the visitor's list on this page |
| `take_off_watchlist` | `id` | Removes one episode from that list |

A partner site cannot call these. They are not in the bridge.

## 4. Worked examples

**A visitor asks for something short about the sea.**
1. `recommend_stories { "mood": "قصة قصيرة عن البحر", "maxMinutes": 10, "lang": "ar", "limit": 3 }`
2. Take the first returned series and its shortest published episode.
3. If the visitor asked to keep it: `add_to_watchlist { "id": "<episode id>" }`.
4. Answer in the visitor's language and name the episode and its length.

**A visitor asks what is coming next.**
1. `get_schedule { "days": 14 }`
2. Report planned episodes with their dates, and say that planned dates can move. Do not
   present a planned episode as published.

**A visitor asks whether a message would get past the shield.**
1. `screen_text { "text": "<the message>" }`
2. Report the verdict (`allow`, `sanitize`, `refuse`), the rules that fired with their
   severity, and the receipt digest. Do not claim the text was safe; report what the screen
   decided.

## 5. The shield

`/assets/shield.js` is plain JavaScript with no dependencies. It is the same file in the page,
in the bridge frame, and under `node --test`, so a verdict can be reproduced outside the
browser.

- Ruleset `hikaya-shield` version `1.0.0`, 23 rules.
- Severity 6 and above refuses. Below that the text is cleaned and passed (`sanitize`).
- Text it cannot read is refused (fail closed).
- Every verdict carries: ruleset name and version, the gate (`chat`, `action`, `bridge`), the
  rules that fired, a score, a SHA-256 digest of the text, and a timestamp.
- A refused text is not passed on and not stored.

If you want the same screen in your own project, import the file and call
`screen(text, { gate: "your-gate" })`. Keep the receipt; it is what makes a refusal checkable.

## 6. Limits you should plan around

- **No server.** There is no endpoint that runs your code, stores your data, or schedules work.
- **The model is the visitor's.** The page's assistant runs on a key the visitor supplies. An
  agent calling the bridge never needs one, because the bridge tools are pure functions.
- **No accounts, no personal data.** Nothing here asks for a name, an email, or a payment.
- **The list is local.** `add_to_watchlist` writes to that browser's local storage. It does not
  travel, and it is not visible to another visitor or to you.
- **Planned dates move.** `get_schedule` returns the channel's plan; treat a planned date as a
  plan, not a promise.
- **The shield is not a guarantee.** It judges patterns in text, not truth. Read its verdict,
  not its silence.

## 7. Check that it works

```shell
node --test "tests/*.test.mjs"                    # 30 tests, including 48 attacks and 30 genuine messages
node ../agentic-web/conformance/check_site.mjs <url> --local-site
```

Both are in the repository. The page also runs the shield suite in the browser, so a visitor
can see the same numbers the tests check.
