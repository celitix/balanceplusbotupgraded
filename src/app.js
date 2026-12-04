const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const webhookRoutes = require("./routes/webhook.routes");

const app = express();

app.use(helmet());
app.use(cors());
// The raw bytes are kept so webhooks can be forwarded unchanged
app.use(
  express.json({
    verify: (req, res, buffer) => {
      req.rawBody = buffer;
    },
  }),
);
app.use(morgan("dev"));

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is up and running.",
  });
});

app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

app.use(webhookRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "The requested route does not exist on this server.",
  });
});

module.exports = app;
