# Spacegram Security and Privacy

## Security posture

This repository currently contains a frontend prototype. It does not implement authentication, server-side authorization, persistent messaging, cryptographic messaging, media upload security or federation validation.

## Required controls before production

### Identity and sessions
- Store passwords only using a modern password hashing function such as Argon2id.
- Use secure, HttpOnly, SameSite cookies for browser sessions.
- Rotate session identifiers after authentication and privilege changes.
- Support session revocation and device review.
- Protect account recovery against takeover.

### Authorization
- Enforce membership and role checks on every server-side read and write.
- Deny by default.
- Test cross-space and cross-conversation access isolation.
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
- Rate-limit login, message, invite, upload and federation endpoints.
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
