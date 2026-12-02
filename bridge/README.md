# OMNIX Bridge Prototype

This is the first, **local-only** milestone for the personal-account messaging bridge.

## What it does

- Runs a small Node.js HTTP service on `127.0.0.1` only.
- Exposes `GET /health` for a status check.
- Exposes an authenticated `POST /prototype/triage` endpoint that calls the existing `message-engine.js` policy.
- Returns a simulation decision only.

## What it deliberately does not do

- It does not connect to WhatsApp or create a QR code.
- It does not send or store messages.
- It does not log submitted message text.
- It does not expose a public network listener.

The QR-linked personal-account route is unofficial and may conflict with WhatsApp's terms or lead to account restrictions. This prototype does not attempt to bypass platform protections. Before any real account connection, review the current platform rules with the account owner and a parent/guardian.

## Requirements

- Node.js 22 or newer.

## Run locally

From the repository root:

```sh
cd bridge
export OMNIX_BRIDGE_TOKEN="$(node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))")"
npm start
```

Keep the token private. Do not paste it into chats, commit it, or put it in frontend code.

In another terminal, check health:

```sh
curl http://127.0.0.1:8788/health
```

Test a routine message (replace the placeholder with the same local token):

```sh
curl -X POST http://127.0.0.1:8788/prototype/triage \\
  -H "Authorization: Bearer YOUR_LOCAL_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"text":"hello"}'
```

Unknown or sensitive messages should return `decision: "review"`. Only the existing explicit low-risk templates can return `auto_reply_allowed`; this prototype still never sends a reply.

## Optional OMNIX Brain connection

The bridge can forward a test message to the authenticated internal triage endpoint.
This remains simulation-only: OMNIX Brain returns a policy decision and never sends
or stores messages.

1. In the Cloudflare dashboard for the `omnix-brain` Worker, add a secret named
   `OMNIX_BRIDGE_SECRET` with a unique random value of at least 32 characters.
2. On the machine running this bridge, set `OMNIX_BRAIN_URL` to
   `https://omnix-brain.aryaone4565.workers.dev`.
3. Set `OMNIX_BRAIN_SECRET` to the exact same secret value.
4. Keep `OMNIX_BRIDGE_TOKEN` as a separate local API token.
5. Restart the bridge and test `POST /prototype/triage` again.

Do not commit secrets, put them in frontend code, or paste them into chat. If the
Cloudflare secret is not configured, the bridge stays in local-simulation mode.
