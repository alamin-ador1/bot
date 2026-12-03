// ==============================================
// Nexora AI WhatsApp bot-এর মূল logic।
// handle(from, text) একটা মেসেজ নেয় আর কাকে কী পাঠাতে হবে তার লিস্ট ফেরত দেয়:
// [{ to, text }]। WhatsApp-এর সাথে যোগাযোগ adapters/ ফোল্ডারের কাজ।
// ==============================================
const defaultConfig = require('./config');
const { OrderStore } = require('./store');

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
const toAsciiDigits = s => String(s || '').replace(/[০-৯]/g, d => String(BN_DIGITS.indexOf(d)));

// ছোট হাতের অক্ষর, বাংলা সংখ্যা → ইংরেজি, বাড়তি স্পেস বাদ
function normalize(text) {
  return toAsciiDigits(text).toLowerCase().trim().replace(/\s+/g, ' ');
}

// keyword মেলানোর জন্য: যতিচিহ্ন বাদ, দুই পাশে স্পেস
function padded(text) {
  return ' ' + normalize(text).replace(/[!?.,;:।'"()*_~·\-]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
}

// ইংরেজি keyword পুরো শব্দ হিসেবে মেলে, বাংলা keyword যেকোনো জায়গায়
function matches(paddedText, keyword) {
  const k = padded(keyword).trim();
  if (!k) return false;
  return /[a-z0-9]/.test(k[0]) ? paddedText.includes(` ${k} `) : paddedText.includes(k);
}

// 01712345678 / +8801712345678 / 8801712345678@c.us → 8801712345678
function normNumber(n) {
  const d = String(n || '').replace(/@.*$/, '').replace(/\D/g, '');
  return /^01\d{9}$/.test(d) ? '88' + d : d;
}

const CMD = {
  plans: ['plans', 'plan', 'menu', 'list', 'প্ল্যান', 'মেনু'],
  order: ['order', 'buy', 'kinbo', 'kinte chai', 'অর্ডার', 'কিনবো', 'কিনতে চাই'],
  cancel: ['cancel', 'বাতিল', 'stop'],
  help: ['help', 'সাহায্য', 'হেল্প', '?', 'commands'],
  status: ['status', 'my order', 'my orders', 'স্ট্যাটাস', 'আমার অর্ডার'],
  human: ['agent', 'human', 'support', 'admin', 'call', 'মানুষ', 'এজেন্ট', 'সাপোর্ট'],
  back: ['bot'],
  yes: ['yes', 'y', 'ha', 'haa', 'hya', 'ji', 'hmm', 'ok', 'confirm', 'হ্যাঁ', 'হা', 'জি', 'ঠিক আছে'],
  no: ['no', 'n', 'na', 'না'],
};
const is = (text, list) => list.includes(text);

const STATUS = {
  new: '⏳ পেমেন্ট যাচাই হচ্ছে',
  verified: '🔄 পেমেন্ট পেয়েছি, Activation চলছে',
  active: '✅ Active',
  rejected: '❌ বাতিল',
};

class Bot {
  constructor({ config = defaultConfig, store = new OrderStore(), adminNumber = process.env.ADMIN_NUMBER, now = () => Date.now() } = {}) {
    this.c = config;
    this.store = store;
    this.admin = adminNumber ? normNumber(adminNumber) : null;
    this.now = now;
    this.sessions = new Map(); // নম্বর → চলমান অর্ডারের তথ্য
    this.humanMode = new Map(); // নম্বর → কতক্ষণ পর্যন্ত bot চুপ থাকবে
  }

  // ---------- ছোট সাহায্যকারী ----------
  money(n) {
    return `${this.c.currency}${Number(n).toLocaleString('en-US')}`;
  }

  findPlan(text) {
    const t = normalize(text);
    if (/^\d+$/.test(t)) return this.c.plans.find(p => p.id === Number(t)) || null;
    const p = padded(text);
    let best = null;
    let bestLen = 0;
    for (const plan of this.c.plans) {
      for (const a of [plan.siteName, ...(plan.aliases || [])]) {
        const len = padded(a).trim().length;
        if (len > bestLen && matches(p, a)) { best = plan; bestLen = len; }
      }
    }
    return best;
  }

  paymentInfo(pm, amount) {
    const amt = amount ? ` *${this.money(amount)}*` : '';
    return pm.bank
      ? `${pm.details}${amount ? `\nপাঠাবেন:${amt}` : ''}`
      : `📱 *${pm.key}* (Personal): *${pm.number}*\nSend Money${amt}`;
  }

  fill(template) {
    return template
      .replace(/\{shop\}/g, this.c.shop.name)
      .replace(/\{website\}/g, this.c.shop.website)
      .replace(/\{whatsapp\}/g, this.c.shop.whatsapp)
      .replace(/\{facebook\}/g, this.c.shop.facebook)
      .replace(/\{plans\}/g, () => this.plansText())
      .replace(/\{payments\}/g, () => this.c.payments.map(pm => this.paymentInfo(pm)).join('\n\n'));
  }

  plansText() {
    const lines = this.c.plans.map(p =>
      `*${p.id}.* ${p.siteName}: *${this.money(p.price)}* (${p.duration})${p.bankOnly ? ' 🏦' : ''}\n     ${p.bestFor}`);
    return (
      `📋 *${this.c.shop.name}-এর প্ল্যান* (সবগুলোতে Full Warranty)\n\n${lines.join('\n')}\n\n` +
      '🏦 = শুধু Bank transfer\n\nবিস্তারিত জানতে প্ল্যানের নাম লিখুন (যেমন *claude pro*)\n🛒 অর্ডার করতে লিখুন *order*'
    );
  }

  planDetail(p) {
    return (
      `*${p.siteName}*: *${this.money(p.price)}* (${p.duration})\n` +
      `সেরা: ${p.bestFor}\n\n${p.features.map(f => `• ${f}`).join('\n')}\n` +
      `${p.bankOnly ? '\n🏦 এই প্ল্যানে শুধু Bank transfer নেওয়া হয়।\n' : ''}` +
      `${p.shared ? '' : '\n📧 আপনার নিজের Email-এ Active করা হবে, Full Warranty সহ।\n'}` +
      `\n🛒 অর্ডার করতে লিখুন: *order ${p.id}*`
    );
  }

  helpText() {
    return (
      'ℹ️ *যা যা লিখতে পারেন*\n\n' +
      '*plans*: সব প্ল্যান ও দাম\n' +
      '*order*: নতুন অর্ডার\n' +
      '*status*: আপনার অর্ডারের অবস্থা\n' +
      '*cancel*: চলমান অর্ডার বাতিল\n' +
      '*agent*: মানুষের সাথে কথা বলুন\n\n' +
      'এছাড়া warranty, refund, payment, email ইত্যাদি নিয়ে প্রশ্ন করতে পারেন।\n' +
      `🌐 ${this.c.shop.website}`
    );
  }

  // ---------- মূল entry point ----------
  handle(fromRaw, rawText, { media = false } = {}) {
    const from = normNumber(fromRaw);
    const raw = String(rawText || '').trim();
    const text = normalize(raw);
    const reply = msg => [{ to: from, text: msg }];

    // অ্যাডমিন কমান্ড
    if (this.admin && from === this.admin) {
      const r = this.handleAdmin(raw);
      if (r) return r;
    }

    // মানুষের সাথে কথা চলছে: bot চুপ
    const until = this.humanMode.get(from);
    if (until && until > this.now()) {
      if (is(text, CMD.back)) {
        this.humanMode.delete(from);
        return reply(`🤖 Bot আবার চালু হয়েছে।\n\n${this.helpText()}`);
      }
      return [];
    }
    if (until) this.humanMode.delete(from);

    // ওয়েবসাইটের অর্ডার ফর্ম থেকে আসা মেসেজ
    if (/i want to order/i.test(raw) && /trx\s*id\s*:/i.test(raw)) {
      this.sessions.delete(from);
      return this.websiteOrder(from, raw);
    }

    // পুরোনো (ঝুলে থাকা) অর্ডার সেশন মুছে ফেলা
    let session = this.sessions.get(from);
    if (session && this.now() - session.at > this.c.sessionTimeoutMinutes * 60000) {
      this.sessions.delete(from);
      session = null;
    }

    if (media) {
      if (session && session.step === 'trx') {
        return reply('🖼️ স্ক্রিনশট পেয়েছি, ধন্যবাদ! তবে অর্ডার নিশ্চিত করতে *Transaction ID (TrxID)* টা লিখে পাঠান।');
      }
      return reply('🖼️ ধন্যবাদ! আমি শুধু লেখা পড়তে পারি। পেমেন্টের জন্য হলে *TrxID* লিখে পাঠান, অথবা *agent* লিখুন, একজন প্রতিনিধি দেখবেন।');
    }

    if (!text) return reply(this.helpText());

    // যেকোনো সময় চলা কমান্ড
    if (is(text, CMD.human)) {
      this.humanMode.set(from, this.now() + this.c.humanModeHours * 3600000);
      this.sessions.delete(from);
      const out = reply('👤 ঠিক আছে, একজন প্রতিনিধি শীঘ্রই আপনার সাথে কথা বলবেন। আপনার প্রশ্নটা লিখে রাখুন।\n\n(Bot-এ ফিরতে লিখুন *bot*)');
      if (this.admin && this.admin !== from) {
        out.push({ to: this.admin, text: `👤 +${from} মানুষের সাথে কথা বলতে চান। Bot ওই চ্যাটে ${this.c.humanModeHours} ঘণ্টা চুপ থাকবে।\nআগেই চালু করতে: *bot on ${from}*` });
      }
      return out;
    }
    if (is(text, CMD.cancel)) {
      if (!session) return reply('আপনার কোনো চলমান অর্ডার নেই।');
      this.sessions.delete(from);
      return reply('❌ অর্ডার বাতিল করা হয়েছে। আবার অর্ডার করতে লিখুন *order*');
    }
    if (is(text, CMD.help)) return reply(this.helpText());
    if (is(text, CMD.plans)) return reply(this.plansText() + (session ? '\n\n(আপনার অর্ডার চলছে, আগের প্রশ্নের উত্তর দিন অথবা *cancel*)' : ''));
    if (is(text, CMD.status) && !session) return reply(this.statusText(from));

    // order / order 2 / order claude pro
    const orderWord = CMD.order.find(w => text === w || text.startsWith(w + ' '));
    if (orderWord && (!session || session.step === 'plan')) {
      const s = { step: 'plan', at: this.now() };
      this.sessions.set(from, s);
      const rest = text.slice(orderWord.length).trim();
      const plan = rest && this.findPlan(rest);
      if (plan) return this.choosePlan(from, s, plan);
      return reply(
        `${this.plansText().replace(/\n\nবিস্তারিত[\s\S]*$/, '')}\n\n✍️ কোন প্ল্যান নেবেন? নম্বর লিখুন (১-${this.c.plans.length})\nবাতিল করতে *cancel*`,
      );
    }

    if (session) {
      session.at = this.now();
      return this.continueOrder(from, session, text, raw);
    }

    return reply(this.autoReply(raw));
  }

  autoReply(raw) {
    const p = padded(raw);
    const hit = list => list.find(rule => rule.keywords.some(k => matches(p, k)));

    const f = hit(this.c.faq);
    if (f) return this.fill(f.reply);

    const plan = this.findPlan(raw);
    if (plan) return this.planDetail(plan);

    const g = hit(this.c.generalReplies);
    if (g) return this.fill(g.reply);

    return `দুঃখিত, বুঝতে পারিনি 😅\n\n${this.helpText()}\n\nমানুষের সাথে কথা বলতে লিখুন *agent*`;
  }

  // ---------- ধাপে ধাপে অর্ডার ----------
  choosePlan(from, s, plan) {
    s.plan = plan;
    s.step = 'name';
    return [{
      to: from,
      text: `✅ *${plan.siteName}*: ${this.money(plan.price)} (${plan.duration})${plan.shared ? '\n⚠️ Shared account: অন্য ইউজাররা আপনার চ্যাট দেখতে পারে।' : ''}\n\n👤 আপনার নাম লিখুন:`,
    }];
  }

  askPayment(s) {
    const list = this.c.payments
      .filter(pm => !s.plan.bankOnly || pm.bank)
      .map(pm => `*${pm.id}.* ${pm.key}`)
      .join('\n');
    s.step = 'method';
    return `💳 কোন মাধ্যমে পেমেন্ট করবেন? নম্বর লিখুন:\n\n${list}${s.plan.bankOnly ? '\n\n(এই প্ল্যানে শুধু Bank transfer নেওয়া হয়)' : ''}`;
  }

  continueOrder(from, s, text, raw) {
    const reply = msg => [{ to: from, text: msg }];

    switch (s.step) {
      case 'plan': {
        const plan = this.findPlan(text);
        if (!plan) return reply(`⚠️ প্ল্যানের নম্বর লিখুন (১-${this.c.plans.length}), প্ল্যান দেখতে *plans*, বাতিল করতে *cancel*`);
        return this.choosePlan(from, s, plan);
      }

      case 'name': {
        if (raw.length < 2 || raw.length > 60 || /^\d+$/.test(text)) return reply('অনুগ্রহ করে আপনার নাম লিখুন:');
        s.name = raw;
        if (s.plan.shared) return reply(`ধন্যবাদ ${s.name}! Shared Account-এ Email লাগবে না, পেমেন্টের পর আমরা লগইন Email ও OTP পাঠাব।\n\n${this.askPayment(s)}`);
        s.step = 'email';
        return reply('📧 কোন Email-এ Active করব? আপনার Personal Gmail/Email লিখুন:');
      }

      case 'email': {
        const email = raw.replace(/\s/g, '');
        if (!/^\S+@\S+\.\S+$/.test(email)) return reply('⚠️ সঠিক Email লিখুন (যেমন yourname@gmail.com):');
        s.email = email.toLowerCase();
        return reply(this.askPayment(s));
      }

      case 'method': {
        const pm = this.c.payments.find(x =>
          String(x.id) === text || normalize(x.key) === text || (text === 'bank' && x.bank) || (text === 'bikash' && x.key === 'bKash'));
        if (!pm) return reply('⚠️ তালিকা থেকে পেমেন্টের নম্বর লিখুন।');
        if (s.plan.bankOnly && !pm.bank) return reply('⚠️ এই প্ল্যানে শুধু Bank transfer নেওয়া হয়। *1* লিখুন।');
        s.payment = pm;
        s.step = 'sender';
        return reply(
          `${this.paymentInfo(pm, s.plan.price)}\n\n` +
            `${pm.bank ? '' : '⚠️ শুধু *Send Money* করুন, Cash Out বা Payment অপশন ব্যবহার করবেন না।\n\n'}` +
            `টাকা পাঠানোর পর লিখুন, ${pm.bank ? '*কোন Account নম্বর থেকে* পাঠিয়েছেন:' : '*কোন নম্বর থেকে* পাঠিয়েছেন (01XXXXXXXXX):'}`,
        );
      }

      case 'sender': {
        const pm = s.payment;
        let v = toAsciiDigits(raw).replace(/[\s-]/g, '');
        if (!pm.bank) v = v.replace(/^\+?88/, '');
        const err = pm.bank
          ? !/^\d{6,20}$/.test(v) && 'যে Account থেকে টাকা পাঠিয়েছেন সেই Account নম্বর লিখুন (শুধু সংখ্যা)।'
          : pm.key === 'Rocket'
            ? !/^01[3-9]\d{8,9}$/.test(v) && 'Rocket নম্বর 11 বা 12 সংখ্যার হতে হবে (01 দিয়ে শুরু)।'
            : !/^01[3-9]\d{8}$/.test(v) && 'নম্বর 11 সংখ্যার হতে হবে (01XXXXXXXXX)।';
        if (err) return reply(`⚠️ ${err}`);
        s.sender = v;
        s.step = 'trx';
        return reply(`🧾 এবার *${pm.bank ? 'Transaction / Reference ID' : 'Transaction ID (TrxID)'}* লিখুন:`);
      }

      case 'trx': {
        const trx = toAsciiDigits(raw).trim().toUpperCase().replace(/^TRX\s*ID\s*:?\s*/, '');
        if (!/^[A-Z0-9\-/]{4,30}$/.test(trx)) return reply('⚠️ সঠিক Transaction ID লিখুন (শুধু অক্ষর ও সংখ্যা)।');
        const dup = this.store.byTrx(trx);
        if (dup) return reply(`⚠️ এই TrxID দিয়ে আগেই অর্ডার *${dup.id}* নেওয়া হয়েছে। ভুল হলে সঠিক TrxID লিখুন, অথবা *agent* লিখুন।`);
        s.trx = trx;
        s.step = 'confirm';
        return reply(
          `🧾 *অর্ডার যাচাই করুন*\n\n${this.orderLines({
            plan: s.plan.siteName, duration: s.plan.duration, total: s.plan.price, name: s.name,
            email: s.email, payment: s.payment.key, sender: s.sender, trx: s.trx,
          })}\n\nসব ঠিক থাকলে লিখুন *yes*, বাতিল করতে *no*\n(অর্ডার দিলে আপনি শর্তাবলী ও রিফান্ড নীতি মেনে নিচ্ছেন)`,
        );
      }

      case 'confirm': {
        if (is(text, CMD.no)) {
          this.sessions.delete(from);
          return reply('❌ অর্ডার বাতিল করা হয়েছে। টাকা পাঠিয়ে থাকলে *agent* লিখুন, আমরা দেখে নেব।');
        }
        if (!is(text, CMD.yes)) return reply('নিশ্চিত করতে *yes* অথবা বাতিল করতে *no* লিখুন।');
        this.sessions.delete(from);
        return this.saveOrder(from, {
          plan: s.plan.siteName, duration: s.plan.duration, total: s.plan.price, name: s.name,
          email: s.plan.shared ? null : s.email, shared: !!s.plan.shared,
          payment: s.payment.key, sender: s.sender, trx: s.trx, source: 'chat',
        });
      }
    }
    this.sessions.delete(from);
    return reply(this.helpText());
  }

  orderLines(o) {
    return [
      `📦 প্ল্যান: *${o.plan}* (${o.duration})`,
      `💰 মোট: *${this.money(o.total)}*`,
      `👤 নাম: ${o.name}`,
      o.email ? `📧 Email: ${o.email}` : '📧 লগইন: Shared account (আমরা পাঠাব)',
      `💳 পেমেন্ট: ${o.payment}`,
      `📤 পাঠানো হয়েছে: ${o.sender}`,
      `🧾 TrxID: ${o.trx}`,
    ].join('\n');
  }

  saveOrder(from, data) {
    const o = this.store.add({ customer: from, ...data });
    const out = [{
      to: from,
      text:
        `✅ ধন্যবাদ ${o.name}! আপনার অর্ডার নেওয়া হয়েছে।\n\nঅর্ডার নম্বর: *${o.id}*\n\n` +
        'আমরা পেমেন্ট যাচাই করে Activation শুরু করব। সাধারণত কয়েক ঘণ্টার মধ্যে Active হয়ে যায়।\n' +
        'অবস্থা জানতে যেকোনো সময় লিখুন *status*',
    }];
    if (this.admin && this.admin !== from) {
      out.push({
        to: this.admin,
        text:
          `🔔 *নতুন অর্ডার ${o.id}*${o.source === 'website' ? ' (ওয়েবসাইট)' : ''}\n\n${this.orderLines(o)}\n📞 +${o.customer}` +
          `${o.warning ? `\n\n⚠️ ${o.warning}` : ''}\n\n` +
          `পেমেন্ট পেলে: *ok ${o.id}*\nActive হলে: *active ${o.id}*\nবাতিল: *reject ${o.id} কারণ*`,
      });
    }
    return out;
  }

  // ওয়েবসাইটের ফর্ম থেকে পাঠানো মেসেজ পড়ে সরাসরি অর্ডার নেওয়া
  websiteOrder(from, raw) {
    const field = name => {
      const m = raw.match(new RegExp(`^\\s*${name}\\s*:\\s*(.+)$`, 'im'));
      return m ? m[1].trim() : '';
    };
    const planName = field('Plan');
    const plan = this.c.plans.find(p => normalize(p.siteName) === normalize(planName)) || this.findPlan(planName);
    const total = Number(toAsciiDigits(field('Total')).replace(/\D/g, '')) || (plan ? plan.price : 0);
    const trx = field('TrxID').toUpperCase();
    const email = field('Email');
    const payRaw = field('Payment');
    const pm = this.c.payments.find(x => normalize(payRaw).startsWith(normalize(x.key)));

    if (!trx) return [{ to: from, text: '⚠️ অর্ডারে TrxID পাইনি। TrxID সহ আবার পাঠান, অথবা *order* লিখে এখানেই অর্ডার করুন।' }];
    const dup = this.store.byTrx(trx);
    if (dup) return [{ to: from, text: `এই অর্ডারটা আগেই পেয়েছি ✅ অর্ডার নম্বর *${dup.id}*। অবস্থা জানতে লিখুন *status*` }];

    const warnings = [];
    if (!plan) warnings.push(`প্ল্যান "${planName}" config-এ পাওয়া যায়নি`);
    else if (total !== plan.price) warnings.push(`দাম মেলেনি: মেসেজে ${this.money(total)}, প্ল্যানের দাম ${this.money(plan.price)}`);
    if (plan && plan.bankOnly && pm && !pm.bank) warnings.push('এই প্ল্যান শুধু Bank transfer-এর, কিন্তু অন্য মাধ্যমে পাঠানো হয়েছে');

    return this.saveOrder(from, {
      plan: plan ? plan.siteName : planName || '(অজানা)',
      duration: field('Duration') || (plan ? plan.duration : ''),
      total,
      name: field('Name') || '(নাম নেই)',
      email: email || null,
      shared: !email,
      payment: pm ? pm.key : payRaw,
      sender: field('Sent from'),
      trx,
      source: 'website',
      warning: warnings.join('; ') || undefined,
    });
  }

  statusText(from) {
    const orders = this.store.byCustomer(from).slice(-5).reverse();
    if (!orders.length) return 'আপনার কোনো অর্ডার পাইনি। অর্ডার করতে লিখুন *order*';
    return (
      '📦 *আপনার সাম্প্রতিক অর্ডার*\n\n' +
      orders.map(o => `*${o.id}*: ${o.plan}, ${this.money(o.total)}\n${STATUS[o.status] || o.status}`).join('\n\n')
    );
  }

  // ---------- অ্যাডমিন ----------
  adminHelp() {
    return (
      '🛠️ *অ্যাডমিন কমান্ড*\n\n' +
      '*orders*: চলমান সব অর্ডার\n' +
      '*order NX1001*: একটা অর্ডারের বিস্তারিত\n' +
      '*ok NX1001*: পেমেন্ট পেয়েছি (কাস্টমারকে জানাবে)\n' +
      '*active NX1001*: প্ল্যান Active হয়েছে (কাস্টমারকে জানাবে)\n' +
      '*reject NX1001 কারণ*: অর্ডার বাতিল\n' +
      '*send NX1001 লেখা*: কাস্টমারকে মেসেজ (যেমন Shared-এর লগইন)\n' +
      '*send 01712345678 লেখা*: যেকোনো নম্বরে মেসেজ\n' +
      '*bot on 01712345678*: ওই কাস্টমারের জন্য bot আবার চালু'
    );
  }

  handleAdmin(raw) {
    const to = this.admin;
    const say = text => [{ to, text }];
    const t = normalize(raw);
    const idRe = '(nx\\d+)';

    if (t === 'admin' || t === 'adminhelp' || t === 'admin help') return say(this.adminHelp());

    if (t === 'orders') {
      const list = this.store.open();
      if (!list.length) return say('কোনো চলমান অর্ডার নেই ✅');
      return say(
        `📋 *চলমান অর্ডার (${list.length})*\n\n` +
          list.map(o => `*${o.id}*: ${o.plan}, ${this.money(o.total)}\n${o.name} · ${o.payment} · ${o.trx}\n${STATUS[o.status]}`).join('\n\n'),
      );
    }

    let m = t.match(new RegExp(`^order ${idRe}$`));
    if (m) {
      const o = this.store.get(m[1]);
      return say(o ? `*${o.id}* (${STATUS[o.status] || o.status})\n\n${this.orderLines(o)}\n📞 +${o.customer}` : `${m[1].toUpperCase()} নামে কোনো অর্ডার নেই`);
    }

    m = t.match(new RegExp(`^(ok|active|reject) ${idRe}(?: (.*))?$`));
    if (m) {
      const [, cmd, id] = m;
      const reason = raw.trim().split(/\s+/).slice(2).join(' ');
      const status = { ok: 'verified', active: 'active', reject: 'rejected' }[cmd];
      const o = this.store.setStatus(id, status);
      if (!o) return say(`${id.toUpperCase()} নামে কোনো অর্ডার নেই`);
      const customerMsg = {
        verified: `💰 আপনার অর্ডার *${o.id}*-এর পেমেন্ট পেয়েছি। ${o.plan} Activation শুরু হয়েছে, শীঘ্রই জানাব।`,
        active: o.shared
          ? `✅ আপনার *${o.plan}* রেডি! লগইন তথ্য এই চ্যাটে পাঠানো হয়েছে/হচ্ছে।\n\n⚠️ পাসওয়ার্ড বা সেটিংস পরিবর্তন করবেন না, লগইন অন্য কাউকে দেবেন না।`
          : `✅ আপনার *${o.plan}* Active হয়েছে!\n📧 ${o.email} দিয়ে লগইন করে দেখুন।\n\n🛡️ মেয়াদের মধ্যে কোনো সমস্যা হলে এখানে জানাবেন, Warranty-তে ঠিক করে দেব।\nNexora AI থেকে কেনার জন্য ধন্যবাদ 🙏`,
        rejected: `❌ দুঃখিত, আপনার অর্ডার *${o.id}* বাতিল করা হয়েছে।${reason ? `\nকারণ: ${reason}` : ''}\nপ্রশ্ন থাকলে এখানে লিখুন।`,
      }[status];
      return [
        { to, text: `${o.id} → ${STATUS[status]} ✔️ (কাস্টমারকে জানানো হয়েছে)` },
        { to: o.customer, text: customerMsg },
      ];
    }

    m = raw.trim().match(/^send\s+(\S+)\s+([\s\S]+)$/i);
    if (m) {
      const o = /^nx\d+$/i.test(m[1]) ? this.store.get(m[1]) : null;
      const target = o ? o.customer : normNumber(m[1]);
      if (!/^\d{10,15}$/.test(target)) return say('নম্বর বা অর্ডার আইডি ঠিক নেই। যেমন: *send NX1001 আপনার লগইন: ...*');
      return [{ to, text: `✔️ +${target}-কে পাঠানো হয়েছে` }, { to: target, text: m[2] }];
    }

    m = t.match(/^bot on (\S+)$/);
    if (m) {
      const n = normNumber(m[1]);
      this.humanMode.delete(n);
      return say(`🤖 +${n}-এর জন্য bot আবার চালু`);
    }

    return null; // অ্যাডমিন কমান্ড না হলে সাধারণ কাস্টমারের মতো উত্তর
  }
}

module.exports = { Bot, normalize, normNumber };
