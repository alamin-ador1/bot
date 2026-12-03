# Nexora AI WhatsApp Bot 🤖

[Nexora AI](https://alamin-ador1.github.io/nexora-ai/)-এর WhatsApp নম্বরের জন্য bot। কাস্টমারের প্রশ্নের উত্তর দেয়, চ্যাটেই অর্ডার নেয়, ওয়েবসাইট থেকে আসা অর্ডার নিজে থেকে রেকর্ড করে, আর আপনাকে (অ্যাডমিন) প্রতিটা অর্ডারের নোটিফিকেশন পাঠায়।

## কী কী পারে

**কাস্টমারের জন্য**
- **প্রশ্নের উত্তর:** দাম, warranty, refund, কতক্ষণে Active হয়, কোন Email-এ, পেমেন্ট নম্বর, Shared account মানে কী ইত্যাদি (বাংলা, ইংরেজি, বাংলিশ সব বোঝে)
- **প্ল্যান সাজেস্ট:** "coding er jonno kon ta?" লিখলে Claude Pro, "chobi" লিখলে ChatGPT Plus ইত্যাদি
- **প্ল্যানের বিস্তারিত:** "claude max" লিখলে দাম ও ফিচার দেখায়
- **চ্যাটে অর্ডার:** ওয়েবসাইটের ফর্মের মতোই ধাপ: প্ল্যান → নাম → Email → পেমেন্ট মাধ্যম → (নম্বর দেখায়) → কোন নম্বর থেকে পাঠিয়েছেন → TrxID → কনফার্ম
  - Claude Max ও 1 Year প্ল্যানে শুধু Bank transfer দেয়
  - Shared Account-এ Email চায় না
  - নম্বর, Email আর TrxID ওয়েবসাইটের নিয়মেই যাচাই করে, একই TrxID দুইবার নেয় না
- **ওয়েবসাইটের অর্ডার:** সাইটের "অর্ডার কনফার্ম করুন" থেকে আসা মেসেজ চিনে সরাসরি অর্ডার নম্বর দেয়। দাম না মিললে আপনাকে সতর্ক করে।
- **status:** নিজের অর্ডারের অবস্থা দেখা
- **agent:** মানুষের সাথে কথা বলতে চাইলে bot ওই চ্যাটে ৬ ঘণ্টা চুপ থাকে, আপনাকে জানায়
- ছবি/স্ক্রিনশট পাঠালে TrxID লিখে পাঠাতে বলে

**আপনার (অ্যাডমিন) জন্য**, `ADMIN_NUMBER` থেকে লিখবেন:

| কমান্ড | কাজ |
|---|---|
| `admin` | সব অ্যাডমিন কমান্ড দেখায় |
| `orders` | চলমান সব অর্ডার |
| `order NX1001` | একটা অর্ডারের বিস্তারিত |
| `ok NX1001` | পেমেন্ট পেয়েছি → কাস্টমারকে জানায় |
| `active NX1001` | প্ল্যান Active → কাস্টমারকে জানায় |
| `reject NX1001 ভুল TrxID` | অর্ডার বাতিল, কারণসহ কাস্টমারকে জানায় |
| `send NX1001 Login: ... OTP: ...` | কাস্টমারকে মেসেজ পাঠায় (Shared account-এর লগইন দিতে) |
| `send 01712345678 লেখা` | যেকোনো নম্বরে মেসেজ |
| `bot on 01712345678` | "agent" চাওয়া কাস্টমারের জন্য bot আবার চালু |

অর্ডারগুলো `data/orders.json` ফাইলে থাকে। `.env`-এ `ORDERS_URL` দিলে ওয়েবসাইটের মতো Google Sheet-এও যোগ হয়।

---

## ১. ইন্সটল

[Node.js](https://nodejs.org) 18 বা তার পরের ভার্সন লাগবে।

```bash
npm install
cp .env.example .env      # তারপর .env ফাইলে ADMIN_NUMBER ইত্যাদি দিন
```

## ২. দাম বা উত্তর বদলানো

সব তথ্য `src/config.js` ফাইলে: প্ল্যান, দাম, পেমেন্ট নম্বর, FAQ-এর উত্তর। **ওয়েবসাইটে দাম বদলালে এখানেও বদলাবেন।** `siteName` ঠিক ওয়েবসাইটের প্ল্যানের নামের মতো রাখবেন, না হলে সাইটের অর্ডার চিনতে পারবে না।

## ৩. WhatsApp ছাড়াই টেস্ট

```bash
npm run cli     # টার্মিনালে কাস্টমার সেজে চ্যাট করুন; /as 8801700000000 লিখলে অ্যাডমিন
npm test        # স্বয়ংক্রিয় টেস্ট
```

## ৪. WhatsApp-এর সাথে যুক্ত করা

ওয়েবসাইটের সব অর্ডার যায় **01995898170** নম্বরে, তাই bot এই নম্বরেই চালাতে হবে, আর `ADMIN_NUMBER` হবে আপনার অন্য একটা নম্বর।

### উপায় ক: whatsapp-web.js (সহজ, এখনকার নম্বর ও চ্যাট যেমন আছে থাকবে)

```bash
npm run start:web
```

01995898170-এর ফোনে **WhatsApp → Linked devices → Link a device** দিয়ে টার্মিনালের QR scan করুন। ফোনেও আগের মতো WhatsApp চালাতে পারবেন।
Bot সবসময় চালু রাখতে একটা কম্পিউটার বা VPS-এ চালু রাখতে হবে (যেমন `pm2 start src/adapters/whatsapp-web.js`)।

> ⚠️ এটা unofficial পদ্ধতি। বেশি মেসেজ বা spam করলে WhatsApp নম্বর ban করতে পারে। bot শুধু কাস্টমারের মেসেজের উত্তর দেয়, নিজে থেকে কাউকে মেসেজ করে না, তাই ঝুঁকি কম, কিন্তু শূন্য নয়।

### উপায় খ: অফিসিয়াল WhatsApp Cloud API (ban-এর ঝুঁকি নেই)

> ⚠️ Cloud API-তে নম্বর যুক্ত করলে সাধারণত সেই নম্বর আর সাধারণ WhatsApp অ্যাপে চালানো যায় না (WhatsApp Business অ্যাপের "coexistence" সুবিধা থাকলে দুইটাই চলে)। নতুন নম্বর নিলে ওয়েবসাইটের `index.html`-এ `const WA = "8801995898170"` বদলাতে হবে।

1. [developers.facebook.com](https://developers.facebook.com) → **My Apps → Create App → Business** → **WhatsApp** যোগ করুন
2. **API Setup** থেকে `WHATSAPP_TOKEN` আর `PHONE_NUMBER_ID` `.env`-এ দিন (স্থায়ী token-এর জন্য System User token বানাতে হয়)
3. `npm start` চালান, তারপর server internet-এ খুলুন (টেস্টে `ngrok http 3000`, স্থায়ীভাবে Render/Railway/VPS)
4. **WhatsApp → Configuration → Webhook**: URL `https://<আপনার-url>/webhook`, Verify token = `.env`-এর `VERIFY_TOKEN`, তারপর **messages** subscribe করুন

---

## ফাইলের গঠন

```
src/
  config.js              ← প্ল্যান, দাম, পেমেন্ট নম্বর, FAQ (এখানে বদলান)
  bot.js                 ← bot-এর মূল logic
  store.js               ← অর্ডার সেভ (data/orders.json + ঐচ্ছিক Google Sheet)
  cli.js                 ← টার্মিনালে টেস্ট
  adapters/
    whatsapp-web.js      ← QR scan করে চালানো
    cloud-api.js         ← Meta Cloud API webhook server
test/bot.test.js
```
