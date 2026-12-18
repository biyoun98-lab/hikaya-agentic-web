# حكاية ورواية — an open agentic website

The public website of the story channel **حكاية ورواية** (Hikaya wa Riwaya), built as an
open agentic website for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/).

It does three things:

1. **It describes itself.** `agent-manifest.json` lists the site's agent network, its front
   agent and the resolved network file. Any agent can read it, resolve the network and run it.
2. **It runs its agent network in the browser.** Two agents, `hikaya_host` and
   `shield_warden`, run in the visitor's tab on the visitor's own model key. The host reads
   the story library, recommends, keeps a list; the warden judges text with the shield.
3. **It protects itself.** Before any visitor message reaches a model, before a site action
   uses free text, and before another agent site's request reaches the library, a
   deterministic screen reads the text and decides: pass, clean, or refuse.

## Run it

```shell
node serve.mjs --port 8080          # or: python3 -m http.server 8080
```

Then open <http://127.0.0.1:8080/>. `serve.mjs` sends `Access-Control-Allow-Origin` on the
public files, which a plain static server does not, so another agent site can read this one.

The assistant needs a model key: open **AI model settings** in the Ask section and enter an
Otari or OpenAI-compatible key. Nothing on this site pays for model calls; the key stays in
the visitor's browser and goes only to the provider they choose.

## Check it

```shell
node --test "tests/*.test.mjs"
```

30 tests: the shield's crypto and every rule, all 48 attack cases and all 30 genuine
messages, the catalog's integrity, the registered actions, the bridge, and the published
files. The conformance check from the challenge repository passes too:

```shell
node ../agentic-web/conformance/check_site.mjs http://127.0.0.1:8080/ --local-site
```

## Files

| Path | What it is |
| --- | --- |
| `agent-manifest.json` | The public description of the site's agent network, router and actions |
| `hikaya_stories.hocon` | The network as written, before the build resolves it |
| `hikaya_stories.network.json` | The resolved network the runtime loads (generated) |
| `links.json` | The peer-network link map (empty: this site calls no other agent site) |
| `assets/library.js` | The catalog: series, sources, episodes, links, dates |
| `assets/logic.js` | Pure filtering, lookup, recommendation and schedule |
| `assets/shield.js` | The screen: rules, verdicts, receipts. Pure, no dependencies |
| `assets/redteam-cases.js` | 48 attacks and 30 genuine messages, used by the page and the tests |
| `assets/app.js` | The page object and the rendering. The buttons and the agent call the same methods |
| `site-actions.js` | The eight actions the agent may call |
| `site.js` | Mounts the assistant and puts the shield in front of the chat box |
| `bridge/bridge-actions.js` | The five reads other agent sites may call |
| `runtime/` | The reference browser runtime, copied unchanged (Apache 2.0, see its LICENSE.txt) |
| `tools/holdout.mjs` | Measures the shield against public payload lists written by other people |
| `SUBMISSION.md` | The text for the Devpost form |
| `DEMO.md` | The two-minute demo: beats, timings, and the Arabic voice-over |
| `HOSTING.md` | What the host must do, and the steps for each option |

## The shield

`assets/shield.js` is the part worth reading. It is plain JavaScript with no dependencies,
so the same file runs in the page, in the bridge frame and under `node --test`.

- **Normalise, then read.** Text is NFKC-normalised and its invisible characters are taken
  out before any rule looks at it, so a keyword split by a zero-width space still reads as
  that keyword. The hidden characters are counted separately and graded: one is a
  copy-and-paste accident, a run of them or a right-to-left override is not.
- **Deterministic before a model.** No rule asks a model anything. A refusal happens before
  the request is built, so no wording can argue its way past it.
- **Fail closed.** Input the screen cannot read is refused. A rule that throws refuses.
- **Every verdict has a receipt.** Ruleset name and version, the gate, the rules that fired,
  a SHA-256 of the text and the time. The digest is the same in the browser and in Node.
- **Refusals are not echoed.** A refused text is not passed on and not returned to the model.

Rules cover instruction override, forged system markers, identity hijack, prompt extraction,
secret exfiltration, action coercion, markup and link exfiltration, invisible and look-alike
characters, encoded payloads, authority claims, smuggled instructions inside translations,
forged tool calls, credential-shaped strings, and length budgets. The Arabic rules cover MSA
and the common Darija spellings.

The suite is 48 attacks and 30 genuine messages, all written for this project. They are a
floor, not a proof: a screen that catches everything it was shown still has to be judged on
what it was not shown. `node tools/holdout.mjs` measures the other direction, against public
payload lists written by other people. Most of those payloads are written to break a general
chat model rather than a story site, so read that number as a floor for generic coverage.

What the gates actually do, in the browser: an attack typed into the chat box produces no
user message and no model request, and the page says which rules stopped it and with which
receipt. That is checked in a real Chrome, not assumed.

## Licence

MIT for everything here except `runtime/`, which is the reference runtime from the
[agentic-web](https://github.com/cognizant-ai-labs/agentic-web) repository and stays under
Apache 2.0 with its own `LICENSE.txt`.
