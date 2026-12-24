import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const seedProjects = [
  {
    id: "video-analyzer",
    title: "Video Analyzer",
    repoUrl: "https://github.com/example/video-analyzer.git",
    status: "done",
    favorite: false,
    favoriteOrder: null,
  },
  {
    id: "music-piper",
    title: "Music Piper",
    repoUrl: "https://github.com/example/music-piper.git",
    status: "done",
    favorite: false,
    favoriteOrder: null,
  },
  {
    id: "water-blogger",
    title: "Water Blogger",
    repoUrl: "https://github.com/example/water-blogger.git",
    status: "done",
    favorite: false,
    favoriteOrder: null,
  },
  {
    id: "fitness-log",
    title: "Fitness Log",
    repoUrl: "https://github.com/example/fitness-log.git",
    status: "done",
    favorite: false,
    favoriteOrder: null,
  },
  {
    id: "watcher",
    title: "Watcher",
    repoUrl: "https://github.com/example/watcher.git",
    status: "done",
    favorite: false,
    favoriteOrder: null,
  },
  {
    id: "invoice-dashboard",
    title: "Invoice Dashboard",
    repoUrl: "https://github.com/your-username/invoice-dashboard",
    status: "pending",
    favorite: false,
    favoriteOrder: null,
  },
  {
    id: "cli-repo-reporter",
    title: "CLI Repo Reporter",
    repoUrl: "https://github.com/your-username/repo-reporter",
    status: "pending",
    favorite: false,
    favoriteOrder: null,
  },
  {
    id: "changelog-generator",
    title: "Changelog Generator",
    repoUrl: "https://github.com/your-username/changelog-generator",
    status: "pending",
    favorite: false,
    favoriteOrder: null,
  },
];

const dataFile = process.env.REPODECK_TEST_DATA ?? "";

test.use({ viewport: { width: 1280, height: 900 } });

async function resetProjects(projects: object[] = seedProjects) {
  await mkdir(path.dirname(dataFile), { recursive: true });
  await writeFile(dataFile, JSON.stringify(projects), "utf8");
}

async function stabilize(page: Page) {
  await page.waitForLoadState("domcontentloaded");
  await expect(page.locator("#project-grid")).toBeVisible();
  await page.waitForTimeout(300);
}

const gitHubRepo = (id: number, name: string, extra: object = {}) => ({
  id,
  name,
  html_url: `https://github.com/example/${name}`,
  description: null,
  homepage: "",
  fork: false,
  archived: false,
  private: false,
  ...extra,
});

async function mockGitHub(page: Page, repos: object[]) {
  await page.route("https://api.github.com/users/example/repos*", (route) => {
    const pageNumber = Number(new URL(route.request().url()).searchParams.get("page"));
    return route.fulfill({ json: repos.slice((pageNumber - 1) * 100, pageNumber * 100) });
  });
}

async function openManualForm(page: Page) {
  await page.locator("#add-project-button").click();
  await page.getByRole("button", { name: "By hand" }).click();
}

test.beforeEach(async ({ page }) => {
  // Never use the real GitHub login of whoever runs the tests.
  await page.route("**/api/github/accounts", (route) => route.fulfill({ json: [] }));
  await resetProjects();
});

