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
