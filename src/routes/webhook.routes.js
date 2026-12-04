const express = require("express");
const router = express.Router();
const webhookController = require("../controllers/webhook.controller");
const joinController = require("../controllers/join.controller");

router.post("/balanceplus/webhook", webhookController.handleIncoming);
router.get(
  "/balanceplus/join/:phone/:batchId/:signature",
  joinController.join,
);

module.exports = router;
