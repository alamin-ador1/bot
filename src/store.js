// অর্ডারগুলো data/orders.json ফাইলে সেভ হয়।
// বড় প্রজেক্টে এখানে MongoDB / MySQL / Google Sheets বসাতে পারেন।
const fs = require('fs');
const path = require('path');

class OrderStore {
  constructor(file = path.join(__dirname, '..', 'data', 'orders.json')) {
    this.file = file;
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
    const id = 'ORD' + String(this.orders.length + 1001);
    const full = { id, status: 'pending', createdAt: new Date().toISOString(), ...order };
    this.orders.push(full);
    this.save();
    return full;
  }

  get(id) {
    return this.orders.find(o => o.id.toLowerCase() === String(id).toLowerCase());
  }

  byCustomer(customer) {
    return this.orders.filter(o => o.customer === customer);
  }

  pending() {
    return this.orders.filter(o => o.status === 'pending');
  }

  setStatus(id, status) {
    const o = this.get(id);
    if (!o) return null;
    o.status = status;
    this.save();
    return o;
  }
}

module.exports = { OrderStore };
