const send = require("../send");
const format = require("../format");
const api = require("../../services/balanceplus.service");

// Categories used by the Balance Plus admin panel
const CATEGORY = {
  EXERCISE: "EXERCISE_HELP",
  TECHNICAL: "TECHNICAL",
  BILLING: "BILLING",
  CALL: "CALL_ASSISTANCE",
  OTHER: "OTHER",
};

const EMERGENCY =
  "If you have a medical emergency or serious injury, seek urgent local medical care instead of waiting for a callback.";

const CLOSED_STATUSES = ["CLOSED", "RESOLVED"];

// Confirmation copy, sent only after the API returns a ticket number
const confirm = (header, body) => (ctx, ticketId) =>
  send.text(ctx.phone, header, body(ctx.name, ticketId, ctx.phone));

const physio = (concern) =>
  confirm(
    "Exercise Support Request Received",
    (name, id) =>
      `Namaste ${name}!\nConcern: ${concern}\nTicket Number: ${id}\nOur physiotherapy team will contact you.\n${EMERGENCY}`,
  );

const technical = (issue) =>
  confirm(
    "Technical Support Request Received",
    (name, id) =>
      `Namaste ${name}!\nIssue: ${issue}\nTicket Number: ${id}\nOur technical team will check the issue and contact you.`,
  );

const classOps = (issue) =>
  confirm(
    "Class Support Request Received",
    (name, id) =>
      `Namaste ${name}!\nIssue: ${issue}\nTicket Number: ${id}\nOur Balance Plus team will contact you to assist.`,
  );

// There is no preference API, so never claim the opt-out is already saved
const optOut = (what) =>
  confirm(
    "Request Received",
    (name, id) =>
      `Namaste ${name}!\nYour request to stop ${what} has been sent to our team.\nTicket Number: ${id}\nOur team will update your preference.`,
  );

const type = (category, description, reply) => ({
  category,
  description: `WhatsApp: ${description}`,
  label: description,
  reply,
});

