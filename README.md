# FounderOS

An open-source startup intelligence hub bringing **9 free public Mindcase datasets** into 7 interactive, fast, searchable trackers.

Built with **React 19**, **TypeScript**, **Tailwind CSS v4**, **Recharts**, and **Vite**.

## Trackers Included

1. **Tank** — Shark Tank India Seasons 1–5: on-air deals vs. closed reality, Shark scorecards, company status, and founder LinkedIn links.
2. **Funding** — Indian startup venture rounds, funded companies, exits, and verified founder moves.
3. **YC** — Y Combinator founders (2020 to Fall 2026 batches) with work emails and one-click copy.
4. **Jobs** — Daily live AI, ML, GenAI, and Data Science jobs across Indian metros and Remote.
5. **Directories** — Launch platforms, AI directories, and MCP listings with Domain Rating and 3-month traffic trends.
6. **Launches** — 2026 product launches on X ranked by breakout reach (`vsUsual`), video formats, and transcripts.
7. **Alumni** — OpenAI & Anthropic alumni trajectories, tenure, founded startups, and 2026 rounds.

## Quick Start

```bash
git clone https://github.com/itstheanurag/founderos.git
cd founderos
npm install
npm run dev
```

## Syncing Fresh Data

1. Copy `.env.example` to `.env` and add your free Mindcase API key (`MINDCASE_API_KEY=mk_live_...`).
2. Run:

```bash
npm run sync
```

All 9 configured endpoints are free (`₹0` per row). Snapshots are saved to `public/data/`.

## Build

```bash
npm run build
```

## License

MIT © [Anurag](https://github.com/itstheanurag)
