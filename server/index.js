require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const store = require('./store');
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
const IS_VERCEL = Boolean(process.env.VERCEL);
const APP_MODE = process.env.APP_MODE || (process.env.RENDER || IS_VERCEL ? 'combined' : 'both');
const ADMIN_PATH = process.env.ADMIN_PATH || '/admin-portal';
const ADMIN_PIN = process.env.ADMIN_PIN || '2026';
const PUBLIC_BASE_URL = process.env.PUBLIC_BASE_URL || `http://localhost:${USER_PORT}`;

const UPLOADS_DIR = process.env.UPLOADS_DIR ? path.resolve(process.env.UPLOADS_DIR) : path.join(__dirname, 'uploads');
const SAMPLES_DIR = path.join(__dirname, 'public', 'samples');
const CLIENT_DIST = path.join(__dirname, '..', 'client', 'dist');

if (!IS_VERCEL) {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  ensureSampleImages();
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024, files: 5 },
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
// 1. PUBLIC USER SERVER (Local Port 4000, or Combined App on Vercel/Render)
// ============================================================================
const userApp = express();
userApp.use(cors());
userApp.use(express.json({ limit: '4mb' }));
if (!IS_VERCEL) {
  userApp.use('/uploads', express.static(UPLOADS_DIR));
  userApp.use('/samples', express.static(SAMPLES_DIR));
}

userApp.get('/api/health', async (_req, res) => {
  const settings = await store.getSettings();
  res.json({
    ok: true,
    mode: APP_MODE,
    storage: store.isSupabaseConfigured() ? 'supabase' : 'local-json',
    settings
  });
});

userApp.get('/api/listings', async (req, res, next) => {
  try {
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

    let items = [...(await store.getListings())];
    const settings = await store.getSettings();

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
    res.json({ listings: publicItems, settings });
  } catch (err) {
    next(err);
  }
});

userApp.get('/api/listings/:id', async (req, res, next) => {
  try {
    const item = await store.getListingById(req.params.id, req.query.trackView === '1');
    if (!item) return res.status(404).json({ error: 'Phone listing not found.' });
    const { sellerPhone, commissionEtb, ...pub } = item;
    res.json({ listing: pub });
  } catch (err) {
    next(err);
  }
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

    if (!brand || !model || !storageCap || askingPriceEtb <= 0 || !sellerName || !sellerPhone || !description) {
      return res.status(400).json({
        error: 'Please fill in brand, model, storage, price, description, your name, and phone number.'
      });
    }

    if ((req.files || []).length < 2) {
      return res.status(400).json({
        error: 'Please attach at least 2 photos of the phone.'
      });
    }

    const uploadedUrls = await store.saveUploadedFiles(req.files || []);
    const submission = {
      id: store.makeId('sub'),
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

    await store.createSubmission(submission);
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

if (APP_MODE === 'both' && !IS_VERCEL && fs.existsSync(CLIENT_DIST)) {
  userApp.get('/admin.html', (_req, res) => res.status(404).send('Not Found'));
  userApp.use(express.static(CLIENT_DIST, { index: 'index.html' }));
  userApp.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || req.path.startsWith('/samples')) {
      return next();
    }
    res.sendFile(path.join(CLIENT_DIST, 'index.html'));
  });
}

if (APP_MODE === 'both' && !IS_VERCEL) {
  userApp.use((err, _req, res, _next) => {
    res.status(400).json({ error: err.message || 'Server error' });
  });
}

// ============================================================================
// 2. ISOLATED ADMIN ROUTER & SERVER
// ============================================================================
const adminApp = APP_MODE === 'combined' ? userApp : express();
if (APP_MODE !== 'combined') {
  adminApp.use(cors());
  adminApp.use(express.json({ limit: '4mb' }));
  adminApp.use('/uploads', express.static(UPLOADS_DIR));
  adminApp.use('/samples', express.static(SAMPLES_DIR));
}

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

adminApp.get('/api/admin/dashboard', requireAdmin, async (_req, res, next) => {
  try {
    const [listings, submissions, settings] = await Promise.all([
      store.getListings(),
      store.getSubmissions(),
      store.getSettings()
    ]);

    const availableCount = listings.filter((l) => l.status === 'available').length;
    const reservedCount = listings.filter((l) => l.status === 'reserved').length;
    const soldListings = listings.filter((l) => l.status === 'sold');
    const soldCount = soldListings.length;
    const totalSoldVolumeEtb = soldListings.reduce((sum, l) => sum + (l.priceEtb || 0), 0);
    const totalCommissionEtb = soldListings.reduce((sum, l) => sum + (l.commissionEtb || 0), 0);
    const pendingSubmissionsCount = submissions.filter((s) => s.status === 'pending').length;

    res.json({
      stats: {
        availableCount,
        reservedCount,
        soldCount,
        totalSoldVolumeEtb,
        totalCommissionEtb,
        pendingSubmissionsCount,
        openRequestsCount: 0
      },
      listings,
      submissions,
      buyerRequests: [],
      settings,
      telegramConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN),
      storage: store.isSupabaseConfigured() ? 'supabase' : 'local-json'
    });
  } catch (err) {
    next(err);
  }
});

