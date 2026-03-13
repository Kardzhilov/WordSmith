# WordSmith – GitHub Copilot Instructions

WordSmith is a TTRPG companion web app built with **React 19, TypeScript, Vite, and Material UI**. It integrates with the **Google Drive API** for cloud save/load and uses **Google OAuth** for authentication. Testing is done with **Playwright**.

## Tech Stack

- **Framework**: React 19 (functional components + hooks)
- **Language**: TypeScript 5 (strict mode)
- **Build**: Vite
- **UI Library**: Material UI (MUI) v7
- **Routing**: React Router DOM v7
- **Auth**: Google OAuth via `@react-oauth/google`
- **Cloud Storage**: Google Drive API (`gapi-script`)
- **Testing**: Playwright (e2e)
- **Linting**: ESLint 9

## General Standards

- Use functional components with hooks — no class components
- Strict TypeScript throughout; avoid `any`
- Prefer composition over inheritance
- Keep components small and single-responsibility
- Use CSS Modules or MUI's `sx` prop for styling — avoid inline styles except for dynamic values
- All interactive elements must be keyboard-accessible and have proper ARIA attributes
- Handle loading, error, and empty states explicitly in every data-fetching path
- Use React Router v7 patterns for navigation; leverage `useNavigate` and `<Link>`

## File & Folder Conventions

- Components: `PascalCase` filenames in `src/components/` organized by domain
- Hooks: `camelCase` prefixed with `use` in `src/hooks/`
- Services: `camelCase` (e.g., `driveService.ts`) in `src/services/`
- Types: Centralized interfaces in `src/types/`
- Utils: Pure functions in `src/utils/`
- Data: Static JSON in `src/data/`

## Instruction Files

- [TypeScript guidelines](.github/instructions/typescript.instructions.md)
- [React/MUI guidelines](.github/instructions/react.instructions.md)
- [Testing guidelines](.github/instructions/testing.instructions.md)
- [Security guidelines](.github/instructions/security.instructions.md)
- [Performance guidelines](.github/instructions/performance.instructions.md)
- [Documentation guidelines](.github/instructions/documentation.instructions.md)
- [Code review guidelines](.github/instructions/code-review.instructions.md)

## Important Project Notes

- Game data (bestiary, species, etc.) is generated at build time via `scripts/generateBestiary.cjs`
- Character and party state is persisted to Google Drive JSON files
- The `src/logic/` folder contains pure game-rules logic — keep it framework-free and well-tested
- Threat calculations follow `src/data/threatConfig.json` — don't hardcode threat math

## Workflow
- Before something is declaired "done," it must have:
  - Passed "npm run lint"
  - Passed "npm run build"
  - Passed a visual inspection in the browser (if relevant)