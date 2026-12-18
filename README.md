# Client websites

Websites Level One builds for companies, one folder per site (e.g. `KC-Kitchens/`).

- Each folder has `content/site.json` with the company's details and its HQ id (`leadId`).
- Every push to `main` builds each site (`scripts/build.mjs`) and sends it to Level One HQ (`scripts/deploy-hq.mjs`), where it shows at the company's link and in the Websites section. This needs the `SITES_DEPLOY_KEY` repository secret.
- Run one site only, or copy a client's photos again: Actions → Build and send to HQ → Run workflow.
- Preview a site locally: `cd KC-Kitchens && node scripts/build.mjs && npx serve dist`.
