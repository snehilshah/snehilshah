// What this browser says about itself, sent with music alerts (the visit
// beacon, and the birthday gate when it is on). Browser-only.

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
export function visitor() {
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

export async function describeBrowser() {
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
