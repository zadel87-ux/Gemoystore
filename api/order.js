const crypto = require('crypto');
const { cmd } = require('./_db');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method tidak diizinkan' });
  try {
    let b = req.body || {};
    if (typeof b === 'string') b = JSON.parse(b || '{}');
    const pkg = String(b.pkg || '').slice(0, 120);
    const wa = String(b.wa || '').replace(/[^\d+]/g, '').slice(0, 16);
    const email = String(b.email || '').trim().slice(0, 120);
    const proof = String(b.proof || '');
    if (!pkg || !/^(\+?62|0)8\d{7,12}$/.test(wa) ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        !/^data:image\/(jpeg|png|webp);base64,/.test(proof) || proof.length > 1400000) {
      return res.status(400).json({ error: 'Data pesanan tidak valid' });
    }
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';
    const n = await cmd(['INCR', 'rl:' + ip]);
    if (n === 1) await cmd(['EXPIRE', 'rl:' + ip, 3600]);
    if (n > 10) return res.status(429).json({ error: 'Terlalu banyak pesanan, coba lagi nanti' });

    const id = 'GS-' + crypto.randomBytes(3).toString('hex').toUpperCase();
    const order = { id, pkg, wa, email, status: 'baru', createdAt: Date.now() };
    await cmd(['SET', 'proof:' + id, proof]);
    await cmd(['HSET', 'orders', id, JSON.stringify(order)]);

    const t = process.env.TELEGRAM_BOT_TOKEN, c = process.env.TELEGRAM_CHAT_ID;
    if (t && c) {
      try {
        await fetch('https://api.telegram.org/bot' + t + '/sendMessage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: c, text: 'Order baru ' + id + '\nLayanan: ' + pkg + '\nWA: ' + wa + '\nEmail: ' + email })
        });
      } catch (e) {}
    }
    res.status(200).json({ ok: true, id });
  } catch (e) {
    res.status(500).json({ error: 'Server error: ' + e.message });
  }
};
