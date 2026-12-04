const crypto = require("crypto");
const config = require("../config");

const isTracked = () => Boolean(config.publicUrl && config.linkSecret);

const sign = (phone, batchId) =>
  crypto
    .createHmac("sha256", config.linkSecret)
    .update(`${phone}:${batchId}`)
    .digest("hex")
    .slice(0, 32);

exports.isTracked = isTracked;

exports.isValid = (phone, batchId, signature) => {
  if (!isTracked()) return false;
  const expected = Buffer.from(sign(phone, batchId));
  const given = Buffer.from(String(signature));
  return (
    expected.length === given.length && crypto.timingSafeEqual(expected, given)
  );
};

// The customer's permanent class link. Tracked links are per batch; otherwise
// the website's personal class page is used.
exports.classUrl = (customer, batchId) => {
  const phone = encodeURIComponent(customer.whatsappNumber);
  if (!isTracked()) return `${config.classLinkBaseUrl}/${phone}`;
  const batch = encodeURIComponent(batchId);
  return `${config.publicUrl}/balanceplus/join/${phone}/${batch}/${sign(customer.whatsappNumber, batchId)}`;
};
