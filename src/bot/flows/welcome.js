const send = require("../send");
const format = require("../format");
const api = require("../../services/balanceplus.service");

const timesFor = (batches, period) =>
  batches
    .filter((batch) => batch.period === period)
    .map((batch) => format.formatTime(batch.time))
    .join(" | ");

// 81001 Welcome / entry menu. The trial button shows to people who can still
// take a trial (timings follow on tap) and to active trials (shows their trial).
exports.welcome = ({ phone, name, customer }) => {
  const showTrial =
    format.isTrialEligible(customer) || format.isTrialActive(customer);
  return send.buttons(
    phone,
    "Welcome to Balance Plus",
    `Namaste ${name}! Welcome to Balance Plus Physiotherapy.\nExplore the Balance Plus Physio-Fit Program, with guided live exercise classes led by Dr. Pramod Maurya (PT).\nHow may we help you today?`,
    [
      showTrial && ["trial.start", "START 10-DAY TRIAL"],
      ["plans.info", "JOIN MEMBERSHIP"],
      ["support.menu", "CONTACT US"],
    ].filter(Boolean),
    null,
  );
};

// 81002 10-day trial activated
const trialActivated = async ({ phone, name, customer }) => {
  const batches = await api.getBatches();
  await send.buttons(
    phone,
    "Your 10-Day Physio-Fit Trial Is Active",
    `Your 10-Day Balance Plus Physio-Fit Trial is active!\nName: ${name}\nTrial starts: ${format.formatDate(customer.trial.startDate)}\nTrial ends: ${format.formatDate(customer.trial.endDate)}\nYou can join any of our six live class batches, Monday to Saturday (IST):\nMorning: ${timesFor(batches, "Morning")}\nEvening: ${timesFor(batches, "Evening")}\nChoose a class time to receive your personal joining link.`,
    [["class.menu", "TODAY'S CLASS"]],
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

  await api.enrollTrial(ctx.customer._id, {
    batchId: batch.batchId,
    startDate: format.istDate(),
  });

  const enrolled = await api.getCustomerByPhone(ctx.phone);
  if (!format.isTrialActive(enrolled)) {
    throw new Error("Trial is not active after enrolment");
  }
  return trialActivated({ ...ctx, customer: enrolled });
};

// START 10-DAY TRIAL: enrols straight away, without asking for a time
exports.startTrial = (ctx) => enrol(ctx);

// Timing rows sent before this change can still be tapped
exports.enroll = enrol;
