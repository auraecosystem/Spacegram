# Security and privacy

## Implemented foundation

- Passwords are bcrypt-hashed (cost factor 12); plaintext passwords are never stored.
- Signed session tokens are delivered in HttpOnly, SameSite=Lax cookies.
- Production cookies are Secure when NODE_ENV=production.
- API handlers validate request bodies and use parameterized SQL queries.
- Workspace/channel reads and writes check authenticated membership; channel creation is restricted to owners/admins.
- Message creation supports client-generated idempotency IDs.
- Database credentials and session signing key are server-only environment variables.

## Required before public production

- Add registration/login rate limits, bot protection and abuse monitoring.
- Add email verification, password reset, session inventory and server-side revocation.
- Add CSRF/origin validation for state-changing endpoints and strict security headers/CSP.
- Enforce role and membership rules for every operation, including future attachments and realtime subscriptions.
- Add audit logs, account deletion, data export and retention policies.
- Add WebSocket authentication, reconnect, deduplication and message fan-out.
- Add upload validation, malware scanning and private object storage.
- Add tested backups, restore drills, monitoring and incident response.
- Select and independently audit an E2EE protocol if E2EE is required.

The local demo UI still uses browser local storage and is not connected to the API. Local storage is not encrypted. Do not store credentials, access tokens or sensitive conversations there. Do not claim E2EE, federation or production security until implemented and independently reviewed.
