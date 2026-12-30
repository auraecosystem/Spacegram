# Spacegram Security and Privacy

## Current implementation

The web application now includes:

- Password hashing with bcryptjs (cost factor 12) and a minimum 12-character password.
- Signed JWT browser sessions in HttpOnly, SameSite=Lax cookies; Secure is enabled in production.
- Account status is rechecked against PostgreSQL on authenticated requests.
- Server-side workspace membership checks for channel and message access.\n- Server-side conversation membership checks for private-message reads, writes and realtime event delivery.\n- Deterministic direct-conversation keys and per-conversation message idempotency.
- Role checks for channel creation.
- Same-origin / Fetch Metadata checks on state-changing browser routes.
- Baseline response headers: MIME sniffing protection, clickjacking protection, referrer policy and scoped media permissions.
- Environment-based database and session secrets; secrets must not be committed.
- Authenticated channel SSE streams with membership rechecked for each delivered event; long-lived listeners use a separate PostgreSQL pool.
- Automated unit tests for same-origin and cross-site mutation request checks.

These controls are a foundation, not a production security certification.

## Known gaps and release blockers

- Authentication endpoints do not yet have distributed rate limiting, credential-stuffing protection or account lockout controls.
- Email verification, password recovery, MFA, session inventory and server-side session revocation are not implemented.
- There is no independent security audit, penetration test or comprehensive automated authorization test suite yet.
- Database TLS, backups, retention, monitoring and operational access controls must be configured by the deployment operator.
- SSE supports channel and private-conversation message delivery; WebSocket features such as typing, presence and read receipts are not implemented.\n- Conversation APIs are available, but the inbox UI, participant removal/invites, blocking and group moderation controls are not implemented. Conversation creation currently accepts participant UUIDs; a privacy-aware user discovery flow is still required.
- Media upload, voice/video, federation and third-party integrations are not implemented.
- The current session is a signed bearer token; logout clears the browser cookie but does not revoke a copied token before expiry. Account status checks do not provide per-device session revocation.
- Same-origin checks are defense-in-depth, not a substitute for authentication, authorization or rate limiting.
- Any in-process rate limiter would be insufficient for multi-instance deployments; use a shared store such as Redis or a database-backed limiter.

## Required controls before production

### Identity and sessions
- Consider Argon2id for password hashing after evaluating deployment support and migration strategy.
- Add email verification, secure account recovery, MFA and session revocation.
- Rotate session identifiers after authentication and privilege changes.
- Add login throttling, credential-stuffing detection and abuse monitoring.

### Authorization
- Enforce membership and role checks on every server-side read and write.
- Deny by default.
- Test cross-workspace and cross-channel access isolation.
- Never trust client-provided role or ownership claims.

### Messaging and encryption
- Use TLS in transit and encryption at rest.
- Define whether each conversation is server-readable or end-to-end encrypted.
- For E2EE, select and implement a reviewed protocol and audited library; do not design custom cryptography.
- Define multi-device key management, backups, recovery and key-change warnings.
- Clearly communicate metadata that remains visible to the service.

### Media
- Validate file signatures, not just extensions.
- Enforce size and type limits.
- Scan or sandbox untrusted uploads.
- Store objects outside the application web root.
- Use short-lived signed URLs and authorization checks.
- Strip sensitive metadata where appropriate.

### Abuse prevention
- Rate-limit login, message, invite and future upload/federation endpoints using shared infrastructure.
- Provide block, mute, report and moderation tools.
- Maintain auditable moderator actions.
- Apply spam and automated abuse detection with appeal paths.

### AI and integrations
- Make AI processing opt-in where private content is involved.
- Disclose what content is sent to a model provider.
- Scope bot tokens and OAuth grants to minimum required permissions.
- Keep secrets out of source control and logs.
- Treat all model output and remote content as untrusted.

## Release gate

Do not market Spacegram as end-to-end encrypted, decentralized, federated or production-secure until the corresponding implementation has been independently reviewed and verified.
