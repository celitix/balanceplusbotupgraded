require("dotenv").config();

const trimSlash = (value) => value.replace(/\/+$/, "");

const siteUrl = trimSlash(
  process.env.BALANCEPLUS_SITE_URL || "https://www.balanceplus.in",
);

module.exports = {
  // Approved template sent to a number that is not registered yet
  welcomeTemplate: process.env.WELCOME_TEMPLATE_NAME || "8100_welcome_message",
  welcomeTemplateImage:
    process.env.WELCOME_TEMPLATE_IMAGE_URL ||
    "https://res.cloudinary.com/ddgxyzjqv/image/upload/v1795010576/913173952_1646734573797197_8145313546046398862_n_qeawq8.png",
  // Every incoming webhook is also sent here. Empty = no forwarding.
  webhookForwardUrl: process.env.WEBHOOK_FORWARD_URL || "",
  apiUrl: trimSlash(
    process.env.BALANCEPLUS_API_URL || "https://api.balanceplus.in/api",
  ),
  // Only needed if the API starts rejecting requests with 401
  apiEmail: process.env.BALANCEPLUS_API_EMAIL || "",
  apiPassword: process.env.BALANCEPLUS_API_PASSWORD || "",
  siteUrl,
  bookingUrl: process.env.BOOKING_URL || `${siteUrl}/book-consultation`,
  classLinkBaseUrl: trimSlash(
    process.env.CLASS_LINK_BASE_URL || `${siteUrl}/class`,
  ),
  // With both set, the bot serves its own tracked class links
  publicUrl: trimSlash(process.env.BOT_PUBLIC_URL || ""),
  linkSecret: process.env.LINK_SECRET || "",
  // Public Sunday link changes weekly. Leave empty until it is published.
  sundayClassUrl: process.env.SUNDAY_CLASS_URL || "",
  sundayTopic: process.env.SUNDAY_CLASS_TOPIC || "",
};
