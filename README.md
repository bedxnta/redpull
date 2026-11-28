# Redpull

A fast, zero-dependency Node.js Reddit user activity puller. Enter any Reddit username to concurrently fetch their public posts, comments, and karma metadata with a modern dark-mode Web UI and CLI.

## Features

- **Parallel Extraction:** Fetches submissions, comments, and user karma metadata concurrently via Arctic Shift (`arctic-shift.photon-reddit.com`), with automatic fallback to PullPush (`api.pullpush.io`).
- **Resilient Networking:** Built-in retry with exponential backoff on rate limits (`429`) and transient errors, in-flight request deduplication, 60-second in-memory TTL cache, and partial-success handling.
- **Engineering-Centric Web UI:**
  - **Activity Cadence Heatmap:** Visual 24-hour UTC and 7-day Day-of-Week distribution charts with peak period detection and hover inspect
  - **Tone & Sentiment Pulse:** Lightweight lexical + score ratio heuristic scoring (Constructive, Neutral, Critical percentages and tone classification)
  - **Top Lexical Keywords:** Frequency-ranked keyword cloud with one-click instant filter activation
  - **Theme System:** Dark-mode first (`#09090b`) with light mode toggle (`#f9fafb`), zero-FOUC script, and `localStorage` persistence
  - **Bento Analytics Grid:** Total karma, average score, highest-scoring item, and top subreddit animated distribution bars
  - **Filtering & Search:** Real-time text search, subreddit dropdown filter, NSFW toggle (`Include` / `Hide` / `Only`), and 3-way sorting
  - **Productivity:** Expandable long post/comment bodies, one-click link copying, back-to-top floating pill, and recent search history with **Clear** button
  - **Exporting:** Download filtered results as **JSON**, **CSV**, or **Markdown**
- **CLI Support:** Pull and export directly from the terminal.
- **Zero Dependencies:** Uses native Node.js `fetch`, `node:http`, and `node:fs/promises`.

## Requirements

- **Node.js** `>= 20.0.0` (tested on Node `v24`)

## Quick Start

Clone the repository and start the server (no `npm install` required):

```bash
git clone https://github.com/bedxnta/redpull.git
cd redpull
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### CLI Usage

```bash
# Pull 25 posts and 25 comments
node src/cli.js spez --limit 25

# Pull only posts and save to JSON
node src/cli.js spez --type posts --limit 100 --out spez-posts.json

# Print raw JSON to stdout
node src/cli.js spez --limit 10 --json
```

**CLI Options:**
- `--type`, `-t`: `all` (default), `posts`, or `comments`
- `--limit`, `-l`: Items per batch, `1–100` (default `25`)
- `--sort`, `-s`: `desc` (default) or `asc`
- `--json`, `-j`: Output raw JSON to stdout
- `--out`, `-o`: Write JSON output to a file

## HTTP API

### `GET /api/pull`

Query parameters:
- `username` (required): Reddit handle (2–30 characters, `u/` prefix optional)
- `type`: `all` (default), `posts`, `comments`
- `limit`: `1–100` (default `100`)
- `sort`: `desc` (default) or `asc`
- `beforePosts`, `beforeComments`, `before`, `after`: Unix timestamps for pagination
- `fresh`: Set to `1` to bypass the 60s server cache

### `GET /api/health`

Returns `{ "ok": true }`.

## Project Structure

```text
redpull/
├── public/
│   ├── index.html   # Web UI layout
│   ├── style.css    # Ambient background, animations, reduced-motion rules
│   └── app.js       # Client state, analytics, filtering, and exports
├── src/
│   ├── reddit.js    # Parallel fetcher, retry/backoff, fallback, and cache
│   ├── server.js    # Static + API HTTP server
│   └── cli.js       # Command-line interface
└── package.json
```

## License

Made by [bedanta.space](https://bedanta.space).
