// A new number first gets the same welcome as everyone else. On its next
// message it is asked its age, then registered (name from the WhatsApp profile).
const send = require("../send");
const api = require("../../services/balanceplus.service");
const welcome = require("./welcome");

const MIN_AGE = 5;
const MAX_AGE = 110;
const WAIT_MS = 24 * 60 * 60 * 1000;

// Who we are waiting on. In memory only: after a restart we simply ask again.
const pending = new Map();

const parseAge = (text) => {
  const match = /^(?:age\s*[:-]?\s*)?(\d{1,3})\s*(?:years?|yrs?|saal)?\.?$/i.exec(
    text.trim(),
  );
  const age = match ? Number(match[1]) : NaN;
  return age >= MIN_AGE && age <= MAX_AGE ? age : null;
};

// Used only when the webhook carries no profile name
const parseName = (text) => {
  const name = text.trim().replace(/\s+/g, " ");
  return /^\p{L}[\p{L}\p{M} .'-]{1,59}$/u.test(name) ? name : null;
};

const ask = (phone, body) => send.text(phone, null, body, null);

const askName = (phone) =>
  ask(phone, "To continue, please type your full name.");

const askAge = (phone, name) =>
  ask(
    phone,
    `Namaste ${name}! To continue, please type your age in numbers (for example: 45).`,
  );

const register = async ({ phone, name, age }) => {
  try {
    await api.registerCustomer({ name, whatsappNumber: phone, age });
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

// Handles every message from a number that is not registered yet. Once it is
// registered, returns the customer and the button they had tapped.
exports.handle = async ({ phone, profileName, text, action }) => {
  let state = pending.get(phone);
  if (state && Date.now() - state.at > WAIT_MS) state = null;

  if (!state) {
    const name = profileName?.trim() || null;
    pending.set(phone, { name, asked: false, action: null, at: Date.now() });
    await welcome.welcome({ phone, name: name || "there", customer: null });
    return null;
  }

  // A button tapped now is carried out after registration
  if (action) state.action = action;

  if (!state.asked) {
    state.asked = true;
    await (state.name ? askAge(phone, state.name) : askName(phone));
    return null;
  }

  if (!state.name) {
    state.name = parseName(text);
    await (state.name ? askAge(phone, state.name) : askName(phone));
    return null;
  }

  const age = parseAge(text);
  if (age === null) {
    await askAge(phone, state.name);
    return null;
  }

  // Kept until success, so sending the age again retries
  const customer = await register({ phone, name: state.name, age });
  pending.delete(phone);
  return { customer, action: state.action };
};

// Registered some other way (website, staff) while we were waiting
exports.forget = (phone) => pending.delete(phone);
