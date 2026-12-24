# RepoDeck

A board for keeping track of your repositories. Each repo is a card: mark it as pending or done, favorite the ones that matter, and open it on GitHub in one click.

![The RepoDeck board showing pending repos as coloured cards](docs/screenshots/board.jpg)

## How it flows

![Four steps: pending repos, adding repos from GitHub, marking it as done, and the finished list](docs/screenshots/flow.jpg)

1. **See what's pending.** The board opens on the last view you used.
2. **Add repos.** Enter a GitHub username and tick the repos you want, or paste a link by hand.
3. **Mark it as done.** Tick the card and confirm.
4. **Look back.** Flip the switch to see your finished repos.

## Features

- **GitHub import.** Lists any account's public repos and adds the ones you pick in one go. No login needed.
- **Favorites.** Liked repos move to the front, in the order you liked them.
- **Live links.** A repo with a live site gets a second icon that opens it. Imports pick the link up from GitHub.
- **Rename anything.** The pencil on each card changes its title and links.
- **Search.** Filters the cards as you type.
- **Repo manager.** Edit, favorite, move or remove any repo from one list.
- **No duplicates.** A title or link that's already on the board is rejected.
- **Light and dark.** Follows your system until you choose, then remembers your choice.

![The finished repos in dark mode](docs/screenshots/dark.jpg)

## Run it locally

You need Node.js 18 or later.

```bash
git clone https://github.com/Namans12/RepoDeck.git
cd RepoDeck
npm install
npm start
```

This starts the API and the app together and opens the board in your browser. Press `Ctrl+C` to stop both.

The board comes with my own repos. To start with an empty one, delete `server/data/projects.json`, then add yours from the **+** button.

## How it works

```mermaid
flowchart LR
    A["React app"] -->|"fetch"| B["Node API<br/>localhost:3001"]
    B -->|"read and write"| C["server/data/projects.json"]
    A -->|"public repos"| D["GitHub API"]
```

RepoDeck runs entirely on your machine. The API uses only Node's built-in modules and saves to one JSON file, so there's no database or account to set up. The API only accepts connections from your own computer.

The import asks GitHub for public repos directly from your browser. GitHub limits how many lookups you can make per hour without a login, and RepoDeck tells you when to try again if you reach it.

| Request | What it does |
|---|---|
| `GET /api/projects` | Lists every repo |
| `POST /api/projects` | Adds a repo |
| `POST /api/projects/import` | Adds several repos and skips ones already on the board |
| `PATCH /api/projects/:id` | Updates a repo |
| `DELETE /api/projects/:id` | Removes a repo |

**Built with** React 19, TypeScript, Vite, Node.js and Playwright.

## Commands

| Command | What it does |
|---|---|
| `npm start` | Starts the API and the app |
| `npm run server` | Starts only the API |
| `npm run dev` | Starts only the app |
| `npm run build` | Type-checks and builds for production |
| `npm run lint` | Runs ESLint |
| `npm run test:ui` | Runs the Playwright tests |
| `npm run validate` | Runs the linter, type check and tests |

Run `npx playwright install chromium` once before the tests. They use their own ports and data, so they never touch your board.

To change where things run or are saved, set `API_PORT` (default `3001`) or `REPODECK_DATA` (path to the JSON file).

## Where things are

| Path | Contents |
|---|---|
| [`src/App.tsx`](src/App.tsx) | The board, search and theme |
| [`src/components/`](src/components) | Cards and dialogs |
| [`src/api/`](src/api) | Calls to the RepoDeck API and GitHub |
| [`src/hooks/useProjects.ts`](src/hooks/useProjects.ts) | Loading and saving repos |
| [`server/server.mjs`](server/server.mjs) | The API |
| [`tests/ui.spec.ts`](tests/ui.spec.ts) | UI tests |

## Status

RepoDeck works as a local tool and isn't hosted anywhere. No further features are planned.
