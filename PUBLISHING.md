# Publishing guide

This is your guide to how the site gets built and how you publish to it.

## How the site is built

The site is an Astro static site hosted on GitHub Pages. Content comes from two places:

1. **Repo-owned pages.** Markdown files in `src/content/docs/` that you edit and commit. Writing, projects, reference notes, and the About page live here.
2. **Notion posts.** Rows in one Notion database called "Site Posts". Only rows with Status set to Published are pulled in.

Repository Markdown with `status: in-progress` is excluded from the generated site, navigation, and indexes. Keep private drafts outside this public repository.

Every build runs these steps on GitHub, in this order:

1. `scripts/sync-notion.mjs` copies Published rows into `src/content/docs/` as Markdown and downloads their images into `public/notion/`.
2. `scripts/check-content.mjs` scans every Markdown file for private or sensitive content. If it finds anything, the build stops and the live site stays as it was.
3. Astro builds the pages and Pagefind builds the search index.
4. The content checker scans public output, search data, and image metadata. GitHub Pages deploys only after it passes.

The synced Notion files are never committed to the repo. They exist only inside the build. Notion stays the single source for those posts, and unpublishing there is enough to remove a page.

A deployment build starts after changes land on `main`, once a day on a schedule, and when you run the workflow on `main`. Pull requests run the build and public checks without private secrets or deployment.

## One-time setup

### 1. Create the Site Posts database

In Notion, create a new full-page database named **Site Posts** with exactly these properties. Names and options are case sensitive.

| Property | Type | Options or notes |
|---|---|---|
| Title | Title | The default title column. You can leave it named "Name". |
| Status | Select | `Draft`, `Published`. Use a plain Select, not Notion's built-in Status type. |
| Images Reviewed | Checkbox | Required for posts that contain uploaded images. Check again after changing any image. |
| Section | Select | `Post`, `Writeup`, `Note`, `Project` |
| Category | Select | `Web & API Security`, `Active Directory`, `AI / LLM Security`, `Detection Engineering`, `Binary & Firmware` |
| Slug | Text | Optional. The last part of the URL. Left empty, it is made from the title. |
| Summary | Text | One sentence for the Writing list and search results. |
| Tags | Multi-select | Short tags. They are lowercased on the site. |
| Date | Date | Used for sorting. The site shows the year and month. |

Where a row ends up:

| Section | URL |
|---|---|
| Post | `/writing/<slug>/` |
| Note | `/notes/<slug>/` |
| Project | `/projects/<slug>/` |
| Writeup | `/writing/<slug>/` |

Category sets the topic filter on the Writing page. A post with no Category, or one that is not in the list above, is listed under All only.

### 2. Create the Notion integration

1. Go to `https://www.notion.so/profile/integrations` and create a new integration.
2. Type: **Internal**. Name it something like "Site sync".
3. Capabilities: tick **Read content** only. Leave update content, insert content, comments, and user information off.
4. Copy the integration secret. Treat it like a password. It goes into GitHub in step 4 and nowhere else.

### 3. Share only the Site Posts database with it

Open the Site Posts database, open the `...` menu, choose **Connections**, and add your integration.

Do this on the Site Posts database only. Do not add the integration to your workspace root, a parent page, or any other page. The integration can read everything under whatever you share with it, so keep Site Posts as a top-level page that has nothing private inside it.

### 4. Add the three repository secrets

In the GitHub repo: **Settings, Secrets and variables, Actions, New repository secret**.

| Secret | Value |
|---|---|
| `NOTION_TOKEN` | The integration secret from step 2. |
| `NOTION_DATABASE_ID` | The 32 character id in the database URL, between the last `/` and `?v=`. |
| `CONTENT_BLOCKLIST` | Comma separated terms that must never appear on the site, such as organization names. Example shape: `Name One,Name Two,codename`. |

The blocklist lives in a secret and production builds fail if it is empty.

### 5. Turn on GitHub Pages

**Settings, Pages, Build and deployment, Source: GitHub Actions.**

The site is configured for `https://aashraymt.github.io/`, so the repo must be named `aashraymt.github.io`.

### 6. Commit a lockfile

The workflow uses Node 24 and `npm ci --ignore-scripts`, which needs `package-lock.json`. Commit the updated lockfile whenever dependencies change.

## The publishing routine

1. Add a row to Site Posts and write the post in the page body. Do not repeat the title as a heading at the top.
2. Set Section, and Category if it is a writeup.
3. Fill in Summary, Tags, and Date.
4. Read it once more against the "never" list below.
5. Set Status to **Published**.
6. Wait for the daily run, or go to **Actions, Build and deploy site, Run workflow** to publish now.

Editing a published post works the same way: change it in Notion and wait for the next run.

