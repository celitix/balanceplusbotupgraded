# Change Log

Every change to the bot is recorded here, newest first, with its date.

## 2026-12-14

### Message design
- The **Join Membership** and **Book Appointment** messages now have emojis, spacing between sections and a header.
- The repeated "Welcome to Balance Plus Physio-Fit!" line was removed from the membership message, and the plan lengths were added.

## 2026-12-12

### New customers
- A number that is not registered now gets the approved template `8100_welcome_message` with the welcome image. `{{1}}` is the WhatsApp profile name ("there" if the webhook has none).
- The number is registered from the webhook with only `name` and `whatsappNumber` (`POST /customer/register`). Indian numbers are sent without the `91` prefix. The age and name questions were removed.
- The template button "START 10 DAYS TRIAL" starts the trial.

### Registered customers
- The welcome message no longer has "Start 10-Day Trial".
  - Paid member: **Contact Us** only.
  - Everyone else: **Join Membership** and **Contact Us**.

### Membership
- "Join Membership" and "View Plans" send one button that opens the website checkout (`/pay/<customer _id>`).
- The plan list and the separate "Pay Now" message were removed.

### Support
- "Speak to Our Team" creates the callback ticket immediately, without the "Request Callback" question.
- "Reopen Ticket" reopens immediately, without asking the customer to type a reason.

### Trial activation
- New wording with trial dates, class timings and the personal class link. The "Today's Class" button was removed.

### Reminder template buttons (sent by the CRM)
- **Join Live Class** sends the class link message. Paid members get their own batch, trial users the next class.
- **Invite Friends & Family** sends the invitation, then the thank-you message.
- **Share on WhatsApp** sends today's poster from `GET /daily-post?day=<weekday>` with the share text as caption, then the thank-you message. Without a poster for the day, the text is sent alone.

### Settings
- Optional: `WELCOME_TEMPLATE_NAME`, `WELCOME_TEMPLATE_IMAGE_URL`.

## 2026-12-05

### Sunday link (`src/bot/flows/classes.js`, `sundayLink`)
- "JOIN 10 AM Q&A" sends the customer's own link, `https://www.balanceplus.in/sunday-special/<whatsappnumber>`, instead of "joining link is not yet available" (commit `c220ad7`).
- The "Invite Family" button was removed from this message.
