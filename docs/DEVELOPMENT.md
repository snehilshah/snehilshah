# Development

Use Node.js 26 (see `.nvmrc`) and pnpm 12.26.0, pinned in `package.json`.

```sh
npm install --global pnpm@12.26.0
pnpm install --frozen-lockfile
pnpm dev
```

Run `pnpm lint` and `pnpm build` before pushing. Use `pnpm start` to serve a
production build. Commit `pnpm-lock.yaml` when dependencies change.

## Resume

The resume PDF is not in git. It lives in the `snehilshah-files` Vercel Blob
store (public, `bom1`), and `resume.snehilshah.com` serves it through a rewrite
in `next.config.js`. `snehilshah.com/resume` and the old
`/SnehilShahResume.pdf` redirect there. To update it, overwrite the same blob
(the token is in `.env.local` after `vercel env pull`):

```sh
set -a; . ./.env.local; set +a
vercel blob put "path/to/Snehil Shah Resume.pdf" --access public \
  --pathname SnehilShahResume.pdf --cache-control-max-age 3600 \
  --allow-overwrite true --rw-token "$BLOB_READ_WRITE_TOKEN"
```

Browsers may keep the old copy for up to an hour (`max-age=3600`).

## Music pages

The music host and every `/listening` route are open to everyone (no index:
pages send `noindex` and private, uncacheable headers). The server's
listening-data cache stays available.

### Visit emails

When someone opens the music pages, a small beacon in the music layout posts
what the browser reports about itself to `/api/listening/visit`, which emails
the owner through Resend after the response is sent. A `music_visit` cookie
limits this to one email per browser every 6 hours, and each server instance
sends at most 40 emails an hour. Each email has what is known about the
visitor: IP, ISP/ASN, reverse DNS and city-level location (from the hosting
edge and [ipwho.is](https://ipwho.is), falling back to ipinfo.io), VPN signs
(device vs IP timezone, hosting providers), device, OS, browser, screen, GPU,
client hints, the page they landed on, and a random per-browser ID with a
page-load count (kept in `localStorage`). Location is IP-based only; visitors
see no prompt. Visitors who don't run JavaScript send nothing.

```dotenv
RESEND_API_KEY=<Resend API key>
MUSIC_ALERT_TO=you@example.com          # comma-separated for several
MUSIC_ALERT_FROM="Music <music@snehilshah.com>"   # a Resend-verified domain
MUSIC_ALERT_TIMEZONE=Asia/Kolkata       # optional, for the time in the email
# Existing host setting, if serving music at its own domain:
LISTENING_HOST=music.snehilshah.com
```

Without `RESEND_API_KEY` or `MUSIC_ALERT_TO`, no emails are sent.

### Birthday gate (dormant)

The old birthday gate is still in the code but switched off with
`MUSIC_GATE = false` in `lib/music-access.js`. While it is off, the visit
beacon runs, the footer's **Lock music** button is hidden, and `/unlock`
(`/listening/unlock`) redirects to the music home. Nothing calls the unlock
page, `/api/listening/access` or the session helpers.

To bring it back, set `MUSIC_GATE = true` and configure:

```dotenv
MUSIC_BIRTHDATE=YYYY-MM-DD
MUSIC_SESSION_SECRET=<a random secret of at least 32 characters>
```

With the gate on, every music page needs a signed seven-day access cookie, set
by entering the birthday (checked only on the server). Every attempt, right or
wrong, sends the same email (plus the guesses and time on the page) instead of
the visit email. Missing configuration keeps the gate locked; rotating the
secret or bumping `VERSION` in `lib/music-access.js` signs everyone out. The
form allows ten submissions per IP per 15 minutes per server instance.

Run `pnpm test:music-access` for the session, return-path and email checks.
The Goonj API (goonj.snehilshah.com/v1/...) and audio storage are hosted
separately and are public either way.

## Dependencies and Docker

`pnpm-workspace.yaml` contains dependency overrides and explicit install-script
permissions. The shared store reuses packages across installs; Docker also caches
that store between builds.

```sh
docker build -t snehilshah .
docker run --rm -p 3000:3000 snehilshah
```
