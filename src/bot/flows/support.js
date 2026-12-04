const config = require("../../config");
const send = require("../send");

// 83003 Support category selection ("MY TICKET STATUS" is an added row)
exports.menu = ({ phone, name }) =>
  send.list(
    phone,
    "Welcome to Balance Plus Support",
    `Namaste ${name}!\nWe are here to assist you.\nPlease select how we can help you today.\n\nTeam Balance Plus`,
    "OPEN SUPPORT MENU",
    [
      { id: "booking", title: "BOOK APPOINTMENT" },
      { id: "class.help", title: "CLASS & EXERCISE HELP" },
      { id: "member.menu", title: "MEMBERSHIP & PAYMENT" },
      { id: "other.menu", title: "OTHER / HELP" },
      { id: "callback.prompt", title: "SPEAK TO OUR TEAM" },
      { id: "ticket.status", title: "MY TICKET STATUS" },
    ],
  );

const buttonMenu =
  (header, line, buttons) =>
  ({ phone, name }) =>
    send.buttons(phone, header, `Namaste ${name}!\n${line}`, buttons);

// 83101
exports.classHelp = buttonMenu(
  "Balance Plus Class & Exercise Help",
  "What would you like help with?\nPlease choose below.",
  [
    ["class.links", "GET CLASS LINK"],
    ["class.schedule", "CLASS SCHEDULE"],
    ["issue.menu", "EXERCISE / TECH HELP"],
  ],
);

// 83120
exports.issueMenu = buttonMenu(
  "Balance Plus Exercise & Technical Help",
  "Please select where you need help.\nWe will arrange support without asking you to type.",
  [
    ["issue.exercise", "EXERCISE HELP"],
    ["issue.av", "VIDEO / AUDIO"],
    ["issue.other", "OTHER ISSUE"],
  ],
);

// 83121
exports.exerciseMenu = buttonMenu(
  "Exercise Help",
  "Please choose the concern you are facing.\nOur physiotherapy team will contact you.",
  [
    ["ticket.new:pain", "PAIN / DISCOMFORT"],
    ["ticket.new:difficult", "TOO DIFFICULT"],
    ["ticket.new:fall", "FALL / BALANCE"],
  ],
);

// 83125
exports.avMenu = buttonMenu(
  "Video or Audio Help",
  "Which problem are you facing?\nSelect an option and we will contact you.",
  [
    ["ticket.new:sound", "NO SOUND"],
    ["ticket.new:video", "VIDEO NOT PLAYING"],
    ["ticket.new:link", "LINK NOT OPENING"],
  ],
);

// 83129
exports.otherIssueMenu = buttonMenu(
  "Other Class Assistance",
  "Please choose your issue below.",
  [
    ["ticket.new:reminder", "MISSED REMINDER"],
    ["ticket.new:notstarted", "CLASS NOT STARTED"],
    ["ticket.new:otherclass", "OTHER PROBLEM"],
  ],
);

// 83301
exports.otherMenu = buttonMenu(
  "Balance Plus Support",
  "How can we help you today?\nPlease choose an option below.",
  [
    ["trial.support", "TRIAL & REFERRAL"],
    ["ticket.new:feedback", "FEEDBACK / COMPLAINT"],
    ["account.menu", "ACCOUNT & MESSAGES"],
  ],
);

// 83330
exports.accountMenu = buttonMenu(
  "Balance Plus Account Support",
  "What would you like to manage?\nPlease select an option below.",
  [
    ["ticket.new:stoppromo", "STOP PROMOTIONS"],
    ["ticket.new:stopsunday", "STOP SUNDAY"],
    ["ticket.new:account", "ACCOUNT HELP"],
  ],
);

// 83401
exports.callbackPrompt = buttonMenu(
  "Balance Plus Customer Support",
  "Would you like to speak with our team?\nSimply tap below, and our team will contact you on your registered number.",
  [["ticket.new:callback", "REQUEST CALLBACK"]],
);

// 83010
exports.booking = ({ phone, name }) =>
  send.link(
    phone,
    "Book an Appointment with Balance Plus",
    `Namaste ${name}!\nYou can choose your doctor, preferred available date and time on our secure booking page.\nAfter the website confirms your booking, we will send the details here on WhatsApp.`,
    "BOOK APPOINTMENT",
    config.bookingUrl,
  );