test.describe("Projects UI", () => {
  test("loads pending view with three cards and plain github links", async ({ page }) => {
    await page.goto("/");
    await stabilize(page);

    await expect(page.locator(".project-card")).toHaveCount(3);
    await expect(page.locator(".project-github-link")).toHaveCount(3);
    await expect(page.locator(".project-tickbox")).toHaveCount(3);
    await expect(page.locator("#open-manager-button")).toBeVisible();
  });

  test("theme toggle persists after reload", async ({ page }) => {
    await page.goto("/");

    const toggle = page.locator("#theme-toggle");
    await toggle.click();
    await stabilize(page);
    await expect(page.locator("body")).toHaveClass(/dark/);

    await page.reload();
    await stabilize(page);
    await expect(toggle).toBeChecked();
  });

  test("pending card confirmation moves project to done", async ({ page }) => {
    await page.goto("/");
    await stabilize(page);

    await page.locator('.project-tickbox[data-project-id="invoice-dashboard"]').click();
    await expect(page.locator("#done-confirm-modal")).toBeVisible();
    await page.locator("#confirm-done-yes").click();
    await stabilize(page);

    await expect(page.locator(".project-card")).toHaveCount(2);
    await page.locator("#status-toggle").click();
    await stabilize(page);
    await expect(page.locator(".project-card")).toHaveCount(6);
  });

  test("pending card confirmation can be cancelled", async ({ page }) => {
    await page.goto("/");
    await stabilize(page);

    await page.locator('.project-tickbox[data-project-id="invoice-dashboard"]').click();
    await expect(page.locator("#done-confirm-modal")).toBeVisible();
    await page.locator("#confirm-done-no").click();
    await stabilize(page);

    await expect(page.locator(".project-card")).toHaveCount(3);
  });

  test("pending checkbox shows tick preview on hover", async ({ page }) => {
    await page.goto("/");
    await stabilize(page);

    const tickbox = page.locator('.project-tickbox[data-project-id="invoice-dashboard"]');
    await tickbox.hover();
    await page.waitForTimeout(250);

    const preview = await tickbox.evaluate((element) => {
      const shortStroke = element.querySelector(".tick-stroke--short");
      const longStroke = element.querySelector(".tick-stroke--long");
      if (!shortStroke || !longStroke) {
        throw new Error("Missing tick stroke element");
      }

      return {
        beforeOpacity: getComputedStyle(shortStroke).opacity,
        afterOpacity: getComputedStyle(longStroke).opacity,
      };
    });

    expect(preview.beforeOpacity).toBe("1");
    expect(preview.afterOpacity).toBe("1");
  });

  test("favorite toggle and manager dialog work", async ({ page }) => {
    await page.goto("/");
    await stabilize(page);

    await page.locator("#open-manager-button").click();
    await expect(page.locator("#manager-modal")).toBeVisible();

    await page.locator('.manager-favorite-input[data-project-id="invoice-dashboard"]').click();
    await stabilize(page);
    await expect(page.locator('.manager-favorite-input[data-project-id="invoice-dashboard"]')).toBeChecked();

    await expect(page.locator("#project-manager-list .project-manager-row")).toHaveCount(8);
    await page.keyboard.press("Escape");
    await stabilize(page);
    await expect(page.locator(".project-card").first()).toContainText("Invoice Dashboard");
  });

  test("plus button opens add dialog while repo manager button opens manager", async ({ page }) => {
    await page.goto("/");
    await stabilize(page);

    await page.locator("#add-project-button").click();
    await expect(page.locator("#add-project-modal")).toBeVisible();
    await expect(page.locator("#manager-modal")).toHaveCount(0);
    await page.locator("#close-add-project-button").click();

    await page.locator("#open-manager-button").click();
    await expect(page.locator("#manager-modal")).toBeVisible();
  });

  test("a repo added by hand appears on the board and in the manager", async ({ page }) => {
    await page.goto("/");
    await stabilize(page);

    await openManualForm(page);
    await page.locator("#quick-project-title-input").fill("Fresh Repo");
    await page.locator("#quick-project-repo-input").fill("github.com/example/fresh-repo");
    await page.getByRole("button", { name: "Save repo" }).click();
    await expect(page.locator("#add-project-modal")).toHaveCount(0);
    await expect(page.locator(".project-card")).toHaveCount(4);
    await expect(page.getByRole("link", { name: "Open Fresh Repo on GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/example/fresh-repo"
    );

    await page.locator("#open-manager-button").click();
    await expect(page.locator("#project-manager-list .project-manager-row")).toHaveCount(9);
  });

  test("switching the theme finishes quickly and only animates the switch", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".project-card")).toHaveCount(3);
    const result = await page.evaluate(async () => {
      document.querySelector<HTMLInputElement>("#theme-toggle")?.click();
      await new Promise(requestAnimationFrame);
      const transitions = document.getAnimations().filter((animation) => animation instanceof CSSTransition);
      // The rocket flies after the switch has finished, so it is timed on its own.
      const rocket = document.querySelector(".spaceship");
      const isRocket = ({ effect }: Animation) => (effect as KeyframeEffect).target === rocket;
      const delays = transitions.filter(isRocket).map(({ effect }) => Number(effect?.getComputedTiming().delay));
      const inSwitch = (target?: Element | null) => Boolean(target?.closest(".theme-switch"));
      return {
        rocketDelay: Math.min(...delays),
        longest: Math.max(...transitions.filter((animation) => !isRocket(animation)).map(({ effect }) => Number(effect?.getComputedTiming().endTime))),
        outsideSwitch: transitions.filter(({ effect }) => !inSwitch((effect as KeyframeEffect).target)).length,
      };
    });
    expect(result.longest).toBeGreaterThan(0);
    expect(result.longest).toBeLessThanOrEqual(300);
    expect(result.outsideSwitch).toBe(0);
    expect(result.rocketDelay).toBeGreaterThanOrEqual(result.longest);
  });

  test("card labels appear on hover and stay inside the card", async ({ page }) => {
    await page.goto("/");
    await stabilize(page);
    const card = page.locator('.project-card[data-project-id="invoice-dashboard"]');
    for (const [control, label] of [
      [".heart-container", "Add to favorites"],
      [".project-github-link", "Open on GitHub"],
      [".project-edit-button", "Rename or edit"],
      [".project-tickbox", "Mark as done"],
    ]) {
      const tip = card.locator(`${control} > .tip`);
      await expect(tip).toBeHidden();
      await card.locator(control).hover();
      await expect(tip).toBeVisible();
      await expect(tip).toHaveText(label);
      const inside = await tip.evaluate((element) => {
        const tipBox = element.getBoundingClientRect();
        const cardBox = element.closest(".project-card")?.getBoundingClientRect();
        return (
          cardBox !== undefined &&
          tipBox.left >= cardBox.left &&
          tipBox.right <= cardBox.right &&
          tipBox.top >= cardBox.top &&
          tipBox.bottom <= cardBox.bottom
        );
      });
      expect(inside).toBe(true);
    }
  });

  test("repos can be renamed and given a live link from both views", async ({ page }) => {
    await page.goto("/");
    const dialog = page.locator("#edit-repo-modal");

    await page.getByRole("button", { name: "Edit Invoice Dashboard" }).click();
    await expect(dialog.getByLabel("Title")).toBeFocused();
    await dialog.getByLabel("Title").fill("Billing");
    await dialog.getByLabel("Live link").fill("not a link");
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(dialog.getByRole("alert")).toContainText("valid live link");
    await dialog.getByLabel("Live link").fill("billing.example.com");
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Billing" })).toBeVisible();
    const liveLink = page.getByRole("link", { name: "Open the live site of Billing" });
    await expect(liveLink).toHaveAttribute("href", "https://billing.example.com");

    await page.getByRole("button", { name: "Edit Billing" }).click();
    await dialog.getByLabel("Live link").fill("");
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(liveLink).toHaveCount(0);

    await page.locator("#status-toggle").click();
    await page.getByRole("button", { name: "Edit Music Piper" }).click();
    await dialog.getByLabel("Title").fill("Piper");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Piper", exact: true })).toBeVisible();
  });

  test("the API only accepts web addresses as live links", async ({ request }) => {
    const response = await request.patch("/api/projects/invoice-dashboard", {
      data: { liveUrl: "javascript:alert(1)" },
    });
    expect(response.status()).toBe(400);
  });

  test("the status menu works with the mouse and the keyboard", async ({ page }) => {
    await page.goto("/");
    await page.locator("#open-manager-button").click();
    const row = page.locator('.project-manager-row[data-project-id="invoice-dashboard"]');
    const button = row.locator(".manager-status-select button");

    await button.click();
    await row.getByRole("option", { name: "Done" }).click();
    await expect(button).toHaveText("Done");
    await expect(page.locator("#project-count")).toHaveText("2 pending · 6 done");

    await button.press("ArrowUp");
    await expect(row.getByRole("option", { name: "Done" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(row.getByRole("listbox")).toBeHidden();
    await expect(page.locator("#manager-modal")).toBeVisible();
    await expect(button).toBeFocused();

    await page.keyboard.press("ArrowDown");
    await expect(row.getByRole("option", { name: "Done" })).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Enter");
    await expect(button).toHaveText("Pending");
    await expect(page.locator("#project-count")).toHaveText("3 pending · 5 done");
  });

  test("the title is filled in from the link until it is typed by hand", async ({ page }) => {
    await page.goto("/");
    await openManualForm(page);
    const title = page.locator("#quick-project-title-input");
    const link = page.locator("#quick-project-repo-input");
    await link.pressSequentially("https://github.com/example/my-repo.git");
    await expect(title).toHaveValue("my-repo");
    await title.fill("My own title");
    await link.fill("github.com/example/other");
    await expect(title).toHaveValue("My own title");
  });

  test("search filters visible cards", async ({ page }) => {
    await page.goto("/");
    await stabilize(page);

    await page.locator("#project-search-input").fill("invoice");
    await stabilize(page);
    await expect(page.locator(".project-card")).toHaveCount(1);
    await expect(page.locator(".project-card")).toContainText("Invoice Dashboard");
  });

  test("search filters on first letter and is case insensitive", async ({ page }) => {
    await page.goto("/");
    await stabilize(page);

    await page.locator("#project-search-input").fill("i");
    await stabilize(page);
    await expect(page.locator(".project-card")).toHaveCount(2);

    await page.locator("#project-search-input").fill("INVOICE");
    await stabilize(page);
    await expect(page.locator(".project-card")).toHaveCount(1);
    await expect(page.locator(".project-card")).toContainText("Invoice Dashboard");
  });

  test("duplicate titles and repo links are rejected", async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await page.goto("/");
    await stabilize(page);

    await openManualForm(page);
    await page.locator("#quick-project-title-input").fill("invoice dashboard");
    await page.locator("#quick-project-repo-input").fill("https://github.com/example/new-project");
    await page.getByRole("button", { name: "Save repo" }).click();
    await expect(page.locator("#quick-manager-feedback")).toContainText("already exists");

    await page.locator("#quick-project-title-input").fill("Fresh Project");
    await page.locator("#quick-project-repo-input").fill("https://github.com/YOUR-USERNAME/INVOICE-DASHBOARD.git/");
    await page.getByRole("button", { name: "Save repo" }).click();
    await expect(page.locator("#quick-manager-feedback")).toContainText("repo link already exists");

    await page.locator("#quick-project-repo-input").fill("not a link");
    await page.getByRole("button", { name: "Save repo" }).click();
    await expect(page.locator("#quick-manager-feedback")).toContainText("valid repo link");
    expect(pageErrors).toEqual([]);
  });

  test("repos can be imported from GitHub", async ({ page }) => {
    await mockGitHub(page, [
      gitHubRepo(1, "alpha", { description: "First repo", homepage: "alpha.example.com" }),
      gitHubRepo(2, "beta"),
      gitHubRepo(3, "gamma", { fork: true }),
      gitHubRepo(4, "invoice-dashboard", { html_url: "https://github.com/your-username/invoice-dashboard" }),
    ]);
    await page.goto("/");
    await stabilize(page);

    await page.locator("#add-project-button").click();
    await page.locator("#github-username-input").fill("@example");
    await page.getByRole("button", { name: "Find repos" }).click();

    const list = page.locator("#github-repo-list");
    await expect(list.locator("li")).toHaveCount(4);
    await expect(list.locator("li").nth(3)).toContainText("On your board");
    await expect(list.locator("li").nth(3).locator("input")).toBeDisabled();

    await page.locator("#github-repo-filter").fill("first");
    await expect(list.locator("li")).toHaveCount(1);
    await page.locator("#github-repo-filter").fill("");

    await page.locator("#select-all-repos").check();
    await expect(page.locator("#add-selected-repos")).toHaveText("Add 3 repos");
    await list.locator("li").nth(2).locator("input").uncheck();
    await page.locator("#github-status-input").click();
    await page.getByRole("option", { name: "Done" }).click();
    await page.locator("#add-selected-repos").click();

    await expect(page.locator("#add-project-modal")).toHaveCount(0);
    await expect(page.locator("#project-count")).toHaveText("3 pending · 7 done");
    await page.locator("#status-toggle").click();
    await expect(page.getByRole("link", { name: "Open the live site of alpha" })).toHaveAttribute(
      "href",
      "https://alpha.example.com"
    );
    await expect(page.getByRole("link", { name: /^Open the live site/ })).toHaveCount(1);

    await page.locator("#add-project-button").click();
    await expect(page.locator("#github-username-input")).toHaveValue("example");
  });

  test("private repos are only offered for signed-in accounts", async ({ page }) => {
    await page.route("**/api/github/accounts", (route) => route.fulfill({ json: ["Example"] }));
    await page.route("**/api/github/repos?username=*", (route) =>
      route.fulfill({ json: [gitHubRepo(1, "alpha"), gitHubRepo(2, "hidden", { private: true })] })
    );
    await mockGitHub(page, [gitHubRepo(1, "alpha")]);
    await page.goto("/");
    await page.locator("#add-project-button").click();
    const privateOption = page.locator("#include-private-repos");
    const list = page.locator("#github-repo-list li");

    await page.locator("#github-username-input").fill("someone-else");
    await expect(privateOption).toHaveCount(0);
    await page.locator("#github-username-input").fill("example");
    await expect(privateOption).not.toBeChecked();
    await page.getByRole("button", { name: "Find repos" }).click();
    await expect(list).toHaveCount(1);

    await privateOption.check();
    await expect(list).toHaveCount(0);
    await page.getByRole("button", { name: "Find repos" }).click();
    await expect(list).toHaveCount(2);
    await expect(list.nth(1)).toContainText("Private");
    await list.nth(1).locator("input").check();
    await page.locator("#add-selected-repos").click();
    await expect(page.getByRole("heading", { name: "hidden" })).toBeVisible();
  });

  test("the API refuses other addresses and accounts that aren't signed in", async ({ request }) => {
    const otherSite = await request.get("/api/projects", { headers: { Host: "example.com" } });
    expect(otherSite.status()).toBe(403);
    const otherAccount = await request.get("/api/github/repos?username=--help");
    expect(otherAccount.status()).toBe(502);
    expect(await otherAccount.text()).toContain("isn't signed in");
  });

  test("imports every page of a long GitHub account", async ({ page }) => {
    await mockGitHub(
      page,
      Array.from({ length: 130 }, (_, index) => gitHubRepo(index + 1, `repo-${index + 1}`))
    );
    await page.goto("/");
    await page.locator("#add-project-button").click();
    await page.locator("#github-username-input").fill("example");
    await page.getByRole("button", { name: "Find repos" }).click();
    await expect(page.locator("#github-repo-list li")).toHaveCount(130);
  });

  test("explains an unknown GitHub user and a reached limit", async ({ page }) => {
    let status = 404;
    await page.route("https://api.github.com/**", (route) => route.fulfill({ status, json: {} }));
    await page.goto("/");
    await page.locator("#add-project-button").click();
    await page.locator("#github-username-input").fill("nobody-here");
    await page.getByRole("button", { name: "Find repos" }).click();
    await expect(page.locator("#github-import-feedback")).toContainText('no user called "nobody-here"');

    status = 403;
    await page.getByRole("button", { name: "Find repos" }).click();
    await expect(page.locator("#github-import-feedback")).toContainText("limit for lookups has been reached");
  });

  test("repos can be edited in the manager", async ({ page }) => {
    await page.goto("/");
    await page.locator("#open-manager-button").click();

    const row = page.locator('.project-manager-row[data-project-id="invoice-dashboard"]');
    await row.getByRole("button", { name: "Edit Invoice Dashboard" }).click();
    await row.getByLabel("Title").fill("Fitness Log");
    await row.getByRole("button", { name: "Save" }).click();
    await expect(row.getByRole("alert")).toContainText("already exists");

    await row.getByLabel("Title").fill("Billing");
    await row.getByLabel("Repo link").fill("github.com/example/billing");
    await row.getByRole("button", { name: "Save" }).click();
    await expect(row.getByRole("heading")).toHaveText("Billing");
    await expect(row.getByRole("link")).toHaveAttribute("href", "https://github.com/example/billing");
  });

  test("removing a repo asks first", async ({ page }) => {
    await page.goto("/");
    await page.locator("#open-manager-button").click();

    const row = page.locator('.project-manager-row[data-project-id="invoice-dashboard"]');
    await page.getByRole("button", { name: "Remove Invoice Dashboard" }).click();
    await row.getByRole("button", { name: "Keep" }).click();
    await expect(page.locator(".project-manager-row")).toHaveCount(8);

    await page.getByRole("button", { name: "Remove Invoice Dashboard" }).click();
    await row.locator(".manager-confirm-delete").click();
    await expect(page.locator(".project-manager-row")).toHaveCount(7);
  });

  for (const size of [
    { width: 1280, height: 800 },
    { width: 375, height: 667 },
  ]) {
    test(`dialogs fit the screen at ${size.width}px`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto("/");
      await stabilize(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

      await page.locator("#open-manager-button").click();
      await expect(page.locator("#manager-heading")).toBeInViewport({ ratio: 1 });
      await expect(page.locator("#manager-add-button")).toBeInViewport({ ratio: 1 });
      const backdrop = await page.locator(".modal__backdrop").boundingBox();
      expect(backdrop?.y).toBe(0);
      expect(backdrop?.height).toBe(size.height);

      await page.locator("#manager-add-button").click();
      await expect(page.locator("#manager-modal")).toHaveCount(0);
      await expect(page.locator("#add-project-heading")).toBeInViewport({ ratio: 1 });
      await expect(page.locator("#github-username-input")).toBeFocused();
      await page.getByRole("button", { name: "By hand" }).click();
      await expect(page.getByRole("button", { name: "Save repo" })).toBeInViewport({ ratio: 1 });
    });
  }

  test("closing a dialog returns focus to the button that opened it", async ({ page }) => {
    await page.goto("/");
    await stabilize(page);
    await page.locator("#open-manager-button").click();
    await page.keyboard.press("Shift+Tab");
    await expect(page.locator("#manager-modal :focus")).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(page.locator("#open-manager-button")).toBeFocused();
  });

  test("an empty board offers to add repos", async ({ page }) => {
    await resetProjects([]);
    await page.goto("/");
    await page.locator(".empty-state").getByRole("button", { name: "Add repos" }).click();
    await expect(page.locator("#add-project-modal")).toBeVisible();
  });

  test("the account switch filters the board and is remembered", async ({ page }) => {
    const repo = (id: string, owner: string, status: string) => ({
      id,
      title: id,
      repoUrl: `https://github.com/${owner}/${id}`,
      status,
    });
    await resetProjects([
      repo("one", "First", "pending"),
      repo("two", "first", "done"),
      repo("three", "Second", "pending"),
      repo("four", "Second", "pending"),
    ]);
    await page.goto("/");
    const accounts = page.locator("#account-switch button");
    await expect(accounts).toHaveText(["All", "First", "Second"]);
    await expect(page.locator(".project-card")).toHaveCount(3);

    await accounts.nth(1).click();
    await expect(page.locator(".project-card h2")).toHaveText(["one"]);
    await expect(page.locator("#project-count")).toHaveText("1 pending · 1 done");
    await page.reload();
    await expect(accounts.nth(1)).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".project-card")).toHaveCount(1);

    // Adding a repo from another account shows it straight away.
    await openManualForm(page);
    await page.locator("#quick-project-repo-input").fill("github.com/Third/five");
    await page.getByRole("button", { name: "Save repo" }).click();
    await expect(page.getByRole("heading", { name: "five" })).toBeVisible();
    await expect(accounts.first()).toHaveAttribute("aria-pressed", "true");
  });

  test("a board with one account has no account switch", async ({ page }) => {
    await resetProjects([
      { id: "one", title: "one", repoUrl: "https://github.com/First/one", status: "pending" },
      { id: "two", title: "two", repoUrl: "https://github.com/first/two", status: "pending" },
    ]);
    await page.goto("/");
    await expect(page.locator(".project-card")).toHaveCount(2);
    await expect(page.locator("#account-switch")).toHaveCount(0);
  });

  test("search points to matches in the other view", async ({ page }) => {
    await page.goto("/");
    await page.locator("#project-search-input").fill("music");
    await expect(page.locator(".empty-state")).toContainText("No pending repos match “music”.");
    await page.getByRole("button", { name: "Show 1 done" }).click();
    await expect(page.locator(".project-card")).toContainText("Music Piper");
  });

  test("a stopped API is explained and can be retried", async ({ page }) => {
    let down = true;
    await page.route("**/api/projects", (route) => (down ? route.abort() : route.continue()));
    await page.goto("/");
    await expect(page.locator("#api-status")).toContainText("Can't reach the RepoDeck API");
    down = false;
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.locator(".project-card")).toHaveCount(3);
    await expect(page.locator("#api-status")).toHaveCount(0);
  });

  test("the API keeps every change made at the same time", async ({ request }) => {
    await Promise.all(
      seedProjects.map(({ id }) => request.patch(`/api/projects/${id}`, { data: { favorite: true } }))
    );
    const saved = JSON.parse(await readFile(dataFile, "utf8")) as { favorite: boolean; favoriteOrder: number }[];
    expect(saved.every((project) => project.favorite)).toBe(true);
    expect(new Set(saved.map((project) => project.favoriteOrder)).size).toBe(seedProjects.length);
  });

  test("the API refuses changes that aren't JSON", async ({ request }) => {
    const response = await request.post("/api/projects", { headers: { "Content-Type": "text/plain" }, data: "{}" });
    expect(response.status()).toBe(415);
  });

  test("favorites are ordered by like time", async ({ page }) => {
    await page.goto("/");
    await stabilize(page);

    await page.locator('.project-favorite-toggle .checkbox[data-project-id="invoice-dashboard"]').click();
    await stabilize(page);
    await page.locator('.project-favorite-toggle .checkbox[data-project-id="cli-repo-reporter"]').click();
    await stabilize(page);

    await expect(page.locator(".project-card").nth(0)).toContainText("Invoice Dashboard");
    await expect(page.locator(".project-card").nth(1)).toContainText("CLI Repo Reporter");
  });

  test("github icon keeps the same bottom offset in pending and done cards", async ({ page }) => {
    await page.goto("/");
    await stabilize(page);

    const pendingMetrics = await page.locator(".project-card").first().evaluate((card) => {
      const icon = card.querySelector(".project-github-link");
      if (!icon) {
        throw new Error("Missing pending github link");
      }

      const cardRect = card.getBoundingClientRect();
      const iconRect = icon.getBoundingClientRect();

      return {
        bottomOffset: Math.round((cardRect.bottom - iconRect.bottom) * 100) / 100,
        leftOffset: Math.round((iconRect.left - cardRect.left) * 100) / 100,
      };
    });

    await page.locator("#status-toggle").click();
    await stabilize(page);

    const doneMetrics = await page.locator(".project-card").first().evaluate((card) => {
      const icon = card.querySelector(".project-github-link");
      if (!icon) {
        throw new Error("Missing done github link");
      }

      const cardRect = card.getBoundingClientRect();
      const iconRect = icon.getBoundingClientRect();

      return {
        bottomOffset: Math.round((cardRect.bottom - iconRect.bottom) * 100) / 100,
        leftOffset: Math.round((iconRect.left - cardRect.left) * 100) / 100,
      };
    });

    expect(Math.abs(pendingMetrics.bottomOffset - doneMetrics.bottomOffset)).toBeLessThanOrEqual(1);
    expect(Math.abs(pendingMetrics.leftOffset - doneMetrics.leftOffset)).toBeLessThanOrEqual(1);
  });

  test("page shell does not shift horizontally when scrollbar state changes", async ({ page }) => {
    await page.goto("/");
    await stabilize(page);

    const pendingLeft = await page.locator(".hero").evaluate((element) => {
      return Math.round(element.getBoundingClientRect().left * 100) / 100;
    });

    await page.locator("#status-toggle").click();
    await stabilize(page);

    const doneLeft = await page.locator(".hero").evaluate((element) => {
      return Math.round(element.getBoundingClientRect().left * 100) / 100;
    });

    expect(Math.abs(pendingLeft - doneLeft)).toBeLessThanOrEqual(1);
  });
});
