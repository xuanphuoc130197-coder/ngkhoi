const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { URL } = require('url');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const ROOT_DIR = __dirname;
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const SEED_DIR = path.join(DATA_DIR, 'seed');
const DB_PATH = path.join(DATA_DIR, 'db.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf'
};

function readSeed(name, fallback) {
  try {
    return JSON.parse(fs.readFileSync(path.join(SEED_DIR, name), 'utf8'));
  } catch {
    return fallback;
  }
}

const SEEDS = {
  config: readSeed('config.json', { shopName: 'NKhoi Shop' }),
  products: readSeed('products.json', []),
  subso1: readSeed('subso1_services.json', { services: [] }),
  hupsms: readSeed('hupsms_services.json', { services: [] }),
  proxy: readSeed('proxy_services.json', { services: [] }),
  thapcam: readSeed('thapcam_services.json', { services: [] }),
  aiProducts: readSeed('ai_products.json', { products: [] }),
  cardFees: readSeed('card_fees.json', {}),
  childPlans: readSeed('child_panel_plans.json', { plans: [] })
};

function hashPass(pw) {
  return crypto.createHash('sha256').update('nkhoi_salt_' + String(pw)).digest('hex');
}

function initDb() {
  if (fs.existsSync(DB_PATH)) {
    try {
      return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    } catch {}
  }
  const now = new Date().toISOString();
  const db = {
    nextIds: { user: 3, product: 100, order: 1001, topup: 5001, tx: 9001, voucher: 10 },
    config: JSON.parse(JSON.stringify(SEEDS.config)),
    users: [
      {
        id: 1,
        username: 'admin',
        email: 'admin@nkhoi.io.vn',
        passwordHash: hashPass('admin123'),
        role: 'admin',
        balance: 10000000,
        total_deposited: 10000000,
        total_spent: 0,
        phone: '0900000000',
        telegram_id: '',
        api_key: 'nk_' + crypto.randomBytes(16).toString('hex'),
        api_enabled: true,
        status: 'active',
        created_at: now
      },
      {
        id: 2,
        username: 'demo',
        email: 'demo@nkhoi.io.vn',
        passwordHash: hashPass('123456'),
        role: 'user',
        balance: 500000,
        total_deposited: 500000,
        total_spent: 0,
        phone: '0911111111',
        telegram_id: '',
        api_key: '',
        api_enabled: false,
        status: 'active',
        created_at: now
      }
    ],
    products: JSON.parse(JSON.stringify(SEEDS.products)),
    orders: [],
    subso1Orders: [],
    hupsmsOrders: [],
    proxyOrders: [],
    aiOrders: [],
    thapcamOrders: [],
    cardOrders: [],
    topups: [],
    transactions: [],
    vouchers: [
      {
        id: 1,
        code: 'NKHOIVIP',
        type: 'percent',
        value: 10,
        min_order: 20000,
        max_discount: 50000,
        max_uses: 100,
        used_count: 0,
        active: 1,
        created_at: now
      }
    ]
  };
  saveDb(db);
  return db;
}

let db = initDb();
const sessions = new Map(); // sid -> userId
const pendingOtps = new Map(); // key -> { code, data, exp }

function saveDb(target = db) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(target, null, 2), 'utf8');
}

function publicUser(u) {
  if (!u) return null;
  const { passwordHash, ...rest } = u;
  return {
    ...rest,
    isAdmin: u.role === 'admin'
  };
}

function parseCookies(req) {
  const out = {};
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return out;
}

function getCurrentUser(req) {
  const cookies = parseCookies(req);
  const sid = cookies.nkhoi_sid;
  if (!sid || !sessions.has(sid)) return null;
  const uid = sessions.get(sid);
  return db.users.find(u => u.id === uid) || null;
}

function createSession(res, userId) {
  const sid = crypto.randomBytes(24).toString('hex');
  sessions.set(sid, userId);
  res.setHeader('Set-Cookie', `nkhoi_sid=${sid}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`);
}

function clearSession(req, res) {
  const cookies = parseCookies(req);
  if (cookies.nkhoi_sid) sessions.delete(cookies.nkhoi_sid);
  res.setHeader('Set-Cookie', 'nkhoi_sid=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size < 10 * 1024 * 1024) chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve({ raw });
      }
    });
  });
}

function addTransaction(userId, type, amount, balanceAfter, description) {
  const tx = {
    id: db.nextIds.tx++,
    user_id: userId,
    type,
    kind: type,
    amount,
    balance_after: balanceAfter,
    description,
    status: 'completed',
    created_at: new Date().toISOString()
  };
  db.transactions.unshift(tx);
  return tx;
}

function requireAuth(req, res) {
  const u = getCurrentUser(req);
  if (!u) {
    sendJson(res, 401, { error: 'Vui lòng đăng nhập để tiếp tục.' });
    return null;
  }
  return u;
}

function requireAdmin(req, res) {
  const u = requireAuth(req, res);
  if (!u) return null;
  if (u.role !== 'admin') {
    sendJson(res, 403, { error: 'Bạn không có quyền quản trị viên.' });
    return null;
  }
  return u;
}

