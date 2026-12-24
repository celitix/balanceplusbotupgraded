const config = require("../../config");
const send = require("../send");
const format = require("../format");
const api = require("../../services/balanceplus.service");
const links = require("../links");

const timesFor = (batches, period, separator = " | ") =>
  batches
    .filter((batch) => batch.period === period)
    .map((batch) => format.formatTime(batch.time))
    .join(separator);

// 83103 / 83106 - no regular class access
const sundayOnly = ({ phone, name, customer }) => {
  // Someone who never had a trial can start one from here
  const buttons = [
    format.isTrialEligible(customer) && ["trial.start", "START 10 DAYS TRIAL"],
    ["plans.info", "VIEW PLANS"],
  ].filter(Boolean);
  if (!config.sundayClassUrl) {
    console.warn("ALERT: SUNDAY_CLASS_URL is not set");
    return send.buttons(
      phone,
      "Sunday Special Session Details",
      `Namaste ${name}!\nYour regular exercise-class access is currently inactive.\nOur free interactive Sunday session with Dr. Pramod is held at 10:00 AM (IST).\nThis week's joining link is not yet available. Please check again closer to the session.`,
      buttons,
    );
  }
  return send.buttons(
    phone,
    "Balance Plus Sunday Special",
    `Namaste ${name}!\nYour regular exercise-class access is currently inactive.\nOur free Sunday Special with Dr. Pramod is at 10:00 AM (IST).\nThis week's Sunday joining link: ${config.sundayClassUrl}\nTo restart regular classes, you can view our membership plans.`,
    buttons,
  );
};

// 81003 Class-time selection menu
const menu = async (ctx) => {
  if (!format.hasClassAccess(ctx.customer)) return sundayOnly(ctx);
  const batches = await api.getBatches();
  if (!batches.length) throw new Error("No active batches");
  // Free trial users are not asked for a time: send the next class's link
  if (!format.isPaid(ctx.customer)) {
    return exports.joinLink(ctx, format.nextBatch(batches).batchId);
  }
  return send.list(
    ctx.phone,
    "Choose Your Class Timing",
    `Choose a live exercise class timing. You may attend any available batch.\nMorning: ${timesFor(batches, "Morning", ", ")}\nEvening: ${timesFor(batches, "Evening", ", ")}\nSelect your preferred timing to receive your joining link.`,
    "SELECT TIMING",
    batches.slice(0, 10).map((batch) => ({
      id: `class.link:${batch.batchId}`,
      title: format.formatTime(batch.time),
      description: `${batch.period} batch (IST)`,
    })),
  );
};
exports.menu = menu;

// 88009 SELECT CLASS TIME / CHANGE CLASS TIME: the six batches from the API
exports.selectTime = async (ctx) => {
  if (!format.isPaid(ctx.customer)) return menu(ctx);
  const batches = await api.getBatches();
  if (!batches.length) throw new Error("No active batches");
  return send.list(
    ctx.phone,
    "Select Your Regular Class Batch",
    `Hello ${ctx.name}! Your payment is confirmed.\nChoose your preferred regular live exercise class timing from the morning and evening options.`,
    "SELECT CLASS TIME",
    batches.slice(0, 10).map((batch) => ({
      id: `class.pick:${batch.batchId}`,
      title: format.formatTime(batch.time),
      description: `${batch.period} batch (IST)`,
    })),
  );
};

exports.pickTime = async (ctx, batchId) => {
  if (!format.isPaid(ctx.customer)) return menu(ctx);
  const batch = (await api.getBatches()).find((item) => item.batchId === batchId);
  if (!batch) return exports.selectTime(ctx);
  try {
    await api.setBatch(ctx.customer._id, batch.batchId);
  } catch (error) {
    console.error(
      `ALERT: could not save batch ${batchId} for ${ctx.customer.customerId}:`,
      error.response?.data || error.message,
    );
    return send.buttons(
      ctx.phone,
      "Class Time Not Saved",
      `Namaste ${ctx.name}!\nSorry, we could not save your class timing right now. Please try again.`,
      [["class.select", "SELECT CLASS TIME"]],
    );
  }
  return send.buttons(
    ctx.phone,
    "Your Balance Plus Membership Is Set Up!",
    `Namaste ${ctx.name}!\nYour regular live class timing is ${format.formatTime(batch.time)} IST (${batch.period}).\nYou will get reminders before each class. You can change your timing anytime.`,
    [
      ["class.links", "GET CLASS LINK"],
      ["class.select", "CHANGE CLASS TIME"],
    ],
  );
};

