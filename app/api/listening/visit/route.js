import { after, NextResponse } from 'next/server'
import { requestDetails, sendMusicAlert } from '@/lib/music-alert'

// The visit beacon on the music pages. The cookie keeps it to one email per
// browser per window; the alert itself also caps emails per hour.
const VISIT_COOKIE = 'music_visit'
const WINDOW_SECONDS = 6 * 60 * 60

const reply = () =>
  new NextResponse(null, {
    status: 204,
    headers: { 'Cache-Control': 'private, no-store' }
  })

export async function POST(request) {
  let originHost
  try {
    originHost = new URL(request.headers.get('origin')).host
  } catch {
    /* Reject malformed origins. */
  }
  if (!originHost || originHost !== request.headers.get('host'))
    return new Response(null, { status: 403 })
  if (Number(request.headers.get('content-length')) > 16384)
    return new Response(null, { status: 413 })
  if (request.cookies.get(VISIT_COOKIE)) return reply()

  const form = await request.formData().catch(() => null)
  if (!form) return new Response(null, { status: 400 })
  const page = form.get('page')
  const details = requestDetails(request)
  const client = form.get('client')
  after(() =>
    sendMusicAlert({
      outcome: 'visited',
      next:
        typeof page === 'string' && page.startsWith('/')
          ? page.slice(0, 300)
          : undefined,
      details,
      client
    })
  )

  const response = reply()
  response.cookies.set(VISIT_COOKIE, '1', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: WINDOW_SECONDS
  })
  return response
}
