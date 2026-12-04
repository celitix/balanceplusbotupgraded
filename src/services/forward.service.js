// Passes every incoming WhatsApp webhook on, byte for byte, to another system
const axios = require("axios");
const config = require("../config");

// Headers the receiver may need, e.g. to verify the signature
const HEADERS = [
  "content-type",
  "user-agent",
  "x-hub-signature",
  "x-hub-signature-256",
];

// Fire and forget: a slow or failing receiver never delays the bot
exports.forwardWebhook = (req) => {
  if (!config.webhookForwardUrl) return Promise.resolve();

  const headers = { "content-type": "application/json" };
  for (const name of HEADERS) {
    const value = req.get(name);
    if (value) headers[name] = value;
  }
  const body = req.rawBody || JSON.stringify(req.body || {});

  return axios
    .post(config.webhookForwardUrl, body, {
      headers,
      timeout: 10000,
      maxRedirects: 0,
    })
    .then(({ status }) => console.log(`Webhook forwarded (${status})`))
    .catch((error) =>
      console.error(
        "Webhook forward failed:",
        error.response?.status || error.message,
      ),
    );
};
