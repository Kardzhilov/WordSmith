---
title: API — Preferences
summary: Per-user UI preferences (theme, font, custom colours, notifications).
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# API — Preferences

All routes under `/api/preferences` require `requireAuth` + `requireVerified`. Source: [packages/backend/src/routes/preferences.ts](../../../packages/backend/src/routes/preferences.ts).

A `UserPreferences` row is a singleton per user — created lazily on first PUT. GET on an absent row returns `{}` rather than 404.

## `GET /api/preferences`

**200 OK** — the caller's `UserPreferences` row, or `{}` if none exists yet.

## `PUT /api/preferences`

Upserts the caller's row. All fields are optional; a partial body merges with what exists.

| Field                  | Type                                              | Notes                                |
| ---------------------- | ------------------------------------------------- | ------------------------------------ |
| `theme`                | `"light" \| "dark" \| "custom" \| null`           | Active theme.                        |
| `fontSize`             | `"small" \| "medium" \| "large" \| null`          |                                      |
| `fontFamily`           | `"default" \| "dyslexic" \| null`                 |                                      |
| `menuStyle`            | int 0–10 \| null                                  | UI variant index.                    |
| `notificationsEnabled` | boolean                                           | Defaults `true`.                     |
| `autoSave`             | boolean                                           | Defaults `true`.                     |
| `customThemeBase`      | `"light" \| "dark" \| null`                       | Required if `theme = "custom"`.      |
| `customPrimary`        | string (`#rrggbb`) \| null                        | Hex colour.                          |
| `customSecondary`      | string (`#rrggbb`) \| null                        | Hex colour.                          |
| `showPortrait`         | boolean                                           |                                      |
| `customSettings`       | unknown JSON                                      | Free-form bag.                       |

**200 OK** — full row after upsert. **400 VALIDATION_ERROR** on bad hex / enum.

## Example

```bash
curl -X PUT -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"theme":"dark","fontSize":"large","notificationsEnabled":false}' \
  http://localhost:3000/api/preferences
```

## See also

- [Data model](../data-model.md) — `UserPreferences`.
