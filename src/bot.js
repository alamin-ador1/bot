// ==============================================
// Bot-এর মূল logic। এটা WhatsApp-এর ধরন জানে না:
// handle(from, text) একটা মেসেজ নেয় আর কাকে কী পাঠাতে হবে তার লিস্ট ফেরত দেয়।
// তাই একই কোড Cloud API, whatsapp-web.js আর টার্মিনাল টেস্ট, সব জায়গায় চলে।
// ==============================================
const defaultConfig = require('./config');
const { OrderStore } = require('./store');

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';

// বাংলা সংখ্যা -> ইংরেজি, ছোট হাতের অক্ষর, বাড়তি স্পেস বাদ
function normalize(text) {
  return String(text || '')
    .replace(/[০-৯]/g, d => String(BN_DIGITS.indexOf(d)))
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

// keyword মেলানোর জন্য যতিচিহ্ন সরিয়ে দুই পাশে স্পেস দেওয়া হয়,
// যাতে "hi" শব্দটা "this"-এর ভিতরে ভুল করে না মেলে
function padded(text) {
  return ' ' + normalize(text).replace(/[!?.,;:।'"()]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
}

const is = (text, words) => words.includes(text);

const CMD = {
  menu: ['menu', 'মেনু', 'মেন্যু'],
  order: ['order', 'অর্ডার', 'অডার', 'kinbo', 'কিনবো'],
  cancel: ['cancel', 'বাতিল', 'cancel order'],
  help: ['help', 'সাহায্য', 'হেল্প', '?'],
  status: ['status', 'my orders', 'স্ট্যাটাস', 'আমার অর্ডার'],
  done: ['done', 'শেষ', 'ok', 'ওকে', 'finish', '0'],
  yes: ['yes', 'y', 'ha', 'haa', 'hya', 'হ্যাঁ', 'হা', 'জি', 'confirm', '1'],
  no: ['no', 'n', 'na', 'না'],
};

class Bot {
  constructor({ config = defaultConfig, store = new OrderStore(), adminNumber = process.env.ADMIN_NUMBER } = {}) {
    this.config = config;
    this.store = store;
    this.adminNumber = adminNumber ? String(adminNumber).replace(/\D/g, '') : null;
    this.sessions = new Map(); // customer number -> { step, cart, name, address }
  }

  money(n) {
    return `${this.config.currency}${n}`;
  }

  menuText() {
    const lines = this.config.menu.map(i => `*${i.id}.* ${i.name} — ${this.money(i.price)}`);
    return `📋 *${this.config.shopName}-এর মেনু*\n\n${lines.join('\n')}\n\n🛒 অর্ডার করতে লিখুন: *order*`;
  }

  helpText() {
    return (
      'ℹ️ *কমান্ডসমূহ*\n\n' +
      '*menu* — মেনু দেখুন\n' +
      '*order* — নতুন অর্ডার শুরু করুন\n' +
      '*status* — আপনার অর্ডারের অবস্থা\n' +
      '*cancel* — চলমান অর্ডার বাতিল\n' +
      '*help* — এই লিস্ট'
    );
  }

  cartSummary(cart) {
    const lines = cart.map(c => `• ${c.name} × ${c.qty} = ${this.money(c.price * c.qty)}`);
    const subtotal = cart.reduce((s, c) => s + c.price * c.qty, 0);
    return { text: lines.join('\n'), subtotal, total: subtotal + this.config.deliveryCharge };
  }

  // "1" / "1 2" / "1x2" / "1x2, 3x1" -> [{id, qty}] ; না মিললে null
  parseItems(text) {
    const parts = text.split(/[,\n]+/).map(p => p.trim()).filter(Boolean);
    const out = [];
    for (const p of parts) {
      const m = p.match(/^(\d+)(?:\s*(?:x|\*|×|টা|ta)?\s*(\d+))?\s*(?:টা|ta)?$/);
      if (!m) return null;
      out.push({ id: Number(m[1]), qty: m[2] ? Number(m[2]) : 1 });
    }
    return out.length ? out : null;
  }

  // ---------- মূল entry point ----------
  // ফেরত দেয়: [{ to, text }]
  handle(from, rawText) {
    from = String(from).replace(/\D/g, '');
    const text = normalize(rawText);
    const reply = msg => [{ to: from, text: msg }];

    if (!text) return reply(this.helpText());

    // অ্যাডমিন কমান্ড
    if (this.adminNumber && from === this.adminNumber) {
      const adminResult = this.handleAdmin(text);
      if (adminResult) return adminResult;
    }

    const session = this.sessions.get(from);

    // যেকোনো সময় চলা কমান্ড
    if (is(text, CMD.cancel)) {
      if (session) {
        this.sessions.delete(from);
        return reply('❌ আপনার অর্ডার বাতিল করা হয়েছে। আবার অর্ডার করতে লিখুন *order*');
      }
      return reply('আপনার কোনো চলমান অর্ডার নেই।');
    }
    if (is(text, CMD.menu)) return reply(this.menuText());
    if (is(text, CMD.help)) return reply(this.helpText());
    if (is(text, CMD.status) && !session) return reply(this.statusText(from));

    if (session) return this.continueOrder(from, session, text, String(rawText).trim());

    if (is(text, CMD.order)) {
      this.sessions.set(from, { step: 'cart', cart: [] });
      return reply(
        this.menuText().replace(/\n\n🛒.*$/, '') +
          '\n\n✍️ আইটেম নম্বর আর পরিমাণ লিখুন। যেমন:\n' +
          '*1* (১টা বিরিয়ানি)\n*1 2* (২টা বিরিয়ানি)\n*1x2, 3x1* (একসাথে কয়েকটা)\n\n' +
          'বাতিল করতে লিখুন *cancel*',
      );
    }

    // Auto-reply
    const p = padded(rawText);
    for (const rule of this.config.autoReplies) {
      if (rule.keywords.some(k => p.includes(padded(k)))) {
        return reply(rule.reply.replace(/\{shop\}/g, this.config.shopName));
      }
    }

    // কিছুই না মিললে
    return reply(
      `দুঃখিত, বুঝতে পারিনি 😅\n\n${this.helpText()}`,
    );
  }

  continueOrder(from, s, text, rawText) {
    const reply = msg => [{ to: from, text: msg }];

    switch (s.step) {
      case 'cart': {
        if (is(text, CMD.done) || is(text, CMD.order)) {
          if (!s.cart.length) return reply('আপনার কার্ট খালি। আগে অন্তত একটা আইটেম নম্বর লিখুন (যেমন *1*)।');
          s.step = 'name';
          return reply('👤 আপনার নাম লিখুন:');
        }
        const items = this.parseItems(text);
        if (!items) {
          return reply('⚠️ বুঝতে পারিনি। আইটেম নম্বর লিখুন (যেমন *1* বা *1 2*), শেষ হলে *done*, বাতিল করতে *cancel*।');
        }
        const errors = [];
        for (const { id, qty } of items) {
          const item = this.config.menu.find(i => i.id === id);
          if (!item) { errors.push(`${id} নম্বরে কোনো আইটেম নেই`); continue; }
          if (qty < 1 || qty > 50) { errors.push(`${item.name}: পরিমাণ ১-৫০ এর মধ্যে দিন`); continue; }
          const existing = s.cart.find(c => c.id === id);
          if (existing) existing.qty += qty;
          else s.cart.push({ id, name: item.name, price: item.price, qty });
        }
        const err = errors.length ? `⚠️ ${errors.join('\n⚠️ ')}\n\n` : '';
        if (!s.cart.length) return reply(err + 'আবার চেষ্টা করুন।');
        const { text: cartText, subtotal } = this.cartSummary(s.cart);
        return reply(
          `${err}🛒 *আপনার কার্ট*\n${cartText}\n\nমোট: ${this.money(subtotal)}\n\n` +
            'আরও যোগ করতে আইটেম নম্বর লিখুন, শেষ হলে লিখুন *done*',
        );
      }

      case 'name': {
        if (rawText.length < 2 || rawText.length > 60) return reply('অনুগ্রহ করে সঠিক নাম লিখুন:');
        s.name = rawText;
        s.step = 'address';
        return reply('📍 ডেলিভারির পূর্ণ ঠিকানা লিখুন (এলাকা, রোড, বাসা নম্বর):');
      }

      case 'address': {
        if (rawText.length < 8) return reply('ঠিকানাটা একটু বিস্তারিত লিখুন (এলাকা, রোড, বাসা নম্বর):');
        s.address = rawText;
        s.step = 'confirm';
        const { text: cartText, subtotal, total } = this.cartSummary(s.cart);
        return reply(
          '🧾 *অর্ডার যাচাই করুন*\n\n' +
            `${cartText}\n\n` +
            `সাবটোটাল: ${this.money(subtotal)}\n` +
            `ডেলিভারি: ${this.money(this.config.deliveryCharge)}\n` +
            `*মোট: ${this.money(total)}*\n\n` +
            `👤 ${s.name}\n📍 ${s.address}\n📞 +${from}\n\n` +
            'সব ঠিক থাকলে লিখুন *yes*, বাতিল করতে *no*',
        );
      }

      case 'confirm': {
        if (is(text, CMD.no)) {
          this.sessions.delete(from);
          return reply('❌ অর্ডার বাতিল করা হয়েছে। আবার অর্ডার করতে লিখুন *order*');
        }
        if (!is(text, CMD.yes)) return reply('নিশ্চিত করতে *yes* অথবা বাতিল করতে *no* লিখুন।');

        const { subtotal, total } = this.cartSummary(s.cart);
        const order = this.store.add({
          customer: from,
          name: s.name,
          address: s.address,
          items: s.cart,
          subtotal,
          deliveryCharge: this.config.deliveryCharge,
          total,
        });
        this.sessions.delete(from);

        const out = reply(
          `✅ ধন্যবাদ ${s.name}! আপনার অর্ডার নেওয়া হয়েছে।\n\n` +
            `অর্ডার নম্বর: *${order.id}*\nমোট: *${this.money(total)}*\n\n` +
            'শীঘ্রই আমরা যোগাযোগ করব। অবস্থা জানতে লিখুন *status*',
        );
        if (this.adminNumber && this.adminNumber !== from) {
          out.push({ to: this.adminNumber, text: this.adminOrderText(order) });
        }
        return out;
      }
    }
    // অজানা অবস্থা হলে session রিসেট
    this.sessions.delete(from);
    return reply(this.helpText());
  }

  statusText(from) {
    const orders = this.store.byCustomer(from).slice(-5).reverse();
    if (!orders.length) return 'আপনার কোনো অর্ডার নেই। অর্ডার করতে লিখুন *order*';
    const label = { pending: '⏳ প্রক্রিয়াধীন', delivered: '✅ ডেলিভারি হয়েছে', cancelled: '❌ বাতিল' };
    return (
      '📦 *আপনার সাম্প্রতিক অর্ডার*\n\n' +
      orders.map(o => `*${o.id}* — ${this.money(o.total)} — ${label[o.status] || o.status}`).join('\n')
    );
  }

  adminOrderText(o) {
    const { text } = this.cartSummary(o.items);
    return (
      `🔔 *নতুন অর্ডার ${o.id}*\n\n${text}\n*মোট: ${this.money(o.total)}*\n\n` +
      `👤 ${o.name}\n📍 ${o.address}\n📞 +${o.customer}\n\n` +
      `ডেলিভারি হলে লিখুন: *delivered ${o.id}*`
    );
  }

  // অ্যাডমিন কমান্ড: orders / delivered ORD1001 / reject ORD1001
  handleAdmin(text) {
    const to = this.adminNumber;
    if (text === 'orders') {
      const list = this.store.pending();
      if (!list.length) return [{ to, text: 'কোনো pending অর্ডার নেই ✅' }];
      return [{
        to,
        text:
          `📋 *Pending অর্ডার (${list.length})*\n\n` +
          list.map(o => `*${o.id}* — ${o.name} — ${this.money(o.total)}\n📍 ${o.address}`).join('\n\n'),
      }];
    }
    const m = text.match(/^(delivered|reject)\s+(ord\d+)$/);
    if (m) {
      const status = m[1] === 'delivered' ? 'delivered' : 'cancelled';
      const o = this.store.setStatus(m[2], status);
      if (!o) return [{ to, text: `${m[2].toUpperCase()} নামে কোনো অর্ডার নেই` }];
      const customerMsg = status === 'delivered'
        ? `✅ আপনার অর্ডার *${o.id}* ডেলিভারি হয়েছে। আমাদের সাথে থাকার জন্য ধন্যবাদ! 🙏`
        : `❌ দুঃখিত, আপনার অর্ডার *${o.id}* বাতিল করা হয়েছে। বিস্তারিত জানতে আমাদের কল করুন।`;
      return [
        { to, text: `${o.id} → ${status} ✔️ (কাস্টমারকে জানানো হয়েছে)` },
        { to: o.customer, text: customerMsg },
      ];
    }
    return null; // অ্যাডমিন কমান্ড না হলে সাধারণ কাস্টমারের মতো ব্যবহার
  }
}

module.exports = { Bot, normalize };
