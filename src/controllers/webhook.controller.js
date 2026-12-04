const { parseInbound } = require("../bot/incoming");
const router = require("../bot/router");
const { forwardWebhook } = require("../services/forward.service");

// WhatsApp may redeliver a webhook. In memory only: resets on restart.
const seen = new Set();
const MAX_SEEN = 5000;

// One message at a time per customer, so replies stay in order
const queues = new Map();

const enqueue = (message) => {
  const next = (queues.get(message.from) || Promise.resolve())
    .then(() => router.handleMessage(message))
    .catch((error) => console.error("Message handling failed:", error.message))
    .finally(() => {
      if (queues.get(message.from) === next) queues.delete(message.from);
    });
  queues.set(message.from, next);
};

exports.handleIncoming = (req, res) => {
  console.log("\n=== BalancePlus webhook received ===");
  console.log("Received at:", new Date().toISOString());
  console.log("Payload:", JSON.stringify(req.body, null, 2));
  console.log("====================================\n");

  // Acknowledge first; replies are processed afterwards
  res.sendStatus(200);
  forwardWebhook(req);

  for (const message of parseInbound(req.body)) {
    if (message.id) {
      if (seen.has(message.id)) continue;
      seen.add(message.id);
      if (seen.size > MAX_SEEN) seen.delete(seen.values().next().value);
    }
    enqueue(message);
  }
};
