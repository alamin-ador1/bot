const test = require('node:test');
const assert = require('node:assert');
const { Bot } = require('../src/bot');
const { OrderStore } = require('../src/store');

const ADMIN = '8801700000000';
const C = '8801811111111';
const make = () => new Bot({ store: new OrderStore(null), adminNumber: ADMIN });
const say = (bot, from, t) => bot.handle(from, t);
const first = (bot, from, t) => say(bot, from, t)[0].text;

test('auto-reply greeting (English + Bangla)', () => {
  const bot = make();
  assert.match(first(bot, C, 'Hi!'), /স্বাগতম/);
  assert.match(first(bot, C, 'আসসালামু আলাইকুম'), /স্বাগতম/);
  assert.match(first(bot, C, 'apnader location kothay?'), /ঠিকানা/);
});

test('"hi" inside other words does not trigger greeting', () => {
  assert.doesNotMatch(first(make(), C, 'this thing'), /স্বাগতম/);
});

test('menu command', () => {
  assert.match(first(make(), C, 'মেনু'), /চিকেন বিরিয়ানি/);
});

test('full order flow + admin notification + delivered', () => {
  const bot = make();
  say(bot, C, 'order');
  assert.match(first(bot, C, '1 2'), /বিরিয়ানি × 2/);
  assert.match(first(bot, C, '৩x১, 5'), /মোট: ৳720/); // 500 + 180 + 40
  assert.match(first(bot, C, 'done'), /নাম/);
  assert.match(first(bot, C, 'Rahim'), /ঠিকানা/);
  assert.match(first(bot, C, 'House 5, Road 2, Mirpur 10'), /মোট: ৳780/);
  const out = say(bot, C, 'yes');
  assert.match(out[0].text, /ORD1001/);
  assert.strictEqual(out[1].to, ADMIN);
  assert.match(out[1].text, /Mirpur 10/);
  assert.match(first(bot, C, 'status'), /প্রক্রিয়াধীন/);

  assert.match(first(bot, ADMIN, 'orders'), /ORD1001/);
  const d = say(bot, ADMIN, 'delivered ORD1001');
  assert.strictEqual(d[1].to, C);
  assert.match(first(bot, C, 'status'), /ডেলিভারি হয়েছে/);
});

test('invalid item and cancel', () => {
  const bot = make();
  say(bot, C, 'order');
  assert.match(first(bot, C, '99'), /99 নম্বরে কোনো আইটেম নেই/);
  assert.match(first(bot, C, 'blah'), /বুঝতে পারিনি/);
  assert.match(first(bot, C, 'done'), /কার্ট খালি/);
  assert.match(first(bot, C, 'cancel'), /বাতিল/);
  assert.match(first(bot, C, 'cancel'), /চলমান অর্ডার নেই/);
});
