'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, LoaderCircle } from 'lucide-react'

const MONTHS = Array.from({ length: 12 }, (_, month) =>
  new Date(2000, month, 1).toLocaleString('en-GB', { month: 'long' })
)
const ERRORS = {
  limited: 'A few too many guesses. Come back in 15 minutes.',
  unavailable: 'Please try again in a little while.',
  connection: 'Couldn’t connect. Try again.'
}
const invalid = {
  impossible: 'That date doesn’t exist.',
  future: 'That’s in the future.'
}
const iso = date =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

// What this browser says about itself, sent with each attempt.
function gpu() {
  try {
    const gl = document.createElement('canvas').getContext('webgl')
    const debug = gl?.getExtension('WEBGL_debug_renderer_info')
    return gl?.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
  } catch {
    return undefined
  }
}

// A random ID kept in this browser, to tell repeat visitors apart.
let visit
function visitor() {
  if (visit) return visit
  try {
    const saved = JSON.parse(localStorage.getItem('music-gate-visitor'))
    visit = saved?.id
      ? { ...saved, visits: (Number(saved.visits) || 0) + 1 }
      : {
          id: Math.random().toString(36).slice(2, 10),
          first: new Date().toISOString(),
          visits: 1
        }
    localStorage.setItem('music-gate-visitor', JSON.stringify(visit))
  } catch {
    visit = {}
  }
  return visit
}

async function describeBrowser() {
  const n = navigator
  const media = query => matchMedia(query).matches
  const connection = n.connection
  const info = {
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    languages: n.languages?.join(', '),
    screen: `${screen.width}×${screen.height}`,
    available: `${screen.availWidth}×${screen.availHeight}`,
    viewport: `${innerWidth}×${innerHeight}`,
    dpr: devicePixelRatio,
    colorDepth: screen.colorDepth,
    orientation: screen.orientation?.type,
    platform: n.platform,
    cores: n.hardwareConcurrency,
    memory: n.deviceMemory,
    touch: n.maxTouchPoints,
    scheme: media('(prefers-color-scheme: dark)') ? 'dark' : 'light',
    standalone: media('(display-mode: standalone)') || n.standalone === true,
    connection:
      connection &&
      [
        connection.type,
        connection.effectiveType,
        connection.downlink && `${connection.downlink} Mb/s`,
        connection.rtt && `${connection.rtt} ms`,
        connection.saveData && 'data saver'
      ]
        .filter(Boolean)
        .join(', '),
    gpu: gpu(),
    referrer: document.referrer,
    webdriver: n.webdriver === true,
    brave: Boolean(n.brave)
  }
  try {
    const hints = await n.userAgentData?.getHighEntropyValues([
      'architecture',
      'bitness',
      'formFactors',
      'fullVersionList',
      'model',
      'platformVersion'
    ])
    if (hints)
      info.hints = {
        platform: hints.platform,
        platformVersion: hints.platformVersion,
        model: hints.model,
        architecture: hints.architecture,
        bitness: hints.bitness,
        mobile: String(hints.mobile),
        formFactors: hints.formFactors?.join(', '),
        brands: (hints.fullVersionList || hints.brands || [])
          .filter(({ brand }) => !/not.?a.?brand/i.test(brand))
          .map(({ brand, version }) => `${brand} ${version}`)
          .join(', ')
      }
  } catch {
    /* Client hints are optional. */
  }
  return info
}

// A month typed as a number (3, 03) or a name (mar, March): 1–12, or null.
function readMonth(text) {
  const typed = text.trim().toLowerCase()
  if (/^\d{1,2}$/.test(typed)) {
    const n = Number(typed)
    return n >= 1 && n <= 12 ? n : null
  }
  if (!/^[a-z]+$/.test(typed)) return null
  const hits = MONTHS.filter(name => name.toLowerCase().startsWith(typed))
  return hits.length === 1 ? MONTHS.indexOf(hits[0]) + 1 : null
}

// The date the boxes spell: { date } once all three are in, { problem } if
// that's no date (or not yet one), {} while still typing.
function readDate({ day, month, year }) {
  if (!day || !month || year.length < 4) return {}
  const m = readMonth(month)
  const d = Number(day)
  const date = new Date(Number(year), (m || 1) - 1, d)
  if (!m || date.getDate() !== d || Number(year) < 1900)
    return { problem: 'impossible' }
  if (date > new Date()) return { problem: 'future' }
  return { date }
}

