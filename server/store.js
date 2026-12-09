const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');
const { readDb, writeDb, makeId } = require('./db');

const BUCKET_NAME = process.env.SUPABASE_BUCKET || 'phone-photos';
const UPLOADS_DIR = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.join(__dirname, 'uploads');

const DEFAULT_SETTINGS = {
  channelHandle: '@SuperPhoneMarket',
  adminHandle: process.env.ADMIN_TELEGRAM_HANDLE || '@yikuneni_19_21',
  adminPhone: process.env.ADMIN_PHONE || '0981898606',
  city: 'Adama',
  commissionRatePercent: 3
};

function isSupabaseConfigured() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

let supabaseClient = null;
function getSupabase() {
  if (!supabaseClient) {
    supabaseClient = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { persistSession: false } }
    );
  }
  return supabaseClient;
}

function mapListingFromRow(row) {
  return {
    id: row.id,
    brand: row.brand,
    model: row.model,
    storage: row.storage,
    ram: row.ram,
    priceEtb: row.price_etb,
    negotiable: row.negotiable,
    tradeInAccepted: row.trade_in_accepted,
    status: row.status,
    conditionSummary: row.condition_summary,
    conditionChecks: row.condition_checks || {},
    batteryHealth: row.battery_health || '',
    color: row.color || '',
    neighborhood: row.neighborhood || 'Adama',
    description: row.description || '',
    contactPhone: row.contact_phone || DEFAULT_SETTINGS.adminPhone,
    contactTelegram:
      !row.contact_telegram || row.contact_telegram === '@super_adama_admin'
        ? DEFAULT_SETTINGS.adminHandle
        : row.contact_telegram,
    images: Array.isArray(row.images) ? row.images : [],
    sellerName: row.seller_name || 'Direct Stock',
    sellerPhone: row.seller_phone || DEFAULT_SETTINGS.adminPhone,
    commissionEtb: row.commission_etb || 0,
    telegramMessageId: row.telegram_message_id ?? null,
    views: row.views || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapListingToRow(item) {
  return {
    id: item.id,
    brand: item.brand,
    model: item.model,
    storage: item.storage,
    ram: item.ram,
    price_etb: item.priceEtb,
    negotiable: Boolean(item.negotiable),
    trade_in_accepted: Boolean(item.tradeInAccepted),
    status: item.status,
    condition_summary: item.conditionSummary,
    condition_checks: item.conditionChecks || {},
    battery_health: item.batteryHealth || '',
    color: item.color || '',
    neighborhood: item.neighborhood || 'Adama',
    description: item.description || '',
    contact_phone: item.contactPhone || DEFAULT_SETTINGS.adminPhone,
    contact_telegram: item.contactTelegram || DEFAULT_SETTINGS.adminHandle,
    images: item.images || [],
    seller_name: item.sellerName || 'Direct Stock',
    seller_phone: item.sellerPhone || DEFAULT_SETTINGS.adminPhone,
    commission_etb: item.commissionEtb || 0,
    telegram_message_id: item.telegramMessageId ?? null,
    views: item.views || 0,
    created_at: item.createdAt,
    updated_at: item.updatedAt
  };
}

function mapSubmissionFromRow(row) {
  return {
    id: row.id,
    brand: row.brand,
    model: row.model,
    storage: row.storage,
    ram: row.ram,
    askingPriceEtb: row.asking_price_etb,
    negotiable: row.negotiable,
    tradeInAccepted: row.trade_in_accepted,
    conditionSummary: row.condition_summary,
    conditionChecks: row.condition_checks || {},
    batteryHealth: row.battery_health || '',
    color: row.color || '',
    neighborhood: row.neighborhood || 'Adama',
    description: row.description || '',
    sellerName: row.seller_name,
    sellerPhone: row.seller_phone,
    sellerTelegram: row.seller_telegram || '',
    images: Array.isArray(row.images) ? row.images : [],
    status: row.status,
    adminNote: row.admin_note || '',
    publishedListingId: row.published_listing_id || null,
    createdAt: row.created_at
  };
}

function mapSubmissionToRow(sub) {
  return {
    id: sub.id,
    brand: sub.brand,
    model: sub.model,
    storage: sub.storage,
    ram: sub.ram,
    asking_price_etb: sub.askingPriceEtb,
    negotiable: Boolean(sub.negotiable),
    trade_in_accepted: Boolean(sub.tradeInAccepted),
    condition_summary: sub.conditionSummary,
    condition_checks: sub.conditionChecks || {},
    battery_health: sub.batteryHealth || '',
    color: sub.color || '',
    neighborhood: sub.neighborhood || 'Adama',
    description: sub.description || '',
    seller_name: sub.sellerName,
    seller_phone: sub.sellerPhone,
    seller_telegram: sub.sellerTelegram || '',
    images: sub.images || [],
    status: sub.status,
    admin_note: sub.adminNote || '',
    published_listing_id: sub.publishedListingId || null,
    created_at: sub.createdAt
  };
}

let seededChecked = false;
async function ensureSeededSupabase() {
  if (seededChecked || !isSupabaseConfigured()) return;
  const supabase = getSupabase();

  try {
    await supabase.storage.createBucket(BUCKET_NAME, { public: true });
  } catch {
    // Bucket already exists
  }

  const { count, error } = await supabase
    .from('listings')
    .select('*', { count: 'exact', head: true });

  if (error) {
    throw new Error(error.message);
  }

  if (count === 0) {
    const localDb = readDb();
    if (localDb.listings?.length) {
      const { error: listErr } = await supabase
        .from('listings')
        .upsert(localDb.listings.map(mapListingToRow), { onConflict: 'id', ignoreDuplicates: true });
      if (listErr) throw new Error(listErr.message);
    }
    if (localDb.submissions?.length) {
      const { error: subErr } = await supabase
        .from('submissions')
        .upsert(localDb.submissions.map(mapSubmissionToRow), { onConflict: 'id', ignoreDuplicates: true });
      if (subErr) throw new Error(subErr.message);
    }
  }

  seededChecked = true;
}

async function saveUploadedFiles(files = []) {
  if (!files.length) return [];

  if (isSupabaseConfigured()) {
    const supabase = getSupabase();
    try {
      await supabase.storage.createBucket(BUCKET_NAME, { public: true });
    } catch {
      // ignore if already exists
    }

    const urls = [];
    for (const file of files) {
      const ext = path.extname(file.originalname || '').toLowerCase();
      const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.jpg';
      const objectPath = `phone-${Date.now()}-${Math.round(Math.random() * 1e6)}${safeExt}`;
      const { error } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(objectPath, file.buffer, {
          contentType: file.mimetype || 'image/jpeg',
          upsert: false
        });
      if (error) throw new Error(`Photo upload failed: ${error.message}`);
      const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(objectPath);
      urls.push(data.publicUrl);
    }
    return urls;
  }

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  const urls = [];
  for (const file of files) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.jpg';
    const filename = `phone-${Date.now()}-${Math.round(Math.random() * 1e6)}${safeExt}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, filename), file.buffer);
    urls.push(`/uploads/${filename}`);
  }
  return urls;
}

async function getSettings() {
  if (!isSupabaseConfigured()) {
    return readDb().settings || DEFAULT_SETTINGS;
  }
  return DEFAULT_SETTINGS;
}

async function getListings() {
  if (!isSupabaseConfigured()) {
    return readDb().listings || [];
  }
  await ensureSeededSupabase();
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('listings')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data || []).map(mapListingFromRow);
}

async function getListingById(id, incrementViews = false) {
  if (!isSupabaseConfigured()) {
    const db = readDb();
    const item = db.listings.find((l) => l.id === id);
    if (!item) return null;
    if (incrementViews) {
      item.views = (item.views || 0) + 1;
      writeDb(db);
    }
    return item;
  }
  await ensureSeededSupabase();
  const supabase = getSupabase();
  const { data, error } = await supabase.from('listings').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  if (incrementViews) {
    await supabase
      .from('listings')
      .update({ views: (data.views || 0) + 1 })
      .eq('id', id);
    data.views = (data.views || 0) + 1;
  }
  return mapListingFromRow(data);
}

async function createListing(listing) {
  if (!isSupabaseConfigured()) {
    const db = readDb();
    db.listings.unshift(listing);
    writeDb(db);
    return listing;
  }
  await ensureSeededSupabase();
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('listings')
    .insert(mapListingToRow(listing))
    .select()
    .single();
  if (error) throw new Error(error.message);
  return mapListingFromRow(data);
}

async function updateListing(id, updates) {
  if (!isSupabaseConfigured()) {
    const db = readDb();
    const listing = db.listings.find((l) => l.id === id);
    if (!listing) return null;
    Object.assign(listing, updates);
    writeDb(db);
    return listing;
  }
  const existing = await getListingById(id, false);
  if (!existing) return null;
  const merged = { ...existing, ...updates };
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('listings')
    .update(mapListingToRow(merged))
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return mapListingFromRow(data);
}

async function deleteListing(id) {
  if (!isSupabaseConfigured()) {
    const db = readDb();
    const idx = db.listings.findIndex((l) => l.id === id);
    if (idx === -1) return false;
    db.listings.splice(idx, 1);
    writeDb(db);
    return true;
  }
  const supabase = getSupabase();
  const { error } = await supabase.from('listings').delete().eq('id', id);
  if (error) throw new Error(error.message);
  return true;
}

async function getSubmissions() {
  if (!isSupabaseConfigured()) {
    return readDb().submissions || [];
  }
  await ensureSeededSupabase();
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('submissions')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data || []).map(mapSubmissionFromRow);
}

async function getSubmissionById(id) {
  if (!isSupabaseConfigured()) {
    return (readDb().submissions || []).find((s) => s.id === id) || null;
  }
  await ensureSeededSupabase();
  const supabase = getSupabase();
  const { data, error } = await supabase.from('submissions').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapSubmissionFromRow(data) : null;
}

async function createSubmission(sub) {
  if (!isSupabaseConfigured()) {
    const db = readDb();
    db.submissions.unshift(sub);
    writeDb(db);
    return sub;
  }
  await ensureSeededSupabase();
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('submissions')
    .insert(mapSubmissionToRow(sub))
    .select()
    .single();
  if (error) throw new Error(error.message);
  return mapSubmissionFromRow(data);
}

async function updateSubmission(id, updates) {
  if (!isSupabaseConfigured()) {
    const db = readDb();
    const sub = db.submissions.find((s) => s.id === id);
    if (!sub) return null;
    Object.assign(sub, updates);
    writeDb(db);
    return sub;
  }
  const existing = await getSubmissionById(id);
  if (!existing) return null;
  const merged = { ...existing, ...updates };
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('submissions')
    .update(mapSubmissionToRow(merged))
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return mapSubmissionFromRow(data);
}

module.exports = {
  isSupabaseConfigured,
  makeId,
  saveUploadedFiles,
  getSettings,
  getListings,
  getListingById,
  createListing,
  updateListing,
  deleteListing,
  getSubmissions,
  getSubmissionById,
  createSubmission,
  updateSubmission
};