Writing tips that keep the build green:

- Use Notion's code block for commands and output, and pick the language.
- Callout blocks become the site's callout boxes. A red callout is "danger", yellow or orange is "warning", green is "success", anything else is "info".
- Upload PNG, JPEG, GIF, or WebP images directly to Notion. Review each for names, hostnames, addresses, and credentials, then check **Images Reviewed**. Sync converts uploads to PNG and keeps the first frame of animations. External images and synced blocks are excluded.
- Do not type em dashes or en dashes. The check rejects them.

## How to unpublish

Set Status back to `Draft` (or delete the row), then run the workflow or wait for the daily run. The page and its images are gone after that deploy. Search engines and web archives may keep a copy for longer, so unpublishing is not a way to take back a leak.

## What the safety check blocks

`scripts/check-content.mjs` fails the build when any Markdown file contains:

- A public IPv4 address. Private ranges (10.x, 127.x, 172.16 to 172.31, 192.168.x) and the documentation ranges (192.0.2.x, 198.51.100.x, 203.0.113.x) are allowed.
- In Notion posts only: any IPv4 address at all outside a code block.
- An email address, except `@example.com`, `@example.org`, and addresses ending in `.htb`.
- A North American phone number.
- A hex string of 32 or more characters that is not part of a URL. This catches hashes, keys, and tokens.
- AWS access key ids, private key headers (`-----BEGIN`), Slack tokens, and GitHub tokens.
- Leftovers: `TODO(`, `{%`, and `file:///`.
- An em dash or en dash.
- Any term from your blocklist.

### Reading a failed run

Open **Actions**, click the failed run, open **Build and check content**, and expand the failed check. Public logs identify documents by an opaque file ID and report the rule and source line when available.

```text
file 0123456789ab:42  email address
```

Run the check locally to see repository paths. For a Notion post, run sync and the check locally with your private configuration. Inline allow markers are no longer supported.

If "Sync published posts from Notion" is the step that failed, the integration could not read the database or a page failed to convert. Check that the database is still shared with the integration and that both Notion secrets are correct.

GitHub pauses scheduled workflows after 60 days with no commits. If the daily run stops, press "Run workflow" once or push any commit.

## What must never go in Site Posts

The check is a backstop, not a reviewer. These never go in, even as a draft:

- Anything about a real organization's vulnerabilities, including the name of any organization you reported a finding to.
- Employer internals: detections, rule logic, tooling details, hostnames, screenshots, ticket contents, colleague names.
- Flags, answers, or full solutions for active Hack The Box content. Retired content only.
- Credentials of any kind: passwords, API keys, tokens, private keys, session cookies. This includes ones in screenshots.
- Your phone number, email address, home address, or visa details.

Keep Site Posts for finished public writing only. Private notes belong in a different Notion page that the integration cannot see.

## Running the site locally

Use Node 24.

```bash
npm install
npm run dev
```

Open the address that Astro prints. Without Notion variables set, the site shows repo-owned pages only.

Useful extras:

```bash
npm run check:content   # run the safety check
npm run build           # safety check, then the full build into dist/
npm run preview         # serve the built site
```

To use your private blocklist locally, copy `scripts/blocklist.example.txt` to `scripts/blocklist.private.txt` and put your real terms in it. That file is git-ignored.

To preview Notion posts locally, set `NOTION_TOKEN` and `NOTION_DATABASE_ID` in your terminal session and run `npm run sync:notion`. Do not commit the files it creates: anything with `source: notion` in its frontmatter, and the `public/notion/` folder. Run `git status` before you commit.

## Editing the repo-owned pages

- Pages are Markdown files in `src/content/docs/`. The path is the URL: `src/content/docs/projects/evo-fuzz.md` is served at `/projects/evo-fuzz/`.
- Each file starts with frontmatter: `title`, `description`, `kind`, optional `category`, `tags`, optional `date`, `order`, and `status`. Leave `source` out or set it to `repo`. The sync never touches a file unless it says `source: notion`.
- Do not repeat the title as a heading. Body headings start at `##`.
- `category` on a post sets its topic: `Detection`, `Web and API`, `Active Directory`, `AI security`, or `Fuzzing`.
- Leave `date` out when you do not know it. The post then shows no date and sorts last.
- The home page and its three selected projects are in `src/pages/index.astro`. The project order is in `src/pages/projects/index.astro`.
- Research, Open source, and Talks are hidden until they have a page. Add the first file to `src/content/docs/research/`, `open-source/`, or `talks/` and the menu link appears.
- If you rename or remove a page, add its old address to `src/data/redirects.mjs`.
- Push a branch and open a pull request. Merging it into `main` starts a build, and the change is live in a few minutes.
