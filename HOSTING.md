# Hosting

The site is static: any host that serves files over HTTPS with CORS works. It must stay up and
free until judging ends (18 January 2027, 17:00 Pacific).

## What must be true of the host

- **HTTPS.** The conformance check fails an http site.
- **CORS on the public files.** Another agent site reads `agent-manifest.json`,
  `hikaya_stories.network.json`, `links.json` and the bridge from a different origin. GitHub Pages,
  Netlify and Cloudflare Pages all send `Access-Control-Allow-Origin: *` on static files.
- **No build step.** Upload the folder as it is.
- **Subpaths are fine.** Every link in the site is relative, and the page fills in the network URL
  from `location`.

## Option A — GitHub Pages on the owner's own account (recommended)

No new account: it uses `biyoun98-lab`, which Younes already has. The repository is also the
"public and open source" part of the submission, and the URL outlives the hackathon.

1. Create a **public** repository named `hikaya-agentic-web` on that account.
   The folder already carries a `.nojekyll` file and one commit, ready to push. `.nojekyll`
   matters: without it GitHub Pages runs Jekyll, which drops the `.well-known/` folder and
   with it two of the discovery files.

2. Push this folder to it (branch `main`). Either:
   - from a machine with git and a token: `git remote add origin https://github.com/biyoun98-lab/hikaya-agentic-web.git && git push -u origin main`, or
   - in the browser: **Add file → Upload files**, drag the whole folder, commit.
3. **Settings → Pages**: source *Deploy from a branch*, branch `main`, folder `/ (root)`. Save.
4. Wait for the first deploy, then open `https://biyoun98-lab.github.io/hikaya-agentic-web/`.
5. Check it the way the judges will:

   ```shell
   node conformance/check_site.mjs https://biyoun98-lab.github.io/hikaya-agentic-web/
   ```

   The page pass needs a model key: `CONFORMANCE_OTARI_API_KEY=... node conformance/check_site.mjs <url>`.
   Without one it still checks everything except the real model request.

Nothing in the folder needs a secret, and nothing in it is private. Do not add a `.env`.

## Option B — a new free account (needs the owner's go-ahead)

Cloudflare Pages or Netlify, both free, both fine with a static folder:

- **Netlify**: drag the folder onto app.netlify.com/drop after signing in. Deploys at
  `<name>.netlify.app`.
- **Cloudflare Pages**: *Create a project → Direct upload*, upload the folder. Deploys at
  `<name>.pages.dev`.

A new account is a decision for Younes, not for me: it carries a new login, a new password to keep,
and a new company holding his data.

## After it is live

1. Run the conformance check against the live URL and keep the output for the submission notes.
2. Open the site in a browser, enter a key in **AI model settings**, and try the four sample
   queries in the manifest.
3. Record the two-minute demo (see `DEMO.md`) against the live URL, not localhost.
4. Put the URL and the video link into the Devpost submission, and add two screenshots: the library
   and the shield with a refusal on screen.

## What not to do

- Do not edit `runtime/`, `hikaya_stories.network.json`, `agent-mcp.json`, `.well-known/*` or
  `bridge/action-bridge.html` by hand. Change `hikaya_stories.hocon` or `agent-manifest.json` and
  rebuild:

  ```shell
  node <agentic-web>/skills/agentify-website/scripts/build_network.mjs hikaya_stories.hocon --manifest agent-manifest.json
  ```
