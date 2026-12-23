// Parses the Meta Cloud API webhook shape (the format Celitix uses for sending)
const toMessage = (message, contacts) => {
  const reply =
    message.interactive?.button_reply || message.interactive?.list_reply;
  const contact =
    contacts.find((item) => item.wa_id === message.from) || contacts[0];

  return {
    id: message.id,
    from: message.from,
    profileName: contact?.profile?.name,
    actionId: reply?.id || null,
    payload: message.button?.payload,
    // Template quick replies arrive as `button`, typed messages as `text`
    text: reply?.title || message.button?.text || message.text?.body || "",
  };
};

exports.parseInbound = (body) => {
  const values = Array.isArray(body?.entry)
    ? body.entry.flatMap((entry) =>
        (Array.isArray(entry?.changes) ? entry.changes : []).map((change) => change.value),
      )
    : [body?.value || body];

  return values.flatMap((value) =>
    (Array.isArray(value?.messages) ? value.messages : [])
      .filter(
        (message) =>
          /^\d{8,15}$/.test(message.from || "") && message.type !== "reaction",
      )
      .map((message) => toMessage(message, value.contacts || [])),
  );
};
