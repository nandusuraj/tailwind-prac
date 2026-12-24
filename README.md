# Daysync — React + Tailwind + Visitor Analytics

## Run locally
1. Install Node.js 18 or newer.
2. Open a terminal in this folder and run `npm install`.
3. Set an admin secret in your environment. PowerShell example:
   ` $env:ANALYTICS_ADMIN_KEY="use-a-long-random-secret" `
   macOS/Linux example: `export ANALYTICS_ADMIN_KEY="use-a-long-random-secret"`
4. Run `npm start`.
5. Open `http://localhost:3000` (do not open `index.html` directly or use Live Server; the analytics API needs the Node server).
6. Accept the analytics notice in the app. To view the dashboard, choose **Analytics** in the sidebar and enter the same admin secret.

## Included analytics
- Screen resolution, available screen size, viewport and pixel ratio.
- Browser family, operating system, device class, language and timezone.
- Page URL/title/referrer, page views and page duration on page exit.
- Clicks on interactive elements, scroll depth, page visibility and heartbeat events.
- Active/idle/inactive session estimates using recent heartbeats and user interaction.
- Optional approximate browser geolocation. The visitor must separately press the location button and grant browser permission; coordinates are rounded to two decimal places before transmission.
- Server-side JSON persistence in `data/analytics.json` and a password-protected analytics dashboard.

## Important limitations and deployment notes
- This is a lightweight starter analytics implementation, not a hardened enterprise analytics platform. Before public production use, add HTTPS, rate limiting, retention/deletion controls, CSRF/origin protections as appropriate, backups, and a proper database such as PostgreSQL.
- Set `ANALYTICS_ADMIN_KEY` as a server environment variable. Never put it in `App.jsx`, HTML, or a public `.env` file. The dashboard sends it in a request header; protect the dashboard behind authentication before deploying publicly.
- Location is optional and is not collected by default. The current implementation records rounded coordinates only after explicit user action and permission. It does not infer location from IP addresses.
- “Active” means a recent heartbeat and interaction. Browsers can suspend background tabs, and a closed tab may not send a final event. The server therefore infers inactive status after a timeout.
- The browser tracker is consent-gated. Visitors can opt out using the small analytics panel. Add a full privacy notice and comply with laws applicable to your users and deployment region.
- This starter uses the original project’s CDN-based React, Babel and Tailwind setup. A production deployment should migrate to a build tool and bundled dependencies.

## Storage
Analytics data is written to `data/analytics.json`. Back up and periodically delete this file according to your retention policy. The admin endpoint is protected by `ANALYTICS_ADMIN_KEY`.
