# Security and privacy

The web prototype stores demo content in browser local storage. Local storage is not encrypted and is accessible to scripts running on the same origin. Do not store credentials, access tokens or sensitive conversations there.

Before production, implement secure authentication and session revocation, server-side authorization, PostgreSQL persistence, authenticated realtime delivery, rate limits, secure media processing, retention/export/deletion controls, abuse reporting and audit trails. Select an audited end-to-end encryption protocol if E2EE is required. Treat federation and AI integrations as separate trust boundaries.

Do not claim E2EE, federation or production security until implemented and independently reviewed.
