# ParaBank Playwright (TypeScript) E2E + API

This project automates ParaBank UI and API scenarios using Playwright.

## Prerequisites
- Node.js 18+
- VS Code
- (First run) Install browsers: `npx playwright install`

## Setup
```bash
npm i
cp .env.example .env   # optional
npx playwright install
```

## Run
```bash
npm test           # all tests
npm run test:ui    # only UI
npm run test:api   # only API
npm run report     # open HTML report
```

## Notes
- The test flow is **serial** inside one spec to keep state (registered user, accounts).
- State is also written to `artifacts/run-state.json` for the API spec.
