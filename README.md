# Chess Account Website

A small Express website with its own registration/login and a link to the official Chess.com registration page.

## Important
Accounts created here are **not Chess.com accounts**. Chess.com does not let an unrelated website create Chess.com credentials on its behalf through this project. Users must register directly with Chess.com. The app does not send passwords to Chess.com and does not automate temporary-email signups.

## Run locally
1. Install Node.js 22.
2. Run `npm install`.
3. Set `SESSION_SECRET` to a random secret with at least 32 characters.
4. Run `npm start` and open `http://localhost:3000`.

## Deploy on Render
Push this folder to GitHub and create a Render Web Service from the repository. The included `render.yaml` configures Node 22, a persistent disk for user data, and a generated `SESSION_SECRET`. If you already have a Render service, ensure its Environment has `SESSION_SECRET` (at least 32 characters) and `DATA_DIR=/var/data`, and that a persistent disk is mounted at `/var/data`.

This is a small starter app. For a public production service, add email verification, password reset, rate limiting, CSRF protection, and a persistent session store.


### Render storage note

The server prefers `DATA_DIR` (normally `/var/data`). If that path is not mounted or writable in production, it falls back to `/tmp/chess-account-data` so the app can start. **Files in `/tmp` are temporary and can be deleted when Render restarts or redeploys the service.** To keep user accounts, attach a persistent disk to the Render service at `/var/data` and set `DATA_DIR=/var/data`.
