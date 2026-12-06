# Security notes

## Authentication and sessions

- No public registration. Only administrators create employee accounts.
- Passwords hashed with BCrypt.
- HTTP session cookie (`HttpOnly`, `SameSite=Lax`; enable `Secure` in HTTPS production).
- CSRF protection via `CookieCsrfTokenRepository` (`XSRF-TOKEN` + `X-XSRF-TOKEN`).
- Login rate limiting per IP (configurable).
- Session timeout: 12 hours (application.yml).
- Accounts can be activated / deactivated; password change endpoints are authenticated.

## Authorisation

| Capability | Administrator | Employee |
|---|---|---|
| Orders (CRUD, payments, deliver) | Yes | Yes |
| Daily production | Yes | Yes |
| Product price changes | Yes | No |
| Financial reports / dashboard money KPIs | Yes | Limited / forbidden where enforced |
| Customer export | Yes | No |
| User management | Yes | No |
| Business settings | Yes | No |
| Audit log | Yes | No |

Every protected API endpoint requires an authenticated session. Frontend routes are also role-gated.

## Data protection

- Order lines store product name and price snapshots (historical integrity).
- Products referenced by orders are deactivated, not hard-deleted.
- Payments and refunds are immutable ledger rows.
- Marketing consent is explicit, channel-based, and revocable.
- Customer anonymisation endpoint for GDPR erasure subject to retention of financial records.
- Do not cache `/api` or auth responses in the PWA service worker.

## Input and injection

- JPA / parameterized queries (no string-built SQL for user input).
- Bean Validation on request DTOs.
- Frontend escapes via React; receipts use controlled templates.
- CSRF required for state-changing requests.

## Operational

- Never commit `.env` or real credentials.
- Bootstrap admin only from environment variables.
- Prefer Neon + managed HTTPS hosts.
- Review audit logs periodically.
- Schedule database backups (see BACKUP_AND_RECOVERY.md).