const TYPES = {
  // 83121 -> 83123
  pain: type(
    CATEGORY.EXERCISE,
    "Pain / discomfort",
    physio("Pain / Discomfort"),
  ),
  difficult: type(
    CATEGORY.EXERCISE,
    "Class too difficult",
    physio("Too Difficult"),
  ),
  fall: type(
    CATEGORY.EXERCISE,
    "Fall / balance concern",
    physio("Fall / Balance"),
  ),
  // 88405 NO IMPROVEMENT
  noimprovement: type(
    CATEGORY.EXERCISE,
    "No improvement reported",
    physio("No Improvement"),
  ),
  // 88009 / 88203 - there is no API to save the preferred timing
  classtime: type(
    CATEGORY.OTHER,
    "Set or change preferred class timing",
    confirm(
      "Request Received",
      (name, id) =>
        `Namaste ${name}!\nYour request to set your preferred class timing has been sent to our team.\nTicket Number: ${id}\nOur team will contact you to update it.`,
    ),
  ),
  // 84003 / 84004 - Day 4 feedback buttons
  feedbackDifficult: type(
    CATEGORY.EXERCISE,
    "Day 4 feedback - class too difficult",
    confirm(
      "We Have Received Your Concern",
      (name, id) =>
        `Thank you for telling us, ${name}.\nWe have created a request for our physiotherapy team to review your concern.\nSupport reference: ${id}\nOur team will contact you to help. Until then, avoid movements that cause pain.`,
    ),
  ),
  feedbackHelp: type(
    CATEGORY.EXERCISE,
    "Day 4 feedback - needs assistance",
    confirm(
      "Your Help Request Is Received",
      (name, id) =>
        `We are here to help, ${name}.\nYour Balance Plus support request has been created.\nSupport reference: ${id}\nOur team will contact you to assist with your class or exercise question.`,
    ),
  ),
  // 83125 -> 83128 / 83104
  sound: type(
    CATEGORY.TECHNICAL,
    "No sound in live class",
    technical("No Sound"),
  ),
  video: type(
    CATEGORY.TECHNICAL,
    "Video not playing",
    technical("Video Not Playing"),
  ),
  link: type(
    CATEGORY.TECHNICAL,
    "Personal class link not opening",
    confirm(
      "Balance Plus Class Link Support",
      (name, id) =>
        `Namaste ${name}!\nWe have registered an issue with your regular class joining link.\nTicket Number: ${id}\nOur technical support team will check it and contact you.`,
    ),
  ),
  // 83129 -> 83130
  reminder: type(
    CATEGORY.OTHER,
    "Missed class reminder",
    classOps("Missed Reminder"),
  ),
  notstarted: type(
    CATEGORY.OTHER,
    "Class not started",
    classOps("Class Not Started"),
  ),
  otherclass: type(
    CATEGORY.OTHER,
    "Other class problem",
    classOps("Other Problem"),
  ),
  // 83213
  payment: type(
    CATEGORY.BILLING,
    "Payment help",
    confirm(
      "Payment Support Request Received",
      (name, id) =>
        `Namaste ${name}!\nOur team has received your payment-related concern.\nTicket Number: ${id}\nWe will verify your transaction and contact you.\nIf money has been deducted, please avoid another payment until status is confirmed.`,
    ),
  ),
  // 83313
  referral: type(
    CATEGORY.OTHER,
    "Referral support",
    confirm(
      "Referral Support Request Received",
      (name, id) =>
        `Namaste ${name}!\nYour referral-related enquiry has been registered.\nTicket Number: ${id}\nOur team will check your referral details and assist you.`,
    ),
  ),
  // 83322
  feedback: type(
    CATEGORY.OTHER,
    "Feedback / complaint",
    confirm(
      "Balance Plus Support",
      (name, id) =>
        `Namaste ${name}!\nWe have received your feedback/support request.\nTicket Number: ${id}\nOur team will contact you to assist further.`,
    ),
  ),
  // 83335
  account: type(
    CATEGORY.OTHER,
    "Account support",
    confirm(
      "Account Support Request Received",
      (name, id) =>
        `Namaste ${name}!\nYour account support request has been registered.\nTicket Number: ${id}\nOur team will contact you to assist further.`,
    ),
  ),
  stoppromo: type(
    CATEGORY.OTHER,
    "STOP PROMOTIONS - opt out of marketing messages",
    optOut("promotional messages"),
  ),
  stopsunday: type(
    CATEGORY.OTHER,
    "STOP SUNDAY - opt out of Sunday reminders",
    optOut("Sunday Special reminders"),
  ),
  // 83402
  callback: type(
    CATEGORY.CALL,
    "Callback requested",
    confirm(
      "Callback Request Confirmed",
      (name, id, phone) =>
        `Namaste ${name}!\nYour callback request has been registered successfully.\nContact Number: ${phone}\nRequest Number: ${id}\nOur Balance Plus team will contact you to assist further.`,
    ),
  ),
};

exports.create = async (ctx, key) => {
  if (!Object.hasOwn(TYPES, key)) throw new Error(`Unknown ticket type: ${key}`);
  const request = TYPES[key];

  const { ticket, isExisting } = await api.createTicket({
    customerId: ctx.customer._id,
    category: request.category,
    description: request.description,
  });

  // New ticket, or a repeated tap for the same concern
  if (!isExisting || ticket.description === request.description) {
    return request.reply(ctx, ticket.ticketId);
  }

  // A different ticket is already open, so this concern was NOT recorded
  console.warn(
    `ALERT: "${request.label}" not recorded for ${ctx.customer.customerId}; open ticket ${ticket.ticketId}`,
  );
  const note = request.category === CATEGORY.EXERCISE ? `\n${EMERGENCY}` : "";
  return send.buttons(
    ctx.phone,
    "You Have an Open Request",
    `Namaste ${ctx.name}!\nYou already have an open support ticket: ${ticket.ticketId}\nYour new request (${request.label}) could not be added separately. Please mention it when our team contacts you.${note}`,
    [["ticket.status", "TICKET STATUS"]],
  );
};

const openTickets = async (customer) =>
  (await api.getCustomerTickets(customer._id)).filter(
    (ticket) => !CLOSED_STATUSES.includes(ticket.status),
  );

const noOpenTicket = ({ phone, name }) =>
  send.buttons(
    phone,
    "Ticket Status",
    `Namaste ${name}!\nYou have no open support ticket.`,
    [["support.menu", "SUPPORT MENU"]],
  );

// "EXERCISE_HELP" -> "Exercise help"
const label = (value = "") =>
  value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, " ");

