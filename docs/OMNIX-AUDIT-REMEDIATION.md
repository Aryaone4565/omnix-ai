# OMNIX audit remediation notes

This branch contains source-level fixes only. It is intentionally not deployed.

## Applied in this branch
- Gemini's shared daily upstream counter is consumed only by Gemini requests. Other providers still count against the per-account message limit but no longer exhaust Gemini's separate cap.
- Gmail send preparation and execution reject CR/LF and other control characters in the subject to prevent email-header injection.
- Meta message sends use the Authorization bearer header instead of putting the Page access token in the URL.
- WhatsApp configuration verifies the Phone Number ID and confirms it belongs to the supplied WhatsApp Business Account before saving credentials as connected.
- Pull-request checks run for all branches and syntax-check both Workers, the message engine, and inline scripts in both primary HTML pages.

## Still requires a coordinated follow-up
- Connector identity migration: existing D1 rows are keyed by a hash of a browser-generated owner token. Replacing that with Firebase UID without migration would orphan access to existing Gmail/Meta/WhatsApp credentials. A safe migration needs verified Firebase ID tokens, explicit one-time account linking, ownership collision checks, and rollback.
- Cloud conversation history: chat history is browser-local. Moving it to D1 needs a conversation schema, retention/export/delete behavior, pagination, and frontend sync conflict handling. Existing memory rows remain unchanged.
- Incoming WhatsApp/Meta messages: outbound sending is implemented; receiving requires public webhook endpoints, provider verification tokens, Meta subscription configuration, signature verification, replay protection, and user-facing review controls. Do not advertise it as available until configured and tested.
- Connector deployment drift: deploy this reviewed branch's connector Worker only after merge/review, using the existing omnix-memory D1 binding and preserving OMNIX_ENCRYPTION_KEY. Do not recreate the database or rotate the key.
- Authenticated production smoke tests: a static Firebase ID token secret expires. Configure a dedicated test account and retrieve a fresh token at runtime before enabling authenticated live smoke tests.
- Provider credential checks and connector UI status: expose distinct configured, verified, expired, and revoked states; do not infer health from encrypted credentials alone.

## Operational guardrails
- No production Worker was deployed.
- No D1 schema or production data was changed.
- No secrets or OAuth credentials were read, printed, or changed.
