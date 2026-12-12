# Piyush Bhavsar portfolio

A static portfolio for GitHub Pages, with optional editing through Supabase. The public site works immediately from `content.json`; once Supabase is configured, published edits take priority.

## Preview locally

Requires Node 20 or newer.

Copy `.env.example` to `.env` if `.env` is missing, then put your project values in `.env`:

```text
SUPABASE_URL=https://YOUR-PROJECT.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
```

Use only the publishable key. Do not put a secret key, service-role key, database password, or your editor login password in `.env`.
`SUPABASE_URL` is the HTTPS **Project URL** from Supabase Settings → API, not a `postgresql://` database connection string.

```powershell
npm run dev
```

Open `http://127.0.0.1:4173`. The editor is at `http://127.0.0.1:4173/admin.html`. Press `Ctrl+C` to stop. The command generates `config.js` from `.env` and starts a local static server. If you have not filled `.env` yet, the public page still works from `content.json` and the editor shows setup instructions.

## Connect the content editor

1. Create a Supabase project. Run [supabase.sql](supabase.sql) in its SQL editor.
2. Create your own user in Supabase Authentication, then insert that user's UUID into `public.portfolio_admins` using the commented statement at the bottom of `supabase.sql`.
3. Add the project URL and **publishable** key to `.env` for local use. `config.js` is generated and ignored by Git; do not edit it by hand.
4. Open `admin.html`, sign in, edit, and select **Save and publish**. Image uploads go to the public `portfolio-media` storage bucket.

There is no default portfolio password. Sign in with the password for the Supabase Authentication user you created. The site does not store or display that password; reset it in Supabase if you no longer know it.

The database row starts empty. The public site shows `content.json` until the first save from the editor. After that, Supabase content appears on every visitor's page. Authentication and Row Level Security limit writes to the user UUID you added.

## Publish with GitHub Pages

Push this folder to a GitHub repository on the `main` branch. In **Settings → Pages**, choose **GitHub Actions** as the source. Add repository **Actions variables** named `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` with the same browser-safe values from `.env`. The workflow requires both values, builds `site/config.js`, and publishes only the site files and selected portrait and resume. The `.env` file itself is never deployed. `.gitignore` also excludes the private timeline documents, earlier portrait variants, and preview images from the repository; review `git status` before the first push.

For a `username.github.io` repository, the site appears at the root. For another repository name, relative paths keep it working at `/repository-name/`. You can then set a custom domain in GitHub Pages settings and configure its DNS there.

## Search and AI discovery

The Pages build generates readable HTML for the profile, projects, research, and experience, plus a canonical URL, social preview tags, `ProfilePage`/`Person` structured data, `robots.txt`, and `sitemap.xml`. The editor has a `noindex` tag. Run `npm run build` followed by `npm run check:seo` to verify the output. Public Supabase content is included in the HTML snapshot when the build can reach Supabase; the daily Pages workflow refreshes that snapshot. Visitors still see new editor changes immediately through the browser app.

The canonical URL defaults to `https://piyush-bhavsar.github.io/`. If you later use a custom domain or a project subpath, set a repository Actions variable named `SITE_URL` to its full HTTPS home URL, including the trailing slash, then rerun the Pages workflow. After deployment, add this URL as a URL-prefix property in [Google Search Console](https://search.google.com/search-console/). The provided HTML verification file is published at `https://piyush-bhavsar.github.io/googleb9a839bb1710f504.html`; use the HTML file verification method. Then submit `https://piyush-bhavsar.github.io/sitemap.xml`. You can import the verified property into [Bing Webmaster Tools](https://www.bing.com/webmasters/). Update the submitted sitemap URL if the domain changes. Indexing and ranking depend on the search engines; these files do not guarantee either.

## Change content before Supabase is connected

Edit `content.json`. The first database publish copies these fields into Supabase. The editor can change the headline, email, phone, social and research profile links, profile image, highlights, project order and status, project images and links, experience, and add, reorder, or remove publications. Existing single-publication content is carried into the new publication list when the editor loads. Newly added profile fields fall back to the bundled content until you save them from the editor, even if you previously published Supabase content.

The project illustrations used when no real screenshot is supplied are graphic placeholders. Replace them through the editor with screenshots of your actual work. Confirm dates, metrics, and links before publishing broadly.
