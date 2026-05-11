# End-to-End Tests

This directory contains Playwright end-to-end tests for WordSmith.

## Setup

1. Install dependencies (already done if you've run `npm install`):
   ```bash
   npm install
   ```

2. Create test credentials file:
   ```bash
   cp tests/e2e/test-credentials.json.example tests/e2e/test-credentials.json
   ```

3. Edit `tests/e2e/test-credentials.json` with your test Google account credentials
   **Note:** This file is git-ignored for security.

## Running Tests

```bash
# Run all tests
npm test

# Run tests with UI
npm run test:ui

# Run tests in headed mode (see browser)
npx playwright test --headed

# Run specific test
npx playwright test google-login

# Debug tests
npm run test:debug
```

## Available Tests

- `google-login.spec.ts` - Tests the complete Google OAuth login flow including:
  - Cookie consent handling
  - Google authentication
  - OAuth consent screens
  - Drive API permissions
  - Successful redirect back to app

## Notes

- Tests run against `http://192.168.50.24.nip.io:5173` by default (configured in `playwright.config.ts`)
- Test credentials are stored separately and ignored by git for security
