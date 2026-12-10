const crypto = require('crypto');
const { cmd } = require('./_db');
const STATUS = ['baru', 'diproses', 'selesai', 'ditolak'];

function authed(req) {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return false;
  const a = crypto.createHash('sha256').update(String(req.headers['x-admin-key'] || '')).digest();
  const b = crypto.createHash('sha256').update(pw).digest();
  return crypto.timingSafeEqual(a, b);
}

module.exports = async (req, res) => {
  if (!process.env.ADMIN_PASSWORD) return res.status(500).json({ error: 'ADMIN_PASSWORD belum diisi di Vercel' });
  if (!authed(req)) return res.status(401).json({ error: 'Password salah' });
  try {
    if (req.method === 'GET') {
      if (req.query && req.query.proof) {
        const id = String(req.query.proof).replace(/[^A-Za-z0-9-]/g, '');
        return res.json({ proof: await cmd(['GET', 'proof:' + id]) });
      }
      const rows = (await cmd(['HVALS', 'orders'])) || [];
      const orders = rows.map(r => JSON.parse(r)).sort((x, y) => y.createdAt - x.createdAt);
      return res.json({ orders });
    }
    if (req.method === 'POST') {
      let b = req.body || {};
      if (typeof b === 'string') b = JSON.parse(b || '{}');
      const id = String(b.id || '').replace(/[^A-Za-z0-9-]/g, '');
      if (b.action === 'delete') {
        await cmd(['HDEL', 'orders', id]);
        await cmd(['DEL', 'proof:' + id]);
        return res.json({ ok: true });
      }
      if (b.action === 'status' && STATUS.includes(b.status)) {
        const raw = await cmd(['HGET', 'orders', id]);
        if (!raw) return res.status(404).json({ error: 'Order tidak ditemukan' });
        const o = JSON.parse(raw);
        o.status = b.status;
        o.updatedAt = Date.now();
        await cmd(['HSET', 'orders', id, JSON.stringify(o)]);
        return res.json({ ok: true, order: o });
      }
      return res.status(400).json({ error: 'Aksi tidak valid' });
    }
    res.status(405).json({ error: 'Method tidak diizinkan' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};
