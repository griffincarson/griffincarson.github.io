# Griffin Carson: Personal Site

Plain HTML/CSS, no build step. Everything the site needs is in this folder:

- `index.html`: all the content
- `style.css`: the styling (colors are at the top under `:root`)
- `images/`: project images pulled from the CAD portfolio
- `Griffin_Carson_CV.pdf`, `Griffin_Carson_CAD_Portfolio.pdf`: linked from the site

## Put it online (pick one)

### Option A: GitHub Pages (free, URL like `griffincarson.github.io`)
1. Make a free account at github.com.
2. Create a new **public** repository named exactly `<your-username>.github.io`.
3. Click **Add file → Upload files** and drag in everything in this folder (keep the `images` folder). Commit.
4. Go to **Settings → Pages**, set Source to "Deploy from a branch", branch `main`, folder `/ (root)`. Save.
5. About a minute later the site is live at `https://<your-username>.github.io`.

### Option B: Netlify Drop (fastest, no account needed to start)
1. Go to app.netlify.com/drop.
2. Drag this whole folder onto the page.
3. You get a URL right away. Make a free account to keep it and rename it (for example `griffin-carson.netlify.app`).

## After it's live
- **Fix the link preview image.** LinkedIn needs a full URL. In `index.html`, change
  `content="images/scissor-fea-hero.jpg"` to `content="https://YOUR-URL/images/scissor-fea-hero.jpg"`.
  Then paste your URL into linkedin.com/post-inspector to refresh the preview.
- **LinkedIn:** Edit profile → Contact info → Website, and add it under Featured.
- **Applications:** put the URL in your résumé header next to your LinkedIn.

## Editing later
- Text: open `index.html` in any text editor and change the wording.
- New CAD project: copy one `<article class="case">…</article>` block and swap the images and text.
- Updated résumé: replace `Griffin_Carson_CV.pdf` with a file of the same name.

## Field journal (`planner/`)
A private year planner at `/planner/`: goals, daily plan, habits, gratitude, projects, jobs, money, trips and hobbies, books, vision board and weekly look-backs. Same approach as the site, plain HTML/CSS/JS with no build step.

- The code is public, but what you type is not. It is saved only in the browser you use, never in this repository.
- Clearing site data erases it, so use **Settings → Download a backup** now and then. Restoring that file moves the journal to another computer.
- It is not linked from the portfolio and asks search engines not to list it.
- `js/model.js` holds the logic and example data, `js/views.js` the pages, `js/app.js` the clicks and forms.
- The pixel art is drawn by code, with no image files: `js/pixel.js` has the drawing tools and small sprites, `js/scenes.js` one scene per page.
- `js/money.js` is the Money page.
- `js/library.js` is the Books page: bookcase, spines, genres and book details.
- Colors are at the top of `css/journal.css`. Each page has a `--hue` (buttons) and a `--glow` (background).
- If you add a file, list it in `sw.js` too.
