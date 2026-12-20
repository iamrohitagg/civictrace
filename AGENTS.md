# CivicTrace conventions

- Use strict TypeScript, Expo Router for routes and feature modules for workflows.
- Keep remote state in TanStack Query and transient workflow state in Zustand when needed. Validate API boundaries with Zod.
- Reuse design tokens and accessible primitives. Prioritise photographs, readable typography, explicit states and 48-point touch targets. Use Inter for Latin and a system Devanagari fallback.
- Keep privileged writes and policies in the shared backend. Never bundle service-role or OpenAI credentials.
- Keep fixtures explicitly development-only. Distinguish AI estimates, citizen votes and official complaint records.
- Run type checking, lint and tests at phase boundaries. Verify native-dependent behaviour on both platforms before release.
