---
# Pushing a change to this file rebuilds the PDF and publishes it to
# resume.snehilshah.com (see resume/README.md).
name: Snehil Shah
headline: Backend Software Engineer
focus: Go, CDN and edge, AI agents
location: Navi Mumbai, India
email: snehilshah27@gmail.com
# phone: add a line like this to print it under your name
links:
  - linkedin.com/in/snehilshah
  - github.com/snehilshah
  - snehilshah.com
# Goes into the PDF's keyword field. Only list things the resume mentions.
keywords:
  - Go
  - gRPC
  - Microservices
  - CDN
  - Edge caching
  - Kubernetes
  - GCP
  - Pub/Sub
  - BigQuery
  - PostgreSQL
  - MongoDB
  - LLM
  - AI agents
  - MCP
---

## Summary

Backend engineer at N7.io. For the last two and a half years I have worked on the Go services behind a multi-tenant CDN serving 10M+ requests: caching and purge, traffic rules, the WAF and SEO pre-rendering. Lately I have been bringing LLMs into the same platform, with a pipeline that rewrites pages for AI crawlers and a tool that compares brands using several model providers.

## Skills

- **Languages:** Go, TypeScript / JavaScript, Python, SQL
- **Backend:** gRPC, Protocol Buffers, REST APIs, microservices, event-driven systems (Pub/Sub)
- **CDN and edge:** edge caching, cache invalidation, origin offload, traffic rules, WAF, pre-rendering, ChromeDP, Playwright, Puppeteer
- **Cloud and DevOps:** GCP (Pub/Sub, BigQuery, Cloud Run, Cloud Tasks), Kubernetes, Docker, Prometheus, Grafana, CI/CD
- **Databases:** PostgreSQL, MongoDB, MySQL
- **AI:** LLM APIs from several providers, multi-agent systems, LLM pipelines, MCP servers

## Experience

### Associate Engineer II, N7.io (Envision Solutions) | Jul 2024 – Present

_CDN and edge platform. **Rising Star Award 2025**, in my first year | Goregaon, Mumbai_

- Work on the Go microservices behind a multi-tenant CDN serving 10M+ requests: caching and purge for origin offload, per-host and IP-based traffic rules, and edge security through the WAF.
- Wrote the gRPC APIs these services use to talk to each other, and the REST gateway with JWT auth that external clients call.
- Built the SEO pre-rendering service. It opens JavaScript-heavy pages in headless browsers (ChromeDP, Playwright, Puppeteer) and caches the HTML, so search engines index them sooner and waste less crawl budget. It handles 50,000+ requests a day.
- Created Synopsis on top of pre-rendering. A few LLM steps read and clean the rendered page, then write a shorter version around what the page is for, and that version is served to AI agents crawling the site.
- Developed Brand AI, which runs agents on several LLM providers to compare a brand's products with its competitors' and puts the results side by side.
- Set up Pub/Sub to BigQuery pipelines for analytics and alerting, backed by MongoDB, and added real-time metrics to the customer dashboard.
- Added Prometheus and Grafana monitoring on Kubernetes; pod uptime stays near 99.9%.

### Software Development Intern, Indian Development Foundation (Balgurukul) | Dec 2022 – Mar 2023

- Built a central student-data portal in Next.js and MySQL, used across 300+ Balgurukuls.

## Projects

### Sajni, AI personal assistant · [ohmysajni.com](https://ohmysajni.com) | Go, PostgreSQL, React, Kotlin

- One app for notes, tasks, habits and money, with an AI agent that can work across all of it. I designed the system and wrote it with AI coding agents.
- Go API on Cloud Run. The agent calls 100+ tools over the user's data, and an MCP server with OAuth 2.1 lets other AI assistants use the same tools under scoped grants.
- Sign-in with Google, GitHub or email, with account linking, short-lived JWTs and rotating refresh tokens. Reminders go through Cloud Tasks. Clients for the web (React) and Android (native).

### Geet and Goonj, music player and sync server · [music.snehilshah.com](https://music.snehilshah.com) | Kotlin, Rust, Go, SQLite

- Local-music player for Android (Kotlin, Media3) and Linux (Rust, GTK 4, GStreamer) with gapless playback and synced lyrics. Also my design, written with AI coding agents.
- Goonj is a Go server on a free-tier GCP VM. It collects plays from every device through idempotent batch uploads and offline outboxes, merges playlists across devices (last write wins, per row) and streams what is playing over server-sent events.

### Research Intern, IIT Bombay: few-shot hyperspectral image classification | Jun 2023 – Mar 2024

- Tested a few-shot learning framework on benchmark hyperspectral datasets in Python and TensorFlow, and improved accuracy over the baseline.

## Education

### B.E. Computer Engineering (Honours in AI and ML), University of Mumbai | 2024

_CGPA 8.90 / 10_

## Leadership and certifications

- Projects Team Lead at the college Research Cell, 2022–2024. Led a team of 16 that delivered six client projects.
- Silver Elite certificate in Java, NPTEL (IIT Kharagpur). Took part in Google Hash Code 2022.
