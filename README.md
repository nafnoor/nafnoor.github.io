# Personal Academic Website

A free, fast, single-page academic homepage for **GitHub Pages**: About, Publications, Teaching, Working Experience, Awards & Honors, Projects and Contact.
**Publications update themselves every week** from ORCID, OpenAlex and Semantic Scholar.

You don't write any code. You edit two text files and push.

---

## 1. Put it online (about 10 minutes, free)

1. Create a free account at <https://github.com> if you don't have one.
2. Create a **new repository**:
   - Name it `yourusername.github.io` and your site will live at `https://yourusername.github.io`
   - (or any other name, e.g. `homepage`, and it'll be at `https://yourusername.github.io/homepage`)
   - Set it to **Public**.
3. Upload **all** the files from this folder, including the hidden `.github` folder. Either:
   - drag them onto the repo page with **Add file → Upload files**, or
   - use git: `git init && git add . && git commit -m "site" && git branch -M main && git remote add origin https://github.com/USER/REPO.git && git push -u origin main`

   > Drag-and-drop on a Mac may skip the hidden `.github` folder. If **Actions** shows no workflow, create the file `.github/workflows/update-publications.yml` in the GitHub web editor and paste in its contents.
4. In the repo, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
5. Go to the **Actions** tab, click **Update publications & deploy site → Run workflow**.
   After about a minute your site is live at the URL shown in the run.

From then on, **every push redeploys the site**, and **every Monday it re-fetches your publications** on its own.

---

## 2. Add your information: `data/site.json`

Everything on the page comes from this one file. Edit it right on GitHub (click the file, then the pencil icon), commit, and the site updates within a minute.

| Section on the site | Key in `site.json` |
|---|---|
| Sidebar (name, title, photo, links, CV) | `name`, `title`, `affiliation`, `location`, `photo`, `cv`, `links` |
| About | `about` (paragraphs), `interests`, `education`, `news` |
| Teaching | `teaching` |
| Working Experience | `experience` |
| Awards & Honors | `awards` |
| Projects | `projects` |
| Contact | `contact` + `links.email` |

Tips:
- **Photo:** upload a square image to `assets/` (e.g. `assets/me.jpg`) and set `"photo": "assets/me.jpg"`.
- **CV:** upload `assets/cv.pdf` and set `"cv": "assets/cv.pdf"`. Leave it `""` to hide the button.
- **Empty links** (`""`) are hidden automatically.
- Text fields can contain simple HTML: `<strong>`, `<em>`, `<a href="...">`.
- To add another entry, copy an existing `{ ... }` block, add a comma between blocks, and edit it.
- If the site goes blank after an edit, you probably have a missing comma or quote. Paste the file into <https://jsonlint.com> to find it.

---

## 3. Automatic publications

In `data/site.json`, fill in **at least one** of these under `publications_sources`:

| Source | Where to find your ID | Gives you |
|---|---|---|
| `orcid` | <https://orcid.org>, the 16-digit ID on your record, e.g. `0000-0002-1825-0097` | Your curated list, as you maintain it in ORCID |
| `openalex_author_id` | Search your name at <https://openalex.org>, open your author page, copy the ID that starts with `A`, e.g. `A5023888391` | Citation counts, open-access PDF links, full author lists |
| `semantic_scholar_author_id` | Find yourself on <https://www.semanticscholar.org>. The number at the end of your author URL | Citation counts, PDF links, conference papers |

**Recommended:** use ORCID plus OpenAlex. The script merges all sources, removing duplicates by DOI and title.

Other settings:
- `highlight_author` lists the spellings of your name to **bold** in author lists (e.g. `"S. Sarker"`, `"Sarker S"`).
- `exclude_dois` / `exclude_titles` hide papers that were wrongly attributed to you (common with OpenAlex/Semantic Scholar for common names).
- **Missing a paper, or need to fix its details?** Add it to `data/publications_manual.json`. Manual entries override automatic data for the same DOI or title. Delete the `Example:` entry there.
- **Run an update right now:** go to **Actions → Update publications & deploy site → Run workflow**.

> **Why not Google Scholar?** Google Scholar has no public API and blocks automated access, so scraping it breaks constantly. ORCID can import your works from Scopus, Crossref and others (in ORCID: *Add works → Search & link*). Keep ORCID current and the site follows.

On the page, visitors can search publications and filter them by type (Journal / Conference / Preprint…). The page shows total citation counts and DOI and PDF links.

---

## 4. Preview on your own computer (optional)

```bash
cd this-folder
python scripts/fetch_publications.py     # optional: pull publications now
python -m http.server 8000
```
Then open <http://localhost:8000>. Opening `index.html` by double-clicking won't load the data, because browsers block that for local files.

---

## 5. Optional extras
- **Custom domain** (e.g. `yourname.com`): buy one (~$10/yr), then add it in **Settings → Pages → Custom domain**. HTTPS is free.
- **Colors:** change `--accent` (and `--accent-dark` / `--accent-light`) at the top of `assets/style.css`. For example, `#2c6e9b` gives a blue sidebar and `#2e7d5b` a green one.
- **Name styling:** the last word of your `name` is shown in the accent color automatically.
- **Fonts** (Saira Extra Condensed + Mulish) are bundled in `assets/fonts/`, so the site has no outside dependencies.

## File map
```
index.html                         page structure (no need to edit)
assets/style.css                   design
assets/main.js                     renders the data
assets/profile.svg                 placeholder photo, replace with yours
assets/fonts/                      bundled web fonts (SIL Open Font License)
data/site.json                     ← YOUR CONTENT
data/publications_manual.json      ← optional manual papers
data/publications.json             auto-generated, don't edit
scripts/fetch_publications.py      fetches ORCID / OpenAlex / Semantic Scholar
.github/workflows/update-publications.yml   weekly update + deploy
```
