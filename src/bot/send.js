const celitix = require("../services/celitix.service");

const FOOTER = "Team Balance Plus";
const textHeader = (text) => (text ? { type: "text", text } : undefined);

exports.template = (to, name, bodyParams, imageUrl) =>
  celitix.sendTemplateMessage(to, name, "en", bodyParams, {
    type: "image",
    image: { link: imageUrl },
  });

exports.image = (to, url, caption) => celitix.sendImage(to, url, caption);

exports.text = (to, header, body, footer = FOOTER) =>
  celitix.sendText(
    to,
    [header && `*${header}*`, body, footer].filter(Boolean).join("\n\n"),
  );

// buttons: [[id, title], ...] - max 3, titles max 20 characters
exports.buttons = (to, header, body, buttons, footer = FOOTER) =>
  celitix.sendButtonMessage(
    to,
    textHeader(header),
    body,
    footer,
    buttons.map(([id, title]) => ({ type: "reply", reply: { id, title } })),
  );

// rows: [{ id, title, description? }] - max 10, titles max 24 characters
exports.list = (to, header, body, buttonText, rows) =>
  celitix.sendListMessage(to, header, body, buttonText, [
    { title: "Options", rows },
  ]);

exports.link = (to, header, body, label, url, footer = FOOTER) =>
  celitix.sendCtaUrlButtonMessage(
    to,
    textHeader(header),
    body,
    label,
    url,
    footer,
  );
