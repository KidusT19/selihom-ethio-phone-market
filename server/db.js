const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function createSeedData() {
  const now = Date.now();
  return {
    settings: {
      channelHandle: '@SuperPhoneMarket',
      adminHandle: '@yikuneni_19_21',
      adminPhone: '0981898606',
      city: 'Adama',
      commissionRatePercent: 3
    },
    listings: [
      {
        id: 'spm-a16-5g',
        brand: 'Samsung',
        model: 'Samsung Galaxy A16 5G',
        storage: '128 GB',
        ram: '4 GB',
        priceEtb: 27500,
        negotiable: true,
        tradeInAccepted: true,
        status: 'available',
        conditionSummary: 'Display የማገባ (Original Display)',
        conditionChecks: {
          originalDisplay: true,
          biometricsOk: true,
          noRepairs: true,
          boxAndCharger: false,
          adminInspected: true
        },
        batteryHealth: '96%',
        color: 'Blue Black',
        neighborhood: 'Adama (Bole / Kebele 04)',
        description: 'Clean Samsung Galaxy A16 5G with 128GB storage and 4GB RAM. Original display, strong battery, tested in Adama.',
        contactPhone: '0981898606',
        contactTelegram: '@yikuneni_19_21',
        images: ['/samples/samsung-a16.svg', '/samples/samsung-a16-back.svg'],
        sellerName: 'Dawit T.',
        sellerPhone: '0911223344',
        commissionEtb: 825,
        telegramMessageId: null,
        views: 395,
        createdAt: new Date(now - 1000 * 60 * 60 * 5).toISOString(),
        updatedAt: new Date(now - 1000 * 60 * 60 * 5).toISOString()
      },
      {
        id: 'spm-s10-5g',
        brand: 'Samsung',
        model: 'Samsung Galaxy S10 5G',
        storage: '256 GB',
        ram: '8 GB',
        priceEtb: 24000,
        negotiable: true,
        tradeInAccepted: false,
        status: 'available',
        conditionSummary: 'Original Prism Display · Clean IMEI',
        conditionChecks: {
          originalDisplay: true,
          biometricsOk: true,
          noRepairs: true,
          boxAndCharger: false,
          adminInspected: true
        },
        batteryHealth: '89%',
        color: 'Crown Silver (Prism)',
        neighborhood: 'Adama (Posta Bet)',
        description: 'Galaxy S10 5G (SM-G977B) in Crown Silver. Crisp 6.7" Dynamic AMOLED display, 8GB RAM, 256GB storage, clean About Phone verification.',
        contactPhone: '0981898606',
        contactTelegram: '@yikuneni_19_21',
        images: ['/samples/galaxy-s10-5g.svg', '/samples/galaxy-s10-back.svg'],
        sellerName: 'Abel M.',
        sellerPhone: '0922334455',
        commissionEtb: 720,
        telegramMessageId: null,
        views: 284,
        createdAt: new Date(now - 1000 * 60 * 60 * 14).toISOString(),
        updatedAt: new Date(now - 1000 * 60 * 60 * 14).toISOString()
      },
      {
        id: 'spm-iphone-13',
        brand: 'Apple',
        model: 'iPhone 13',
        storage: '128 GB',
        ram: '4 GB',
        priceEtb: 54000,
        negotiable: false,
        tradeInAccepted: true,
        status: 'available',
        conditionSummary: 'True Tone & Face ID Working · 88% Battery',
        conditionChecks: {
          originalDisplay: true,
          biometricsOk: true,
          noRepairs: true,
          boxAndCharger: true,
          adminInspected: true
        },
        batteryHealth: '88%',
        color: 'Midnight',
        neighborhood: 'Adama (Franko)',
        description: 'Factory unlocked iPhone 13 128GB Midnight. Original screen with True Tone, Face ID 100%, comes with box and original cable.',
        contactPhone: '0981898606',
        contactTelegram: '@yikuneni_19_21',
        images: ['/samples/iphone-13.svg', '/samples/iphone-13-back.svg'],
        sellerName: 'Hanna G.',
        sellerPhone: '0933445566',
        commissionEtb: 1620,
        telegramMessageId: null,
        views: 512,
        createdAt: new Date(now - 1000 * 60 * 60 * 24).toISOString(),
        updatedAt: new Date(now - 1000 * 60 * 60 * 24).toISOString()
      },
      {
        id: 'spm-redmi-note-13-pro',
        brand: 'Xiaomi',
        model: 'Xiaomi Redmi Note 13 Pro',
        storage: '256 GB',
        ram: '8 GB',
        priceEtb: 31500,
        negotiable: true,
        tradeInAccepted: false,
        status: 'reserved',
        conditionSummary: 'Like New · 67W Fast Charger Included',
        conditionChecks: {
          originalDisplay: true,
          biometricsOk: true,
          noRepairs: true,
          boxAndCharger: true,
          adminInspected: true
        },
        batteryHealth: '98%',
        color: 'Aurora Purple',
        neighborhood: 'Adama (Mebrat Hayl)',
        description: 'Used 2 months only. 200MP camera, 120Hz AMOLED, box & 67W charger included. Currently reserved for inspection.',
        contactPhone: '0981898606',
        contactTelegram: '@yikuneni_19_21',
        images: ['/samples/redmi-note-13.svg', '/samples/redmi-note-13-back.svg'],
        sellerName: 'Yonas B.',
        sellerPhone: '0944556677',
        commissionEtb: 945,
        telegramMessageId: null,
        views: 190,
        createdAt: new Date(now - 1000 * 60 * 60 * 36).toISOString(),
        updatedAt: new Date(now - 1000 * 60 * 60 * 3).toISOString()
      },
      {
        id: 'spm-tecno-camon-30',
        brand: 'Tecno',
        model: 'Tecno Camon 30',
        storage: '256 GB',
        ram: '8 GB',
        priceEtb: 22800,
        negotiable: true,
        tradeInAccepted: true,
        status: 'available',
        conditionSummary: 'Original Display · Dual SIM',
        conditionChecks: {
          originalDisplay: true,
          biometricsOk: true,
          noRepairs: true,
          boxAndCharger: true,
          adminInspected: false
        },
        batteryHealth: '95%',
        color: 'Uyuni Salt White',
        neighborhood: 'Adama (01 Kebele)',
        description: 'Tecno Camon 30 256/8GB, clean body, sharp AMOLED screen, full box.',
        contactPhone: '0981898606',
        contactTelegram: '@yikuneni_19_21',
        images: ['/samples/tecno-camon-30.svg', '/samples/tecno-camon-30-back.svg'],
        sellerName: 'Biniyam K.',
        sellerPhone: '0955667788',
        commissionEtb: 684,
        telegramMessageId: null,
        views: 147,
        createdAt: new Date(now - 1000 * 60 * 60 * 48).toISOString(),
        updatedAt: new Date(now - 1000 * 60 * 60 * 48).toISOString()
      },
      {
        id: 'spm-pixel-7',
        brand: 'Google',
        model: 'Google Pixel 7',
        storage: '128 GB',
        ram: '8 GB',
        priceEtb: 35000,
        negotiable: false,
        tradeInAccepted: false,
        status: 'sold',
        conditionSummary: 'Factory Unlocked · Clean Camera',
        conditionChecks: {
          originalDisplay: true,
          biometricsOk: true,
          noRepairs: true,
          boxAndCharger: false,
          adminInspected: true
        },
        batteryHealth: '92%',
        color: 'Obsidian',
        neighborhood: 'Adama (ASTU Gate)',
        description: 'Google Pixel 7 128GB Obsidian. Sold via Super Phone Market in under 24 hours.',
        contactPhone: '0981898606',
        contactTelegram: '@yikuneni_19_21',
        images: ['/samples/pixel-7.svg', '/samples/pixel-7-back.svg'],
        sellerName: 'Robel S.',
        sellerPhone: '0966778899',
        commissionEtb: 1050,
        telegramMessageId: null,
        views: 430,
        createdAt: new Date(now - 1000 * 60 * 60 * 72).toISOString(),
        updatedAt: new Date(now - 1000 * 60 * 60 * 12).toISOString()
      }
    ],
    submissions: [
      {
        id: 'sub-demo-1',
        brand: 'Samsung',
        model: 'Samsung Galaxy A54 5G',
        storage: '128 GB',
        ram: '8 GB',
        askingPriceEtb: 33500,
        negotiable: true,
        tradeInAccepted: false,
        conditionSummary: 'Original Display · Minor frame scratch',
        conditionChecks: {
          originalDisplay: true,
          biometricsOk: true,
          noRepairs: true,
          boxAndCharger: true
        },
        batteryHealth: '93%',
        color: 'Awesome Lime',
        neighborhood: 'Adama (Dembela)',
        description: 'Clean Galaxy A54 5G bought 8 months ago. Box included, no screen replacement.',
        sellerName: 'Natnael A.',
        sellerPhone: '0912345678',
        sellerTelegram: '@natnael_adama',
        images: ['/samples/samsung-a54.svg', '/samples/samsung-a54-back.svg'],
        status: 'pending',
        createdAt: new Date(now - 1000 * 60 * 45).toISOString()
      }
    ],
    buyerRequests: [
      {
        id: 'req-demo-1',
        buyerName: 'Saron M.',
        contact: '0919876543',
        desiredModel: 'iPhone 13 Pro or 14',
        maxBudgetEtb: 65000,
        minStorage: '128 GB',
        notes: 'Must have original screen and battery >85%. In Adama.',
        status: 'open',
        createdAt: new Date(now - 1000 * 60 * 120).toISOString()
      }
    ]
  };
}

