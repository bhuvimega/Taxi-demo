# GoCabxi project rules

STRICT CODE PRESERVATION RULE - MANDATORY

- Keep the exact existing code style, formatting, indentation and naming.
- Follow the existing Next.js, TypeScript and Tailwind patterns.
- Do not change folder structure, import/export patterns, API service patterns or state management.
- Do not modify unrelated files. No auto-formatting or project-wide refactor.
- Reuse existing components, hooks, utilities and interfaces.
- Make only the minimum changes needed. New code must look like the existing code.
- FINAL RULE: Modify the existing code, not the existing coding standards.

Design

- Mobile-app feel on phones.
- Filled buttons only (no outline buttons).
- No horizontal scroll at 390, 820 and 1280 px.

Safety

- Never read or print .env.local, tokens, cookies or any secret.
- Never put secrets in NEXT*PUBLIC* variables.
- No dummy data in the app.

Checks

- Run tsc once. Run ESLint on changed files only.

End every task with:
Feature completed, Files modified, APIs integrated, Existing functionality preserved, Testing performed, Remaining issues, Updated project progress report.
Then wait for my approval.
