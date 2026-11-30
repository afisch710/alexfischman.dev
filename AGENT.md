# Agent Instructions

Any and all background agents acting on behalf of me (afisch710) must adhere to the following developer workflow, with the associated shell commands.

## GitHub CLI Commands

The below commands are available to you as an agent for fetching GitHub issue information.

### Reading Issues by Number
- `gh issue view <issue_number>` - View detailed information about a specific issue
- `gh issue view <issue_number> --comments` - View issue with all comments
- `gh issue view <issue_number> --json` - View issue data in JSON format
- `gh issue list` - List all issues in the repository
- `gh issue list --state open` - List only open issues
- `gh issue list --state closed` - List only closed issues
- `gh issue list --assignee @me` - List issues assigned to you

### Examples
```bash
# View issue #123
gh issue view 123

# View issue #123 with comments
gh issue view 123 --comments

# View issue #123 as JSON for parsing
gh issue view 123 --json title,body,state,labels,assignees
```

### GitHub CLI Best Practices for Agents in Cursor

**Important**: Some `gh` commands may have formatting/pager issues in cursor terminal environments. Use these reliable alternatives:

#### ✅ Recommended Approaches:

1. **Finding Issues**: Use `gh issue list | grep <number>` instead of `gh issue view <number>`
   ```bash
   # Instead of: gh issue view 123
   # Use: 
   gh issue list | grep 123
   ```

2. **Bypass Pager Issues**: Add `| cat` to commands that hang or show formatting errors
   ```bash
   # If gh issue view 123 fails, try:
   gh issue view 123 | cat
   
   # If gh pr view 123 --json fails, try:
   gh pr view 123 --json | cat
   ```

3. **Use JSON Output**: For structured data, prefer JSON format
   ```bash
   gh issue view 123 --json title,body,state,labels | cat
   ```

4. **Issue List Commands**: These work reliably without modification
   ```bash
   gh issue list
   gh issue list --state open
   gh issue list | head -20
   ```

#### ❌ Commands That May Fail:
- `gh issue view <number>` (without `| cat`)
- `gh pr view <number> --json` (without `| cat`)

These commands may show "head: |: No such file or directory" errors due to pager conflicts.

## Repo Shell Commands

The below commands are available to you as an agent for creating git branches and creating GitHub pull requests.

### Create Issue Topic Branch

- `gci <issue_number>` - Creates a topic branch with repo naming standards for the specified issue. Note this command is defined at `.github/scripts/shell/functions/gci.sh`and you may use setup.sh (`.github/scripts/shell/setup.sh`) to configure the function

Any and all branches created by an agent must leverage the gci command for a specific issue number. No branch creations are permitted that do not use this mechanism.

### Create Pull Requests For Issue-Resolving change

The below commands are available to you as an agent for creating GitHub pull requests to resolve an issue.

- `gp` - Creates a pull request for a committed change on an issue topic branch and opens a browser to the pull request with auto merge enabled. Defined here `.github/scripts/shell/functions/gp.sh`. **NOTE** agents must be given explicit permission by @afisch710 to use this command.
- `gpa` - Creates a pull request for a committed change on an issue topic branch. Defined here `.github/scripts/shell/functions/gpa.sh`. **All agents must default to this command for creating pull requests unless explicitly instructed otherwise.**

## Agent Development Workflow

The below workflow is to be used by all agents when making a code change to resolve an issue. This must be followed unless @afisch710 explicitly instructs otherwise.

1. Review the issue provided by @afisch710
```
gh issue view <issue_number>
```
2. Ask any clarifying questions to @afisch710 before beginning development on a resolving change
3. Create a topic branch to work on the issue
```
gci <issue_number>
```
4. Perform code changes to resolve the issue.
5. Stage the changes you have made
```
git add <file_1>
git add <file_2>
git add <file_n>
```
6. Commit the staged changes you have made. Use your best judgement when creating a descriptive commit message for the changes you have made.
```
git commit -m <descriptive_message>
```
7. Create a pull request for the change that targets the `development` branch (default repo branch and main equivalent)
**DEFAULT PR CREATION MECHANISM**
```
gpa
```
Alternate PR creation mechanism granted @afisch710 has explicitly instructed use of this
```
gp
```
8. Provide @afisch710 with a URL to the newly created pull request

## Live sky

The opening sky goes live from the private package `@smarterweather/sky-live`. Its runtime JavaScript is fetched in CI and CD and is never committed (`web/public/sky-live/` is gitignored); without it the site shows the baked poster and its drift.

