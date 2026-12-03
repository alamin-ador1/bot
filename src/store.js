// অর্ডারগুলো data/orders.json ফাইলে সেভ হয়।
// .env-এ ORDERS_URL দিলে ওয়েবসাইটের মতোই Google Sheet-এও যোগ হবে
// (nexora-ai repo-র orders-apps-script.gs এর web app URL)।
const fs = require('fs');
const path = require('path');

class OrderStore {
  constructor({ file = path.join(__dirname, '..', 'data', 'orders.json'), sheetUrl = process.env.ORDERS_URL } = {}) {
    this.file = file;
    this.sheetUrl = sheetUrl || null;
    this.orders = [];
    if (file && fs.existsSync(file)) {
      try {
        this.orders = JSON.parse(fs.readFileSync(file, 'utf8'));
      } catch {
        console.error(`⚠️ ${file} পড়া যায়নি, খালি লিস্ট দিয়ে শুরু হচ্ছে`);
      }
    }
  }

  save() {
    if (!this.file) return; // file=null হলে শুধু memory-তে (টেস্টের জন্য)
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    fs.writeFileSync(this.file, JSON.stringify(this.orders, null, 2));
  }

  add(order) {
    const id = 'NX' + String(this.orders.length + 1001);
    const full = { id, status: 'new', createdAt: new Date().toISOString(), ...order };
    this.orders.push(full);
    this.save();
    this.pushToSheet(full);
    return full;
  }

  // Google Sheet-এ পাঠানো; ব্যর্থ হলেও bot থামবে না
  pushToSheet(o) {
    if (!this.sheetUrl) return;
    const body = JSON.stringify({
      plan: o.plan, total: `৳${o.total}`, name: o.name, email: o.email || '(shared: send login)',
      payment: o.payment, sender: o.sender, trx: o.trx,
    });
    fetch(this.sheetUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body })
      .catch(err => console.error('Google Sheet-এ পাঠানো যায়নি:', err.message));
  }

  get(id) {
    return this.orders.find(o => o.id.toLowerCase() === String(id).toLowerCase());
  }

  byTrx(trx) {
    return this.orders.find(o => o.trx && o.trx.toUpperCase() === String(trx).toUpperCase() && o.status !== 'rejected');
  }

  byCustomer(customer) {
    return this.orders.filter(o => o.customer === customer);
  }

  open() {
    return this.orders.filter(o => o.status === 'new' || o.status === 'verified');
  }

  setStatus(id, status) {
    const o = this.get(id);
    if (!o) return null;
    o.status = status;
    o.updatedAt = new Date().toISOString();
    this.save();
    return o;
  }
}

module.exports = { OrderStore };
