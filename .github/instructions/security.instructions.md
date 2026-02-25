<!-- Based on: https://github.com/github/awesome-copilot/blob/main/instructions/security-and-owasp.instructions.md -->
---
applyTo: "src/**"
description: "Security best practices for WordSmith"
---

# Security Guidelines

Apply these security standards throughout the `src/` directory.

## Authentication & Authorization

- Use Google OAuth exclusively via `@react-oauth/google`; never implement custom auth
- Verify token validity before making Google Drive API calls
- Do not store OAuth tokens in `localStorage`; use in-memory state or secure session storage
- Handle token expiry gracefully with silent refresh flows

## Data Handling

- Validate and sanitize all user-provided input before processing or storing
- Rely on React's built-in JSX escaping; never use `dangerouslySetInnerHTML` unless absolutely necessary
- When rendering Markdown content (e.g., rules pages), use a safe renderer and sanitize HTML output
- Treat data loaded from Google Drive as untrusted external input; validate shape before use

## Environment & Secrets

- Never hardcode API keys, client IDs, or secrets in source code
- Store all secrets in `.env` files (never committed to version control)
- Use `VITE_` prefixed variables for client-side config; document required variables in `.env.example`
- Keep Google OAuth client IDs in environment variables only

## Dependency Security

- Audit dependencies regularly with `npm audit`
- Keep dependencies updated and review changelogs for breaking security changes
- Prefer well-maintained, widely-used packages; avoid dependencies with known CVEs

## Google Drive API

- Request only the minimum required OAuth scopes (e.g., `drive.appdata` or `drive.file` only)
- Validate file content and structure before parsing JSON from Drive
- Handle Drive API errors (401, 403, 429) gracefully without exposing raw error details to users

## Frontend Security

- Use Content Security Policy headers in production deployments
- Avoid `eval()` and dynamic code execution
- Do not expose stack traces or internal error details in the production UI
