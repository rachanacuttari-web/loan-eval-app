# Deploying to Render

This app deploys as **one Render web service**. The Express backend serves
both the API and the built React frontend, so there's no CORS setup and no
second static site to manage — one URL for everything.

## Option A — One-click via Blueprint (recommended)

1. Push this project to a GitHub repo (Render deploys from a repo, not a
   zip upload).
2. In the Render dashboard: **New → Blueprint**, connect the repo. Render
   will read `render.yaml` at the project root and configure the service
   automatically — build command, start command, and env vars are already
   set.
3. Click **Apply**. First deploy takes a few minutes (installing both
   `backend` and `frontend` dependencies, then building the React app).
4. Once live, Render gives you a URL like `https://loan-eval-app.onrender.com`
   — that single URL serves the form and the API.

## Option B — Manual web service setup

If you'd rather not use the blueprint:

1. **New → Web Service**, connect your repo.
2. Settings:
   - **Runtime**: Node
   - **Build Command**:
     ```
     npm install --prefix backend && npm install --prefix frontend && npm run build --prefix frontend
     ```
   - **Start Command**:
     ```
     node backend/src/server.js
     ```
   - **Plan**: Free
3. Add environment variable `NODE_VERSION` = `20.11.0` (better-sqlite3
   needs a build toolchain matched to a specific Node version; pinning
   avoids surprises).
4. Deploy.

## Important: SQLite on Render's free tier

Render's free web services use an **ephemeral filesystem** — anything
written to disk (including the SQLite file at `backend/data/applications.db`)
is wiped on every redeploy or restart. That's fine for demoing the app, but
if you need the application history to actually persist:

- **Easiest fix**: add a Render **persistent disk** (requires a paid plan)
  and point `DB_PATH` at a path inside it, e.g. `/var/data/applications.db`.
- **Alternative**: swap SQLite for Render's free **Postgres** add-on. The
  `db.js` module is the only file that would need to change — the rest of
  the app (routes, rule engine, frontend) doesn't know or care what's
  storing the data.

## Verifying the deploy

Once live, check:
```bash
curl https://<your-app>.onrender.com/api/health
# {"status":"ok"}
```
Then open the URL in a browser — you should see the loan application form.

## Free tier cold starts

Render's free web services spin down after ~15 minutes of no traffic and
take 30–60 seconds to wake back up on the next request. That's expected
behavior, not a bug — worth knowing if the first request after a while
seems to hang.
