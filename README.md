# RepoDeck

A board for keeping track of your repositories. Each repo is a card: mark it as pending or done, favourite the ones that matter, and open it on GitHub in one click.

![The RepoDeck board showing pending repos as coloured cards](docs/screenshots/board.jpg)

## How it flows

![Four steps: pending repos, adding a repo, marking it as done, and the finished list](docs/screenshots/flow.jpg)

1. **See what's pending.** The board opens on the last view you used.
2. **Add a repo.** Give it a title, a link and a status.
3. **Mark it as done.** Tick the card and confirm.
4. **Look back.** Flip the switch to see your finished repos.

## Features

- **Favourites.** Liked repos move to the front, in the order you liked them.
- **Search.** Filters the cards as you type.
- **Repo manager.** Change the status or favourite of any repo, or delete it, from one list.
- **No duplicates.** A title or link that's already on the board is rejected.
- **Light and dark.** Your theme is remembered between visits.

![The finished repos in dark mode](docs/screenshots/dark.jpg)

## Run it locally

You need Node.js 18 or later.

```bash
git clone https://github.com/Namans12/RepoDeck.git
cd RepoDeck
npm install
```

Then start the API and the app in two terminals:

```bash
npm run server
```

```bash
npm run dev
```

Open the address that `npm run dev` prints, usually `http://localhost:5173`.

The board starts with sample repos. Add your own from the **+** button and remove the samples in the repo manager.

## How it works

```mermaid
flowchart LR
    A["React app"] -->|"fetch"| B["Node API<br/>localhost:3001"]
    B -->|"read and write"| C["server/data/projects.json"]
```

RepoDeck runs entirely on your machine. The API uses only Node's built-in modules and saves to one JSON file, so there's no database or account to set up. It stores the links you add and doesn't connect to the GitHub API.

| Request | What it does |
|---|---|
| `GET /api/projects` | Lists every repo |
| `POST /api/projects` | Adds a repo |
| `PATCH /api/projects/:id` | Updates a repo |
| `DELETE /api/projects/:id` | Removes a repo |

**Built with** React 19, TypeScript, Vite, Node.js and Playwright.

## Commands

| Command | What it does |
|---|---|
| `npm run server` | Starts the API |
| `npm run dev` | Starts the app |
| `npm run build` | Type-checks and builds for production |
| `npm run lint` | Runs ESLint |
| `npm run test:ui` | Runs the Playwright tests |

Run `npx playwright install chromium` once before the tests, and stop the API and app first, because the tests start their own.

> **The tests replace `server/data/projects.json` with sample data.** Back it up first if you've added your own repos.

## Where things are

| Path | Contents |
|---|---|
| [`src/App.tsx`](src/App.tsx) | The board, search and theme |
| [`src/components/`](src/components) | Cards and dialogs |
| [`src/hooks/useProjects.ts`](src/hooks/useProjects.ts) | Loading and saving repos |
| [`server/server.mjs`](server/server.mjs) | The API |
| [`tests/ui.spec.ts`](tests/ui.spec.ts) | UI tests |

## Status

RepoDeck works as a local tool and isn't hosted anywhere. No further features are planned.
