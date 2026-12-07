'use client'

import { useEffect } from 'react'
import { describeBrowser, visitor } from '../_lib/browser'

// Tells the owner someone opened the music pages: one report per page load,
// and the server emails at most once per browser every few hours.
export function VisitBeacon() {
  useEffect(() => {
    const seen = visitor()
    describeBrowser()
      .catch(() => ({}))
      .then(info => {
        const body = new FormData()
        body.set('page', location.pathname + location.search)
        body.set(
          'client',
          JSON.stringify({
            ...info,
            localTime: new Date().toString(),
            visitor: seen.id,
            firstSeen: seen.first,
            visits: seen.visits
          })
        )
        return fetch('/api/listening/visit', {
          method: 'POST',
          credentials: 'same-origin',
          cache: 'no-store',
          keepalive: true,
          body
        })
      })
      .catch(() => {})
  }, [])
  return null
}
