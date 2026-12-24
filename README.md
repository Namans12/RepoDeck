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
- **Private repos.** If you use [GitHub's `gh` tool](https://cli.github.com), tick **Include private** to import your own private repos too.
- **More than one account.** Switch the board between all your GitHub accounts or just one.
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

Your board starts empty. Add your repos from the **+** button.

To import private repos, sign in once with `gh auth login`. RepoDeck finds the accounts you're signed in to and offers them in the import.

## How it works

```mermaid
flowchart LR
    A["React app"] -->|"fetch"| B["Node API<br/>localhost:3001"]
    B -->|"read and write"| C["~/.repodeck/projects.json"]
    A -->|"public repos"| D["GitHub API"]
    B -->|"your private repos,<br/>with your gh login"| D
```

RepoDeck runs entirely on your machine. The API uses only Node's built-in modules and saves to one JSON file, so there's no database or account to set up. The API only accepts connections from your own computer.

Your board is saved in your home folder, outside the project, so private repos on it can't be committed by accident.

The import asks GitHub for public repos directly from your browser. For private repos, the API asks `gh` for its login and uses it only for that request. The login is never saved, logged or sent to the browser. GitHub limits how many lookups you can make per hour without a login, and RepoDeck tells you when to try again if you reach it.

| Request | What it does |
|---|---|
| `GET /api/projects` | Lists every repo |
| `POST /api/projects` | Adds a repo |
| `POST /api/projects/import` | Adds several repos and skips ones already on the board |
| `GET /api/github/accounts` | Lists the accounts signed in to `gh` |
| `GET /api/github/repos?username=` | Lists the repos a signed-in account owns, including private ones |
| `PATCH /api/projects/:id` | Updates a repo |
| `DELETE /api/projects/:id` | Removes a repo |

**Built with** React 19, TypeScript, Vite, Node.js and Playwright.

## Commands

| Command | What it does |
|---|---|
| `npm start` | Starts the API and the app |
| `npm run server` | Starts only the API |
| `npm run dev` | Starts the API and app for development |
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
| [`server/github.mjs`](server/github.mjs) | Listing private repos through `gh` |
| [`tests/ui.spec.ts`](tests/ui.spec.ts) | UI tests |

## Status

RepoDeck works as a local tool and isn't hosted anywhere. No further features are planned.
