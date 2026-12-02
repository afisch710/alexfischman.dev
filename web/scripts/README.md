# Web Scripts

This directory contains scripts used to generate data for the website.

## Available Scripts

- `generate-posts.ts`: Generates post data from markdown files
- `generate-experience.ts`: Generates experience data from JSON files
- `generate-github-profile.ts`: Generates GitHub profile data including contributions and workflow statistics
- `generate-sitemap.ts` and `generate-rss.ts` (`yarn feeds`, in prebuild): write `public/sitemap.xml` and the RSS 2.0 feed of published posts, `public/rss.xml` (both gitignored). Every URL in them is a page's final URL with its trailing slash, from `pageUrl` in `src/lib/site.ts`, which the pages' canonical, `og:url` and structured data use too
- `generate-share-cards.ts`: Generates every page's share card (see [Share cards](#share-cards))
- `render-share-sky.mjs`: Renders the sky loop behind the share cards (local only)

## GitHub Profile Generator

The `generate-github-profile.ts` script fetches GitHub profile data including:
- Total contributions
- Monthly contribution breakdown
- Daily contribution counts for the last year (the calendar on Home)
- Workflow run statistics

### Prerequisites

- Node.js (v16 or higher)
- TypeScript and ts-node (will be installed automatically if needed)
- GitHub Personal Access Token with `read:user` and `repo` scopes

### Running the Script

#### Option 1: Using the Helper Script (Recommended)

1. Make the helper script executable:
   ```bash
   chmod +x web/scripts/generate-github-profile.sh
   ```

2. Add your GitHub token to the `.env` file in the project root:
   ```
   GITHUB_TOKEN=your_github_token_here
   ```

3. Run the helper script:
   ```bash
   web/scripts/generate-github-profile.sh
   ```

#### Option 2: Running the TypeScript Script Directly

1. Install dependencies:
   ```bash
   npm install -g ts-node typescript
   ```

2. Set environment variables:
   ```bash
   # macOS/Linux
   export GITHUB_TOKEN=your_github_token_here
   export GITHUB_USERNAME=your_github_username
   export GITHUB_PROFILE_OUTPUT=web/public/github-profile.json
   
   # Windows (Command Prompt)
   set GITHUB_TOKEN=your_github_token_here
   set GITHUB_USERNAME=your_github_username
   set GITHUB_PROFILE_OUTPUT=web/public/github-profile.json
   ```

3. Run the script:
   ```bash
   npx ts-node web/scripts/generate-github-profile.ts
   ```

### Creating a GitHub Token

Use a **classic** personal access token (the scopes below have no equivalent on
fine-grained tokens, so a fine-grained token would silently return public-only data):

1. Go to GitHub Settings > Developer settings > Personal access tokens > Tokens (classic)
2. Generate a new token with the following scopes:
   - `repo` — read private repositories (used for language and workflow-run stats)
   - `read:user` — **required** so `contributionsCollection` includes your private-repo
     contribution counts. Without it the contribution totals drop to public-only.
3. Add the token to your `.env` file as described above.

> Token must belong to the same account whose stats are generated (`afisch710`),
> otherwise private repos and private contributions are excluded.

### Token expiry and the nightly workflow

The scheduled `Refresh GitHub Profile Data` GitHub Action reads this token from the
`PROFILE_UPDATE_TOKEN` repository secret. **When the token expires the nightly run
fails** (checkout can no longer authenticate). To recover, generate a new classic
token with the scopes above and update the secret:

```bash
gh secret set PROFILE_UPDATE_TOKEN
```

Set a long expiration and a calendar reminder to rotate it before it lapses.

### Output

The script generates a JSON file at `web/public/github-profile.json` with the following structure:

```json
{
  "totalContributions": 1234,
  "monthlyContributions": {
    "2023-01": 45,
    "2023-02": 67,
    ...
  },
  "contributionCalendar": {
    "start": "2022-11-27",
    "counts": [3, 0, 12, ...]
  },
  "workflows": {
    "total": 100,
    "success": 95,
    "failure": 5
  }
}
```

This data is used by the website to display your GitHub activity and workflow statistics.

