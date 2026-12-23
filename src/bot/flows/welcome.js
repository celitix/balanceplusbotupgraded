const send = require("../send");
const format = require("../format");
const api = require("../../services/balanceplus.service");
const links = require("../links");

const timesFor = (batches, period) =>
  batches
    .filter((batch) => batch.period === period)
    .map((batch) => format.formatTime(batch.time))
    .join(" | ");

// 81001 Welcome for registered numbers (new numbers get the template instead).
// Paid members see Contact Us only; everyone else can also join.
exports.welcome = ({ phone, name, customer }) =>
  send.buttons(
    phone,
    "Welcome to Balance Plus",
    `Namaste ${name}! Welcome to Balance Plus Physiotherapy.\nExplore the Balance Plus Physio-Fit Program, with guided live exercise classes led by Dr. Pramod Maurya (PT).\nHow may we help you today?`,
    [
      !format.isPaid(customer) && ["plans.info", "JOIN MEMBERSHIP"],
      ["support.menu", "CONTACT US"],
    ].filter(Boolean),
    null,
  );

// Trial activation message
const trialActivated = async ({ phone, name, customer }) => {
  const batches = await api.getBatches();
  const batchId =
    customer.batchId || format.nextBatch(batches)?.batchId;
  await send.text(
    phone,
    null,
    [
      "🎉 Your 10-Day Physio-Fit Trial Is Active!",
      `Hello ${name},`,
      "Welcome to the Balance Plus Physio-Fit Program.",
      "📅 Your Trial Details",
      `Start Date: ${format.formatDate(customer.trial.startDate)}`,
      `End Date: ${format.formatDate(customer.trial.endDate)}`,
      "🕒 Live Class Timings (Monday–Saturday)",
      "☀️ Morning Batches",
      timesFor(batches, "Morning"),
      "🌙 Evening Batches",
      timesFor(batches, "Evening"),
      "All timings are in IST.",
      "You can join any of the six batches at your convenience. No fixed batch selection is required during your trial.",
      "🔗 Your Personal Class Link:",
      links.classUrl(customer, batchId),
      "You will receive daily WhatsApp class reminders on class days. Use the same personal link to join your preferred batch throughout your trial.",
      "Looking forward to seeing you in class!",
      "Dr. Pramod Maurya (PT)",
      "Balance Plus",
    ].join("\n"),
    null,
  );
};
exports.trialActivated = trialActivated;

const notEligible = ({ phone, name }) =>
  send.buttons(
    phone,
    "Balance Plus Trial",
    `Namaste ${name}! A new free trial is not available on this account.\nYou can view our membership plans or contact our team.`,
    [
      ["plans.info", "VIEW PLANS"],
      ["support.menu", "CONTACT US"],
    ],
  );

// The enrol API needs a batch, but a trial is not locked to one
const enrol = async (ctx, batchId) => {
  if (format.isTrialActive(ctx.customer)) return trialActivated(ctx);
  if (!format.isTrialEligible(ctx.customer)) return notEligible(ctx);
  const batches = await api.getBatches();
  if (!batches.length) throw new Error("No active batches");
  const batch =
    batches.find((item) => item.batchId === batchId) || format.nextBatch(batches);

  const startDate = format.istDate();
  const result = await api.enrollTrial(ctx.customer._id, {
    batchId: batch.batchId,
    startDate,
  });

  // The enrolment went through. Show the trial from the refreshed customer,
  // the API reply, or the 10 days from today, rather than failing the user.
  let enrolled = await api.getCustomerByPhone(ctx.phone).catch(() => null);
  if (!enrolled?.trial?.endDate) {
    const trial = result?.trial || result?.customer?.trial || {};
    const start = trial.startDate || startDate;
    const end =
      trial.endDate ||
      new Date(new Date(start).getTime() + 10 * 86400000).toISOString();
    enrolled = {
      ...ctx.customer,
      ...(result?.customer || {}),
      batchId: batch.batchId,
      trial: { ...trial, active: true, startDate: start, endDate: end },
    };
  }
  return trialActivated({ ...ctx, customer: enrolled });
};

// START 10-DAY TRIAL: enrols straight away, without asking for a time
exports.startTrial = (ctx) => enrol(ctx);

// Timing rows sent before this change can still be tapped
exports.enroll = enrol;
