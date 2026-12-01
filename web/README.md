This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Environment Variables

### Local Development
Copy `.env.example` to `.env` and add your values:

```bash
# Copy the template
cp .env.example .env

# Edit .env with your actual values
# GitHub Personal Access Token (public access only)
GITHUB_PUBLIC_TOKEN=your_github_token_here
# Google Analytics Configuration (optional)
NEXT_PUBLIC_GA_ID=G-XXXXXXXXXX
```

### Production Deployment
Production deployments use GitHub repository secrets:
- Secret name: `NEXT_PUBLIC_GA_ID`
- Automatically injected during CI/CD build
- No local environment file needed for production

## Sky easter egg (`/api/sky`)

The home page's sky note is a small control: pick one of the four scenes, use your location, or look up a US city or ZIP. A `?sky=<scene>` URL opens on that scene. Location and place skies come from the public Smarter Weather developer platform (developers.smarterweather.com), used the way any third-party developer would use it.

- **Endpoint:** `GET /api/sky?lat=41.9&lon=-87.6` (one decimal each) or `GET /api/sky?q=coeur-d-alene-id` (lowercase words joined by hyphens, at most eight words and 64 characters). It is a Lambda function URL behind the site's CloudFront (`/api/*`), signed by an origin access control, so the function URL itself answers 403 to anyone else. The handler is inline in `cloudformation.yaml` (`SkyApiFunction`, `Code.ZipFile`, under CloudFormation's 4,096-character limit).
- **What it returns, and why nothing more:** `{"scene","place","notice"}` (a scene id derived from the current conditions, the place's name when it has one, and the platform's attribution notice), or `{"error":"outside-coverage"}` / `{"error":"not-found"}`, or 503 `{"error":"unavailable"}`. Returning only a derived scene keeps the endpoint from relaying the platform's data to third parties, which its terms do not allow. The page shows the notice with links to smarterweather.com/acknowledgements and the developer platform while a place's sky shows. The endpoint has no CORS headers and logs only the upstream status and problem type on failure (no coordinates, query or key).
- **Caching:** the upstream response itself is never stored. The endpoint's own answer (the derived scene, place and notice) is marked `public, max-age=<the upstream max-age>` (`no-store` when upstream says `no-store` or gives none), so CloudFront keeps a derived answer no longer than the platform allows for the response it came from; the two not-found answers are kept for an hour. The cache key is `lat`, `lon` and `q` only. CloudFront does not cache a 429 or 503, and the page retries once after 600 ms before saying the weather is unavailable.
- **Key:** the `SW_DEVELOPER_API_KEY` repo secret, a Free-plan developer key. `web-cd.yml` passes it to the stack's `SkyApiKey` parameter (`NoEcho`), which becomes the function's `SMARTERWEATHER_API_KEY` environment variable. Without the secret the deploy still succeeds with a warning and the stack keeps the key it has; a stack that never had one answers `unavailable`. **Rotating it** means creating a new key in the developer dashboard, setting the secret (`gh secret set SW_DEVELOPER_API_KEY`), and re-running the web deploy.
- **Quota guard:** the Free plan allows 1,000 requests a day and is never billed. The function runs with reserved concurrency 1 and makes at most 40 upstream calls per clock hour; after a 429 it makes none until its `Retry-After` has passed (60 s when absent). Both answer `unavailable` without calling. The count lives in the running instance, not in shared state, so it starts over whenever Lambda replaces the instance (after idle time or a deploy) and does not bound the day exactly. The worst case is that the day's 1,000 run out and the easter egg answers `unavailable` until the platform's daily reset; nothing is billed either way.
- **Check script:** `node scripts/sky-api-check.mjs` loads the handler out of the template and checks it offline with `fetch` stubbed (CI runs it). `--live` makes four real calls and needs the key in the environment:
  ```bash
  ( set -a; . <a .env holding SMARTERWEATHER_API_KEY>; set +a; node scripts/sky-api-check.mjs --live )
  ```
- **Manual stack update** (for a deploy user that cannot create the Lambda, IAM or CloudFront pieces; run from `web/` with your own AWS credentials):
  ```bash
  ( set -a; . <a .env holding SMARTERWEATHER_API_KEY>; set +a; aws cloudformation deploy --template-file cloudformation.yaml --stack-name alexfischman-dev-app --capabilities CAPABILITY_IAM --no-fail-on-empty-changeset --parameter-overrides "SkyApiKey=$SMARTERWEATHER_API_KEY" )
  ```

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