adminApp.post('/api/admin/listings', requireAdmin, upload.array('photos', 5), async (req, res) => {
  try {
    const body = req.body || {};
    const settings = await store.getSettings();
    const priceEtb = parsePositiveInt(body.priceEtb, 0);
    const model = cleanText(body.model, 80);
    const brand = cleanText(body.brand, 40);
    const description = cleanText(body.description, 600);

    if (!brand || !model || priceEtb <= 0 || !description) {
      return res.status(400).json({ error: 'Brand, model, price, and description are required.' });
    }

    if ((req.files || []).length < 2) {
      return res.status(400).json({ error: 'Please attach at least 2 photos for the post.' });
    }

    const uploadedUrls = await store.saveUploadedFiles(req.files || []);
    const now = new Date().toISOString();
    const rate = (settings.commissionRatePercent || 3) / 100;

    const listing = {
      id: store.makeId('spm'),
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
      contactPhone: cleanText(body.contactPhone, 25) || settings.adminPhone,
      contactTelegram: cleanText(body.contactTelegram, 50) || settings.adminHandle,
      images: uploadedUrls,
      sellerName: cleanText(body.sellerName, 60) || 'Direct Stock',
      sellerPhone: cleanText(body.sellerPhone, 25) || settings.adminPhone,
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

    await store.createListing(listing);

    res.status(201).json({
      listing,
      telegramPreview: formatTelegramPost(listing, PUBLIC_BASE_URL),
      telegramResult
    });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Could not create listing.' });
  }
});

adminApp.patch('/api/admin/listings/:id', requireAdmin, async (req, res, next) => {
  try {
    const existing = await store.getListingById(req.params.id, false);
    if (!existing) return res.status(404).json({ error: 'Listing not found.' });

    const body = req.body || {};
    const updates = { updatedAt: new Date().toISOString() };
    if (body.status && ['available', 'reserved', 'sold'].includes(body.status)) {
      updates.status = body.status;
    }
    if (body.brand !== undefined) {
      const b = cleanText(body.brand, 40);
      if (b) updates.brand = b;
    }
    if (body.model !== undefined) {
      const m = cleanText(body.model, 80);
      if (m) updates.model = m;
    }
    if (body.storage !== undefined) {
      const s = cleanText(body.storage, 25);
      if (s) updates.storage = s;
    }
    if (body.ram !== undefined) {
      const r = cleanText(body.ram, 25);
      if (r) updates.ram = r;
    }
    if (body.priceEtb !== undefined) {
      const newPrice = parsePositiveInt(body.priceEtb, existing.priceEtb);
      if (newPrice > 0) updates.priceEtb = newPrice;
    }
    if (body.conditionSummary !== undefined) {
      updates.conditionSummary = cleanText(body.conditionSummary, 140);
    }
    if (body.description !== undefined) {
      updates.description = cleanText(body.description, 600);
    }

    const listing = await store.updateListing(req.params.id, updates);

    let telegramResult = { synced: false };
    if (listing.telegramMessageId) {
      const updatedText = formatTelegramPost(listing, PUBLIC_BASE_URL);
      telegramResult = await editTelegramMessage(listing.telegramMessageId, updatedText);
    }

    res.json({
      listing,
      telegramPreview: formatTelegramPost(listing, PUBLIC_BASE_URL),
      telegramResult
    });
  } catch (err) {
    next(err);
  }
});

adminApp.post('/api/admin/listings/:id/telegram-sync', requireAdmin, async (req, res, next) => {
  try {
    const listing = await store.getListingById(req.params.id, false);
    if (!listing) return res.status(404).json({ error: 'Listing not found.' });

    const text = formatTelegramPost(listing, PUBLIC_BASE_URL);
    let result;
    if (listing.telegramMessageId) {
      result = await editTelegramMessage(listing.telegramMessageId, text);
    } else {
      result = await sendTelegramMessage(text);
      if (result.synced) {
        await store.updateListing(listing.id, { telegramMessageId: result.messageId });
      }
    }

    res.json({ telegramPreview: text, telegramResult: result });
  } catch (err) {
    next(err);
  }
});

adminApp.delete('/api/admin/listings/:id', requireAdmin, async (req, res, next) => {
  try {
    const existing = await store.getListingById(req.params.id, false);
    if (!existing) return res.status(404).json({ error: 'Listing not found.' });
    await store.deleteListing(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

adminApp.post('/api/admin/submissions/:id/approve', requireAdmin, async (req, res, next) => {
  try {
    const sub = await store.getSubmissionById(req.params.id);
    if (!sub) return res.status(404).json({ error: 'Submission not found.' });
    if (sub.status === 'approved') {
      return res.status(400).json({ error: 'Submission already approved.' });
    }

    const settings = await store.getSettings();
    const body = req.body || {};
    const finalPrice = parsePositiveInt(body.priceEtb, sub.askingPriceEtb);
    const rate = (settings.commissionRatePercent || 3) / 100;
    const now = new Date().toISOString();

    const listing = {
      id: store.makeId('spm'),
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
      contactPhone: settings.adminPhone,
      contactTelegram: settings.adminHandle,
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

    await store.createListing(listing);
    const updatedSub = await store.updateSubmission(sub.id, {
      status: 'approved',
      publishedListingId: listing.id
    });

    res.status(201).json({
      listing,
      submission: updatedSub,
      telegramPreview: formatTelegramPost(listing, PUBLIC_BASE_URL),
      telegramResult
    });
  } catch (err) {
    next(err);
  }
});

adminApp.post('/api/admin/submissions/:id/reject', requireAdmin, async (req, res, next) => {
  try {
    const sub = await store.getSubmissionById(req.params.id);
    if (!sub) return res.status(404).json({ error: 'Submission not found.' });
    const updated = await store.updateSubmission(sub.id, {
      status: 'rejected',
      adminNote: cleanText(req.body?.reason, 200)
    });
    res.json({ submission: updated });
  } catch (err) {
    next(err);
  }
});

if (!IS_VERCEL && fs.existsSync(CLIENT_DIST)) {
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
  res.status(400).json({ error: err.message || 'Server error' });
});

if (require.main === module) {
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
}

module.exports = userApp;
