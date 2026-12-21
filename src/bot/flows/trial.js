const config = require("../../config");
const send = require("../send");
const format = require("../format");
const api = require("../../services/balanceplus.service");
const media = require("../media");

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

// "Invite Friends & Family": the forwardable invitation, then the thank-you
exports.invite = async ({ phone, name, customer }) => {
  await send.text(
    phone,
    null,
    [
      "🌿 Move Better. Live Stronger.",
      "Join Balance Plus – 10-Day FREE Trial!",
      "Experience live online exercise sessions guided by Dr. Pramod Maurya (PT).",
      "✅ Physio-Fit & Physio-Strong Programs",
      "✅ 6 Flexible Class Timings",
      "✅ Strength, Mobility & Fitness",
      "✅ Sunday Interactive Sessions",
      "✅ Exercise from the Comfort of Home",
      "🎁 Start Your 10-Day Free Trial",
      `Register Here: ${referralUrl(customer)}`,
      "Balance Plus",
      "Your Partner in Better Health.",
    ].join("\n"),
    null,
  );
  await send.text(
    phone,
    null,
    [
      `Thank you, ${name}! ❤️`,
      "Good health is even better when shared.",
      "Simply forward the above invitation to your friends, family and loved ones, or share it on your WhatsApp Status.",
      "Together, let's build a healthier community!",
      "Dr. Pramod Maurya (PT)",
      "Balance Plus",
    ].join("\n"),
    null,
  );
};

// Today's post from the Daily Post API, or null
const todaysPost = async () => {
  const day = format.istWeekday();
  try {
    const post = await api.getDailyPost(day);
    if (post) return post;
    console.warn(`ALERT: no daily post for ${day}`);
  } catch (error) {
    console.error("ALERT: daily post failed:", error.message);
  }
  return null;
};

// Used only when there is no post for today
const FALLBACK_SHARE_TEXT = [
  "🌿 Move Better. Live Stronger.",
  "Balance Plus – 10-Day FREE Trial",
  "Live online exercise with Dr. Pramod Maurya (PT).",
  "✓ Physio-Fit & Physio-Strong",
  "✓ 6 Flexible Class Timings",
  "✓ Strength, Mobility & Fitness",
  "✓ Exercise from Home",
  "Start Your Free Trial Today!",
].join("\n");

// "Share on WhatsApp": today's post (image, title and quote from the API) with
// the registration link, then the thank-you
exports.shareStatus = async ({ phone, name, customer }) => {
  const post = await todaysPost();
  const register = `Register Now: ${referralUrl(customer)}`;
  const caption = post
    ? [post.title && `*${post.title}*`, post.quote, register]
        .filter(Boolean)
        .join("\n\n")
    : `${FALLBACK_SHARE_TEXT}\n${register}`;

  // Google Drive links are converted, and the image is checked before sending
  const image = post && media.directImageUrl(post.imageUrl);
  const sendImage = Boolean(image) && (await media.usableImage(image));
  if (post && !sendImage) {
    console.error(`ALERT: daily post image is not usable: ${post.imageUrl}`);
  }

  if (sendImage) await send.image(phone, image, caption);
  else await send.text(phone, null, caption, null);

  await send.text(
    phone,
    null,
    [
      `Thank you, ${name}! ❤️`,
      "Inspire your friends and family to live healthier.",
      `Share the above ${sendImage ? "poster" : "message"} on your WhatsApp Status along with the registration link.`,
      "A small share can make a big difference in someone's life.",
      "Dr. Pramod Maurya (PT)",
      "Balance Plus",
    ].join("\n"),
    null,
  );
};

// 86002 Forward to family
exports.forwardToFamily = ({ phone, customer }) =>
  send.text(
    phone,
    "Invite Your Family to Try Physio-Fit",
    `Invite your family to try Balance Plus Physio-Fit!\n10-Day Free Trial of online live physiotherapist-guided exercise classes with Dr. Pramod Maurya (PT).\nJoin here: ${referralUrl(customer)}\nPlease forward this invitation to anyone who may benefit.`,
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
