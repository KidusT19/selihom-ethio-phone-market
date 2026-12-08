require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const { readDb, writeDb, makeId } = require('./db');
const { ensureSampleImages } = require('./samples');
const { issueToken, revokeToken, requireAdmin } = require('./middleware/auth');
const {
  formatTelegramPost,
  sendTelegramMessage,
  editTelegramMessage,
  notifyAdminNewSubmission
} = require('./telegram');

const USER_PORT = Number(process.env.PORT) || 4000;
const ADMIN_PORT = Number(process.env.ADMIN_PORT) || 5000;
const APP_MODE = process.env.APP_MODE || (process.env.RENDER ? 'combined' : 'both');
const ADMIN_PATH = process.env.ADMIN_PATH || '/admin-portal';
const ADMIN_PIN = process.env.ADMIN_PIN || '2026';
const PUBLIC_BASE_URL = process.env.PUBLIC_BASE_URL || `http://localhost:${USER_PORT}`;

const UPLOADS_DIR = process.env.UPLOADS_DIR ? path.resolve(process.env.UPLOADS_DIR) : path.join(__dirname, 'uploads');
const SAMPLES_DIR = path.join(__dirname, 'public', 'samples');
const CLIENT_DIST = path.join(__dirname, '..', 'client', 'dist');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
ensureSampleImages();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.jpg';
    cb(null, `phone-${Date.now()}-${Math.round(Math.random() * 1e6)}${safeExt}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpeg|png|webp|jpg)$/.test(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, or WEBP images are allowed.'));
    }
  }
});

function cleanText(val, maxLen = 300) {
  return String(val ?? '').trim().slice(0, maxLen);
}

function parseBool(val) {
  if (typeof val === 'boolean') return val;
  return val === 'true' || val === '1' || val === 'on';
}

function parsePositiveInt(val, fallback = 0) {
  const num = Number(String(val ?? '').replace(/,/g, '').trim());
  if (!Number.isFinite(num) || num < 0) return fallback;
  return Math.round(num);
}

// ============================================================================
// 1. PUBLIC USER SERVER (Port 4000) — NO Admin routes, NO Admin UI
// ============================================================================
const userApp = express();
userApp.use(cors());
userApp.use(express.json({ limit: '4mb' }));
userApp.use('/uploads', express.static(UPLOADS_DIR));
userApp.use('/samples', express.static(SAMPLES_DIR));

userApp.get('/api/health', (_req, res) => {
  const db = readDb();
  res.json({
    ok: true,
    mode: 'user',
    settings: db.settings
  });
});

userApp.get('/api/listings', (req, res) => {
  const db = readDb();
  const {
    status = 'all',
    brand = 'all',
    search = '',
    storage: storageFilter = 'all',
    minPrice,
    maxPrice,
    hideSold,
    sort = 'newest'
  } = req.query;

  let items = [...db.listings];

  if (status !== 'all') {
    items = items.filter((item) => item.status === status);
  } else if (hideSold === 'true') {
    items = items.filter((item) => item.status !== 'sold');
  }

  if (brand !== 'all') {
    const b = String(brand).toLowerCase();
    items = items.filter((item) => {
      const itemBrand = item.brand.toLowerCase();
      if (b === 'iphone' || b === 'apple') {
        return itemBrand === 'iphone' || itemBrand === 'apple';
      }
      return itemBrand === b;
    });
  }

  if (storageFilter !== 'all') {
    items = items.filter((item) => item.storage.toLowerCase().includes(String(storageFilter).toLowerCase()));
  }

  const q = cleanText(search, 100).toLowerCase();
  if (q) {
    items = items.filter(
      (item) =>
        item.model.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.conditionSummary.toLowerCase().includes(q) ||
        item.neighborhood.toLowerCase().includes(q)
    );
  }

  const minP = minPrice ? parsePositiveInt(minPrice, 0) : 0;
  const maxP = maxPrice ? parsePositiveInt(maxPrice, 0) : 0;
  if (minP > 0) items = items.filter((item) => item.priceEtb >= minP);
  if (maxP > 0) items = items.filter((item) => item.priceEtb <= maxP);

  if (sort === 'price_asc') {
    items.sort((a, b) => a.priceEtb - b.priceEtb);
  } else if (sort === 'price_desc') {
    items.sort((a, b) => b.priceEtb - a.priceEtb);
  } else if (sort === 'popular') {
    items.sort((a, b) => (b.views || 0) - (a.views || 0));
  } else {
    items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  const publicItems = items.map(({ sellerPhone, commissionEtb, ...pub }) => pub);
  res.json({ listings: publicItems, settings: db.settings });
});

userApp.get('/api/listings/:id', (req, res) => {
  const db = readDb();
  const item = db.listings.find((l) => l.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Phone listing not found.' });

  if (req.query.trackView === '1') {
    item.views = (item.views || 0) + 1;
    writeDb(db);
  }

  const { sellerPhone, commissionEtb, ...pub } = item;
  res.json({ listing: pub });
});

userApp.post('/api/submissions', upload.array('photos', 5), async (req, res) => {
  try {
    const body = req.body || {};
    const brand = cleanText(body.brand, 40);
    const model = cleanText(body.model, 80);
    const storageCap = cleanText(body.storage, 25);
    const ram = cleanText(body.ram, 25);
    const askingPriceEtb = parsePositiveInt(body.askingPriceEtb, 0);
    const sellerName = cleanText(body.sellerName, 60);
    const sellerPhone = cleanText(body.sellerPhone, 25);
    const sellerTelegram = cleanText(body.sellerTelegram, 50);
    const neighborhood = cleanText(body.neighborhood, 80) || 'Adama';
    const description = cleanText(body.description, 600);
    const uploadedUrls = (req.files || []).map((f) => `/uploads/${f.filename}`);

    if (!brand || !model || !storageCap || askingPriceEtb <= 0 || !sellerName || !sellerPhone || !description) {
      return res.status(400).json({
        error: 'Please fill in brand, model, storage, price, description, your name, and phone number.'
      });
    }

    if (uploadedUrls.length < 2) {
      return res.status(400).json({
        error: 'Please attach at least 2 photos of the phone.'
      });
    }

    const db = readDb();
    const submission = {
      id: makeId('sub'),
      brand,
      model,
      storage: storageCap,
      ram: ram || 'N/A',
      askingPriceEtb,
      negotiable: parseBool(body.negotiable),
      tradeInAccepted: parseBool(body.tradeInAccepted),
      conditionSummary: cleanText(body.conditionSummary, 140) || 'Original Display',
      conditionChecks: {
        originalDisplay: parseBool(body.originalDisplay),
        biometricsOk: parseBool(body.biometricsOk),
        noRepairs: parseBool(body.noRepairs),
        boxAndCharger: parseBool(body.boxAndCharger)
      },
      batteryHealth: cleanText(body.batteryHealth, 20),
      color: cleanText(body.color, 40),
      neighborhood,
      description,
      sellerName,
      sellerPhone,
      sellerTelegram,
      images: uploadedUrls,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    db.submissions.unshift(submission);
    writeDb(db);

    const tgNotify = await notifyAdminNewSubmission(submission);

    res.status(201).json({
      submissionId: submission.id,
      message: 'Your phone details were sent to Super Phone Market admin for review.',
      adminNotifiedOnTelegram: tgNotify.notified
    });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Could not process submission.' });
  }
});

if (APP_MODE === 'both' && fs.existsSync(CLIENT_DIST)) {
  // Block direct access to admin.html on the public user port
  userApp.get('/admin.html', (_req, res) => res.status(404).send('Not Found'));
  userApp.use(express.static(CLIENT_DIST, { index: 'index.html' }));
  userApp.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || req.path.startsWith('/samples')) {
      return next();
    }
    res.sendFile(path.join(CLIENT_DIST, 'index.html'));
  });
}

if (APP_MODE === 'both') {
  userApp.use((err, _req, res, _next) => {
    res.status(400).json({ error: err.message || 'Server error' });
  });
}

// ============================================================================
// 2. ISOLATED ADMIN ROUTER & SERVER
// ============================================================================
const adminTarget = APP_MODE === 'combined' ? userApp : express();
if (APP_MODE !== 'combined') {
  adminTarget.use(cors());
  adminTarget.use(express.json({ limit: '4mb' }));
  adminTarget.use('/uploads', express.static(UPLOADS_DIR));
  adminTarget.use('/samples', express.static(SAMPLES_DIR));
}
const adminApp = adminTarget;

adminApp.post('/api/admin/login', (req, res) => {
  const pin = String(req.body?.pin || '').trim();
  if (pin !== ADMIN_PIN) {
    return res.status(401).json({ error: 'Invalid Admin PIN.' });
  }
  const token = issueToken();
  res.json({ token });
});

adminApp.post('/api/admin/logout', (req, res) => {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (token) revokeToken(token);
  res.json({ ok: true });
});

adminApp.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
  const db = readDb();
  const availableCount = db.listings.filter((l) => l.status === 'available').length;
  const reservedCount = db.listings.filter((l) => l.status === 'reserved').length;
  const soldListings = db.listings.filter((l) => l.status === 'sold');
  const soldCount = soldListings.length;
  const totalSoldVolumeEtb = soldListings.reduce((sum, l) => sum + (l.priceEtb || 0), 0);
  const totalCommissionEtb = soldListings.reduce((sum, l) => sum + (l.commissionEtb || 0), 0);
  const pendingSubmissionsCount = db.submissions.filter((s) => s.status === 'pending').length;
  const openRequestsCount = (db.buyerRequests || []).filter((r) => r.status === 'open').length;

  res.json({
    stats: {
      availableCount,
      reservedCount,
      soldCount,
      totalSoldVolumeEtb,
      totalCommissionEtb,
      pendingSubmissionsCount,
      openRequestsCount
    },
    listings: db.listings,
    submissions: db.submissions,
    buyerRequests: db.buyerRequests || [],
    settings: db.settings,
    telegramConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN)
  });
});

adminApp.post('/api/admin/listings', requireAdmin, upload.array('photos', 5), async (req, res) => {
  try {
    const body = req.body || {};
    const db = readDb();
    const priceEtb = parsePositiveInt(body.priceEtb, 0);
    const model = cleanText(body.model, 80);
    const brand = cleanText(body.brand, 40);
    const description = cleanText(body.description, 600);
    const uploadedUrls = (req.files || []).map((f) => `/uploads/${f.filename}`);

    if (!brand || !model || priceEtb <= 0 || !description) {
      return res.status(400).json({ error: 'Brand, model, price, and description are required.' });
    }

    if (uploadedUrls.length < 2) {
      return res.status(400).json({ error: 'Please attach at least 2 photos for the post.' });
    }
    const now = new Date().toISOString();
    const rate = (db.settings.commissionRatePercent || 3) / 100;

    const listing = {
      id: makeId('spm'),
      brand,
      model,
      storage: cleanText(body.storage, 25) || '128 GB',
      ram: cleanText(body.ram, 25) || '4 GB',
      priceEtb,
      negotiable: parseBool(body.negotiable),
      tradeInAccepted: parseBool(body.tradeInAccepted),
      status: ['available', 'reserved', 'sold'].includes(body.status) ? body.status : 'available',
      conditionSummary: cleanText(body.conditionSummary, 140) || 'Original Display',
      conditionChecks: {
        originalDisplay: parseBool(body.originalDisplay),
        biometricsOk: parseBool(body.biometricsOk),
        noRepairs: parseBool(body.noRepairs),
        boxAndCharger: parseBool(body.boxAndCharger),
        adminInspected: parseBool(body.adminInspected)
      },
      batteryHealth: cleanText(body.batteryHealth, 20),
      color: cleanText(body.color, 40),
      neighborhood: cleanText(body.neighborhood, 80) || 'Adama',
      description,
      contactPhone: cleanText(body.contactPhone, 25) || db.settings.adminPhone,
      contactTelegram: cleanText(body.contactTelegram, 50) || db.settings.adminHandle,
      images: uploadedUrls,
      sellerName: cleanText(body.sellerName, 60) || 'Direct Stock',
      sellerPhone: cleanText(body.sellerPhone, 25) || db.settings.adminPhone,
      commissionEtb: parsePositiveInt(body.commissionEtb, Math.round(priceEtb * rate)),
      telegramMessageId: null,
      views: 0,
      createdAt: now,
      updatedAt: now
    };

    let telegramResult = { synced: false };
    if (parseBool(body.publishToTelegram)) {
      const text = formatTelegramPost(listing, PUBLIC_BASE_URL);
      telegramResult = await sendTelegramMessage(text);
      if (telegramResult.synced) {
        listing.telegramMessageId = telegramResult.messageId;
      }
    }

    db.listings.unshift(listing);
    writeDb(db);

    res.status(201).json({
      listing,
      telegramPreview: formatTelegramPost(listing, PUBLIC_BASE_URL),
      telegramResult
    });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Could not create listing.' });
  }
});

adminApp.patch('/api/admin/listings/:id', requireAdmin, async (req, res) => {
  const db = readDb();
  const listing = db.listings.find((l) => l.id === req.params.id);
  if (!listing) return res.status(404).json({ error: 'Listing not found.' });

  const body = req.body || {};
  if (body.status && ['available', 'reserved', 'sold'].includes(body.status)) {
    listing.status = body.status;
  }
  if (body.priceEtb !== undefined) {
    const newPrice = parsePositiveInt(body.priceEtb, listing.priceEtb);
    if (newPrice > 0) listing.priceEtb = newPrice;
  }
  if (body.conditionSummary !== undefined) {
    listing.conditionSummary = cleanText(body.conditionSummary, 140);
  }
  listing.updatedAt = new Date().toISOString();

  let telegramResult = { synced: false };
  if (listing.telegramMessageId) {
    const updatedText = formatTelegramPost(listing, PUBLIC_BASE_URL);
    telegramResult = await editTelegramMessage(listing.telegramMessageId, updatedText);
  }

  writeDb(db);
  res.json({
    listing,
    telegramPreview: formatTelegramPost(listing, PUBLIC_BASE_URL),
    telegramResult
  });
});

adminApp.post('/api/admin/listings/:id/telegram-sync', requireAdmin, async (req, res) => {
  const db = readDb();
  const listing = db.listings.find((l) => l.id === req.params.id);
  if (!listing) return res.status(404).json({ error: 'Listing not found.' });

  const text = formatTelegramPost(listing, PUBLIC_BASE_URL);
  let result;
  if (listing.telegramMessageId) {
    result = await editTelegramMessage(listing.telegramMessageId, text);
  } else {
    result = await sendTelegramMessage(text);
    if (result.synced) {
      listing.telegramMessageId = result.messageId;
      writeDb(db);
    }
  }

  res.json({ telegramPreview: text, telegramResult: result });
});

adminApp.delete('/api/admin/listings/:id', requireAdmin, (req, res) => {
  const db = readDb();
  const idx = db.listings.findIndex((l) => l.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Listing not found.' });
  db.listings.splice(idx, 1);
  writeDb(db);
  res.json({ ok: true });
});

adminApp.post('/api/admin/submissions/:id/approve', requireAdmin, async (req, res) => {
  const db = readDb();
  const sub = db.submissions.find((s) => s.id === req.params.id);
  if (!sub) return res.status(404).json({ error: 'Submission not found.' });
  if (sub.status === 'approved') {
    return res.status(400).json({ error: 'Submission already approved.' });
  }

  const body = req.body || {};
  const finalPrice = parsePositiveInt(body.priceEtb, sub.askingPriceEtb);
  const rate = (db.settings.commissionRatePercent || 3) / 100;
  const now = new Date().toISOString();

  const listing = {
    id: makeId('spm'),
    brand: sub.brand,
    model: cleanText(body.model, 80) || sub.model,
    storage: sub.storage,
    ram: sub.ram,
    priceEtb: finalPrice > 0 ? finalPrice : sub.askingPriceEtb,
    negotiable: body.negotiable !== undefined ? Boolean(body.negotiable) : sub.negotiable,
    tradeInAccepted: body.tradeInAccepted !== undefined ? Boolean(body.tradeInAccepted) : sub.tradeInAccepted,
    status: 'available',
    conditionSummary: cleanText(body.conditionSummary, 140) || sub.conditionSummary,
    conditionChecks: {
      ...sub.conditionChecks,
      adminInspected: Boolean(body.adminInspected)
    },
    batteryHealth: sub.batteryHealth,
    color: sub.color,
    neighborhood: sub.neighborhood,
    description: cleanText(body.description, 600) || sub.description,
    contactPhone: db.settings.adminPhone,
    contactTelegram: db.settings.adminHandle,
    images: sub.images,
    sellerName: sub.sellerName,
    sellerPhone: sub.sellerPhone,
    commissionEtb: parsePositiveInt(body.commissionEtb, Math.round((finalPrice || sub.askingPriceEtb) * rate)),
    telegramMessageId: null,
    views: 0,
    createdAt: now,
    updatedAt: now
  };

  let telegramResult = { synced: false };
  if (parseBool(body.publishToTelegram)) {
    const text = formatTelegramPost(listing, PUBLIC_BASE_URL);
    telegramResult = await sendTelegramMessage(text);
    if (telegramResult.synced) {
      listing.telegramMessageId = telegramResult.messageId;
    }
  }

  sub.status = 'approved';
  sub.publishedListingId = listing.id;
  db.listings.unshift(listing);
  writeDb(db);

  res.status(201).json({
    listing,
    submission: sub,
    telegramPreview: formatTelegramPost(listing, PUBLIC_BASE_URL),
    telegramResult
  });
});

adminApp.post('/api/admin/submissions/:id/reject', requireAdmin, (req, res) => {
  const db = readDb();
  const sub = db.submissions.find((s) => s.id === req.params.id);
  if (!sub) return res.status(404).json({ error: 'Submission not found.' });
  sub.status = 'rejected';
  sub.adminNote = cleanText(req.body?.reason, 200);
  writeDb(db);
  res.json({ submission: sub });
});

if (fs.existsSync(CLIENT_DIST)) {
  if (APP_MODE === 'combined') {
    adminApp.get('/admin.html', (_req, res) => res.status(404).send('Not Found'));
    adminApp.get([ADMIN_PATH, `${ADMIN_PATH}/*`], (_req, res) => {
      res.sendFile(path.join(CLIENT_DIST, 'admin.html'));
    });
    adminApp.use(express.static(CLIENT_DIST, { index: 'index.html' }));
    adminApp.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || req.path.startsWith('/samples')) {
        return next();
      }
      res.sendFile(path.join(CLIENT_DIST, 'index.html'));
    });
  } else {
    // Serve admin.html as the root index on ADMIN_PORT (5000)
    adminApp.get('/', (_req, res) => {
      res.sendFile(path.join(CLIENT_DIST, 'admin.html'));
    });
    adminApp.use(express.static(CLIENT_DIST, { index: false }));
    adminApp.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || req.path.startsWith('/samples')) {
        return next();
      }
      res.sendFile(path.join(CLIENT_DIST, 'admin.html'));
    });
  }
}

adminApp.use((err, _req, res, _next) => {
  res.status(400).json({ error: err.message || 'Admin server error' });
});

if (APP_MODE === 'combined') {
  userApp.listen(USER_PORT, () => {
    console.log(`Super Phone Market running on port ${USER_PORT} (Store: / | Admin: ${ADMIN_PATH})`);
  });
} else {
  userApp.listen(USER_PORT, () => {
    console.log(`User Storefront running on http://localhost:${USER_PORT}`);
  });

  adminApp.listen(ADMIN_PORT, () => {
    console.log(`Isolated Admin Server running on http://localhost:${ADMIN_PORT}`);
  });
}
