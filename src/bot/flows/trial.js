const config = require("../../config");
const send = require("../send");
const format = require("../format");

const referralUrl = (customer) =>
  customer?.referralCode
    ? `${config.siteUrl}?referralCode=${encodeURIComponent(customer.referralCode)}`
    : config.siteUrl;

// 83310
exports.supportMenu = ({ phone, name, customer }) =>
  send.buttons(
    phone,
    "Trial & Referral Support",
    `Namaste ${name}!\nHere is your Balance Plus trial and referral support.\nTrial Status: ${format.trialStatus(customer)}\nTrial Valid Until: ${format.formatDate(customer.trial?.endDate)}\nYou can also invite your family and friends to join our 10-Day Free Trial.\nPlease choose an option below.`,
    [
      ["trial.mine", "MY TRIAL"],
      ["share.invite", "INVITE FAMILY"],
      ["ticket.new:referral", "REFERRAL HELP"],
    ],
  );

// 83311
exports.mine = ({ phone, name, customer }) => {
  const note = format.isTrialActive(customer)
    ? "\nYou can continue joining classes during your active trial period."
    : "";
  return send.buttons(
    phone,
    "Your Balance Plus Physio-Fit Trial Details",
    `Namaste ${name}!\nTrial Status: ${format.trialStatus(customer)}\nTrial Valid Until: ${format.formatDate(customer.trial?.endDate)}${note}`,
    [
      ["class.links", "GET CLASS LINK"],
      ["plans.info", "VIEW PLANS"],
    ],
  );
};

// 87002 Trial details
exports.details = ({ phone, name, customer }) =>
  send.text(
    phone,
    "Your Balance Plus Trial Details",
    `Hello ${name},\nTrial Start Date: ${format.formatDate(customer.trial?.startDate)}\nTrial End Date: ${format.formatDate(customer.trial?.endDate)}\nTrial Status: ${format.trialStatus(customer)}\nYou may use regular exercise classes while your trial remains active.\nFor assistance, use the main support menu.`,
    null,
  );

// 83312 Family & friends share-ready package
exports.invite = ({ phone, name, customer }) =>
  send.text(
    phone,
    "Invite Your Family & Friends to Balance Plus!",
    `Namaste ${name}!\nYou can forward the invitation below to your family and friends.\n\n----- FORWARD THIS MESSAGE -----\nJoin Balance Plus Physio-Fit Program - 10-Day Free Trial!\nLive online exercise classes guided by Dr. Pramod Maurya (PT) to help seniors stay active, strong and independent.\n- 6 live class timings daily (Monday to Saturday)\n- Easy-to-follow guided exercise\n- Free Sunday Special interactive session\n- Join from home\nRegister here: ${referralUrl(customer)}\n----- END FORWARD MESSAGE -----`,
  );

// 86002 Forward to family
exports.forwardToFamily = ({ phone, customer }) =>
  send.text(
    phone,
    "Invite Your Family to Try Physio-Fit",
    `Invite your family to try Balance Plus Physio-Fit!\n10-Day Free Trial of online live physiotherapist-guided exercise classes with Dr. Pramod Maurya (PT).\nJoin here: ${referralUrl(customer)}\nPlease forward this invitation to anyone who may benefit.`,
  );

// 86003 Share on WhatsApp Status (poster not attached yet)
exports.shareStatus = ({ phone, customer }) =>
  send.text(
    phone,
    "Share the Physio-Fit Trial",
    `Share the Balance Plus Physio-Fit 10-Day Free Trial on your WhatsApp Status.\nPublic trial sign-up link: ${referralUrl(customer)}`,
  );

// 88202 FEELING GOOD / 88405 FEELING BETTER
exports.feelingGood = ({ phone, name }) =>
  send.text(
    phone,
    "Thank You for Your Feedback",
    `Thank you, ${name}! We are glad to hear that.\nContinue exercising at a pace that feels safe for you.`,
  );

// 84002 Positive feedback response
exports.positiveFeedback = ({ phone, name }) =>
  send.buttons(
    phone,
    "Thank You for Your Feedback",
    `Thank you, ${name}! We are glad the class felt comfortable.\nContinue exercising at a pace that feels safe for you.\nIf someone in your family would benefit from guided movement, you can invite them to try Balance Plus Physio-Fit.`,
    [["share.invite", "INVITE FRIENDS"]],
  );
