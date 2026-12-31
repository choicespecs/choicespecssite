# Choice Specs — Portfolio Website

Personal portfolio website for Christopher Lee (Choice Specs), a full stack developer and software engineer.

**Live site:** [www.choicespecs.com](https://www.choicespecs.com)

---

## Pages

### About Me
Introduction, a featured YouTube video, resume download, and links to GitHub, YouTube, and LinkedIn.

### Projects
The projects page reads [projects.json](src/data/projects.json) at build time. Edit these fields directly in GitHub and commit to `main` to publish changes.

| Field | Effect |
|---|---|
| `category` | Use an exact name from [categories.json](src/data/categories.json) or `null` for automatic matching. |
| `customDescription` | Override the GitHub description. Set to `null` to restore it. |
| `hidden` | Set to `true` to omit the project from the page. The JSON remains public. |

Manage pins on [your GitHub profile](https://github.com/choicespecs). The hourly sync sets `featured` and `pinOrder` automatically. Visible public, non-fork repositories appear in profile order first, followed by other projects sorted by latest push.

New projects use automatic categorization. To enable it for an existing project, set `"category": null`. A manual category always takes priority. Otherwise the site checks GitHub topics like `developer-tools` in sidebar order, then applies the first matching `nameRules` entry in [categories.json](src/data/categories.json).

| Repository name | Category |
|---|---|
| Contains the words `system-design`, including `twitter-system-design-learning-page` | System Design |
| Ends in `learning-page`, `reference` or `field-guide` | Learning Reference |
| Ends in `demo` | Demos |
| Ends in `config` | Config |
| Ends in `toolbox` | Developer Tools |

Names can use hyphens, underscores, dots or camel case. Unmatched projects appear under Uncategorized. The site calculates the category at build time so renames can change the result without overwriting manual edits.

GitHub Actions checks public, non-fork repositories hourly at 17 minutes past the hour (UTC). When data changes, the sync job commits the JSON and a read-only build job builds that revision for deployment. Pushes to `main` always deploy the checked-in data. Run the workflow manually on `main` to force a refresh and deployment. Branch rules must allow the workflow to push to `main`.

Run `GITHUB_TOKEN="$(gh auth token)" npm run sync:projects` locally with Node 22 to refresh repositories and pins. Without a token, local sync keeps the saved pin order. The sync owns all other fields and preserves edits by repository ID across renames. Deleted, transferred away or private repositories lose their entries and overrides on the next sync. The site's own push time is omitted to avoid repeated sync commits.

---

## Security and crawling

### Credentials

The project sync reads public data without a token. GitHub Actions supplies a temporary token for the push step. No personal token is required for the site.

- For local GitHub access, use `gh auth login` with the browser and check `gh auth status` for keyring storage.
- For a future integration, keep local values in a password manager or an ignored `.env.local`. Commit only placeholders in `.env.example`.
- For CI, use `gh secret set NAME --repo choicespecs/choicespecssite` and enter the value at the prompt. Pass it only to the step that needs it.
- Keep secrets out of `PUBLIC_` variables, client code, generated HTML, project JSON and logs. GitHub Pages serves static files publicly.

### Site access

[robots.txt](public/robots.txt) asks all crawlers to skip the entire site, including the résumé PDF. Direct links remain public. HTML pages also request `noindex, nofollow`, but crawlers blocked by robots.txt cannot read those directives. URLs may still appear in search results. It cannot enforce access restrictions or cover files served by GitHub or other domains. Keep confidential data out of the public repository and site.

Only the main-branch sync job has repository write permission. Manual runs on main also retry deployment after a failed build. The Pages job alone receives deployment permissions.

## Built With

- [Astro](https://astro.build) — static site framework
- [Vue](https://vuejs.org) — navbar component
- Deployed via GitHub Actions → GitHub Pages

---

## Running Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Contact

Connect on [LinkedIn](https://www.linkedin.com/in/christophermlee2) or find more projects on [GitHub](https://github.com/choicespecs).
