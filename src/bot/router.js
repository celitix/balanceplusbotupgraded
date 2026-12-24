const api = require("../services/balanceplus.service");
const send = require("./send");
const welcome = require("./flows/welcome");
const classes = require("./flows/classes");
const support = require("./flows/support");
const membership = require("./flows/membership");
const trial = require("./flows/trial");
const tickets = require("./flows/tickets");
const registration = require("./flows/registration");

// Only registered numbers reach these
const actions = {
  "trial.start": welcome.startTrial,
  "trial.enroll": welcome.enroll,
  "support.menu": support.menu,
  "plans.info": membership.plansInfo,
  // Buttons sent before the plan list was removed
  "plans.open": membership.plansInfo,
  "plans.select": membership.plansInfo,
  "class.schedule": classes.schedule,
  "sunday.link": classes.sundayLink,
  "sunday.invite": classes.sundayInvite,
  booking: support.booking,
  "class.menu": classes.menu,
  "class.select": classes.selectTime,
  "class.pick": classes.pickTime,
  "class.link": classes.joinLink,
  "class.links": classes.combinedLinks,
  "class.mine": classes.myBatch,
  "class.live": classes.live,
  "class.help": support.classHelp,
  "issue.menu": support.issueMenu,
  "issue.exercise": support.exerciseMenu,
  "issue.av": support.avMenu,
  "issue.other": support.otherIssueMenu,
  "other.menu": support.otherMenu,
  "account.menu": support.accountMenu,
  // "Speak to our team" raises the callback ticket at once
  "callback.prompt": (ctx) => tickets.create(ctx, "callback"),
  "member.menu": membership.menu,
  "member.info": membership.info,
  "payment.status": membership.paymentStatus,
  "trial.support": trial.supportMenu,
  "trial.mine": trial.mine,
  "trial.details": trial.details,
  "share.invite": trial.invite,
  "share.family": trial.forwardToFamily,
  "share.status": trial.shareStatus,
  "feedback.positive": trial.positiveFeedback,
  "feedback.good": trial.feelingGood,
  // An id that is not a known ticket type gets the normal welcome
  "ticket.new": (ctx, key) =>
    tickets.isType(key) ? tickets.create(ctx, key) : welcome.welcome(ctx),
  "ticket.status": tickets.status,
  "ticket.askclose": tickets.askClose,
  "ticket.close": tickets.close,
  "ticket.reopen": tickets.reopen,
  "ticket.askreopen": tickets.reopen,
};

// Typed text and template quick-reply buttons, matched on the whole message
const keywords = {
  "start 10-day trial": "trial.start",
  "start 10 days trial": "trial.start",
  "join membership": "plans.info",
  "view plans": "plans.info",
  plans: "plans.info",
  membership: "member.menu",
  "contact us": "support.menu",
  "need help": "support.menu",
  help: "support.menu",
  support: "support.menu",
  menu: "support.menu",
  "join class": "class.menu",
  "join my class": "class.menu",
  "today's class": "class.menu",
  class: "class.menu",
  "get class link": "class.links",
  "class link": "class.links",
  "class schedule": "class.schedule",
  schedule: "class.schedule",
  "trial details": "trial.details",
  "share with family": "share.family",
  "share on status": "share.status",
  "share on whatsapp": "share.status",
  "join live class": "class.live",
  "invite friends & family": "share.invite",
  "invite friend & family": "share.invite",
  "invite friends and family": "share.invite",
  "invite friends": "share.invite",
  "yes, comfortable": "feedback.positive",
  "too difficult": "ticket.new:feedbackDifficult",
  "need assistance": "ticket.new:feedbackHelp",
  "ticket status": "ticket.status",
  "my ticket": "ticket.status",
  "close ticket": "ticket.status",
  "reopen ticket": "ticket.status",
  "payment status": "payment.status",
  "payment help": "payment.status",
  "stop promotions": "ticket.new:stoppromo",
  "stop sunday": "ticket.new:stopsunday",
  // Quick replies on the message templates
  "view class timings": "class.menu",
  "other class times": "class.menu",
  "view trial status": "trial.details",
  "view session details": "sunday.link",
  "session details": "sunday.link",
  "get joining link": "sunday.link",
  "join 10 am q&a": "sunday.link",
  "invite family": "share.invite",
  "renew membership": "plans.info",
  "rejoin now": "plans.info",
  "retry payment": "plans.open",
  "request callback": "ticket.new:callback",
  "feeling good": "feedback.good",
  "feeling better": "feedback.good",
  "no improvement": "ticket.new:noimprovement",
  "select class time": "class.select",
  "change class time": "class.select",
  "change time": "class.select",
  "view health topics": "support.menu",
  "watch health video": "support.menu",
};

// Payload set on a template button
const payloads = {
  class_join_now: "class.mine",
};

const resolveAction = ({ actionId, payload, text }) => {
  if (actionId) return actionId;
  if (Object.hasOwn(payloads, payload)) return payloads[payload];
  const value = text
    .trim()
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/\s+/g, " ");
  if (Object.hasOwn(keywords, value)) return keywords[value];
  // Reminder buttons such as "Join 6:30AM Batch", "Join 5PM Batch" or "06:30"
  const time =
    /^(?:join )?(\d{1,2})(?::(\d{2}))? ?([ap]m)?(?: ist)?(?: batch| class)?$/.exec(
      value,
    );
  // A bare number is not a time: it needs minutes or AM/PM
  if (time && (time[2] || time[3])) {
    const [, hour, minute = "00", suffix] = time;
    return suffix
      ? `class.link:${Number(hour)}:${minute} ${suffix.toUpperCase()}`
      : `class.link:${hour.padStart(2, "0")}:${minute}`;
  }
  return null;
};

const dispatch = (ctx, action) => {
  const [, name, arg] = /^([^:]*)(?::(.*))?$/.exec(action || "") || [];

  if (Object.hasOwn(actions, name)) {
    return actions[name](ctx, arg);
  }

  // Greeting or anything unrecognised
  return welcome.welcome(ctx);
};

exports.handleMessage = async (message) => {
  const phone = message.from;
  try {
    let customer = await api.getCustomerByPhone(phone);
    if (customer?.humanHandoff) {
      console.log(`Human handoff active for ${phone}; no automated reply`);
      return;
    }
    const { profileName } = message;
    let action = resolveAction(message);
    if (!customer) {
      const registered = await registration.handle({
        phone,
        profileName,
        action,
      });
      if (!registered) return;
      ({ customer, action } = registered);
    }
    const name = customer.name || profileName || "there";
    await dispatch({ phone, name, customer }, action);
  } catch (error) {
    console.error(
      `ALERT: could not handle message ${message.id}:`,
      error.response?.data || error.message,
    );
    await send
      .text(
        phone,
        null,
        "Sorry, we could not complete your request right now. Please try again in a few minutes.",
      )
      .catch(() => {});
  }
};