`contributionCalendar` is GitHub's contribution calendar for the last year: the first day's date, then one count per
day, oldest first. It comes from the same query and token as `totalContributions`, so private contributions count the
same way, and its counts add up to that total. Home reads it (`src/components/github/GithubCalendar.tsx`) and works out
its figures (active days, weekend days, the shading's quartiles) at build time.

## Share cards

Every page's link preview is a card: the page's title over the site's own sky. Each card is a 1200x630 JPEG
(`og:image`, the preview every app shows) and an 8-second looping MP4. The MP4 is built and uploaded but not linked:
`og:video` is off (see Tags). They are built at prebuild, in CI and CD too, and are never committed.

- **Generator.** `generate-share-cards.ts` runs last in `yarn prebuild` (or on its own: `yarn share-cards`). For each
  card it draws a transparent text layer in Google Chrome from `share-card/card.html`, then composites it over
  `share-card/sky-cirrus.mp4` with ffmpeg into `public/og/<card>.mp4` and `.jpg`. It prints
  `share cards: <g> generated, <c> current, <r> removed, <t> s`.
- **Only what changed.** Each card has a key: a hash of its text and of everything that draws it (the template, the
  font, the mark, the sky loop, the generator). Keys live in `web/.share-cards.json`. A card whose key matches is
  skipped, cards for pages that are gone are removed, and when nothing changed Chrome and ffmpeg never start.
- **Needs** Google Chrome and ffmpeg (`brew install ffmpeg`), but only when a card is out of date. If either is
  missing then, it prints `share cards skipped: <reason>` and exits 0, so the build goes on: an out-of-date card keeps
  its previous files (with the old text), and a new page's card is missing, though the page still names it, until a
  run with both. CI and CD set `SHARE_CARDS_REQUIRED=1`, which makes that skip exit 1 and fail the check or deploy.
- **Failures** always exit 1, with or without the flag: `src/data/posts.json` or `experience.json` unreadable, an
  ffmpeg error, the font not loading in the text layer (or the headline not measuring as Inter's display optical
  size, the site's headline type), or a card over its budget (each MP4 at most 1,000,000 bytes,
  each JPEG at most 300,000).
- **Work files** go to `web/.share-cards-tmp/` (gitignored, outside `public/` so the site never ships them) and are
  removed when the run ends.
- **Copy.** Every card's text is in `src/lib/shareCards.ts`: the home, About, Writing and Work cards are
  `SITE_CARDS`; a post's card is its title, date and reading time; a work entry's is its title, organization and
  group. It uses the same helpers as the pages (`lib/site.ts`, `lib/readingTime.ts`, `lib/work.ts`), and both the
  generator and `Head.tsx` (for the image's alt text) read it, so a card always agrees with its page and its alt text.
  The 404 page, draft posts and any page with no card of its own share the home card.
- **Template.** `share-card/card.html`: the mark, the title (100 px down to 54 px to fit in 3 lines, or 4 at the
  smallest size), the meta line and the white fade, in the site's Inter (Latin and Latin Extended). A `\n` in a title
  is a forced break.
- **Own image.** A post with `thumbnail: /some-image.png` in its front matter (or a work entry with `ogImage`) keeps
  that image as its preview and gets no card and no video.
- **Tags.** `components/common/Head.tsx` takes the page's `card` and writes the image, alt and video tags.
  `SHARE_CARD_VIDEO` there switches the `og:video` tags. It is off: in Messages a tap on a video preview opens the
  video player instead of the link, while a tap on an image opens the link.
- **Versioned URLs.** Every card URL carries `?v=<first 8 hex digits of the card's key>`, e.g.
  `/og/home.jpg?v=616bdf90`. The generator writes the versions to `src/data/share-cards.json`, which is committed and
  regenerated at every prebuild like `posts.json` (commit it with the change that moves it). A changed card gets a new
  URL, so no CDN edge, Messages, LinkedIn or X can serve the old one; an unchanged card keeps its URL and stays cached.
  `lib/shareCardUrls.ts` reads it. A card with no version fails the build under `SHARE_CARDS_REQUIRED=1` (CI and CD
  set it on prebuild and build) and is unversioned otherwise. The key has no machine-specific parts, so a card's
  version is the same locally, in CI and in CD.
- **CI and CD.** Both workflows cache `public/og` and `.share-cards.json`, install ffmpeg only on a cache miss, and
  run prebuild with `SHARE_CARDS_REQUIRED=1`. ffmpeg is a pinned static build from BtbN/FFmpeg-Builds (`FFMPEG_BUILD`,
  verified against `FFMPEG_SHA256`) cached under `~/.ffmpeg`, not apt, whose mirrors have taken minutes. To update it,
  pick a month-end `autobuild-*` release (those are kept), take the asset's line from its `checksums.sha256`, and
  change both values in both workflows. The PR check uploads the cards as the `og` artifact (kept 7 days), so
  the Linux-rendered cards can be looked at before merge.
- **After a card changes,** re-scrape the page in LinkedIn's Post Inspector so LinkedIn drops its cached preview.

### Re-rendering the sky loop

`share-card/sky-cirrus.mp4` is a text-free, seamless 8-second loop of the live sky's cirrus scene at 4x speed. It
is committed, is not deployed, and only needs re-rendering when the sky's look changes. From `web/`:

```bash
SKY_PACKAGES_TOKEN="$(gh auth token)" node scripts/fetch-sky-live.mjs
yarn render:share-sky
```

The script loads `share-card/sky.html` in Google Chrome, steps the sky on a paused clock (so two runs give the same
file), crossfades the end into the start, and encodes the loop with ffmpeg. It fails over 2,000,000 bytes. Every card
is regenerated on the next prebuild, since the loop is part of each card's key.

