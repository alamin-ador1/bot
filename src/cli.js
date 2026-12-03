// WhatsApp ছাড়াই টার্মিনালে bot টেস্ট করুন: npm run cli
// "/as <নম্বর>" লিখে অন্য কাস্টমার বা অ্যাডমিন সেজে কথা বলা যায়।
require('dotenv').config();
const readline = require('readline');
const { Bot } = require('./bot');
const { OrderStore } = require('./store');

const ADMIN = process.env.ADMIN_NUMBER || '8801700000000';
const bot = new Bot({ store: new OrderStore({ file: null, sheetUrl: null }), adminNumber: ADMIN }); // টেস্টে ফাইলে সেভ হবে না
let me = '8801811111111';

console.log(`🧪 টেস্ট মোড। আপনি এখন কাস্টমার +${me}। অ্যাডমিন: +${ADMIN}`);
console.log('   "/as <নম্বর>" দিয়ে অন্য কেউ সাজুন, বের হতে Ctrl+C\n');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: '> ' });
rl.prompt();
rl.on('line', line => {
  const m = line.trim().match(/^\/as\s+(\d+)$/);
  if (m) {
    me = m[1];
    console.log(`(এখন আপনি +${me}${me === ADMIN ? ' — অ্যাডমিন' : ''})`);
  } else {
    for (const out of bot.handle(me, line)) {
      console.log(`\n🤖 → +${out.to}${out.to === me ? '' : ' (অন্য জনকে)'}\n${out.text}\n`);
    }
  }
  rl.prompt();
});
