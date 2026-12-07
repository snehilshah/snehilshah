// The listening dashboard (app/listening) is served at the root of its own
// host when LISTENING_HOST is set (music.snehilshah.com); /listening on the
// main site then redirects there.
const LISTENING_HOST = process.env.LISTENING_HOST

// The resume PDF is built from resume/resume.md by a GitHub Action, stored in
// Vercel Blob (not in git) and served at resume.snehilshah.com through a
// rewrite, so the address stays on this domain (see resume/README.md).
const RESUME_HOST = 'resume.snehilshah.com'
const RESUME_URL =
  'https://ptxr8pnbbznecgcu.public.blob.vercel-storage.com/Snehil-Shah-Resume.pdf'
const onResumeHost = [{ type: 'host', value: RESUME_HOST }]
const resumeRewrites = [
  { source: '/', has: onResumeHost, destination: RESUME_URL },
  { source: '/:file(Snehil-Shah-Resume.pdf|SnehilShahResume.pdf|resume.pdf)', has: onResumeHost, destination: RESUME_URL }
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_LISTENING_BASE: LISTENING_HOST ? '' : '/listening'
  },
  async rewrites() {
    // Other ranges and older history are pages of their own, so each is
    // built once and cached; links keep the short query form.
    const range = { type: 'query', key: 'range', value: '(?<range>[0-9a-z-]{2,10})' }
    const before = { type: 'query', key: 'before', value: '(?<before>\\d{1,16})' }
    const cached = (from, has = []) => [
      { source: from || '/', has: [...has, range], destination: '/listening/by-range/:range' },
      { source: `${from}/:section(artists|albums|tracks)`, has: [...has, range], destination: '/listening/:section/by-range/:range' },
      { source: `${from}/history`, has: [...has, before], destination: '/listening/history/before/:before' }
    ]
    if (!LISTENING_HOST) return { beforeFiles: [...resumeRewrites, ...cached('/listening')] }
    const onHost = [{ type: 'host', value: LISTENING_HOST }]
    return {
      beforeFiles: [
        ...resumeRewrites,
        ...cached('', onHost),
        { source: '/', has: onHost, destination: '/listening' },
        { source: '/:path((?!_next/|api/|fonts/|favicon|listening(?:/|$)).*)', has: onHost, destination: '/listening/:path' }
      ]
    }
  },
  async redirects() {
    // The old player moved into the music section.
    const player = { source: '/music/player', destination: LISTENING_HOST ? `https://${LISTENING_HOST}/player` : '/listening/player', permanent: true }
    // Old and short resume links on the main site.
    const resume = ['/SnehilShahResume.pdf', '/resume'].map(source => ({
      source,
      missing: onResumeHost,
      destination: `https://${RESUME_HOST}/`,
      permanent: false
    }))
    if (!LISTENING_HOST) return [player, ...resume]
    return [
      player,
      ...resume,
      { source: '/listening', missing: [{ type: 'host', value: LISTENING_HOST }], destination: `https://${LISTENING_HOST}/`, permanent: false },
      { source: '/listening/:path*', missing: [{ type: 'host', value: LISTENING_HOST }], destination: `https://${LISTENING_HOST}/:path*`, permanent: false }
    ]
  },
  output: 'standalone',
  transpilePackages:
    process.env.NODE_ENV !== 'production' ? ['next-mdx-remote'] : undefined,
  pageExtensions: ['js', 'jsx', 'mdx'],
  reactStrictMode: true,
  // No experimental.inlineCss: it put the whole stylesheet (~70 KB) into
  // every page's HTML and twice into every navigation payload, so each cached
  // page cost twice the storage, reads and transfer. A <link> is fetched once
  // and cached across pages.
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'utfs.io'
      }
    ]
  }
}

export default nextConfig
