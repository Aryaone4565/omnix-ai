import { createServer } from "node:http";
import { timingSafeEqual } from "node:crypto";
import { triageIncomingMessage } from "../message-engine.js";

const HOST = "127.0.0.1";
const PORT = Number(process.env.PORT || 8788);
const TOKEN = process.env.OMNIX_BRIDGE_TOKEN || "";
const BRAIN_URL = (process.env.OMNIX_BRAIN_URL || "").replace(/\/$/, "");
const BRAIN_SECRET = process.env.OMNIX_BRAIN_SECRET || "";

function send(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(body),
    "cache-control": "no-store",
    "x-content-type-options": "nosniff"
  });
  res.end(body);
}

function authorized(req) {
  const header = req.headers.authorization || "";
  const supplied = Buffer.from(header.startsWith("Bearer ") ? header.slice(7) : "");
  const expected = Buffer.from(TOKEN);
  return Boolean(TOKEN && supplied.length === expected.length && timingSafeEqual(supplied, expected));
}

async function readJson(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (Buffer.byteLength(raw) > 24_000) throw new Error("Request body too large.");
  }
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error("Invalid JSON.");
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${HOST}:${PORT}`);

  if (req.method === "GET" && url.pathname === "/health") {
    return send(res, 200, {
      service: "OMNIX Bridge Prototype",
      status: "online",
      mode: "local-test-only",
      whatsappConnected: false,
      messageSendingEnabled: false,
      messageStorageEnabled: false
    });
  }

  if (req.method === "POST" && url.pathname === "/prototype/triage") {
    if (!authorized(req)) return send(res, 401, { error: "Unauthorized." });
    try {
      const body = await readJson(req);
      if (typeof body.text !== "string" || body.text.length > 5000) {
        return send(res, 400, { error: "Provide a text string up to 5000 characters." });
      }
      const result = triageIncomingMessage({
        text: body.text,
        platform: "whatsapp-prototype"
      });
      if (BRAIN_URL && BRAIN_SECRET) {
        const upstream = await fetch(BRAIN_URL + "/internal/messages/triage", {
          method: "POST",
          headers: {
            "Authorization": "Bearer " + BRAIN_SECRET,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ text: body.text, platform: "whatsapp-prototype" }),
          signal: AbortSignal.timeout(8000)
        });
        const data = await upstream.json().catch(() => ({}));
        if (!upstream.ok) return send(res, 502, { error: "OMNIX Brain rejected the bridge request.", upstreamStatus: upstream.status });
        return send(res, 200, {
          mode: "brain-connected-test",
          whatsappConnected: false,
          messageStored: false,
          messageSent: false,
          ...data
        });
      }
      return send(res, 200, {
        mode: "local-simulation",
        whatsappConnected: false,
        messageStored: false,
        messageSent: false,
        ...result
      });
    } catch (error) {
      return send(res, 400, { error: error.message || "Bad request." });
    }
  }

  return send(res, 404, { error: "Not found." });
});

if (!TOKEN || TOKEN.length < 32) {
  console.error("Set OMNIX_BRIDGE_TOKEN to a random secret of at least 32 characters.");
  process.exit(1);
}

server.listen(PORT, HOST, () => {
  console.log(`OMNIX Bridge Prototype listening on http://${HOST}:${PORT}`);
  console.log("Local test mode only. No WhatsApp session, storage, or sending is enabled.");
});