// 81004 Personal class joining link.
// `key` is a batchId, "6:30 AM" or "06:30".
exports.joinLink = async (ctx, key) => {
  if (!format.hasClassAccess(ctx.customer)) return sundayOnly(ctx);
  const batch = (await api.getBatches()).find(
    (item) =>
      [item.batchId, item.time, format.formatTime(item.time)].includes(key),
  );
  if (!batch) return menu(ctx);
  const url = links.classUrl(ctx.customer, batch.batchId);
  return send.link(
    ctx.phone,
    "Your Balance Plus Live Class Link",
    `Hello ${ctx.name}!\nClass timing: ${format.formatTime(batch.time)} IST\nJoin your exercise class here:\n${url}\nWe look forward to seeing you!`,
    "OPEN CLASS LINK",
    url,
    null,
  );
};

// "Join now" on a class reminder template: the customer's own batch
exports.myBatch = (ctx) => exports.joinLink(ctx, ctx.customer.batchId);

// "Join Live Class" on the reminder template: paid members get their own
// batch, trial users the next class. No timing list.
exports.live = async (ctx) => {
  const batches = await api.getBatches();
  const own =
    format.isPaid(ctx.customer) &&
    batches.find((batch) => batch.batchId === ctx.customer.batchId);
  const batch = own || format.nextBatch(batches);
  if (!batch) throw new Error("No active batches");
  return exports.joinLink(ctx, batch.batchId);
};

// 92009 Sunday joining link (JOIN 10 AM Q&A): each number has its own page
exports.sundayLink = ({ phone, name }) => {
  const url = `${config.siteUrl}/sunday-special/${encodeURIComponent(phone)}`;
  const day = format.isSunday() ? "Today" : "Sunday";
  const header = "Your Sunday Special Joining Link";
  const topic = config.sundayTopic ? `
Topic: ${config.sundayTopic}` : "";
  const body = `Namaste ${name}!
Sunday Special with Dr. Pramod Maurya
${day} at 10:00 AM IST${topic}
Join Here:
${url}
Your family and friends are welcome too!`;

  return send.link(
    phone,
    header,
    body,
    "JOIN 10 AM Q&A",
    url,
    "– Team Balance Plus",
  );
};

// 92010 Forwardable family invitation
exports.sundayInvite = (ctx) => {
  if (!config.sundayClassUrl || !config.sundayTopic) {
    return exports.sundayLink(ctx);
  }
  return send.text(
    ctx.phone,
    "Sunday Special - Family Invitation",
    `FREE Sunday Special with Dr. Pramod Maurya (PT)\nJoin a live interactive session on healthy ageing, strength, balance and mobility.\nDate: ${format.formatDate(format.nextSunday())}\nTime: 10:00 AM IST\nTopic: ${config.sundayTopic}\nJoin Here: ${config.sundayClassUrl}\nFree for everyone. No membership required.`,
    "– Balance Plus Physiotherapy",
  );
};

// 83102 Combined links
exports.combinedLinks = async (ctx) => {
  if (!format.hasClassAccess(ctx.customer)) return sundayOnly(ctx);
  const batches = await api.getBatches();
  const own = batches.find((b) => b.batchId === ctx.customer.batchId);
  // A tracked link belongs to a batch, so ask for one if none is saved
  if (links.isTracked() && !own) return menu(ctx);
  const times = batches.map((b) => format.formatTime(b.time)).join(", ");
  const sunday = config.sundayClassUrl
    ? `This week's public joining link: ${config.sundayClassUrl}`
    : "This week's joining link is not yet available.";
  return send.text(
    ctx.phone,
    "Your Balance Plus Live Class Links",
    `Namaste ${ctx.name}!\n\nREGULAR LIVE EXERCISE CLASS\nYour personal joining link: ${links.classUrl(ctx.customer, own?.batchId)}\nAvailable Mon-Sat (IST): ${times}\n\nFREE SUNDAY SPECIAL - 10 AM (IST)\n${sunday}\n\nPlease use your personal link only for your own regular classes. You can share the public Sunday link with family and friends.`,
  );
};

// 83110 Complete class schedule
exports.schedule = async ({ phone }) => {
  const batches = await api.getBatches();
  return send.buttons(
    phone,
    "Balance Plus Physio-Fit Class Schedule",
    `MON-SAT DAILY BATCHES (IST)\nMorning: ${timesFor(batches, "Morning")}\nEvening: ${timesFor(batches, "Evening")}\n\nMON - Leg Strength\nTUE - Back & Posture\nWED - Upper Body\nTHU - Functional Movement\nFRI - Stretching & Breathing\nSAT - Balance & Fall Prevention\nSUN - Free interactive Q&A with Dr. Pramod at 10:00 AM`,
    [
      ["class.links", "GET CLASS LINK"],
      ["class.help", "BACK TO SUPPORT"],
    ],
  );
};
