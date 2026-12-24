# Change Log

Every change to the bot is recorded here, newest first, with its date.

## 2026-12-23

### START 10 DAYS TRIAL
- After a successful enrolment the bot no longer fails if the refreshed customer does not yet show the trial as active. It shows the trial from the refreshed customer, the API reply, or 10 days from today. Previously this case sent "Sorry, we could not complete your request right now" even though the trial had been created.

### SELECT CLASS TIME / CHANGE CLASS TIME (row 88009)
- Tapping SELECT CLASS TIME on the payment-success message (or CHANGE CLASS TIME) now shows the six batches from `GET /batches` as a list, instead of raising a support ticket. Trial users still get their class link.
- Picking a batch saves it with `PATCH /customers/<id>` `{batchId}`, then sends "Your Balance Plus Membership Is Set Up!" with GET CLASS LINK and CHANGE CLASS TIME. If the save fails the customer is asked to try again (no false confirmation). The ticket fallback is removed.
- Reminders (5 AM, 15 minutes before) are handled by the client's backend from the saved `batchId`.

### Join prompt for people who never had a trial
- When a registered customer with no trial or membership taps a class join button (Join Live Class, class link and similar), the "class access is inactive" message now also has a **START 10 DAYS TRIAL** button. Expired-trial and former members do not get it. Nothing is started without a tap.

### Fixes found in full testing
- An unknown `ticket.new:...` button id now shows the welcome message instead of "Sorry, we could not complete your request".
- A webhook with an unexpected shape (for example `entry` that is not a list) no longer throws inside the handler.
- Unreadable request bodies now return a plain 400 instead of printing a stack trace.

### Cleanup
- Removed the unused `sendFlowMessage` from `celitix.service.js` and the stray `.DS_Store` file.

## 2026-12-21

### Share on WhatsApp (daily post)
- The poster message now uses what `GET /daily-post?day=<weekday>` returns: the image, the title (bold) and the quote, followed by "Register Now: <referral link>". The fixed share text is used only when there is no post for the day.
- `imageUrl` can be a Google Drive link or a direct image link. Direct links (including `http://`, which is upgraded to `https://`) are used as they are.
- Google Drive links in `imageUrl` (`drive.google.com/file/d/<id>/view`) are a web page, not an image, so WhatsApp never delivered them. They are converted to the direct image address, and the image is checked (JPEG or PNG, up to 5 MB) before sending. If it is not usable, the title and quote are sent as text and the thank-you says "message" instead of "poster".
- New file: `src/bot/media.js`.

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
