# Sushi Panda — unified site

The active site is `site/index.html`, built as static pages by `scripts/build-unified.mjs`. The older Vite/React implementation remains in `src/` as a reference. Its former project notes are archived in `docs/LEGACY_README.md` and do not describe the current deployment target.

## URLs

| URL | Content |
| --- | --- |
| `/` | Brand home |
| `/meni` | Menu; `?grad=kg`, `?grad=kv`, `?grad=ja` enable QR mode |
| `/ketering` | Catering with phone and WhatsApp contact |
| `/admin` | Supabase Auth protected admin |

Legacy `/#sush1adm` still opens the admin login. `catering.sushipanda.rs` should redirect to `/ketering` using the rule in `vercel.json` after the subdomain is assigned to the same Vercel project.

## Build and data

Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` in the Vercel project. The build writes these public client values into `config.js` and rejects a Supabase secret key. Preview can run from the public menu snapshot while those variables are being configured; a production build refuses to proceed without both. Run `node scripts/build-unified.mjs` locally. Vercel serves `dist-unified`, which is ignored by Git.

`site/menu.json` is a public fallback snapshot of 129 menu items, 23 categories and public site settings. Refresh it from a current private export with `node scripts/update-public-menu.mjs` before import. The private `db-export/` directory contains salaries, costs and recipes; it is ignored by Git and must never be included in a deployment. `site/shim-test.html` is also private test output and ignored.

The live Supabase project for Sushi Panda has not been identified. The Vercel projects have no Supabase environment variables, and the older site's `src/lib/supabase.ts` is a detached stub. Do not import data into an unrelated Supabase project. Once the owner identifies or creates the intended project, apply `supabase/migrations/20261130160000_docs.sql` after its earlier migrations, if any. Create the admin Auth user in Supabase, then add their user ID to `public.admins`. Import the 479 documents with `backend/scripts/import-db.mjs` after reviewing the script and setting the Supabase service credentials in a local environment. Do not put a service role key in Vercel client environment variables.

The new `public.docs` table permits anonymous reads of menu, categories and public site settings. Only a listed admin can read or change private collections. The old `public.inquiries` table remains for historical submissions; its read policy is restricted to the admin. The current catering page uses phone and WhatsApp and does not submit a form.

## Release state

Local build, route loading, QR mode and simulated admin access have been checked. Live Supabase migration, data import, Vercel deployment and DNS cutover have not been run. Before switching production, verify the Auth user and RLS on the live project, confirm public and private data counts, check all routes and redirects on a preview deployment, then connect the production domain. The source package and detailed handoff documentation remain outside this repository in the local `sushipanda-unified` folder.