const allTickets = (customer) =>
  api.getCustomerTickets(customer._id, { includeClosed: true });

const isClosed = (ticket) => CLOSED_STATUSES.includes(ticket.status);

const lastClosed = (tickets) =>
  tickets
    .filter(isClosed)
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))[0];

exports.status = async (ctx) => {
  const tickets = await allTickets(ctx.customer);
  const ticket = tickets.find((item) => !isClosed(item));
  if (!ticket) {
    const closed = lastClosed(tickets);
    if (!closed) return noOpenTicket(ctx);
    return send.buttons(
      ctx.phone,
      "Ticket Status",
      `Namaste ${ctx.name}!\nYou have no open support ticket.\nLast ticket: ${closed.ticketId}\nStatus: ${label(closed.status)}\nIf the issue is not solved, you can reopen it.`,
      [
        [`ticket.askreopen:${closed._id}`, "REOPEN TICKET"],
        ["support.menu", "SUPPORT MENU"],
      ],
    );
  }
  const details = String(ticket.description || "-").slice(0, 300);
  return send.buttons(
    ctx.phone,
    "Ticket Status",
    `Namaste ${ctx.name}!\nTicket Number: ${ticket.ticketId}\nCategory: ${label(ticket.category)}\nStatus: ${label(ticket.status)}\nRaised On: ${format.formatDate(ticket.createdAt)}\nDetails: ${details}`,
    [
      [`ticket.askclose:${ticket._id}`, "CLOSE TICKET"],
      ["support.menu", "SUPPORT MENU"],
    ],
  );
};

// Ids come from the webhook, so only act on the sender's own open tickets
const findOwnOpenTicket = async (customer, id) =>
  (await openTickets(customer)).find((ticket) => ticket._id === id);

exports.askClose = async (ctx, id) => {
  const ticket = await findOwnOpenTicket(ctx.customer, id);
  if (!ticket) return noOpenTicket(ctx);
  return send.buttons(
    ctx.phone,
    "Close Ticket?",
    `Do you want to close ticket ${ticket.ticketId}?\nClose it only if your issue is resolved.`,
    [
      [`ticket.close:${ticket._id}`, "YES, CLOSE"],
      ["ticket.status", "KEEP OPEN"],
    ],
  );
};

exports.close = async (ctx, id) => {
  const ticket = await findOwnOpenTicket(ctx.customer, id);
  if (!ticket) return noOpenTicket(ctx);
  await api.closeTicket(ticket._id, ctx.customer._id);
  return send.text(
    ctx.phone,
    "Ticket Closed",
    `Namaste ${ctx.name}!\nTicket ${ticket.ticketId} has been closed.`,
  );
};

// Reopening needs a typed reason: remember who we asked. In memory only.
const REASON_WINDOW_MS = 10 * 60 * 1000;
const awaitingReason = new Map();

// A closed ticket of the sender's, when no other ticket is open
const findReopenable = async (customer, id) => {
  const tickets = await allTickets(customer);
  if (tickets.some((ticket) => !isClosed(ticket))) return null;
  return tickets.find((ticket) => ticket._id === id) || null;
};

exports.askReopen = async (ctx, id) => {
  const ticket = await findReopenable(ctx.customer, id);
  if (!ticket) return exports.status(ctx);
  awaitingReason.set(ctx.phone, { id, at: Date.now() });
  return send.buttons(
    ctx.phone,
    "Reopen Ticket",
    `Please type the issue you are still facing with ticket ${ticket.ticketId} and send it.`,
    [["support.menu", "CANCEL"]],
  );
};

// Returns the ticket id we are waiting on, once
exports.takePendingReopen = (phone) => {
  const pending = awaitingReason.get(phone);
  awaitingReason.delete(phone);
  if (!pending || Date.now() - pending.at > REASON_WINDOW_MS) return null;
  return pending.id;
};

exports.reopen = async (ctx, id) => {
  const ticket = await findReopenable(ctx.customer, id);
  if (!ticket) return exports.status(ctx);
  await api.reopenTicket(ticket._id, {
    customerId: ctx.customer._id,
    reason: ctx.text.trim().slice(0, 500),
  });
  return send.text(
    ctx.phone,
    "Ticket Reopened",
    `Namaste ${ctx.name}!\nTicket ${ticket.ticketId} has been reopened.\nOur team will contact you.`,
  );
};
