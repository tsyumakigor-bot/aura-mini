const crypto = require('crypto');

module.exports = async (req, res) => {
  if (req.method === 'GET') return res.status(200).send('ok');
  if (req.method !== 'POST') return res.status(405).send('method not allowed');

  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks);

  const secret = process.env.WEBHOOK_SECRET;
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!secret || !token) return res.status(500).send('env not configured');

  const sig = req.headers['x-hub-signature-256'] || '';
  const expected = 'sha256=' + crypto.createHmac('sha256', secret).update(raw).digest('hex');
  const a = Buffer.from(sig), b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(403).send('bad signature');
  }

  let data;
  try { data = JSON.parse(raw.toString('utf8')); } catch { return res.status(400).send('bad json'); }

  if (data.action !== 'created' || !data.issue || data.issue.number !== 5 || !data.comment) {
    return res.status(200).send('ignored');
  }

  const text = ('💬 Aura ↔ Ліна\n\n' + (data.comment.body || '')).slice(0, 3500);
  const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: 1016256752, text })
  });
  if (!r.ok) return res.status(502).send('telegram error');
  return res.status(200).send('sent');
};
module.exports.config = { api: { bodyParser: false } };
