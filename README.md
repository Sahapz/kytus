# Kütusehinna kalkulaator

## Run locally

Run `bun run server.js` and open <http://localhost:3000>.

## GitHub Pages

The `Deploy GitHub Pages` workflow publishes the site after changes to `main` and refreshes its fuel-price snapshot hourly. The site reads the generated `fuel-summary.json`, so Pages does not need to run the Bun server.
