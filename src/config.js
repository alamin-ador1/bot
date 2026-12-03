// ==============================================
// Nexora AI-এর তথ্য। দাম, প্ল্যান বা উত্তর বদলাতে শুধু এই ফাইলটা এডিট করুন।
// (তথ্যগুলো https://alamin-ador1.github.io/nexora-ai/ থেকে নেওয়া)
// ==============================================

const shop = {
  name: 'Nexora AI',
  website: 'https://alamin-ador1.github.io/nexora-ai/',
  whatsapp: '01995898170',
  facebook: 'https://www.facebook.com/share/1G6ZxxzreU/',
};

// id = কাস্টমার যে নম্বর লিখে প্ল্যান বাছবে
// siteName = ওয়েবসাইটের অর্ডার মেসেজে প্ল্যানের নাম যেভাবে আসে (ঠিক রাখুন)
// aliases = কাস্টমার যেসব শব্দ লিখলে এই প্ল্যান বোঝানো হবে
const plans = [
  {
    id: 1, siteName: 'Claude Pro', price: 2720, duration: '1 month',
    bestFor: 'কোডিং, বড় ডকুমেন্ট, রিপোর্ট ও রিসার্চ',
    features: ['Claude Opus 5.5 & Sonnet 5.5, 1M token context', 'Cowork agent: রিপোর্ট, শিট ও স্লাইড বানায়', 'Claude Code & Deep Research'],
    aliases: ['claude pro', 'claude', 'ক্লড', 'ক্লড প্রো', 'cloud pro'],
  },
  {
    id: 2, siteName: 'ChatGPT Plus', price: 2700, duration: '1 month',
    bestFor: 'ছবি বানানো, লেখা, রিসার্চ, সব ধরনের কাজ',
    features: ['GPT-6.2 Sol with Thinking', 'Dots agent, Codex & Deep Research', 'ChatGPT Images 2.5, কোনো বিজ্ঞাপন নেই'],
    aliases: ['chatgpt plus', 'gpt plus', 'chat gpt plus', 'chatgpt', 'chat gpt', 'gpt', 'চ্যাটজিপিটি', 'চ্যাটজিপিটি প্লাস'],
  },
  {
    id: 3, siteName: 'Claude Max', price: 13500, duration: '1 month', bankOnly: true,
    bestFor: 'সারাদিন ভারী কাজ, ডেভেলপার ও টিম',
    features: ['Claude Pro-র সব কিছু', 'Pro-র চেয়ে ৫ গুণ পর্যন্ত বেশি ব্যবহার', 'Claude ব্যস্ত থাকলেও priority access', 'নতুন ফিচার আগে পাবেন'],
    aliases: ['claude max', 'max', 'ক্লড ম্যাক্স'],
  },
  {
    id: 4, siteName: 'Claude Pro · 1 Year', price: 27000, duration: '12 months', bankOnly: true,
    bestFor: 'সারা বছর Claude, মাসিকের চেয়ে ৳5,640 সাশ্রয়',
    features: ['১২ মাস Claude Pro-র সব ফিচার', 'একবার পেমেন্ট, প্রতি মাসে রিনিউ লাগবে না', 'পুরো বছর Full warranty'],
    aliases: ['claude pro 1 year', 'claude 1 year', 'claude year', 'claude yearly', '1 year', 'yearly', '1 bochor', '1 বছর', 'বাৎসরিক', 'এক বছর'],
  },
  {
    id: 5, siteName: 'ChatGPT Go', price: 720, duration: '1 month',
    bestFor: 'প্রতিদিনের চ্যাট ও পড়াশোনা, কম দামে',
    features: ['GPT-6 Luna দিয়ে আনলিমিটেড চ্যাট', 'ফ্রি-র চেয়ে বেশি আপলোড, ছবি ও ভয়েস', 'Projects & memory (বিজ্ঞাপন দেখাতে পারে)'],
    aliases: ['chatgpt go', 'gpt go', 'chat gpt go', 'go plan'],
  },
  {
    id: 6, siteName: 'Grok AI Plus', price: 1110, duration: '1 month',
    bestFor: 'X (Twitter) ইউজার, ছবি ও ভিডিও',
    features: ['Grok + Grok Bot + Cursor + X Premium', 'বেশি চ্যাট, ভয়েস, ছবি ও ভিডিও', 'X-এ ব্লু চেকমার্ক'],
    aliases: ['grok ai plus', 'grok plus', 'grok', 'গ্রক'],
  },
  {
    id: 7, siteName: 'ChatGPT Shared Account', price: 300, duration: '1 month', shared: true,
    bestFor: 'সবচেয়ে কম দামে AI ট্রাই করা, অল্প ব্যবহার',
    features: ['সবচেয়ে কম দাম', 'আমরা লগইন Email ও OTP দিই', 'আপনার Email লাগবে না', '⚠️ অন্য ইউজাররা আপনার চ্যাট দেখতে পারে'],
    aliases: ['chatgpt shared account', 'shared account', 'share account', 'shared', 'শেয়ার', 'শেয়ার্ড'],
  },
];

