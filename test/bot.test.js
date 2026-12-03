const test = require('node:test');
const assert = require('node:assert');
const { Bot } = require('../src/bot');
const { OrderStore } = require('../src/store');

const ADMIN = '01700000000'; // স্থানীয় ফরম্যাটেও দেওয়া যায়
const ADMIN_WA = '8801700000000';
const C = '8801811111111';
let clock = 0;
const make = () => {
  clock = 1_000_000;
  return new Bot({ store: new OrderStore({ file: null, sheetUrl: null }), adminNumber: ADMIN, now: () => clock });
};
const say = (bot, from, t, opt) => bot.handle(from, t, opt);
const first = (bot, from, t, opt) => say(bot, from, t, opt)[0].text;

test('greeting, FAQ and plan questions', () => {
  const bot = make();
  assert.match(first(bot, C, 'Hi!'), /Nexora AI/);
  assert.match(first(bot, C, 'warranty ache?'), /Full Warranty/);
  assert.match(first(bot, C, 'রিফান্ড পাবো?'), /রিফান্ড নীতি/);
  assert.match(first(bot, C, 'kotokkhon e active hoy'), /কয়েক ঘণ্টার মধ্যে/);
  assert.match(first(bot, C, 'bkash number koto?'), /01795570892/);
  assert.match(first(bot, C, 'claude max er dam koto'), /Claude Max.*13,500/);
  assert.match(first(bot, C, 'chatgpt go'), /ChatGPT Go.*720/);
  assert.match(first(bot, C, 'grok plus'), /Grok AI Plus/);
  assert.match(first(bot, C, 'dam koto?'), /Claude Pro: \*৳2,720/);
  assert.match(first(bot, C, 'coding er jonno kon ta?'), /Claude Pro/);
  assert.doesNotMatch(first(bot, C, 'this thing'), /স্বাগতম/);
});

test('full chat order (bKash) + admin flow', () => {
  const bot = make();
  assert.match(first(bot, C, 'order'), /কোন প্ল্যান/);
  assert.match(first(bot, C, '১'), /Claude Pro.*নাম লিখুন/s);
  assert.match(first(bot, C, 'Rahim Uddin'), /Email/);
  assert.match(first(bot, C, 'not-an-email'), /সঠিক Email/);
  assert.match(first(bot, C, 'Rahim@Gmail.com'), /bKash/);
  assert.match(first(bot, C, '2'), /01795570892.*2,720/s);
  assert.match(first(bot, C, '12345'), /11 সংখ্যার/);
  assert.match(first(bot, C, '+8801711223344'), /TrxID/);
  const summary = first(bot, C, 'abc12xyz');
  assert.match(summary, /ABC12XYZ/);
  assert.match(summary, /rahim@gmail.com/);
  assert.match(summary, /01711223344/);
  const out = say(bot, C, 'yes');
  assert.match(out[0].text, /NX1001/);
  assert.strictEqual(out[1].to, ADMIN_WA);
  assert.match(out[1].text, /নতুন অর্ডার NX1001/);
  assert.match(first(bot, C, 'status'), /যাচাই হচ্ছে/);

  assert.match(first(bot, ADMIN_WA, 'orders'), /NX1001/);
  let r = say(bot, ADMIN_WA, 'ok NX1001');
  assert.strictEqual(r[1].to, C);
  assert.match(r[1].text, /পেমেন্ট পেয়েছি/);
  r = say(bot, ADMIN_WA, 'active nx1001');
  assert.match(r[1].text, /Active হয়েছে.*rahim@gmail.com/s);
  assert.match(first(bot, C, 'status'), /✅ Active/);

  // একই TrxID দিয়ে আবার অর্ডার হবে না
  say(bot, C, 'order 5');
  say(bot, C, 'Rahim');
  say(bot, C, 'r@g.com');
  say(bot, C, '2');
  say(bot, C, '01711223344');
  assert.match(first(bot, C, 'ABC12XYZ'), /আগেই অর্ডার \*NX1001/);
});

test('bank-only plan and shared account', () => {
  const bot = make();
  say(bot, C, 'order claude max');
  say(bot, C, 'Karim');
  const pay = first(bot, C, 'k@x.com');
  assert.match(pay, /শুধু Bank transfer/);
  assert.doesNotMatch(pay, /bKash/);
  assert.match(first(bot, C, '2'), /শুধু Bank transfer/);
  assert.match(first(bot, C, '1'), /2165213019363.*13,500/s);
  say(bot, C, 'cancel');

  say(bot, C, 'order 7');
  assert.match(first(bot, C, 'Sami'), /Email লাগবে না.*পেমেন্ট/s);
  say(bot, C, '3'); // Nagad
  say(bot, C, '01999888777');
  assert.match(first(bot, C, 'TRX999'), /Shared account/);
  const out = say(bot, C, 'হ্যাঁ');
  assert.match(out[0].text, /NX1001/);
  const r = say(bot, ADMIN_WA, 'send NX1001 Login: test@x.com OTP আসবে');
  assert.deepStrictEqual(r[1], { to: C, text: 'Login: test@x.com OTP আসবে' });
});

test('order sent from the website form is recorded directly', () => {
  const bot = make();
  const msg = 'Hello Nexora AI, I want to order:\nPlan: Claude Pro · 1 Year\nDuration: 12 months\nTotal: ৳27,000\nName: Nadia\nEmail: nadia@mail.com\nPayment: Bank transfer, Prime Bank A/C 2165213019363\nSent from: 1234567890\nTrxID: BANKREF77';
  const out = say(bot, C, msg);
  assert.match(out[0].text, /NX1001/);
  assert.match(out[1].text, /ওয়েবসাইট/);
  assert.match(out[1].text, /Claude Pro · 1 Year/);
  assert.doesNotMatch(out[1].text, /⚠️/);
  assert.match(first(bot, C, msg), /আগেই পেয়েছি/);

  const wrong = msg.replace('৳27,000', '৳2,000').replace('BANKREF77', 'X1234');
  assert.match(say(bot, C, wrong)[1].text, /দাম মেলেনি/);
});

test('human handoff, media, timeout', () => {
  const bot = make();
  const out = say(bot, C, 'agent');
  assert.match(out[0].text, /প্রতিনিধি/);
  assert.strictEqual(out[1].to, ADMIN_WA);
  assert.deepStrictEqual(say(bot, C, 'hello?'), []); // bot চুপ
  say(bot, ADMIN_WA, 'bot on 01811111111');
  assert.match(first(bot, C, 'hi'), /স্বাগতম/);

  assert.match(first(bot, C, '', { media: true }), /শুধু লেখা/);

  say(bot, C, 'order 1');
  clock += 31 * 60000; // ৩১ মিনিট পর
  assert.match(first(bot, C, 'Rahim'), /বুঝতে পারিনি/); // সেশন শেষ
});
