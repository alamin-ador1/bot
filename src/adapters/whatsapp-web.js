// ==============================================
// উপায় ২: whatsapp-web.js (QR code scan করে নিজের নম্বর দিয়ে)
// চালান: npm run start:web
// ⚠️ এটা unofficial; বেশি মেসেজ পাঠালে নম্বর ban হতে পারে, আলাদা সিম ব্যবহার করুন।
// ==============================================
require('dotenv').config();
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const { Bot } = require('../bot');

const bot = new Bot();
const client = new Client({
  authStrategy: new LocalAuth(), // একবার scan করলে session মনে রাখে
  puppeteer: { args: ['--no-sandbox', '--disable-setuid-sandbox'] },
});

client.on('qr', qr => {
  console.log('📱 WhatsApp > Linked devices > Link a device দিয়ে এই QR scan করুন:');
  qrcode.generate(qr, { small: true });
});
client.on('ready', () => console.log('✅ Bot চালু হয়েছে!'));
client.on('disconnected', reason => console.log('⚠️ Disconnected:', reason));

client.on('message', async msg => {
  // গ্রুপ, স্ট্যাটাস আর নিজের মেসেজ এড়িয়ে চলুন
  if (msg.from.endsWith('@g.us') || msg.from === 'status@broadcast' || msg.fromMe) return;
  const media = msg.hasMedia || ['image', 'document', 'video', 'audio', 'ptt', 'sticker'].includes(msg.type);
  if (msg.type !== 'chat' && !media) return;

  const from = msg.from.replace(/@.*$/, '');
  console.log(`📩 ${from}: ${msg.body || `[${msg.type}]`}`);

  try {
    for (const out of bot.handle(from, media ? '' : msg.body, { media })) {
      if (out.to === from) await msg.reply(out.text);
      else await client.sendMessage(`${out.to}@c.us`, out.text);
    }
  } catch (err) {
    console.error('Error:', err);
  }
});

client.initialize();