// key = ওয়েবসাইটের অর্ডার মেসেজে পেমেন্ট মাধ্যম যেভাবে লেখা থাকে
const payments = [
  {
    id: 1, key: 'Bank transfer', bank: true,
    details: '🏦 *Prime Bank PLC.*\nAccount no: *2165213019363*\nAccount name: MD. AL AMIN\nBranch: Bashundhara Branch, Dhaka North\nRouting no: 170260554',
  },
  { id: 2, key: 'bKash', number: '01795570892' },
  { id: 3, key: 'Nagad', number: '01995898170' },
  { id: 4, key: 'Rocket', number: '01995898170' },
  { id: 5, key: 'Upay', number: '01795570892' },
];

// ---------- Auto-reply ----------
// ইংরেজি/বাংলিশ keyword পুরো শব্দ হিসেবে মেলে ("hi" শব্দটা "this"-এর ভিতরে মেলে না),
// বাংলা keyword লেখার যেকোনো জায়গায় থাকলেই মেলে ("ওয়ারেন্টি" → "ওয়ারেন্টির")।
// লেখায় এই tag-গুলো বসানো যায়: {shop} {website} {whatsapp} {facebook} {plans} {payments}

// ১) নির্দিষ্ট বিষয়ের প্রশ্ন: সবার আগে চেক হয়
const faq = [
  {
    keywords: ['warranty', 'waranty', 'guarantee', 'ওয়ারেন্টি', 'ওয়ারেন্টি', 'গ্যারান্টি'],
    reply:
      '🛡️ *Full Warranty*\n\nমেয়াদের মধ্যে প্ল্যান কাজ না করলে আমরা ঠিক করে দেব অথবা রিপ্লেস করে দেব, কোনো অতিরিক্ত টাকা লাগবে না।\n\n' +
      'Warranty পাবেন না যদি:\n• আপনি নিজে পাসওয়ার্ড/Email পরিবর্তন করেন\n• AI কোম্পানির নিয়ম ভাঙার কারণে অ্যাকাউন্ট বন্ধ হয়\n• Shared Account-এর লগইন অন্য কাউকে দেন',
  },
  {
    keywords: ['refund', 'money back', 'taka ferot', 'রিফান্ড', 'টাকা ফেরত'],
    reply:
      '💸 *রিফান্ড নীতি*\n\n• Active করার আগে অর্ডার বাতিল করলে পুরো টাকা ফেরত\n• Active হওয়ার পর রিফান্ড হয় না, তবে সমস্যা হলে Warranty অনুযায়ী ঠিক বা রিপ্লেস করা হবে\n' +
      '• আমরা Active করতে না পারলে পুরো টাকা ফেরত\n• যে মাধ্যমে টাকা পাঠিয়েছিলেন সেই মাধ্যমেই ফেরত দেওয়া হয়',
  },
  {
    keywords: ['how long', 'kotokkhon', 'koto khon', 'koto time', 'kokhon active', 'activation time', 'কতক্ষণ', 'কতক্ষন', 'কখন active', 'কখন অ্যাক্টিভ'],
    reply: '⏱️ Payment confirm হওয়ার পর সাধারণত *কয়েক ঘণ্টার মধ্যে* প্ল্যান Active করে দেওয়া হয়।',
  },
  {
    keywords: ['email', 'gmail', 'mail', 'ইমেইল', 'জিমেইল'],
    reply:
      '📧 ChatGPT Plus, Go, Claude Pro, Claude Max ও Grok Plus *আপনার নিজের Personal Email*-এ Active করা হয়, আলাদা account লাগবে না।\n\n' +
      'ChatGPT Shared Account-এ আপনার Email লাগে না, পেমেন্টের পর আমরা WhatsApp-এ লগইন Email ও OTP দিয়ে দিই।',
  },
  {
    keywords: ['payment', 'pay', 'bkash', 'bikash', 'nagad', 'rocket', 'upay', 'bank', 'পেমেন্ট', 'বিকাশ', 'নগদ', 'রকেট', 'ব্যাংক'],
    reply:
      '💳 *পেমেন্ট মাধ্যম*\n\n{payments}\n\n⚠️ শুধু *Send Money / Transfer* করুন, Cash Out বা Payment অপশন ব্যবহার করবেন না।\n' +
      'Claude Max ও Claude Pro 1 Year-এ শুধু Bank transfer নেওয়া হয়।\n\n🛒 অর্ডার করতে লিখুন *order*',
  },
  {
    keywords: ['shared mane', 'shared ki', 'share mane', 'শেয়ার মানে', 'শেয়ার্ড মানে'],
    reply:
      '👥 *Shared Account মানে*\n\nএকটি অ্যাকাউন্ট কয়েকজন মিলে ব্যবহার করে। আপনি শুধু পেমেন্ট করবেন, আমরা WhatsApp-এ লগইন Email ও OTP পাঠাব। দাম মাত্র ৳300।\n\n' +
      '⚠️ অন্যরা আপনার চ্যাট দেখতে পারে, তাই ব্যক্তিগত তথ্য লিখবেন না, আর পাসওয়ার্ড বা সেটিংস পরিবর্তন করবেন না।',
  },
  {
    keywords: ['website', 'site', 'link', 'ওয়েবসাইট', 'লিংক'],
    reply: '🌐 আমাদের ওয়েবসাইট: {website}\nসেখান থেকেও অর্ডার করতে পারবেন।',
  },
  {
    keywords: ['facebook', 'fb', 'page', 'ফেসবুক'],
    reply: '📘 আমাদের Facebook পেজ: {facebook}',
  },
  {
    keywords: ['official', 'openai', 'anthropic', 'xai', 'real', 'original', 'অফিসিয়াল', 'আসল'],
    reply:
      'Nexora AI একটি স্বাধীন রিসেলার, OpenAI, Anthropic বা xAI-এর সাথে আমাদের কোনো সম্পর্ক নেই। প্ল্যানগুলো আপনার নিজের Email-এ Active করা হয় এবং Full warranty থাকে।',
  },
  {
    keywords: ['ke chalay', 'uiu', 'কে চালায়'],
    reply: '🎓 Nexora AI পরিচালনা করেন United International University (UIU)-এর একজন EEE শিক্ষার্থী।',
  },
];

