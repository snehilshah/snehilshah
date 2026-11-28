import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Shell } from './Shell'
import { Art } from './Art'
import { Ago } from './Ago'
import { Figures, Group, Section, Badge } from './bits'
import { TrackRow, TileGrid } from './rows'
import { Bars, ListeningClock } from './charts'
import { RangeSwitch } from './RangeSwitch'
import { RANGES, entity, entityTop, imageBytes, imageUrl, recent } from '../_lib/goonj'
import { count, date, duration, fullDate, listening, monthYear, month, plays, time, timeFigure, unit } from '../_lib/format'
import { DEFAULT_RANGE, albumHref, artistHref } from '../_lib/paths'

const ACTIVE = { artists: '/artists', albums: '/albums', tracks: '/tracks' }
const LABEL = { artists: 'Artist', albums: 'Album', tracks: 'Song' }
const ord = (n) => `${count(n)}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`

export async function EntityPage({ kind, entityKey }) {
  const [e, history, tops] = await Promise.all([
    entity(kind, entityKey),
    kind === 'tracks' ? recent(undefined, 12, entityKey) : null,
    kind === 'tracks' ? null : entityTop(kind, entityKey)
  ])
  if (!e) notFound()
  const isArtist = kind === 'artists'
  const art = isArtist ? imageBytes('artist', e.key) : imageBytes('album', e.albumKey || e.key)
  const recentPlays = history?.items ?? []
  const hasMeta = e.artist || (kind === 'tracks' && e.album) || e.year > 0 || e.durationMs > 0 || e.genre
  // The header's one-line summary; the figures below carry the detail.
  const summary = [
    e.rank > 0 && `#${count(e.rank)} all time`,
    e.trackCount > 0 && unit(e.trackCount, 'song'),
    e.albumCount > 0 && unit(e.albumCount, 'album')
  ].filter(Boolean)

  return (
    <Shell art={art} active={ACTIVE[kind]}>
      <header className='mt-12 flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-8 rise'>
        <Art
          src={isArtist ? imageUrl('artist', e.key, 512) : imageUrl('album', e.albumKey || e.key, 512)}
          label={e.name}
          round={isArtist}
          className={`size-44 sm:size-52 shrink-0 shadow-2xl shadow-black/20 ${isArtist ? '' : 'rounded-[28px]'}`}
        />
        <div className='min-w-0'>
          <p className='text-[12px] font-semibold uppercase tracking-[0.14em] text-m-on-surface-variant'>{LABEL[kind]}</p>
          <h1 className='h1 break-words mt-2'>{e.name}</h1>
          {hasMeta && (
            <p className='meta mt-2 text-[14px] flex flex-wrap gap-x-1.5'>
              {e.artist &&
                (e.artistKey ? (
                  <Link href={artistHref(e.artistKey)} className='hover:text-m-on-surface'>
                    {e.artist}
                  </Link>
                ) : (
                  <span>{e.artist}</span>
                ))}
              {kind === 'tracks' && e.album && (
                <>
                  <span>·</span>
                  <Link href={albumHref(e.albumKey)} className='hover:text-m-on-surface'>
                    {e.album}
                  </Link>
                </>
              )}
              {e.year > 0 && <span>· {e.year}</span>}
              {e.durationMs > 0 && <span>· {duration(e.durationMs)}</span>}
              {e.genre && <span>· {e.genre}</span>}
            </p>
          )}
          {summary.length > 0 && (
            <p className='meta mt-3 text-[14px] flex flex-wrap gap-x-1.5'>
              {summary.map((x, i) => (
                <span key={x}>{i > 0 ? `· ${x}` : x}</span>
              ))}
            </p>
          )}
          {/* Imported counts predate per-play history, so they'd make "since" wrong. */}
          {e.months.length > 0 && !e.importedPlays && <p className='meta mt-1 text-[14px]'>Listening since {monthYear(e.months[0].start)}</p>}
        </div>
      </header>

      <div className='mt-8 rise' style={{ animationDelay: '60ms' }}>
        <Figures
          items={[
            { label: 'plays', value: count(e.plays) },
            timeFigure(e.listenedMs),
            { label: 'first heard', value: e.firstPlayedAt ? date(e.firstPlayedAt) : '–' },
            { label: 'last heard', value: e.lastPlayedAt ? date(e.lastPlayedAt) : '–', sub: e.lastPlayedAt && <Ago at={e.lastPlayedAt} /> },
            { label: 'skips', value: count(e.skips) },
            { label: 'all-time rank', value: e.rank ? `#${e.rank}` : '–' }
          ]}
        />
        {e.importedPlays > 0 && <p className='meta mt-2'>Includes {plays(e.importedPlays)} from before per-play history</p>}
      </div>

      {tops?.ranges?.length > 0 && (
        <Group title='Most played'>
          <RangeSwitch
            initial={DEFAULT_RANGE}
            tabs={tops.ranges.map(({ range, tracks, albums }) => ({
              key: range.key,
              label: RANGES.find((r) => r.key === range.key)?.label ?? range.label,
              content: <MostPlayed kind={kind} range={range} tracks={tracks} albums={albums ?? []} />
            }))}
          />
        </Group>
      )}

      <Group title='Over time'>
        {e.months.length > 1 && (
          <Section title='Plays by month'>
            <Bars points={e.months} value={(p) => p.plays} format={plays} label={(p) => month(p.start)} height={120} />
            <p className='meta mt-2'>Since {monthYear(e.months[0].start)}</p>
          </Section>
        )}
        {e.plays - e.importedPlays > 0 && (
          <Section title='When I listen'>
            <ListeningClock clock={e.clock} />
          </Section>
        )}
        {e.milestones.length > 0 && (
          <Section title='Milestones'>
            <ol className='segmented grid-cols-1'>
              {e.milestones.map((m) => (
                <li key={m.n} className='flex items-center gap-3 px-4 py-3 min-w-0'>
                  <span className='num text-[20px] w-14 shrink-0'>{ord(m.n)}</span>
                  <span className='font-medium text-[15px] truncate flex-1'>{m.title}</span>
                  <span className='meta shrink-0'>{fullDate(m.at)}</span>
                </li>
              ))}
            </ol>
          </Section>
        )}
        {recentPlays.length > 0 && (
          <Section title='Recent plays'>
            {recentPlays.map((r) => (
              <div key={r.id} className='flex items-center gap-3 py-2 min-w-0'>
                <span className='font-medium text-[15px] w-28 shrink-0'>{date(r.startedAt)}</span>
                <span className='meta'>{time(r.startedAt)}</span>
                <span className='meta ml-auto shrink-0'>{listening(r.listenedMs)}</span>
                {r.skipped && <Badge>skipped</Badge>}
              </div>
            ))}
          </Section>
        )}
      </Group>
    </Shell>
  )
}

/** An artist's or album's most played over one range, ranked among its own. */
function MostPlayed({ kind, range, tracks, albums }) {
  if (!tracks.length) {
    return <p className='meta text-[15px] mt-8'>Nothing played {range.allTime ? 'yet' : `in the ${range.label.toLowerCase()}`}.</p>
  }
  const showChange = !range.allTime
  return (
    <>
      <Section title='Tracks'>
        <div className='grid grid-cols-1 md:grid-cols-2 gap-x-8'>
          {tracks.map((t) => (
            <TrackRow key={t.key} item={t} rank={t.rank} showChange={showChange} meta={kind === 'albums' ? t.artist : t.album} />
          ))}
        </div>
      </Section>
      {albums.length > 0 && (
        <Section title='Albums'>
          <TileGrid items={albums.map((a) => ({ ...a, artist: '' }))} kind='albums' ranked showChange={showChange} />
        </Section>
      )}
    </>
  )
}
