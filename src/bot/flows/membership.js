const config = require("../../config");
const send = require("../send");
const format = require("../format");
const api = require("../../services/balanceplus.service");

// 88002 Membership welcome & plans
exports.plansInfo = ({ phone, name }) =>
  send.buttons(
    phone,
    null,
    `Welcome to Balance Plus Physio-Fit!\nNamaste ${name}!\n\nWelcome to Balance Plus Physio-Fit!\n\nStay active, stronger and healthier with Dr. Pramod Maurya (PT) and our expert team.\n\nYour Membership Benefits:\nDaily Live Guided Exercise Classes\nFree Physiotherapy Consultations\nFree Diet Consultations\nAnd many more exclusive benefits!\n\nExplore our membership plans, pricing and complete benefits on our website.\nTeam Balance Plus`,
    [
      ["plans.open", "VIEW PLANS"],
      ["support.menu", "CONTACT US"],
    ],
    null,
  );

// Plan list from the Plans API
const openPlans = async ({ phone }) => {
  const plans = await api.getPlans();
  if (!plans.length) throw new Error("No active plans");
  return send.list(
    phone,
    "Membership Plans",
    "Choose a plan to continue to secure checkout on our website.",
    "SELECT PLAN",
    plans.slice(0, 10).map((plan) => ({
      id: `plans.select:${plan.key}`,
      title: String(plan.name).slice(0, 24),
      description:
        `${format.formatAmount(plan.amount)} - ${plan.description || ""}`.slice(
          0,
          72,
        ),
    })),
  );
};
exports.openPlans = openPlans;

// Plan chosen: send the checkout link
exports.selectPlan = async (ctx, key) => {
  const plan = (await api.getPlans()).find((item) => item.key === key);
  if (!plan) return openPlans(ctx);
  return send.link(
    ctx.phone,
    "Complete Your Membership",
    `Namaste ${ctx.name}!\nPlan: ${plan.name}\nAmount: ${format.formatAmount(plan.amount)}\nComplete your payment securely on our website.`,
    "PAY NOW",
    `${config.siteUrl}/pay/${encodeURIComponent(ctx.customer._id)}?plan=${encodeURIComponent(plan.key)}`,
  );
};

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
