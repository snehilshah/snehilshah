# Resume

`resume.md` is the source. Edit it, push to `main`, and the **Resume** GitHub
Action builds the PDF, checks it and uploads it to Vercel Blob. It is live at
<https://resume.snehilshah.com> about a minute later (browsers may hold the old
copy for up to 5 minutes). The website is not redeployed for resume-only
changes.

## Writing it

- Front matter: name, headline, focus, location, email, links and the PDF
  keywords. Add `phone:` to print a phone number under your name.
- `## Section`, then paragraphs or `- bullets`.
- `### Left | Right` starts an entry (role or project on the left, dates or
  stack on the right). An `_italic line | right side_` directly under it is
  the entry's sub-line.
- Inline: `**bold**`, `_italic_`, `[text](https://url)`.

## What the build checks

The upload is blocked if any of these fail:

- One page, with Title, Author, Subject and Keywords set, tagged (PDF/UA-1),
  and every font embedded.
- Every bullet and paragraph comes out of the PDF word for word, the way an
  applicant tracking system extracts it (this caught "CI/ CD" splitting
  across lines).
- The standard sections exist: Summary, Skills, Experience, Projects,
  Education.
- None of the filler words that make a resume read as machine-written
  (spearheaded, leveraged, orchestrated, seamless, robust, ...). The list is
  `BANNED` in `build.mjs`.

It warns (without blocking) when more than two experience bullets start with
the same verb, on em dashes, and when the LinkedIn link differs from the
website's.

## Running it locally

Needs Typst 0.15 and poppler (`pdftotext`, `pdfinfo`, `pdffonts`).

```sh
pnpm resume            # builds resume/.build/Snehil-Shah-Resume.pdf and checks it
pnpm resume:publish    # also uploads it (needs BLOB_READ_WRITE_TOKEN from .env.local)
```

The font (Carlito, metric-compatible with Calibri) is downloaded on the first
build from a pinned commit of google/fonts and verified by hash.
