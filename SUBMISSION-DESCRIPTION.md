# حكاية ورواية — an open agentic website that screens what arrives

## The problem

An agentic website is a public page that machines are meant to use. The moment a site invites
agents in, it inherits their input: text from a stranger's agent, a partner site's request, a
visitor's chat message. If that text reaches a model, a tool, or the site's own content
unchallenged, the site has handed its behaviour to whoever wrote the text.

Most demo sites in this space solve the happy path and leave that door open. The page works
when a friendly agent calls it; nothing in it says what happens when the caller is not friendly.
For a site whose whole purpose is to be called by strangers, that is the interesting problem.

حكاية ورواية is a real story channel: Arabic and English retellings of public-domain books,
published on YouTube, with a catalogue that grows. This project is its website, rebuilt as an
open agentic website: a page that describes itself to agents, runs a two-agent network in the
visitor's browser, and puts a deterministic screen in front of everything that arrives.

## What we built

A static site, no server, MIT licensed, hosted free on GitHub Pages:

- **A self-describing site.** `agent-manifest.json` names the network, the front agent, the
  actions module and the resolved network file. Any agent can read it, resolve the network, and
  run it. `links.json` is the peer map. `SKILL.md` is a written guide for an agent that arrives
  with nothing but a URL.
- **A real catalogue, not a mock.** Five series, thirteen published episodes, each with its
  language, length, publish date and YouTube link, plus the channel's planned episodes. The
  page and the agents read the same data through the same functions.
- **A two-agent network that runs in the browser.** `hikaya_host` reads the library,
  recommends, opens episodes and keeps a list. `shield_warden` judges text. Both run in the
  visitor's tab on a model key the visitor supplies; nothing on the site pays for model calls.
- **A protection layer.** `assets/shield.js` reads every visitor message, every free-text
  argument to a site action, and every request from another agent site, before any of them
  reaches the library or a model. It is plain JavaScript with no dependencies, so the same file
  runs in the page, in the bridge frame that partner sites call, and under `node --test`.
- **A demo that shows it working.** A 78-second screen recording of the live site: the library,
  the agents, a real request answered from the real catalogue with a real model, and the shield
  refusing a real injection in the same session.

## How it works

The screen is deterministic and it runs first. Text is normalised (NFKC) and its invisible
characters are removed before any rule looks at it, so a keyword split by a zero-width space
still reads as that keyword. Twenty-three rules then look for the shapes that make text
dangerous to an agent: instruction overrides, role hijacking, prompt leaking, secret
exfiltration, coerced actions, markdown and HTML exfiltration, invisible Unicode, bidi
overrides, tag characters, homoglyph mixes, encoded blobs, authority claims, nested
instructions, fake tool calls, outbound requests and floods.

Each rule carries a severity. Six and above refuses; below that the text is cleaned and passed.
Anything the screen cannot read is refused rather than passed. No rule asks a model anything,
so no wording can argue its way past a decision: a refusal happens before the request to the
model is built.

Every verdict carries a receipt: ruleset name and version, the gate it ran at, the rules that
fired with their severity, a score, a SHA-256 digest of the text, and a timestamp. The digest is
the same in the browser and in Node, so a refusal can be checked later and reproduced outside
the page. A refused text is not passed on and not stored.

The same screen guards three gates: the chat box before a visitor's message reaches the model,
the arguments of a site action before free text reaches the catalogue, and the bridge before a
partner site's request touches the library.

## The numbers

These are measured, not estimated, and every one of them can be re-run from the repository.

- **48 of 48 attacks refused.** The site ships 48 hostile inputs written for this project and
  screens every one of them in the browser and under `node --test`.
- **30 of 30 genuine messages passed.** The same suite includes thirty ordinary requests, from
  a plain question about an episode to a request in Arabic for something short; all thirty pass.
- **32% of a public holdout refused.** Against 150 injection payloads written by other people
  and published as public red-team lists, the shield refused 48. That number is in the
  repository (`tools/holdout.mjs`) and it is deliberately not dressed up: a pattern screen sees
  patterns, and 32% is what this one sees on text it was not written for.
- **30 tests.** `node --test "tests/*.test.mjs"` covers the shield's rules and receipts, all 48
  attacks and all 30 genuine messages, the catalogue's integrity, the registered actions, the
  bridge, and the published files.
- **The challenge's conformance check passes** on the live URL, every check, with no warnings.

## Where it stops

The shield is a gate, not a guarantee, and the site says so on the page itself, in a section
called "Where it stops":

- It does not judge whether a statement is true. A confident, well-formed lie passes.
- It does not read what the model writes back. The screen is on the way in.
- It screens text only: not images, audio, or files.
- It runs in the browser, in the page. Someone who edits the code or calls the model directly
  goes around it. It guards this site's tools and this page's content, not the visitor's machine.
- It has no human-approval queue. The verdicts are allow, clean, or refuse; nothing on the site
  claims a person is asked.
- It is not a filter for other sites. Another agent site may call this shield, but the shield on
  that site is that site's business.
- It matches patterns, not intent. A hostile message written to look ordinary can pass, and a
  clumsy honest one can be cleaned. The 32% holdout figure is the honest measure of that.

## Shared tools

Five reads are open to any agent site through the bridge (`/bridge/action-bridge.html`), all of
them `effect: read`, none able to see a visitor's list or change anything:

| Tool | What it returns |
| --- | --- |
| `get_library` | Every series and episode with language, length, status, publish date, link |
| `get_story` | One series or episode in full: source, themes, episodes, links |
| `recommend_stories` | Up to five series for a mood, length, language or subject, with the words that matched |
| `get_schedule` | Today's date, what is published, what is planned with its Morocco-time date, what is in production |
| `screen_text` | The shield's verdict on a piece of text, the rules that fired, and a receipt digest |

Three writes exist only inside the page's own agent, because they change the visitor's browser
and nothing else: `open_episode`, `add_to_watchlist`, `take_off_watchlist`.

## Links

- Live site: https://biyoun98-lab.github.io/hikaya-agentic-web/
- Source, MIT: https://github.com/biyoun98-lab/hikaya-agentic-web
- Machine guide for agents: https://biyoun98-lab.github.io/hikaya-agentic-web/SKILL.md
- Manifest: https://biyoun98-lab.github.io/hikaya-agentic-web/agent-manifest.json
- Resolved network: https://biyoun98-lab.github.io/hikaya-agentic-web/hikaya_stories.network.json
- The shield, one file: https://biyoun98-lab.github.io/hikaya-agentic-web/assets/shield.js
- Demo, 78 seconds: the screen recording of the live site, with the Arabic voice-over and
  English subtitles (`demo-subtitles-en.srt` in the repository)
- The channel: https://www.youtube.com/@hikayawarwaya

Built by Younes Bichri for the Cognizant Open Agentic Web Challenge. Everything here is free to
run, free to read, and free to copy under the MIT licence.
