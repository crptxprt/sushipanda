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

The live Supabase project is `aeflgdvcljqvtapaxsxs` in the `Sushi Panda` organization owned by `sushipanda.rs@gmail.com`. Both migrations in `supabase/migrations/` have been applied, and all 479 documents have been imported. The admin Auth user and `public.admins` membership are still pending owner-controlled credential setup. See `docs/DEPLOYMENT_HANDOFF.md` for the exact account, project, CLI workflow, verification results and remaining release steps. Do not put a service role key in Vercel client environment variables.

The new `public.docs` table permits anonymous reads of menu, categories and public site settings. Only a listed admin can read or change private collections. The legacy `public.inquiries` table is present for compatibility and restricted to the admin; the new project has no historical submissions. The current catering page uses phone and WhatsApp and does not submit a form.

## Release state

Local build, route loading, QR mode and simulated admin access have been checked. The live Supabase migration and 479-document import succeeded; anonymous users see 153 public documents and zero private documents. The Vercel project has the Supabase URL and anon key in Preview and Production, but existing deployments need rebuilding to use them. Admin credential setup, final preview acceptance, production branch cutover and DNS redirects remain. The private source package remains outside this repository in the local `sushipanda-unified` folder.