const SAMPLE_SECOND_PHOTO = {
  '/samples/iphone-13.svg': '/samples/iphone-13-back.svg',
  '/samples/redmi-note-13.svg': '/samples/redmi-note-13-back.svg',
  '/samples/tecno-camon-30.svg': '/samples/tecno-camon-30-back.svg',
  '/samples/pixel-7.svg': '/samples/pixel-7-back.svg',
  '/samples/samsung-a54.svg': '/samples/samsung-a54-back.svg',
  '/samples/samsung-a16.svg': '/samples/samsung-a16-back.svg',
  '/samples/galaxy-s10-5g.svg': '/samples/galaxy-s10-back.svg'
};

function ensureTwoPhotos(item) {
  if (!Array.isArray(item.images) || item.images.length === 0) {
    item.images = ['/samples/samsung-a16.svg', '/samples/samsung-a16-back.svg'];
    return true;
  }
  if (item.images.length === 1) {
    const first = item.images[0];
    item.images.push(SAMPLE_SECOND_PHOTO[first] || '/samples/samsung-a16-back.svg');
    return true;
  }
  return false;
}

function readDb() {
  if (!fs.existsSync(DB_PATH)) {
    try {
      const bundled = require('./data/db.json');
      return JSON.parse(JSON.stringify(bundled));
    } catch {
      const seed = createSeedData();
      if (!process.env.VERCEL) {
        ensureDir(DATA_DIR);
        writeDb(seed);
      }
      return seed;
    }
  }
  const raw = fs.readFileSync(DB_PATH, 'utf8');
  const data = JSON.parse(raw);
  let updated = false;
  for (const item of data.listings || []) {
    if (ensureTwoPhotos(item)) updated = true;
  }
  for (const sub of data.submissions || []) {
    if (ensureTwoPhotos(sub)) updated = true;
  }
  if (!Array.isArray(data.holdRequests)) {
    data.holdRequests = [];
    updated = true;
  }
  if (!Array.isArray(data.buyerRequests)) {
    data.buyerRequests = [];
    updated = true;
  }
  if (updated && !process.env.VERCEL) writeDb(data);
  return data;
}

function writeDb(data) {
  ensureDir(DATA_DIR);
  const tmpPath = `${DB_PATH}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

function makeId(prefix) {
  return `${prefix}-${crypto.randomBytes(4).toString('hex')}`;
}

module.exports = {
  readDb,
  writeDb,
  makeId
};