// ২) কোনো নির্দিষ্ট প্ল্যানের নাম থাকলে সেই প্ল্যানের বিস্তারিত দেখানো হয় (কোডে আছে)

// ৩) সাধারণ প্রশ্ন: উপরের কিছু না মিললে চেক হয়
const generalReplies = [
  {
    keywords: ['coding', 'code', 'programming', 'developer', 'report', 'document', 'কোডিং', 'প্রোগ্রামিং', 'রিপোর্ট', 'ডকুমেন্ট'],
    reply: '💡 কোডিং, বড় ডকুমেন্ট আর রিপোর্টের জন্য সবচেয়ে ভালো *Claude Pro* (৳2,720/মাস)। খুব বেশি ব্যবহার করলে *Claude Max* (৳13,500)।\n\nঅর্ডার করতে লিখুন *order*',
  },
  {
    keywords: ['image', 'photo', 'picture', 'chobi', 'ছবি'],
    reply: '💡 ছবি বানানো আর সব ধরনের কাজের জন্য *ChatGPT Plus* (৳2,700/মাস) সেরা।\n\nঅর্ডার করতে লিখুন *order*',
  },
  {
    keywords: ['student', 'study', 'porashona', 'পড়াশোনা', 'স্টুডেন্ট', 'ছাত্র'],
    reply: '💡 প্রতিদিনের চ্যাট আর পড়াশোনার জন্য কম দামে *ChatGPT Go* (৳720/মাস)। আরও কম খরচে চাইলে *Shared Account* (৳300)।\n\nঅর্ডার করতে লিখুন *order*',
  },
  {
    keywords: ['twitter', 'video', 'ভিডিও', 'টুইটার'],
    reply: '💡 X (Twitter) ইউজার আর ছবি-ভিডিওর জন্য *Grok AI Plus* (৳1,110/মাস), সাথে X Premium আর ব্লু চেকমার্ক।\n\nঅর্ডার করতে লিখুন *order*',
  },
  {
    keywords: ['cheap', 'sasta', 'kom dam', 'lowest', 'সস্তা', 'কম দাম'],
    reply: '💡 সবচেয়ে কম দামে *ChatGPT Shared Account* মাত্র ৳300/মাস। নিজের অ্যাকাউন্ট চাইলে *ChatGPT Go* ৳720/মাস।\n\nঅর্ডার করতে লিখুন *order*',
  },
  {
    keywords: ['price', 'prices', 'dam', 'daam', 'koto', 'taka', 'plan', 'plans', 'package', 'subscription', 'দাম', 'কত', 'টাকা', 'প্ল্যান', 'প্যাকেজ'],
    reply: '{plans}',
  },
  {
    keywords: ['hi', 'hello', 'hey', 'hlw', 'salam', 'assalamualaikum', 'assalamu alaikum', 'হাই', 'হ্যালো', 'সালাম', 'আসসালামু আলাইকুম'],
    reply:
      'আসসালামু আলাইকুম! *{shop}*-এ স্বাগতম 😊\nআমরা ChatGPT, Claude ও Grok-এর প্রিমিয়াম সাবস্ক্রিপশন দিই, নিজের Email-এ Active, Full warranty সহ।\n\n' +
      '📋 প্ল্যান ও দাম: *plans*\n🛒 অর্ডার করতে: *order*\n❓ সব কমান্ড: *help*\n👤 মানুষের সাথে কথা বলতে: *agent*',
  },
  {
    keywords: ['thanks', 'thank you', 'thx', 'tnx', 'ধন্যবাদ'],
    reply: 'আপনাকেও ধন্যবাদ! কোনো সমস্যা হলে এখানেই জানাবেন 🙏',
  },
];

module.exports = {
  shop,
  plans,
  payments,
  faq,
  generalReplies,
  currency: '৳',
  sessionTimeoutMinutes: 30, // এতক্ষণ চুপ থাকলে চলমান অর্ডার বাতিল
  humanModeHours: 6, // "agent" লিখলে এতক্ষণ bot ওই কাস্টমারকে উত্তর দেবে না
};
