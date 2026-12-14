// A number that is not registered is registered from the webhook (name and
// number) and gets the approved welcome template.
const config = require("../../config");
const send = require("../send");
const api = require("../../services/balanceplus.service");

// The register API takes Indian numbers without the 91 country code
const toRegisterNumber = (phone) =>
  /^91\d{10}$/.test(phone) ? phone.slice(2) : phone;

const register = async (phone, name) => {
  try {
    await api.registerCustomer({
      name,
      whatsappNumber: toRegisterNumber(phone),
    });
  } catch (error) {
    // The number may have been registered elsewhere a moment ago
    const existing = await api.getCustomerByPhone(phone);
    if (existing) return existing;
    throw error;
  }
  const created = await api.getCustomerByPhone(phone);
  if (!created) throw new Error("Customer was not created");
  return created;
};

// Returns the customer and action when a tapped button should still run
exports.handle = async ({ phone, profileName, action }) => {
  const name = profileName?.trim();
  let customer = null;
  try {
    customer = await register(phone, name || "WhatsApp User");
  } catch (error) {
    if (action) throw error;
    // Still greet them; registration is retried on their next message
    console.error(
      `ALERT: could not register ${phone}:`,
      error.response?.data || error.message,
    );
  }
  if (customer && action) return { customer, action };

  await send.template(
    phone,
    config.welcomeTemplate,
    [name || "there"],
    config.welcomeTemplateImage,
  );
  return null;
};
