import './unlock.css'
import { BirthdayForm } from './BirthdayForm'

export const metadata = {
  title: 'Know me?',
  robots: { index: false, follow: false }
}

// The level meter along the floor: each column's resting level and beat,
// fixed (the same on every render) but uneven, like a real mix.
const BARS = Array.from({ length: 32 }, (_, i) => ({
  level: (0.3 + ((i * 37) % 55) / 100).toFixed(2),
  delay: -((i * 0.31) % 1.9).toFixed(2),
  speed: (0.9 + ((i * 13) % 7) / 10).toFixed(2)
}))

// The phone's browser bar matches the dark room.
export const viewport = { themeColor: '#0f0d0c' }

const first = value => (Array.isArray(value) ? value[0] : value)

export default async function UnlockPage({ searchParams }) {
  const params = await searchParams
  return (
    <div className='goonj music-gate' id='goonj'>
      <div className='gate-stage' aria-hidden='true'>
        <div className='gate-spot' />
        <div className='gate-meter'>
          {BARS.map((bar, i) => (
            <i
              key={i}
              style={{
                '--level': bar.level,
                '--delay': `${bar.delay}s`,
                '--speed': `${bar.speed}s`
              }}
            />
          ))}
        </div>
        <div className='gate-grain' />
      </div>
      <header className='gate-header'>
        <a className='display' href='https://www.snehilshah.com'>
          Snehil Shah <span>/ music</span>
          <i className='gate-on-air' aria-hidden='true' />
        </a>
      </header>
      <main className='gate-main'>
        <section className='gate-card' aria-labelledby='gate-title'>
          <h1 id='gate-title' className='display'>
            To know me, or not to know me?
          </h1>
          <BirthdayForm
            next={first(params.next) || ''}
            initialError={first(params.error) || null}
          />
        </section>
      </main>
    </div>
  )
}
