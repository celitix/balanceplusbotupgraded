const IST = "Asia/Kolkata";

exports.formatDate = (value) => {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return "Not available";
  return date.toLocaleDateString("en-IN", {
    timeZone: IST,
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// "17:00" -> "5:00 PM"
exports.formatTime = (hhmm) => {
  const [hours, minutes] = String(hhmm).split(":").map(Number);
  const suffix = hours >= 12 ? "PM" : "AM";
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${suffix}`;
};

// "YEAR_12" -> "12 Months"; unknown shapes are shown as received
exports.formatPlan = (plan) => {
  if (!plan) return "No plan";
  const months = /_(\d+)$/.exec(plan)?.[1];
  return months ? `${months} Months` : plan;
};

const inFuture = (value) => new Date(value).getTime() > Date.now();

const isPaid = (customer) =>
  ["ACTIVE", "EXPIRING"].includes(customer?.membership?.status) &&
  inFuture(customer.membership.endDate);

const isTrialActive = (customer) =>
  Boolean(customer?.trial?.active) && inFuture(customer.trial.endDate);

exports.isPaid = isPaid;
exports.isTrialActive = isTrialActive;
exports.hasClassAccess = (customer) =>
  isPaid(customer) || isTrialActive(customer);

exports.trialStatus = (customer) => {
  if (isTrialActive(customer)) return "Active";
  if (customer?.trial?.converted) return "Converted to membership";
  if (customer?.trial?.endDate) return "Ended";
  return "No trial on record";
};

// YYYY-MM-DD and weekday in India
exports.istDate = (value = new Date()) =>
  new Date(value).toLocaleDateString("en-CA", { timeZone: IST });
exports.isSunday = (value = new Date()) =>
  new Date(value).toLocaleDateString("en-US", {
    timeZone: IST,
    weekday: "long",
  }) === "Sunday";

// Today if it is Sunday in India, otherwise the coming Sunday
exports.nextSunday = () => {
  const date = new Date();
  while (!exports.isSunday(date)) date.setTime(date.getTime() + 86400000);
  return date;
};

// Never offer a second trial, or a trial to someone who has been a member
exports.isTrialEligible = (customer) => {
  if (!customer) return true;
  const { trial = {}, membership = {} } = customer;
  return !(
    trial.active ||
    trial.startDate ||
    trial.endDate ||
    trial.converted ||
    membership.startDate ||
    membership.paymentId ||
    ["ACTIVE", "EXPIRING"].includes(membership.status)
  );
};

exports.formatAmount = (value) =>
  Number.isFinite(Number(value))
    ? `Rs. ${Number(value).toLocaleString("en-IN")}`
    : "Not available";

// The next class of the day (IST), or the first one if all have started
exports.nextBatch = (batches) => {
  const now = new Date().toLocaleTimeString("en-GB", {
    timeZone: IST,
    hour: "2-digit",
    minute: "2-digit",
  });
  return batches.find((batch) => batch.time > now) || batches[0];
};

// "Monday" ... "Sunday" in India
exports.istWeekday = (value = new Date()) =>
  new Date(value).toLocaleDateString("en-US", {
    timeZone: IST,
    weekday: "long",
  });
