// Builds resume.md into a PDF with Typst, checks it the way an applicant
// tracking system would read it, and with --publish uploads it to the Vercel
// Blob behind resume.snehilshah.com.
//
//   pnpm resume            build and check (.build/Snehil-Shah-Resume.pdf)
//   pnpm resume:publish    build, check and upload (needs BLOB_READ_WRITE_TOKEN)
//
// Needs `typst` (0.15) and poppler's pdftotext, pdfinfo and pdffonts on PATH.

import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse as parseYaml } from 'yaml'

const here = dirname(fileURLToPath(import.meta.url))
const out = join(here, '.build')
const fontDir = join(here, '.fonts')
export const FILE_NAME = 'Snehil-Shah-Resume.pdf'
const pdfPath = join(out, FILE_NAME)

// Carlito (metric-compatible with Calibri, SIL OFL), pinned to a commit of
// google/fonts and checked by hash, so CI and laptops render the same PDF.
const FONT_COMMIT = '605c9f29dd5770762bd7ee8ea8ac4ae7664b2b7b'
const FONTS = {
  'Carlito-Regular.ttf':
    'f6418f708baede9789daef5d458c0f53d2a888af9820e8062934e504fedc6595',
  'Carlito-Bold.ttf':
    'bb5d20f79b82599ec72983597437373a80f2d2085fa91fc144fd74e876a594db',
  'Carlito-Italic.ttf':
    '0b019225e58d702bfedcbd35c21696769f8ee115cb6343f84c2f240312450d1c',
  'Carlito-BoldItalic.ttf':
    'b32928186c119599e03ca6a1ffc680fdcb7fac95772f4b95d989cf6cd3861517'
}

// Words that read as machine-written or empty when they pile up. The build
// fails on these; rephrase with what you actually did.
const BANNED = [
  'spearhead',
  'leverag',
  'orchestrat',
  'honed',
  'streamlin',
  'synerg',
  'results-driven',
  'proven track record',
  'fast-paced',
  'dynamic',
  'passionate',
  'cutting-edge',
  'seamless',
  'robust',
  'utiliz',
  'delve',
  'adept',
  'pivotal',
  'innovative',
  'meticulous',
  'tapestry',
  'showcas'
]
const REQUIRED_SECTIONS = [
  'Summary',
  'Skills',
  'Experience',
  'Projects',
  'Education'
]

const sha256 = buffer => createHash('sha256').update(buffer).digest('hex')
const run = (cmd, args) =>
  execFileSync(cmd, args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit']
  })
const normalize = text =>
  text.normalize('NFKC').replace(/­/g, '').replace(/\s+/g, ' ').trim()

// ---- Markdown ------------------------------------------------------------

/** Inline Markdown (**bold**, _italic_, [text](url)) as runs of text. */
export function inline(text) {
  const runs = []
  const pattern =
    /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|(?<![\w])_(.+?)_(?![\w])|(?<![\w*])\*(?!\*)(.+?)\*(?![\w*])/g
  let last = 0
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) runs.push({ text: text.slice(last, match.index) })
    if (match[1]) runs.push({ text: match[1], bold: true })
    else if (match[2]) runs.push({ text: match[2], href: match[3] })
    else runs.push({ text: match[4] ?? match[5], italic: true })
    last = match.index + match[0].length
  }
  if (last < text.length) runs.push({ text: text.slice(last) })
  return runs
}

const plain = runs => runs.map(r => r.text).join('')

// "Left | Right": the last " | " splits a line into its two sides.
function sides(text) {
  const at = text.lastIndexOf(' | ')
  return at === -1
    ? { left: inline(text), right: [] }
    : { left: inline(text.slice(0, at)), right: inline(text.slice(at + 3)) }
}

