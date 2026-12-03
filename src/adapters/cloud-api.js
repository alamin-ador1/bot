// ==============================================
// উপায় ১: অফিসিয়াল WhatsApp Cloud API (Meta)
// চালান: npm start
// ==============================================
require('dotenv').config();
const express = require('express');
const { Bot } = require('../bot');

const { WHATSAPP_TOKEN, PHONE_NUMBER_ID, VERIFY_TOKEN, PORT = 3000 } = process.env;
const GRAPH_URL = `https://graph.facebook.com/v21.0/${PHONE_NUMBER_ID}/messages`;

if (!WHATSAPP_TOKEN || !PHONE_NUMBER_ID || !VERIFY_TOKEN) {
  console.error('❌ .env ফাইলে WHATSAPP_TOKEN, PHONE_NUMBER_ID আর VERIFY_TOKEN দিন (.env.example দেখুন)');
  process.exit(1);
}

const bot = new Bot();
const app = express();
app.use(express.json());

async function sendText(to, text) {
  const res = await fetch(GRAPH_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body: text } }),
  });
  if (!res.ok) console.error(`পাঠানো যায়নি (${to}):`, res.status, await res.text());
}

// Meta প্রথমবার webhook যাচাই করতে এই GET request পাঠায়
app.get('/webhook', (req, res) => {
  if (req.query['hub.mode'] === 'subscribe' && req.query['hub.verify_token'] === VERIFY_TOKEN) {
    console.log('✅ Webhook verified');
    return res.status(200).send(req.query['hub.challenge']);
  }
  res.sendStatus(403);
});

// নতুন মেসেজ এখানে আসে
app.post('/webhook', async (req, res) => {
  res.sendStatus(200); // Meta-কে তাড়াতাড়ি 200 না দিলে সে আবার পাঠায়

  const messages = req.body?.entry?.flatMap(e => e.changes || []).flatMap(c => c.value?.messages || []) || [];
  for (const msg of messages) {
    let text = '';
    if (msg.type === 'text') text = msg.text.body;
    else if (msg.type === 'button') text = msg.button.text;
    else if (msg.type === 'interactive') {
      text = msg.interactive.button_reply?.title || msg.interactive.list_reply?.title || '';
    }
    const media = ['image', 'document', 'video', 'audio', 'sticker'].includes(msg.type);
    console.log(`📩 ${msg.from}: ${text || `[${msg.type}]`}`);

    try {
      for (const out of bot.handle(msg.from, text, { media })) await sendText(out.to, out.text);
    } catch (err) {
      console.error('Error:', err);
    }
  }
});

app.get('/', (_req, res) => res.send('WhatsApp bot চলছে ✅'));

app.listen(PORT, () => console.log(`🚀 Server চালু: http://localhost:${PORT}  (webhook: /webhook)`));
