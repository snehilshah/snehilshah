// Lays out resume.md. build.mjs turns the Markdown into .build/resume.json;
// edit the Markdown, not this file, to change the wording.
#let data = json(sys.inputs.at("data", default: ".build/resume.json"))
#let meta = data.meta
#let accent = rgb("#0f5f6b")
#let muted = rgb("#4a4a4a")

#set document(
  title: meta.name + " - " + meta.headline + " - Resume",
  author: meta.name,
  description: meta.headline + ": " + meta.focus,
  keywords: meta.keywords,
)
#set page(paper: "a4", margin: (x: 1.4cm, top: 1.1cm, bottom: 1cm))
#set text(font: "Carlito", size: 10.5pt, lang: "en", region: "in", hyphenate: false)
#set par(justify: false, leading: 0.48em, spacing: 0.6em)
#set list(indent: 0.2em, body-indent: 0.5em, spacing: 0.36em, marker: [•])
#show link: set text(fill: accent)
// Never wrap inside terms like CI/CD or server-sent: a parser would read
// "CI/ CD" or "server- sent".
#show regex("[\\w.]+([/-][\\w.]+)+"): box

// Inline Markdown arrives as runs: plain, bold, italic or linked text.
#let runs(items) = {
  for r in items {
    let body = [#r.text]
    if r.at("bold", default: false) { body = strong(body) }
    if r.at("italic", default: false) { body = emph(body) }
    if r.at("href", default: none) != none { body = link(r.href, body) }
    body
  }
}

#let split-line(lhs, rhs, size: 1em, weight: "regular") = {
  set text(size: size, weight: weight)
  grid(
    columns: (1fr, auto),
    column-gutter: 1em,
    runs(lhs), align(right, text(weight: "regular", runs(rhs))),
  )
}

#show heading.where(level: 1): it => {
  set text(size: 22pt, weight: "bold")
  set block(spacing: 0.3em)
  it
}
#show heading.where(level: 2): set block(above: 1.25em, below: 0.5em)
#show heading.where(level: 2): it => {
  set text(size: 11pt, weight: "bold", fill: accent, tracking: 0.02em)
  upper(it.body)
  v(-0.55em)
  line(length: 100%, stroke: 0.5pt + accent.lighten(40%))
}

// Header
#align(center)[
  = #meta.name
  #text(size: 11.5pt)[#meta.headline | #meta.focus]
  #v(0.15em)
  #text(fill: muted)[
    #(
      (
        meta.location,
        link("mailto:" + meta.email, meta.email),
        ..if meta.at("phone", default: none) != none { (meta.phone,) },
      ).join([ | ])
    ) \
    #meta.links.map(l => link("https://" + l, l)).join([ | ])
  ]
]

#for section in data.sections [
  #v(0.3em)
  == #section.title
  #for b in section.blocks {
    if b.type == "para" {
      par(runs(b.runs))
    } else if b.type == "list" {
      list(..b.items.map(runs))
    } else if b.type == "entry" {
      v(0.2em)
      block(above: 0.55em, below: 0.4em, breakable: false)[
        #split-line(b.left, b.right, weight: "bold")
        #if b.sub != none {
          v(-0.3em)
          set text(fill: muted, style: "italic")
          split-line(b.sub.left, b.sub.right)
        }
      ]
      if b.items.len() > 0 { list(..b.items.map(runs)) }
    }
  }
]