async function handleApi(req, res, pathname, urlObj) {
  const method = req.method.toUpperCase();

  // --- PUBLIC CONFIG & CATALOGS ---
  if (method === 'GET' && pathname === '/api/qr') {
    const bank = urlObj.searchParams.get('bank') || db.config.bank?.id || 'ICB';
    const account = urlObj.searchParams.get('account') || db.config.bank?.account || '106887037491';
    const amount = Number(urlObj.searchParams.get('amount') || 0);
    const memo = urlObj.searchParams.get('memo') || '';
    const name = urlObj.searchParams.get('name') || db.config.bank?.accountName || 'NGUYEN XUAN TRUONG';
    const qrUrl = `https://img.vietqr.io/image/${encodeURIComponent(bank)}-${encodeURIComponent(account)}-compact2.png?amount=${amount}&addInfo=${encodeURIComponent(memo)}&accountName=${encodeURIComponent(name)}`;
    try {
      const upstream = await fetch(qrUrl);
      if (upstream.ok) {
        const buf = Buffer.from(await upstream.arrayBuffer());
        res.writeHead(200, {
          'Content-Type': upstream.headers.get('content-type') || 'image/png',
          'Cache-Control': 'public, max-age=300'
        });
        return res.end(buf);
      }
    } catch {}
    const fallbackQr = path.join(PUBLIC_DIR, 'assets', 'bank-qr.jpg');
    if (fs.existsSync(fallbackQr)) {
      res.writeHead(200, { 'Content-Type': 'image/jpeg' });
      return fs.createReadStream(fallbackQr).pipe(res);
    }
    return sendJson(res, 502, { error: 'Không thể tạo mã QR.' });
  }
  if (method === 'GET' && pathname === '/api/config') {
    return sendJson(res, 200, db.config);
  }
  if (method === 'GET' && pathname === '/api/products') {
    return sendJson(res, 200, db.products);
  }
  if (method === 'GET' && pathname === '/api/subso1/services') {
    return sendJson(res, 200, SEEDS.subso1);
  }
  if (method === 'GET' && pathname === '/api/hupsms/services') {
    return sendJson(res, 200, SEEDS.hupsms);
  }
  if (method === 'GET' && pathname === '/api/hupsms/proxy/services') {
    return sendJson(res, 200, SEEDS.proxy);
  }
  if (method === 'GET' && pathname === '/api/thapcam/services') {
    return sendJson(res, 200, SEEDS.thapcam);
  }
  if (method === 'GET' && pathname === '/api/ai-services/products') {
    return sendJson(res, 200, SEEDS.aiProducts);
  }
  if (method === 'GET' && pathname === '/api/card/fees') {
    return sendJson(res, 200, SEEDS.cardFees);
  }
  if (method === 'GET' && pathname === '/api/child-panel/plans') {
    return sendJson(res, 200, SEEDS.childPlans);
  }

  // --- AUTH ---
  if (method === 'GET' && pathname === '/api/me') {
    const u = getCurrentUser(req);
    return sendJson(res, 200, { user: publicUser(u), isChildOwner: false });
  }
  if (method === 'POST' && pathname === '/api/login') {
    const body = await readBody(req);
    const uname = String(body.username || '').trim().toLowerCase();
    const pw = String(body.password || '');
    const user = db.users.find(
      u => (u.username.toLowerCase() === uname || (u.email || '').toLowerCase() === uname)
    );
    if (!user || user.passwordHash !== hashPass(pw)) {
      return sendJson(res, 401, { error: 'Sai tên đăng nhập hoặc mật khẩu.' });
    }
    createSession(res, user.id);
    return sendJson(res, 200, { ok: true, user: publicUser(user) });
  }
  if (method === 'POST' && pathname === '/api/logout') {
    clearSession(req, res);
    return sendJson(res, 200, { ok: true });
  }
  if (method === 'POST' && pathname === '/api/auth/send-otp') {
    const body = await readBody(req);
    const code = '123456';
    const key = String(body.username || body.destination || 'default').toLowerCase();
    pendingOtps.set(key, { code, data: body, exp: Date.now() + 10 * 60 * 1000 });
    return sendJson(res, 200, {
      ok: true,
      message: `Mã OTP xác thực (chế độ local) của bạn là: ${code}`,
      otp: code
    });
  }
  if (method === 'POST' && pathname === '/api/auth/verify-register') {
    const body = await readBody(req);
    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    const email = String(body.email || body.destination || `${username}@nkhoi.io.vn`).trim();
    if (!username || password.length < 4) {
      return sendJson(res, 400, { error: 'Tên đăng nhập hoặc mật khẩu không hợp lệ.' });
    }
    if (db.users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
      return sendJson(res, 409, { error: 'Tên đăng nhập đã tồn tại.' });
    }
    const newUser = {
      id: db.nextIds.user++,
      username,
      email,
      passwordHash: hashPass(password),
      role: 'user',
      balance: 100000,
      total_deposited: 100000,
      total_spent: 0,
      phone: '',
      telegram_id: '',
      api_key: '',
      api_enabled: false,
      status: 'active',
      created_at: new Date().toISOString()
    };
    db.users.push(newUser);
    addTransaction(newUser.id, 'bonus', 100000, 100000, 'Quà chào mừng thành viên mới NKhoi Shop');
    saveDb();
    createSession(res, newUser.id);
    return sendJson(res, 200, { ok: true, user: publicUser(newUser) });
  }
  if (method === 'POST' && pathname === '/api/auth/verify-login-otp') {
    const body = await readBody(req);
    const dest = String(body.destination || body.username || '').trim().toLowerCase();
    const user = db.users.find(u => u.username.toLowerCase() === dest || (u.email || '').toLowerCase() === dest) || db.users[1];
    createSession(res, user.id);
    return sendJson(res, 200, { ok: true, user: publicUser(user) });
  }

  // --- PROFILE ---
  if (method === 'PUT' && pathname === '/api/profile') {
    const u = requireAuth(req, res); if (!u) return;
    const body = await readBody(req);
    if (body.email !== undefined) u.email = String(body.email).trim();
    if (body.phone !== undefined) u.phone = String(body.phone).trim();
    saveDb();
    return sendJson(res, 200, { ok: true, user: publicUser(u) });
  }
  if (method === 'PUT' && pathname === '/api/profile/password') {
    const u = requireAuth(req, res); if (!u) return;
    const body = await readBody(req);
    if (body.currentPassword && u.passwordHash !== hashPass(body.currentPassword)) {
      return sendJson(res, 400, { error: 'Mật khẩu hiện tại không đúng.' });
    }
    if (!body.newPassword || String(body.newPassword).length < 4) {
      return sendJson(res, 400, { error: 'Mật khẩu mới phải từ 4 ký tự.' });
    }
    u.passwordHash = hashPass(body.newPassword);
    saveDb();
    return sendJson(res, 200, { ok: true, message: 'Đổi mật khẩu thành công.' });
  }

  // --- VOUCHERS ---
  if (method === 'POST' && pathname === '/api/vouchers/check') {
    const body = await readBody(req);
    const code = String(body.code || '').trim().toUpperCase();
    const amount = Number(body.amount || 0);
    const v = db.vouchers.find(x => x.code.toUpperCase() === code && x.active);
    if (!v) return sendJson(res, 404, { error: 'Mã giảm giá không tồn tại hoặc đã hết hạn.' });
    if (amount < (v.min_order || 0)) {
      return sendJson(res, 400, { error: `Đơn tối thiểu ${v.min_order.toLocaleString('vi-VN')}đ để dùng mã này.` });
    }
    const rawDiscount = v.type === 'percent' ? Math.round(amount * v.value / 100) : v.value;
    const discount = v.max_discount ? Math.min(rawDiscount, v.max_discount) : rawDiscount;
    return sendJson(res, 200, { ok: true, voucher: v, discount });
  }

  // --- ORDERS ---
  if (method === 'GET' && pathname === '/api/orders') {
    const u = requireAuth(req, res); if (!u) return;
    const list = db.orders.filter(o => o.user_id === u.id);
    return sendJson(res, 200, list);
  }
  if (method === 'POST' && pathname === '/api/orders') {
    const u = requireAuth(req, res); if (!u) return;
    const body = await readBody(req);
    const prod = db.products.find(p => Number(p.id) === Number(body.productId));
    if (!prod) return sendJson(res, 404, { error: 'Sản phẩm không tồn tại.' });
    const qty = Math.max(1, Number(body.quantity || 1));
    let total = prod.price * qty;
    let discount = 0;
    if (body.voucherCode) {
      const v = db.vouchers.find(x => x.code.toUpperCase() === String(body.voucherCode).toUpperCase() && x.active);
      if (v) {
        const d = v.type === 'percent' ? Math.round(total * v.value / 100) : v.value;
        discount = v.max_discount ? Math.min(d, v.max_discount) : d;
        total = Math.max(0, total - discount);
        v.used_count = (v.used_count || 0) + 1;
      }
    }
    const payMethod = body.paymentMethod || 'balance';
    if (payMethod === 'balance') {
      if (u.balance < total) {
        return sendJson(res, 400, { error: 'Số dư không đủ. Vui lòng nạp thêm tiền!' });
      }
      u.balance -= total;
      u.total_spent = (u.total_spent || 0) + total;
    }
    const order = {
      id: db.nextIds.order++,
      order_code: 'NK' + Date.now().toString().slice(-6),
      user_id: u.id,
      username: u.username,
      product_id: prod.id,
      product_name: prod.name,
      category: prod.category,
      quantity: qty,
      unit_price: prod.price,
      discount,
      total_price: total,
      payment_method: payMethod,
      customer_note: body.customerNote || '',
      status: payMethod === 'balance' ? 'completed' : 'pending',
      delivered_data: payMethod === 'balance'
        ? `NKHOI-${prod.id}-${crypto.randomBytes(4).toString('hex').toUpperCase()} | Cảm ơn bạn đã mua tại nkhoi.io.vn`
        : '',
      created_at: new Date().toISOString()
    };
    db.orders.unshift(order);
    if (payMethod === 'balance') {
      addTransaction(u.id, 'purchase', -total, u.balance, `Mua ${qty}x ${prod.name} (#${order.id})`);
    }
    saveDb();
    return sendJson(res, 200, { ok: true, order });
  }
  if (method === 'POST' && pathname === '/api/orders/bulk') {
    const u = requireAuth(req, res); if (!u) return;
    const body = await readBody(req);
    const items = Array.isArray(body.items) ? body.items : [];
    if (!items.length) return sendJson(res, 400, { error: 'Giỏ hàng trống.' });
    let grandTotal = 0;
    const resolved = [];
    for (const it of items) {
      const prod = db.products.find(p => Number(p.id) === Number(it.productId || it.id));
      if (!prod) continue;
      const qty = Math.max(1, Number(it.quantity || 1));
      grandTotal += prod.price * qty;
      resolved.push({ prod, qty });
    }
    if (u.balance < grandTotal) {
      return sendJson(res, 400, { error: 'Số dư không đủ để thanh toán giỏ hàng.' });
    }
    u.balance -= grandTotal;
    u.total_spent = (u.total_spent || 0) + grandTotal;
    const created = resolved.map(({ prod, qty }) => {
      const o = {
        id: db.nextIds.order++,
        order_code: 'NK' + Date.now().toString().slice(-6),
        user_id: u.id,
        username: u.username,
        product_id: prod.id,
        product_name: prod.name,
        quantity: qty,
        unit_price: prod.price,
        total_price: prod.price * qty,
        payment_method: 'balance',
        status: 'completed',
        delivered_data: `NKHOI-${prod.id}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
        created_at: new Date().toISOString()
      };
      db.orders.unshift(o);
      return o;
    });
    addTransaction(u.id, 'purchase', -grandTotal, u.balance, `Thanh toán giỏ hàng (${created.length} sản phẩm)`);
    saveDb();
    return sendJson(res, 200, { ok: true, orders: created });
  }
  const orderStatusMatch = pathname.match(/^\/api\/orders\/(\d+)\/status$/);
  if (method === 'GET' && orderStatusMatch) {
    const o = db.orders.find(x => x.id === Number(orderStatusMatch[1]));
    if (!o) return sendJson(res, 404, { error: 'Không tìm thấy đơn hàng.' });
    return sendJson(res, 200, { ok: true, status: o.status, order: o });
  }
  const orderCancelMatch = pathname.match(/^\/api\/orders\/(\d+)\/cancel$/);
  if (method === 'POST' && orderCancelMatch) {
    const u = requireAuth(req, res); if (!u) return;
    const o = db.orders.find(x => x.id === Number(orderCancelMatch[1]) && (x.user_id === u.id || u.role === 'admin'));
    if (!o) return sendJson(res, 404, { error: 'Không tìm thấy đơn hàng.' });
    o.status = 'cancelled';
    saveDb();
    return sendJson(res, 200, { ok: true, order: o });
  }

  // --- TOPUPS & TRANSACTIONS ---
  if (method === 'GET' && pathname === '/api/topups') {
    const u = requireAuth(req, res); if (!u) return;
    return sendJson(res, 200, db.topups.filter(t => t.user_id === u.id));
  }
  if (method === 'POST' && pathname === '/api/topups') {
    const u = requireAuth(req, res); if (!u) return;
    const body = await readBody(req);
    const amount = Number(body.amount || 0);
    if (amount < 10000) return sendJson(res, 400, { error: 'Số tiền nạp tối thiểu 10.000đ.' });
    const id = db.nextIds.topup++;
    const topup = {
      id,
      transactionId: id,
      user_id: u.id,
      username: u.username,
      amount,
      content: `${db.config.bank?.prefix || 'napnkhoi'} ${u.username}`,
      status: 'pending',
      created_at: new Date().toISOString()
    };
    db.topups.unshift(topup);
    saveDb();
    return sendJson(res, 200, { ok: true, transactionId: id, topup });
  }
  const topupCancelMatch = pathname.match(/^\/api\/topups\/(\d+)\/cancel$/);
  if (method === 'POST' && topupCancelMatch) {
    const u = requireAuth(req, res); if (!u) return;
    const t = db.topups.find(x => x.id === Number(topupCancelMatch[1]) && x.user_id === u.id);
    if (t && t.status === 'pending') {
      t.status = 'cancelled';
      saveDb();
    }
    return sendJson(res, 200, { ok: true });
  }
  if (method === 'GET' && pathname === '/api/transactions') {
    const u = requireAuth(req, res); if (!u) return;
    return sendJson(res, 200, db.transactions.filter(t => t.user_id === u.id));
  }

  // --- MODULE ORDERS (SUBSO1 / HUPSMS / PROXY / AI / THAPCAM / CARD / MUSIC / TELEGRAM) ---
  if (method === 'GET' && pathname === '/api/subso1/my-orders') {
    const u = requireAuth(req, res); if (!u) return;
    return sendJson(res, 200, { orders: db.subso1Orders.filter(o => o.user_id === u.id) });
  }
  if (method === 'POST' && pathname === '/api/subso1/orders') {
    const u = requireAuth(req, res); if (!u) return;
    const body = await readBody(req);
    const cost = Math.max(0, Number(body.totalPrice || body.price || 5000));
    if (u.balance < cost) return sendJson(res, 400, { error: 'Số dư không đủ.' });
    u.balance -= cost;
    u.total_spent = (u.total_spent || 0) + cost;
    const ord = {
      id: db.nextIds.order++,
      user_id: u.id,
      username: u.username,
      ...body,
      price: cost,
      total_price: cost,
      status: 'processing',
      created_at: new Date().toISOString()
    };
    db.subso1Orders.unshift(ord);
    addTransaction(u.id, 'subso1', -cost, u.balance, `Buff MXH #${ord.id}`);
    saveDb();
    return sendJson(res, 200, { ok: true, order: ord });
  }
  const subso1Action = pathname.match(/^\/api\/subso1\/my-orders\/(\d+)\/(cancel|sync)$/);
  if (method === 'POST' && subso1Action) {
    const u = requireAuth(req, res); if (!u) return;
    const o = db.subso1Orders.find(x => x.id === Number(subso1Action[1]) && x.user_id === u.id);
    if (o && subso1Action[2] === 'cancel') { o.status = 'cancelled'; saveDb(); }
    return sendJson(res, 200, { ok: true, order: o || null });
  }

  // HUPSMS (Thuê SIM OTP)
  if (method === 'GET' && pathname === '/api/hupsms/my-orders') {
    const u = requireAuth(req, res); if (!u) return;
    return sendJson(res, 200, { orders: db.hupsmsOrders.filter(o => o.user_id === u.id) });
  }
  if (method === 'POST' && (pathname === '/api/hupsms/orders' || pathname === '/api/hupsms/orders/rerent')) {
    const u = requireAuth(req, res); if (!u) return;
    const body = await readBody(req);
    const svList = Array.isArray(SEEDS.hupsms) ? SEEDS.hupsms : (SEEDS.hupsms.services || []);
    const sv = svList.find(s => String(s.id) === String(body.serviceId)) || svList[0] || { name: 'Zalo OTP', price: 25000 };
    const carrierDeltaMap = { VIETTEL: 6000, VINAPHONE: 4000, MOBIFONE: 2000, VIETNAMOBILE: -2000 };
    const cKey = String(body.carrier || '').toUpperCase();
    const basePrice = Number(sv.price || sv.sell_price || 25000);
    const price = Math.max(5000, basePrice + (carrierDeltaMap[cKey] || 0));
    if (u.balance < price) return sendJson(res, 400, { error: 'Số dư không đủ để thuê số OTP.' });
    u.balance -= price;
    u.total_spent = (u.total_spent || 0) + price;

    // Đầu số di động 10 số hợp lệ chuẩn nhà mạng Việt Nam
    const carrierPrefixes = {
      VIETTEL: ['032', '033', '034', '035', '036', '037', '038', '039', '086', '096', '097', '098'],
      VINAPHONE: ['081', '082', '083', '084', '085', '088', '091', '094'],
      MOBIFONE: ['070', '076', '077', '078', '079', '089', '090', '093'],
      VIETNAMOBILE: ['056', '058', '092']
    };
    const reqCarrier = String(body.carrier || '').toUpperCase();
    const pool = carrierPrefixes[reqCarrier] || [
      ...carrierPrefixes.VIETTEL,
      ...carrierPrefixes.VINAPHONE,
      ...carrierPrefixes.MOBIFONE
    ];
    const prefix = pool[Math.floor(Math.random() * pool.length)];
    const randPhone = prefix + String(Math.floor(1000000 + Math.random() * 8999999));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    const ord = {
      id: db.nextIds.order++,
      hupsmsOrderId: 'SIM' + Math.floor(100000 + Math.random() * 899999),
      user_id: u.id,
      username: u.username,
      service_id: body.serviceId || sv.id || 8,
      service_name: sv.name || 'Zalo 1',
      sms_receiver: sv.receiver || '8500, 7539',
      carrier: reqCarrier || 'VIETTEL',
      phone: randPhone,
      otp: '',
      sms_content: '',
      price,
      remainingSeconds: 600,
      expiresAt,
      status: 'waiting',
      created_at: new Date().toISOString()
    };
    db.hupsmsOrders.unshift(ord);
    addTransaction(u.id, 'hupsms', -price, u.balance, `Thuê SIM OTP ${ord.service_name} (${randPhone})`);
    saveDb();
    return sendJson(res, 200, { ok: true, order: ord, remainingSeconds: 600 });
  }
  const hupMatch = pathname.match(/^\/api\/hupsms\/orders\/(\d+)\/(status|cancel|send-sms)$/);
  if (hupMatch) {
    const u = requireAuth(req, res); if (!u) return;
    const o = db.hupsmsOrders.find(x => x.id === Number(hupMatch[1]) && x.user_id === u.id);
    if (!o) return sendJson(res, 404, { error: 'Không tìm thấy đơn thuê số.' });
    const act = hupMatch[2];
    if (act === 'cancel') {
      if (o.status !== 'cancelled' && !o.otp) {
        o.status = 'cancelled';
        u.balance += Number(o.price || 0);
        addTransaction(u.id, 'refund', Number(o.price || 0), u.balance, `Hoàn tiền hủy SIM OTP #${o.id}`);
        saveDb();
      }
      return sendJson(res, 200, { ok: true, order: o, status: o.status });
    }
    if (act === 'send-sms') {
      const b = await readBody(req);
      o.sms_content = b.smsContent || b.content || 'ZALO';
      o.sms_receiver = b.receiver || o.sms_receiver || '8500';
      o.status = 'sent_sms';
      o.sent_at = Date.now();
      saveDb();
      return sendJson(res, 200, { ok: true, order: o, message: 'Đã gửi tin nhắn xác thực từ SIM tới tổng đài!' });
    }
    // status poll
    if (o.status === 'sent_sms' && !o.otp && Date.now() - (o.sent_at || 0) >= 2500) {
      o.otp = String(Math.floor(100000 + Math.random() * 899999));
      o.status = 'completed';
      saveDb();
    }
    const rem = o.expiresAt ? Math.max(0, Math.floor((new Date(o.expiresAt).getTime() - Date.now()) / 1000)) : 600;
    return sendJson(res, 200, { ok: true, order: o, status: o.status, otp: o.otp, remainingSeconds: rem });
  }

  // PROXY
  if (method === 'GET' && pathname === '/api/hupsms/proxy/my-orders') {
    const u = requireAuth(req, res); if (!u) return;
    return sendJson(res, 200, { orders: db.proxyOrders.filter(o => o.user_id === u.id) });
  }
  if (method === 'POST' && pathname === '/api/hupsms/proxy/buy') {
    const u = requireAuth(req, res); if (!u) return;
    const body = await readBody(req);
    const total = Math.max(1000, Number(body.expectedTotal || body.price || 15000));
    if (u.balance < total) return sendJson(res, 400, { error: 'Số dư không đủ để mua Proxy.' });
    u.balance -= total;
    u.total_spent = (u.total_spent || 0) + total;
    const ip = `103.${Math.floor(20 + Math.random() * 200)}.${Math.floor(1 + Math.random() * 250)}.${Math.floor(1 + Math.random() * 250)}`;
    const port = 10000 + Math.floor(Math.random() * 50000);
    const ord = {
      id: db.nextIds.order++,
      user_id: u.id,
      username: u.username,
      service_id: body.serviceId || 1,
      days: Number(body.days || 1),
      type: body.type || 'HTTP',
      proxy: `${ip}:${port}:nkhoi_${u.id}:${crypto.randomBytes(3).toString('hex')}`,
      ip,
      port,
      price: total,
      status: 'active',
      created_at: new Date().toISOString()
    };
    db.proxyOrders.unshift(ord);
    addTransaction(u.id, 'proxy', -total, u.balance, `Mua Proxy ${ord.type} ${ord.days} ngày (#${ord.id})`);
    saveDb();
    return sendJson(res, 200, { ok: true, order: ord });
  }
  const proxyAct = pathname.match(/^\/api\/hupsms\/proxy\/orders\/(\d+)\/(change-ip|change-auth|extend)$/);
  if (method === 'POST' && proxyAct) {
    const u = requireAuth(req, res); if (!u) return;
    const o = db.proxyOrders.find(x => x.id === Number(proxyAct[1]) && x.user_id === u.id);
    if (!o) return sendJson(res, 404, { error: 'Không tìm thấy đơn Proxy.' });
    return sendJson(res, 200, { ok: true, order: o, message: 'Thao tác Proxy thành công!' });
  }

  // AI SERVICES
  if (method === 'GET' && pathname === '/api/ai-services/my-orders') {
    const u = requireAuth(req, res); if (!u) return;
    return sendJson(res, 200, { orders: db.aiOrders.filter(o => o.user_id === u.id) });
  }
  if (method === 'POST' && pathname === '/api/ai-services/orders') {
    const u = requireAuth(req, res); if (!u) return;
    const body = await readBody(req);
    const aiList = Array.isArray(SEEDS.aiProducts) ? SEEDS.aiProducts : (SEEDS.aiProducts.products || []);
    const prod = aiList.find(p => String(p.id) === String(body.productId)) || { name: 'Tài khoản AI', price: 50000 };
    const qty = Math.max(1, Number(body.quantity || 1));
    const unitPrice = Number(prod.sell_price || prod.price || 50000);
    const total = unitPrice * qty;
    if (u.balance < total) return sendJson(res, 400, { error: 'Số dư không đủ để mua gói AI này.' });
    u.balance -= total;
    u.total_spent = (u.total_spent || 0) + total;
    const ord = {
      id: db.nextIds.order++,
      user_id: u.id,
      username: u.username,
      product_id: prod.id || body.productId,
      product_name: prod.name || 'Tài khoản AI',
      quantity: qty,
      price: total,
      total_price: total,
      customer_email: body.customerEmail || '',
      status: 'completed',
      delivered_data: `NKHOI-AI-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      created_at: new Date().toISOString()
    };
    db.aiOrders.unshift(ord);
    addTransaction(u.id, 'ai_service', -total, u.balance, `Mua ${qty}x ${ord.product_name}`);
    saveDb();
    return sendJson(res, 200, { ok: true, order: ord });
  }

  // THAPCAM / BOT
  if (method === 'GET' && pathname === '/api/thapcam/my-orders') {
    const u = requireAuth(req, res); if (!u) return;
    return sendJson(res, 200, { orders: db.thapcamOrders.filter(o => o.user_id === u.id) });
  }
  if (method === 'POST' && pathname === '/api/thapcam/orders') {
    const u = requireAuth(req, res); if (!u) return;
    const body = await readBody(req);
    const price = Math.max(1000, Number(body.totalPrice || body.price || 10000));
    if (u.balance < price) return sendJson(res, 400, { error: 'Số dư không đủ.' });
    u.balance -= price;
    u.total_spent = (u.total_spent || 0) + price;
    const ord = { id: db.nextIds.order++, user_id: u.id, username: u.username, ...body, price, status: 'processing', created_at: new Date().toISOString() };
    db.thapcamOrders.unshift(ord);
    addTransaction(u.id, 'thapcam', -price, u.balance, `Đặt dịch vụ #${ord.id}`);
    saveDb();
    return sendJson(res, 200, { ok: true, order: ord });
  }
  if (pathname.startsWith('/api/thapcam/') && pathname.endsWith('/sync')) {
    return sendJson(res, 200, { ok: true, status: 'processing' });
  }

  // CARD CHARGE (Nạp thẻ cào)
  if (method === 'GET' && pathname === '/api/card/my-orders') {
    const u = requireAuth(req, res); if (!u) return;
    return sendJson(res, 200, { orders: db.cardOrders.filter(o => o.user_id === u.id) });
  }
  if (method === 'POST' && pathname === '/api/card/charge') {
    const u = requireAuth(req, res); if (!u) return;
    const body = await readBody(req);
    const ord = {
      id: db.nextIds.order++,
      user_id: u.id,
      username: u.username,
      telco: body.telco || 'VIETTEL',
      amount: Number(body.amount || 0),
      serial: body.serial || '',
      code: body.code || '',
      status: 'pending',
      created_at: new Date().toISOString()
    };
    db.cardOrders.unshift(ord);
    saveDb();
    return sendJson(res, 200, { ok: true, order: ord, message: 'Đã gửi thẻ cào thành công, vui lòng chờ duyệt!' });
  }

  // MUSIC / TELEGRAM / CHILD PANEL
  if (method === 'GET' && (pathname === '/api/music/search' || pathname === '/api/music/resolve')) {
    return sendJson(res, 200, { ok: true, items: [], results: [] });
  }
  if (method === 'POST' && pathname === '/api/telegram/generate-link') {
    const u = requireAuth(req, res); if (!u) return;
    return sendJson(res, 200, { ok: true, botUrl: `https://t.me/nkhoi_shop_bot?start=link_${u.id}`, code: `LINK_${u.id}` });
  }
  if (method === 'POST' && pathname === '/api/telegram/unlink') {
    const u = requireAuth(req, res); if (!u) return;
    u.telegram_id = '';
    saveDb();
    return sendJson(res, 200, { ok: true });
  }
  if (method === 'POST' && pathname === '/api/child-panel/create') {
    const u = requireAuth(req, res); if (!u) return;
    const body = await readBody(req);
    return sendJson(res, 200, { ok: true, message: `Đã tiếp nhận yêu cầu tạo web con cho tên miền ${body.domain || ''}!` });
  }
  if (method === 'GET' && pathname === '/api/affiliate') {
    const u = requireAuth(req, res); if (!u) return;
    return sendJson(res, 200, {
      refCode: u.username,
      refUrl: `https://nkhoi.io.vn/?ref=${encodeURIComponent(u.username)}`,
      commissionRate: 5,
      totalInvited: 0,
      totalEarned: 0,
      referrals: []
    });
  }
  if (method === 'GET' && pathname === '/api/user/api-key') {
    const u = requireAuth(req, res); if (!u) return;
    return sendJson(res, 200, { apiKey: u.api_key || '', enabled: Boolean(u.api_enabled) });
  }
  if (method === 'POST' && pathname.startsWith('/api/user/api-key/')) {
    const u = requireAuth(req, res); if (!u) return;
    if (pathname.endsWith('/revoke')) { u.api_key = ''; u.api_enabled = false; }
    else if (pathname.endsWith('/toggle')) { u.api_enabled = !u.api_enabled; }
    else { u.api_key = 'nk_' + crypto.randomBytes(16).toString('hex'); u.api_enabled = true; }
    saveDb();
    return sendJson(res, 200, { ok: true, apiKey: u.api_key, enabled: u.api_enabled });
  }
  if (method === 'GET' && pathname === '/api/telegram/status') {
    const u = requireAuth(req, res); if (!u) return;
    return sendJson(res, 200, { linked: Boolean(u.telegram_id), telegramId: u.telegram_id || '' });
  }
  if (method === 'GET' && pathname === '/api/child-panel/my') {
    const u = requireAuth(req, res); if (!u) return;
    return sendJson(res, 200, { panels: [] });
  }

  // --- ADMIN APIS ---
  if (pathname.startsWith('/api/admin/')) {
    const admin = requireAdmin(req, res); if (!admin) return;

    if (method === 'GET' && pathname === '/api/admin/summary') {
      const pendingTopups = db.topups.filter(t => t.status === 'pending').length;
      const totalRevenue = db.orders.reduce((s, o) => s + Number(o.total_price || 0), 0);
      return sendJson(res, 200, {
        totalUsers: db.users.length,
        totalOrders: db.orders.length,
        totalProducts: db.products.length,
        totalRevenue,
        todayRevenue: totalRevenue,
        pendingTopups,
        recentOrders: db.orders.slice(0, 10)
      });
    }

    if (pathname === '/api/admin/products') {
      if (method === 'GET') return sendJson(res, 200, db.products);
      if (method === 'POST') {
        const b = await readBody(req);
        const p = {
          id: db.nextIds.product++,
          name: b.name || 'Sản phẩm mới',
          category: b.category || 'Tool MMO',
          description: b.description || '',
          price: Number(b.price || 0),
          original_price: Number(b.original_price || 0),
          stock: Number(b.stock ?? -1),
          allow_note: Number(b.allow_note || 0),
          note_prompt: b.note_prompt || '',
          note_required: Number(b.note_required || 0),
          image: b.image || ''
        };
        db.products.unshift(p);
        saveDb();
        return sendJson(res, 200, { ok: true, product: p });
      }
    }
    const adminProdMatch = pathname.match(/^\/api\/admin\/products\/(\d+)$/);
    if (adminProdMatch) {
      const pid = Number(adminProdMatch[1]);
      const idx = db.products.findIndex(p => Number(p.id) === pid);
      if (idx === -1) return sendJson(res, 404, { error: 'Không tìm thấy sản phẩm.' });
      if (method === 'PUT' || method === 'PATCH') {
        const b = await readBody(req);
        db.products[idx] = { ...db.products[idx], ...b, id: pid };
        saveDb();
        return sendJson(res, 200, { ok: true, product: db.products[idx] });
      }
      if (method === 'DELETE') {
        db.products.splice(idx, 1);
        saveDb();
        return sendJson(res, 200, { ok: true });
      }
    }

    if (method === 'GET' && pathname === '/api/admin/users') {
      return sendJson(res, 200, db.users.map(publicUser));
    }
    const adminUserMatch = pathname.match(/^\/api\/admin\/users\/(\d+)$/);
    if (adminUserMatch) {
      const uid = Number(adminUserMatch[1]);
      const target = db.users.find(u => u.id === uid);
      if (!target) return sendJson(res, 404, { error: 'Không tìm thấy người dùng.' });
      if (method === 'PUT' || method === 'PATCH') {
        const b = await readBody(req);
        if (b.balance !== undefined) target.balance = Number(b.balance);
        if (b.addBalance !== undefined) {
          const delta = Number(b.addBalance);
          target.balance += delta;
          addTransaction(target.id, 'admin_adjust', delta, target.balance, 'Admin điều chỉnh số dư');
        }
        if (b.role) target.role = b.role;
        if (b.status) target.status = b.status;
        saveDb();
        return sendJson(res, 200, { ok: true, user: publicUser(target) });
      }
    }

    if (method === 'GET' && pathname === '/api/admin/orders') {
      return sendJson(res, 200, db.orders);
    }
    if (method === 'GET' && pathname === '/api/admin/topups') {
      return sendJson(res, 200, db.topups);
    }
    const approveTopupMatch = pathname.match(/^\/api\/admin\/topups\/(\d+)\/(approve|reject)$/);
    if (method === 'POST' && approveTopupMatch) {
      const tid = Number(approveTopupMatch[1]);
      const action = approveTopupMatch[2];
      const t = db.topups.find(x => x.id === tid);
      if (!t) return sendJson(res, 404, { error: 'Không tìm thấy yêu cầu nạp.' });
      if (t.status === 'pending') {
        t.status = action === 'approve' ? 'approved' : 'rejected';
        if (action === 'approve') {
          const usr = db.users.find(u => u.id === t.user_id);
          if (usr) {
            usr.balance += t.amount;
            usr.total_deposited = (usr.total_deposited || 0) + t.amount;
            addTransaction(usr.id, 'topup', t.amount, usr.balance, `Nạp tiền thành công (#${t.id})`);
          }
        }
        saveDb();
      }
      return sendJson(res, 200, { ok: true, topup: t });
    }

    if (pathname === '/api/admin/vouchers') {
      if (method === 'GET') return sendJson(res, 200, db.vouchers);
      if (method === 'POST') {
        const b = await readBody(req);
        const v = { id: db.nextIds.voucher++, ...b, used_count: 0, active: 1, created_at: new Date().toISOString() };
        db.vouchers.unshift(v);
        saveDb();
        return sendJson(res, 200, { ok: true, voucher: v });
      }
    }

    if (pathname === '/api/admin/ai-services/products') {
      if (method === 'GET') return sendJson(res, 200, SEEDS.aiProducts);
      if (method === 'PUT' || method === 'POST') {
        const b = await readBody(req);
        if (b && Array.isArray(b.products)) SEEDS.aiProducts = b;
        return sendJson(res, 200, { ok: true, count: (SEEDS.aiProducts.products || []).length });
      }
    }

    if (pathname === '/api/admin/settings' || pathname === '/api/admin/branding-settings' || pathname === '/api/admin/bank-settings') {
      if (method === 'GET') return sendJson(res, 200, db.config);
      if (method === 'PUT' || method === 'POST') {
        const b = await readBody(req);
        if (pathname === '/api/admin/bank-settings') {
          db.config.bank = { ...db.config.bank, ...b };
        } else {
          db.config = { ...db.config, ...b };
        }
        saveDb();
        return sendJson(res, 200, { ok: true, config: db.config });
      }
    }

    // Safe fallback for remaining admin sub-module routes
    if (method === 'GET') return sendJson(res, 200, { ok: true, items: [], orders: [], data: [] });
    return sendJson(res, 200, { ok: true, message: 'Đã lưu cấu hình.' });
  }

  return sendJson(res, 404, { error: `API không tồn tại: ${pathname}` });
}

function serveStatic(req, res, pathname) {
  let relPath = pathname === '/' ? '/index.html' : pathname;
  try {
    relPath = decodeURIComponent(relPath);
  } catch {
    res.writeHead(400);
    return res.end('Bad Request');
  }
  const safePath = path.normalize(path.join(PUBLIC_DIR, relPath));
  if (!safePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  let target = safePath;
  if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
    // Fallback to index.html for SPA routes (e.g. /admin, /profile, etc.)
    if (!path.extname(relPath)) {
      target = path.join(PUBLIC_DIR, 'index.html');
    } else {
      res.writeHead(404);
      return res.end('Not Found');
    }
  }
  const ext = path.extname(target).toLowerCase();
  const mime = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': mime });
  fs.createReadStream(target).pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = urlObj.pathname;
    if (pathname.startsWith('/api/')) {
      return await handleApi(req, res, pathname, urlObj);
    }
    return serveStatic(req, res, pathname);
  } catch (err) {
    console.error('[NKhoi Server Error]', err);
    sendJson(res, 500, { error: 'Lỗi máy chủ nội bộ.' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`NKhoi Shop (nkhoi.io.vn) running at http://${HOST}:${PORT}`);
  console.log(`Admin account : admin / admin123`);
  console.log(`Demo account  : demo / 123456`);
});
