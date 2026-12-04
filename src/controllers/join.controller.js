const api = require("../services/balanceplus.service");
const format = require("../bot/format");
const links = require("../bot/links");

// Link preview fetchers must never count as attendance
const PREVIEW_AGENTS = /^WhatsApp\/|facebookexternalhit|facebot|crawler|spider|bot\b/i;

const say = (res, status, message) =>
  res.status(status).type("text/plain").send(message);

// Tracked class link: check access, mark attendance, open today's class
exports.join = async (req, res) => {
  const { phone, batchId, signature } = req.params;
  res.set("Cache-Control", "no-store");

  if (!links.isValid(phone, batchId, signature)) {
    return say(res, 404, "This class link is not valid.");
  }
  if (req.method !== "GET" || PREVIEW_AGENTS.test(req.get("user-agent") || "")) {
    return say(res, 200, "Balance Plus live class link");
  }

  try {
    const customer = await api.getCustomerByPhone(phone);
    if (!customer || !format.hasClassAccess(customer)) {
      return say(res, 403, "Your regular class access is not active.");
    }
    if (format.isSunday()) {
      return say(res, 200, "There are no regular classes on Sunday.");
    }

    const today = format.istDate();
    const type = format.isPaid(customer) ? "PAID" : "TRIAL";
    const link = (await api.getClassLinks(type)).find(
      (item) =>
        item.batchId === batchId &&
        item.status === "READY" &&
        format.istDate(item.date) === today,
    );
    const url = link?.youtubeUrl || link?.meetingUrl;
    if (!url?.startsWith("https://")) {
      console.warn(`ALERT: no class link for ${batchId} on ${today}`);
      return say(
        res,
        200,
        "Today's class link is not available yet. Please try again shortly.",
      );
    }

    // A failed attendance write must not keep the customer out of class
    await api
      .markAttendance({ customerId: customer._id, batchId, classDate: today })
      .catch((error) =>
        console.error(
          `ALERT: attendance not saved for ${customer.customerId}:`,
          error.message,
        ),
      );
    return res.redirect(302, url);
  } catch (error) {
    console.error("ALERT: class link failed:", error.message);
    return say(res, 503, "We could not open the class. Please try again.");
  }
};