export function parseResume(source) {
  const front = /^---\n([\s\S]*?)\n---\n/.exec(source)
  if (!front)
    throw new Error('resume.md must start with a --- front matter block')
  const meta = parseYaml(front[1])
  for (const key of [
    'name',
    'headline',
    'focus',
    'location',
    'email',
    'links',
    'keywords'
  ])
    if (!meta?.[key]) throw new Error(`Front matter is missing "${key}"`)

  const sections = []
  let section = null
  let entry = null
  let list = null
  let para = null
  const endPara = () => {
    if (para)
      section.blocks.push({ type: 'para', runs: inline(para.join(' ')) })
    para = null
  }

  const lines = source.slice(front[0].length).split('\n')
  for (const raw of lines) {
    const line = raw.trimEnd()
    if (!line.trim()) {
      endPara()
      list = null
      continue
    }
    if (line.startsWith('## ')) {
      endPara()
      section = { title: line.slice(3).trim(), blocks: [] }
      sections.push(section)
      entry = list = null
      continue
    }
    if (!section)
      throw new Error(`Text before the first "## " heading: ${line}`)
    if (line.startsWith('### ')) {
      endPara()
      entry = {
        type: 'entry',
        ...sides(line.slice(4).trim()),
        sub: null,
        items: []
      }
      section.blocks.push(entry)
      list = null
      continue
    }
    const bullet = /^[-*] (.*)$/.exec(line)
    if (bullet) {
      endPara()
      const items = entry
        ? entry.items
        : (list ??=
            section.blocks[section.blocks.push({ type: 'list', items: [] }) - 1]
              .items)
      items.push(inline(bullet[1].trim()))
      continue
    }
    if (/^\s+\S/.test(raw) && (list || entry?.items.length)) {
      // A wrapped bullet: continue the last item.
      const items = entry?.items.length ? entry.items : list
      items[items.length - 1] = inline(`${plain(items.at(-1))} ${line.trim()}`)
      continue
    }
    const sub = /^_(.+)_$/.exec(line.trim())
    if (sub && entry && !entry.items.length && !entry.sub) {
      entry.sub = sides(sub[1])
      continue
    }
    entry = null
    ;(para ??= []).push(line.trim())
  }
  endPara()
  return { meta, sections }
}

// ---- Build ---------------------------------------------------------------

async function ensureFonts() {
  mkdirSync(fontDir, { recursive: true })
  for (const [name, hash] of Object.entries(FONTS)) {
    const path = join(fontDir, name)
    if (existsSync(path) && sha256(readFileSync(path)) === hash) continue
    const url = `https://raw.githubusercontent.com/google/fonts/${FONT_COMMIT}/ofl/carlito/${name}`
    const response = await fetch(url)
    if (!response.ok)
      throw new Error(`Font download failed: ${url} (${response.status})`)
    const bytes = Buffer.from(await response.arrayBuffer())
    if (sha256(bytes) !== hash)
      throw new Error(`Font hash mismatch for ${name}`)
    writeFileSync(path, bytes)
  }
}

function compile(resume) {
  mkdirSync(out, { recursive: true })
  writeFileSync(join(out, 'resume.json'), JSON.stringify(resume, null, 2))
  run('typst', [
    'compile',
    '--root',
    here,
    '--font-path',
    fontDir,
    '--ignore-system-fonts',
    '--pdf-standard',
    'ua-1',
    join(here, 'resume.typ'),
    pdfPath
  ])
}

// ---- Checks --------------------------------------------------------------