- **Pin:** `web/sky-live.json` holds the package, its exact `version` and the tarball's `integrity` (sha512). The fetch refuses a tarball that does not match it.
- **Fetch:** `web/scripts/fetch-sky-live.mjs` packs the pinned version with a temporary npm config that reads `SKY_PACKAGES_TOKEN` from npm's environment (the token itself is never written to disk), checks the integrity and that every poster in `web/public/sky/` is byte-identical to the package's, and copies the package's `.js`/`.mjs` files into `web/public/sky-live/<version>/` with their comments stripped (no other change). `web/next.config.js` turns the live sky on only when that directory exists, so fetch before `yarn build` or `yarn dev`.
- **Bump:** set `version` and `integrity` in `web/sky-live.json`, then run the fetch locally. If it reports a poster mismatch, the new version is a different bake: copy its posters into `web/public/sky/` in the same PR.
- **Local live testing** (from `web/`, the token never printed or saved):
  ```bash
  SKY_PACKAGES_TOKEN="$(gh auth token)" node scripts/fetch-sky-live.mjs
  yarn dev
  ```
  Without a token the fetch prints `live sky skipped: no token`, removes any earlier fetch, and the site builds with the poster.
- **Deploys fail loud:** `web-cd.yml` runs the fetch with `SKY_LIVE_REQUIRED=1`, so a missing or expired token fails the deploy before anything is uploaded and the live site keeps its last deploy. `web-ci.yml` runs it with `SKY_LIVE_REQUIRED=if-token`: with no token (a fork PR) it warns and builds the poster path, but any other failure fails the PR check, so a bad bump (integrity or poster mismatch) or an expired token turns the PR red before it can break a deploy.
- **Token:** the `SKY_PACKAGES_TOKEN` repo secret is a classic PAT with `read:packages`, set 2026-11-30 with a 90-day expiry (about 2027-02-28). Rotating it means creating a new token and updating the `SKY_PACKAGES_TOKEN` secret before the old one expires.

## Sky easter egg

The hero's sky note is a small control: pick one of the four scenes, use your location, or look up a US city or ZIP. A `?sky=<scene>` URL opens on that scene. Location and place skies come from the public Smarter Weather developer platform (developers.smarterweather.com), used the way any third-party developer would use it.

- **Endpoint:** `GET /api/sky?lat=41.9&lon=-87.6` (one decimal each) or `GET /api/sky?q=coeur-d-alene-id` (lowercase words joined by hyphens, at most eight words and 64 characters). It is a Lambda function URL behind the site's CloudFront (`/api/*`), signed by an origin access control, so the function URL itself answers 403 to anyone else. The handler is inline in `web/cloudformation.yaml` (`SkyApiFunction`, `Code.ZipFile`, under CloudFormation's 4,096-character limit).
- **What it returns, and why nothing more:** `{"scene","place","notice"}` (a scene id, the place's name and the platform's attribution notice), or `{"error":"outside-coverage"}` / `{"error":"not-found"}`, or 503 `{"error":"unavailable"}`. Returning only a derived scene keeps the endpoint from being a proxy that hands the platform's data to third parties, which the platform's terms do not allow. The page shows the notice with links to smarterweather.com/acknowledgements and the developer platform while a place's sky shows. It has no CORS headers, logs only the upstream status and problem type on failure (no coordinates, query or key), and CloudFront caches answers for as long as the platform's `Cache-Control` allows (an hour for the two not-found answers), keyed on `lat`, `lon` and `q` only.
- **Key:** the `SW_DEVELOPER_API_KEY` repo secret, a Free-plan developer key. `web-cd.yml` passes it to the stack's `SkyApiKey` parameter (`NoEcho`), which becomes the function's `SMARTERWEATHER_API_KEY` environment variable. Without the secret the deploy still succeeds with a warning and the stack keeps the key it has; a stack that never had one answers `unavailable`. **Rotating it** means creating a new key in the developer dashboard, setting the secret (`gh secret set SW_DEVELOPER_API_KEY`), and re-running the web deploy.
- **Quota guard:** the Free plan allows 1,000 requests a day and is never billed. The function runs with reserved concurrency 1 and makes at most 40 upstream calls per clock hour (960 a day); after a 429 it makes none until its `Retry-After` has passed (60 s when absent). Both answer `unavailable` without calling, so abuse costs the easter egg an hour, not the day.
- **Check script:** `node web/scripts/sky-api-check.mjs` loads the handler out of the template and checks it offline with `fetch` stubbed (CI runs it after "Lint CloudFormation"). `--live` makes four real calls and needs the key in the environment:
  ```bash
  ( set -a; . <a .env holding SMARTERWEATHER_API_KEY>; set +a; node web/scripts/sky-api-check.mjs --live )
  ```
- **Manual stack update** (for a deploy user that cannot create the Lambda, IAM or CloudFront pieces; run from the repo root with your own AWS credentials):
  ```bash
  ( set -a; . <a .env holding SMARTERWEATHER_API_KEY>; set +a; aws cloudformation deploy --template-file web/cloudformation.yaml --stack-name alexfischman-dev-app --capabilities CAPABILITY_IAM --no-fail-on-empty-changeset --parameter-overrides "SkyApiKey=$SMARTERWEATHER_API_KEY" )
  ```

These instructions are required and not to be adapted by any agent unless @afisch710 has explicilty instructed otherwise.