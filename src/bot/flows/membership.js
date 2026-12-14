const config = require("../../config");
const send = require("../send");
const format = require("../format");
const api = require("../../services/balanceplus.service");

// 88002 Membership message with one button straight to the website checkout
exports.plansInfo = ({ phone, name, customer }) =>
  send.link(
    phone,
    "Balance Plus Physio-Fit",
    [
      `🙏 Namaste *${name}*!`,
      "",
      "Stay active, stronger and healthier with *Dr. Pramod Maurya (PT)* and our expert team. 💪",
      "",
      "✨ *Your Membership Benefits*",
      "",
      "🧘 Daily live guided exercise classes",
      "🩺 Free physiotherapy consultations",
      "🥗 Free diet consultations",
      "🎁 And many more exclusive benefits!",
      "",
      "📅 *Plans:* Quarterly, Half-Yearly and Yearly",
      "",
      "👇 Tap below to see pricing and join.",
    ].join("\n"),
    "VIEW PLANS",
    `${config.siteUrl}/pay/${encodeURIComponent(customer._id)}`,
  );

// 83201
exports.menu = ({ phone, name }) =>
  send.buttons(
    phone,
    "Balance Plus Membership Support",
    `Namaste ${name}!\nHow can we help you today?\nPlease select an option below.`,
    [
      ["plans.info", "VIEW PLANS"],
      ["payment.status", "PAYMENT HELP"],
      ["member.info", "MY MEMBERSHIP"],
    ],
  );

// 83210 Payment status result
exports.paymentStatus = async ({ phone, name, customer }) => {
  const [payment] = await api.getPayments(customer._id);
  const details = payment
    ? `Plan: ${format.formatPlan(payment.plan)}\nAmount: ${format.formatAmount(payment.amount)}\nPayment Status: ${payment.status}`
    : "We could not find a payment on your account.";
  return send.buttons(
    phone,
    "Balance Plus Payment Status",
    `Namaste ${name}!\n${details}\nIf you need assistance with this payment, please select the option below.`,
    [["ticket.new:payment", "NEED HELP"]],
  );
};

// 83220
exports.info = async ({ phone, name, customer }) => {
  const paid = format.isPaid(customer);
  const trial = !paid && format.isTrialActive(customer);
  const batch = (await api.getBatches()).find(
    (item) => item.batchId === customer.batchId,
  );

  let plan = format.formatPlan(customer.membership?.plan);
  let until = customer.membership?.endDate || customer.trial?.endDate;
  if (trial) {
    plan = "10-Day Free Trial";
    until = customer.trial.endDate;
  }

  return send.buttons(
    phone,
    "Your Balance Plus Membership",
    `Namaste ${name}!\nPlan: ${plan}\nStatus: ${paid || trial ? "Active" : "Inactive"}\nValid Until: ${format.formatDate(until)}\nRegular Class Timing: ${batch ? `${format.formatTime(batch.time)} IST` : "Not selected"}\nYour current membership information is shown above.`,
    [
      ["class.links", "GET CLASS LINK"],
      ["plans.info", "VIEW PLANS"],
    ],
  );
};