// "12/03/1999", "12 March 1999" or "1999-03-12" as [day, month, year].
function splitDate(text) {
  const value = text.trim()
  const isoDate = /^(\d{4})\D(\d{1,2})\D(\d{1,2})$/.exec(value)
  if (isoDate) return [isoDate[3], isoDate[2], isoDate[1]]
  const parts = /^(\d{1,2})\W+([a-z]+|\d{1,2})\W+(\d{4})$/i.exec(value)
  return parts ? parts.slice(1) : null
}

const FIELDS = [
  { key: 'day', label: 'Day', placeholder: 'DD', max: 2 },
  { key: 'month', label: 'Month', placeholder: 'MM', max: 9 },
  { key: 'year', label: 'Year', placeholder: 'YYYY', max: 4 }
]

// Whether a box has enough to move on to the next one.
function filled(key, value) {
  if (key === 'day') return value.length === 2 || /^[4-9]$/.test(value)
  if (key === 'month')
    return /^\d/.test(value)
      ? value.length === 2 || /^[2-9]$/.test(value)
      : readMonth(value) !== null
  return false
}

export function BirthdayForm({ next, initialError }) {
  const router = useRouter()
  const [, startNavigation] = useTransition()
  const [parts, setParts] = useState({ day: '', month: '', year: '' })
  const [focused, setFocused] = useState(null)
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState(initialError)
  const [attempt, setAttempt] = useState(0)
  const formRef = useRef(null)
  const boxes = useRef({})
  const report = useRef(null)
  const loadedAt = useRef(0)
  const guesses = useRef([])
  const { date: selected, problem } = readDate(parts)
  const error = ERRORS[failure]

  useEffect(() => {
    loadedAt.current = Date.now()
    const seen = visitor()
    report.current = describeBrowser().then(info => ({
      ...info,
      visitor: seen.id,
      firstSeen: seen.first,
      visits: seen.visits
    }))
    // Straight into the first box with a keyboard; on touch, wait for a tap
    // rather than throwing the keyboard up over the page.
    if (matchMedia('(pointer: fine)').matches)
      boxes.current.day?.focus({ preventScroll: true })
    // A browser back navigation can restore this form from the page cache.
    const resetPending = () => setPending(false)
    window.addEventListener('pageshow', resetPending)
    return () => window.removeEventListener('pageshow', resetPending)
  }, [])

  function update(key, raw) {
    const value =
      key === 'month' && /^[a-z]/i.test(raw)
        ? raw.replace(/[^a-z]/gi, '').slice(0, 9)
        : raw.replace(/\D/g, '').slice(0, key === 'year' ? 4 : 2)
    setParts(current => ({ ...current, [key]: value }))
    setFailure(null)
    const at = FIELDS.findIndex(f => f.key === key)
    if (filled(key, value)) boxes.current[FIELDS[at + 1]?.key]?.focus()
  }

  function paste(event) {
    const split = splitDate(event.clipboardData.getData('text'))
    if (!split) return
    event.preventDefault()
    const [day, month, year] = split
    setParts({ day: day.padStart(2, '0'), month, year })
    setFailure(null)
    boxes.current.year?.focus()
  }

  function keyDown(event, key) {
    const at = FIELDS.findIndex(f => f.key === key)
    const box = event.currentTarget
    const atStart = box.selectionStart === 0 && box.selectionEnd === 0
    const atEnd = box.selectionStart === box.value.length
    if (event.key === 'Backspace' && !box.value && at > 0) {
      event.preventDefault()
      boxes.current[FIELDS[at - 1].key]?.focus()
    } else if (event.key === 'ArrowLeft' && atStart && at > 0) {
      event.preventDefault()
      boxes.current[FIELDS[at - 1].key]?.focus()
    } else if (
      (event.key === 'ArrowRight' && atEnd) ||
      (['/', '.', '-', ' '].includes(event.key) && box.value && at < 2)
    ) {
      event.preventDefault()
      boxes.current[FIELDS[at + 1]?.key]?.focus()
    }
  }

  // The month reads as its name once it's unambiguous (03, 3, mar, f → Mar,
  // …); a lone 1 waits for a second digit while it's being typed.
  const shown = key => {
    const m = key === 'month' && readMonth(parts.month)
    if (!m || (focused === 'month' && !filled('month', parts.month)))
      return parts[key]
    return MONTHS[m - 1].slice(0, 3)
  }

  async function submit(event) {
    event.preventDefault()
    if (pending || !selected) return
    const body = new FormData(event.currentTarget)
    const guess = iso(selected)
    body.set('birthday', guess)
    setPending(true)
    setFailure(null)
    try {
      const info = await Promise.race([
        report.current,
        new Promise(resolve => setTimeout(resolve, 800))
      ])
      body.set(
        'client',
        JSON.stringify({
          ...info,
          localTime: new Date().toString(),
          onPage: Date.now() - loadedAt.current,
          tries: guesses.current.length + 1,
          guesses: guesses.current
        })
      )
      const response = await fetch('/api/listening/access', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        credentials: 'same-origin',
        cache: 'no-store',
        body,
        signal: AbortSignal.timeout(15000)
      })
      const result = await response.json()
      if (response.ok && result.next) {
        // Stay in the app: no full reload, so no blank flash between pages.
        startNavigation(() => router.replace(result.next))
        return
      }
      const code =
        result.error === 'incorrect'
          ? 'incorrect'
          : result.error in ERRORS
            ? result.error
            : 'unavailable'
      if (code === 'incorrect') guesses.current = [...guesses.current, guess].slice(-20)
      setFailure(code)
      setAttempt(value => value + 1)
      if (
        code === 'incorrect' &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        formRef.current
          ?.closest('.gate-card')
          ?.animate(
            [
              { transform: 'translateX(0) rotate(0)' },
              { transform: 'translateX(-8px) rotate(-1deg)' },
              { transform: 'translateX(7px) rotate(0.8deg)' },
              { transform: 'translateX(-5px) rotate(-0.5deg)' },
              { transform: 'translateX(3px) rotate(0.3deg)' },
              { transform: 'translateX(0) rotate(0)' }
            ],
            { duration: 520, easing: 'ease-in-out' }
          )
      }
    } catch {
      setFailure('connection')
    }
    setPending(false)
  }

  const message = error || invalid[problem]
  return (
    <form
      action='/api/listening/access'
      method='post'
      className='gate-form'
      ref={formRef}
      onSubmit={submit}
    >
      <input type='hidden' name='next' value={next} />
      <fieldset
        className='gate-date'
        data-rejected={failure === 'incorrect'}
        aria-describedby={message ? 'gate-error' : undefined}
      >
        <legend>When’s my birthday?</legend>
        <div className='gate-date-boxes'>
          {FIELDS.map(({ key, label, placeholder, max }) => (
            <label key={key}>
              <input
                ref={box => {
                  boxes.current[key] = box
                }}
                value={shown(key)}
                placeholder={placeholder}
                inputMode='numeric'
                autoComplete='off'
                enterKeyHint={key === 'year' ? 'go' : 'next'}
                maxLength={max}
                aria-label={label}
                aria-invalid={Boolean(problem) || failure === 'incorrect'}
                disabled={pending}
                onChange={event => update(key, event.target.value)}
                onKeyDown={event => keyDown(event, key)}
                onPaste={paste}
                onFocus={event => {
                  setFocused(key)
                  // Typing into a filled box replaces what's there.
                  event.target.select()
                }}
                onBlur={() => setFocused(null)}
              />
              <span aria-hidden='true'>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className='gate-feedback' aria-live='polite'>
        {failure === 'incorrect' && (
          <span key={attempt} className='sr-only'>
            That date didn’t unlock music. Try another date.
          </span>
        )}
        {message && (
          <p id='gate-error' className='gate-error'>
            {message}
          </p>
        )}
      </div>
      <button
        type='submit'
        className='gate-enter'
        disabled={!selected || pending}
      >
        Let me in{' '}
        {pending ? (
          <LoaderCircle size={18} className='gate-spinner' />
        ) : (
          <ArrowRight size={18} />
        )}
      </button>
      <noscript>
        <p className='gate-error'>Please enable JavaScript to enter the date.</p>
      </noscript>
    </form>
  )
}