function check(resume) {
  const errors = []
  const warnings = []
  const info = Object.fromEntries(
    run('pdfinfo', [pdfPath])
      .split('\n')
      .map(line => /^([^:]+):\s*(.*)$/.exec(line))
      .filter(Boolean)
      .map(([, key, value]) => [key.trim(), value.trim()])
  )
  if (info.Pages !== '1')
    errors.push(`The PDF has ${info.Pages} pages; keep it to one.`)
  for (const key of ['Title', 'Author', 'Keywords', 'Subject'])
    if (!info[key]) errors.push(`PDF metadata "${key}" is empty.`)
  if (info.Tagged !== 'yes') errors.push('The PDF is not tagged.')

  const fonts = run('pdffonts', [pdfPath]).split('\n').slice(2).filter(Boolean)
  for (const font of fonts)
    if (!/\byes\s+(yes|no)\s+(yes|no)\s+\d+\s+\d+\s*$/.test(font))
      errors.push(`Font not embedded: ${font.split(/\s+/)[0]}`)

  // What a parser gets out of the PDF must contain every line we wrote.
  const text = normalize(run('pdftotext', ['-enc', 'UTF-8', pdfPath, '-']))
  const lower = text.toLowerCase()
  const titles = resume.sections.map(s => s.title.toLowerCase())
  for (const name of REQUIRED_SECTIONS)
    if (
      !titles.includes(name.toLowerCase()) ||
      !lower.includes(name.toLowerCase())
    )
      errors.push(`Missing the standard "${name}" section.`)
  const lines = resume.sections.flatMap(s =>
    s.blocks.flatMap(b => (b.type === 'para' ? [b.runs] : b.items))
  )
  for (const runs of lines) {
    const line = normalize(plain(runs))
    if (!text.includes(line))
      errors.push(
        `This line does not come out of the PDF intact: "${line.slice(0, 70)}…"`
      )
  }

  // Phrasing: banned words fail; repetition and em dashes only warn.
  const words = normalize(
    [
      resume.meta.headline,
      ...resume.sections.flatMap(s =>
        s.blocks.flatMap(b => [
          ...(b.runs ? [plain(b.runs)] : []),
          ...(b.items ?? []).map(plain),
          ...(b.left ? [plain(b.left)] : [])
        ])
      )
    ].join(' ')
  ).toLowerCase()
  for (const word of BANNED)
    if (new RegExp(`\\b${word}`).test(words))
      errors.push(`Rephrase "${word}…": it reads as filler.`)
  const openers = {}
  for (const section of resume.sections.filter(s =>
    /experience/i.test(s.title)
  ))
    for (const b of section.blocks)
      for (const item of b.items ?? []) {
        const verb = plain(item).split(/\s/)[0].toLowerCase()
        openers[verb] = (openers[verb] ?? 0) + 1
      }
  for (const [verb, count] of Object.entries(openers))
    if (count > 2)
      warnings.push(
        `${count} experience bullets start with "${verb}"; vary them.`
      )
  if (words.includes('—'))
    warnings.push('Em dashes found; commas or full stops read more naturally.')

  // The website and the resume should point at the same LinkedIn profile.
  const site = readFileSync(
    join(here, '../components/Index/SocialBar.js'),
    'utf8'
  )
  const siteLinkedin = /linkedin\.com\/in\/([\w-]+)/.exec(site)?.[1]
  const resumeLinkedin = resume.meta.links
    .join(' ')
    .match(/linkedin\.com\/in\/([\w-]+)/)?.[1]
  if (siteLinkedin && resumeLinkedin && siteLinkedin !== resumeLinkedin)
    warnings.push(
      `LinkedIn differs: resume has /in/${resumeLinkedin}, the website has /in/${siteLinkedin}.`
    )

  return { errors, warnings, info }
}

// ---- Publish -------------------------------------------------------------

async function publish() {
  const token = process.env.BLOB_READ_WRITE_TOKEN
  if (!token) throw new Error('BLOB_READ_WRITE_TOKEN is not set')
  const { put } = await import('@vercel/blob')
  const blob = await put(FILE_NAME, readFileSync(pdfPath), {
    access: 'public',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/pdf',
    cacheControlMaxAge: 300,
    token
  })
  return blob.url
}

// ---- Main ----------------------------------------------------------------

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const resume = parseResume(readFileSync(join(here, 'resume.md'), 'utf8'))
  await ensureFonts()
  compile(resume)
  const { errors, warnings, info } = check(resume)
  for (const warning of warnings) console.warn(`warning: ${warning}`)
  if (errors.length) {
    for (const error of errors) console.error(`error: ${error}`)
    process.exit(1)
  }
  console.log(`Built ${pdfPath}`)
  console.log(
    `  ${info.Title} · ${info.Pages} page · tagged · ${(Number(info['File size']?.split(' ')[0]) / 1024).toFixed(0)} KB`
  )
  if (process.argv.includes('--publish'))
    console.log(`Published ${await publish()}`)
}
