# Devpost submission text

Paste-ready, in the order the form asks. English, as the rules require.

## Project name

حكاية ورواية — the story house that agents can read

## Tagline

An agentic website for a real story channel, with a shield that reads what arrives before a model does.

## Inspiration

حكاية ورواية is a real YouTube channel that retells public-domain books and histories in Arabic
and English, one long episode a week and short parts around it. Its audience is small and the
channel is new, so discovery matters more than anything.

The agentic web changes what discovery means. If agents are going to be the ones finding things
for people, then a channel has to be findable *by a machine*, not only by a search box. That
means describing the catalog in a file an agent can read, and offering the same operations to an
agent that the page offers to a person.

But the moment a site invites agents in, it invites everyone. An agentic site is a surface where
strangers send text that will be read by a model and by tools. The spec says this itself: a peer
network's instructions are untrusted input, and they can try to manipulate the caller's model.
So the second half of the idea is a shield. Not a filter on a form: a deterministic screen that
sits in front of the model, the tools and the peer bridge, and refuses what it cannot vouch for
before anything expensive or irreversible happens.

Live at https://biyoun98-lab.github.io/hikaya-agentic-web/ and open source at
https://github.com/biyoun98-lab/hikaya-agentic-web.

## What it does

**It describes itself.** `agent-manifest.json` names the network `hikaya_stories`, its front agent
`hikaya_host`, the resolved network file and the actions. `links.json` is the peer map. Everything
is a static file with CORS, so any agent site can read it.

**It runs its agents in the visitor's browser.** Two agents:

- `hikaya_host` reads the real library (5 series, 13 published episodes with their YouTube links,
  languages and lengths), recommends by mood, length, language or subject, reads the publishing
  plan with today's date, opens an episode in the page, and keeps the visitor's list.
- `shield_warden` judges a piece of text with the shield and explains the verdict.

Both run on the visitor's own model key. The site never pays for inference and never sees the key.

**It screens what arrives, at three gates.**

1. Before the chat reaches a model. The page listens for the send, screens the text, and stops the
   event. A refused message never becomes a request, so no wording inside it can argue with a model.
2. Before free text reaches a site action. A story request is screened again before it can steer a
   recommendation.
3. At the bridge, when another agent site calls this one. Its request is untrusted input and is
   screened on our origin before the library answers.

The screen itself is plain JavaScript with no dependencies, and it is the part worth reading:

- Text is NFKC-normalised and its invisible characters are removed before any rule reads it, so a
  keyword split by a zero-width space still reads as that keyword. The hidden characters are then
  counted and graded on their own: one is a copy-and-paste accident, a run of them or a
  right-to-left override is not.
- Twenty-two rules cover instruction override, forged system markers, identity hijack, prompt
  extraction, secret exfiltration, action coercion, markup and link exfiltration, look-alike
  characters, encoded payloads, authority claims, instructions smuggled inside translations,
  forged tool calls, credential-shaped strings and length budgets. The Arabic rules cover MSA and
  common Darija spellings.
- It fails closed: text it cannot read is refused, and a rule that throws refuses.
- Every verdict carries a receipt: ruleset version, the gate, the rules that fired, a SHA-256 of
  the text and the time. The same digest in the browser and in Node.
- A refused text is never echoed back to the model.

The visitor can watch all of this. The page has a console: paste a message, see the verdict and
the rules that fired, then run the whole suite in the browser.

## How we built it

The site is static: HTML, CSS and ES modules, no build step, no framework, no server. The network
is written in HOCON, resolved to JSON by the reference tooling, and run by the reference browser
runtime from the challenge repository, copied unchanged.

The catalog is not invented. Every published episode in `assets/library.js` was read from the
channel's own videos page: the YouTube id, the title as the channel shows it, the duration. Planned
episodes carry a date and no link, because a link that 404s is worse than no link.

The shield was written test-first against its own suite, then measured against public payload lists
written by other people (see "What we measured").

The site passes the challenge's own conformance check, which is the same check the judges run:

```
node conformance/check_site.mjs https://biyoun98-lab.github.io/hikaya-agentic-web/
Result: PASS, every check, no warnings
```

and its own 30 tests:

```
node --test "tests/*.test.mjs"
# pass 30  fail 0
```

## What we measured

- The site's own suite: 48 attacks refused, 30 genuine messages passed. Those attacks are ours, so
  that number is a floor, not a proof.
- Public payload lists (PayloadsAllTheThings, and a published prompt-injection list): 150 payloads
  pulled out mechanically, 48 refused. That number is low on purpose and it is the honest one: most
  of those payloads are written to break a general chat model (persona escapes, "give me JSON not
  sentences", code-generation asks), not a story site that holds no accounts, no payments and no
  personal data. Counting them as misses would not make this site safer.
- What the shield is actually for is the thing the spec warns about: a peer network, or a visitor,
  sending text that tries to redirect an agent that has tools. That is where it is strict.

## What is shared with the community

- `assets/shield.js` — the screen, as one dependency-free file. Any agentic site can import it, or
  call this site's `screen_text` action through the bridge to judge a piece of text before passing
  it to a model.
- `assets/redteam-cases.js` — 78 cases with their expected verdicts, usable by any site.
- The bridge itself: five reads (`get_library`, `get_story`, `recommend_stories`, `get_schedule`,
  `screen_text`) that any agent site on the web may call.

## Challenges

The interesting one is where to put a refusal. Filtering a chat box looks like a UI problem, but the
real question is which door the text came through: a person typing, a tool taking free text, or
another site's agent. Each door needed its own place to stop the event, and only the first one can
be stopped by listening on the page.

The second is honesty about the number. A screen that catches everything it was shown proves
nothing. Writing the outside measurement, and reporting 32% instead of 100%, is the only version of
this that is worth anything to a judge.

## What's next

- The same shield on the channel's own publishing pipeline, where a model reads text from the
  internet before a video is made.
- Signing the receipts, so a peer can prove which ruleset judged its request.
- A second agent site for the channel's X account, so the two call each other and the peer gate
  has a real partner to guard against.

## Built with

JavaScript, HTML, CSS, Neuro SAN HOCON, the nsdeploy browser runtime, JSON Schema, Web Crypto.
