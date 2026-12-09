export const TRANSLATIONS = {
  en: {
    brandName: 'Super Phone Market',
    channelTag: '@SuperPhoneMarket · Adama',
    navMarket: 'Phones',
    notifications: 'Notifications',
    noNotifications: 'No new notifications.',
    navSell: 'Sell Phone',
    navAdmin: 'Admin',
    heroTitle: 'Buy & Sell Phones in Adama',
    sellCta: 'Sell Your Phone',
    channelCta: 'Telegram Channel',
    installApp: 'Install App',
    searchPlaceholder: 'Search model (e.g. Samsung A16, iPhone 13)...',
    allBrands: 'All Brands',
    sortNewest: 'Newest',
    sortPriceAsc: 'Price: Low → High',
    sortPriceDesc: 'Price: High → Low',
    availableOnly: 'Available Only',
    available: 'Available',
    reserved: 'Reserved',
    sold: 'Sold',
    birr: 'ብር',
    postedOn: 'Posted',
    viewDetails: 'View & Buy',
    callAdmin: 'Call Admin',
    telegramDm: 'Message on Telegram',
    copyLink: 'Copy Share Link',
    linkCopied: 'Link Copied!',
    tapToZoom: 'Tap to Zoom',
    zoomOut: 'Zoom Out',
    soldBanner: 'This phone has been sold.',
    noResults: 'No phones found.',
    resetFilters: 'Show All',
    sellTitle: 'Sell Your Phone',
    sellSubtitle: 'Send your phone details and photos. Admin will review and post it.',
    sellSuccessTitle: 'Sent to Admin!',
    sellSuccessBody: 'Your phone will appear on the site once the admin approves it.',
    submitAnother: 'Send Another',
    adminTitle: 'Admin Panel'
  },
  am: {
    brandName: 'Super Phone Market',
    channelTag: '@SuperPhoneMarket · አዳማ',
    navMarket: 'ስልኮች',
    notifications: 'ማሳወቂያዎች',
    noNotifications: 'ምንም አዲስ መረጃ የለም።',
    navSell: 'ስልክ ይሽጡ',
    navAdmin: 'አድሚን',
    heroTitle: 'በአዳማ ስልኮችን ይግዙና ይሽጡ',
    sellCta: 'ስልክ ለመሸጥ ይላኩ',
    channelCta: 'ቴሌግራም ቻናል',
    installApp: 'አፕ ጫን',
    searchPlaceholder: 'ስልክ ይፈልጉ (ምሳሌ: Samsung A16, iPhone)...',
    allBrands: 'ሁሉም ብራንድ',
    sortNewest: 'አዲስ የገቡ',
    sortPriceAsc: 'ዋጋ: ከዝቅተኛ → ከፍተኛ',
    sortPriceDesc: 'ዋጋ: ከከፍተኛ → ዝቅተኛ',
    availableOnly: 'ያሉትን ብቻ',
    available: 'ይገኛል',
    reserved: 'ተይዟል',
    sold: 'ተሽጧል',
    birr: 'ብር',
    postedOn: 'የተለጠፈበት ቀን',
    viewDetails: 'ይመልከቱ / ይግዙ',
    callAdmin: 'ይደውሉ',
    telegramDm: 'በቴሌግራም ያናግሩ',
    copyLink: 'ሊንክ ቅዳ',
    linkCopied: 'ሊንኩ ተቀድቷል!',
    tapToZoom: 'ለማቅረብ ይንኩ',
    zoomOut: 'መልስ',
    soldBanner: 'ይህ ስልክ ተሽጧል።',
    noResults: 'ምንም ስልክ አልተገኘም።',
    resetFilters: 'ሁሉንም አሳይ',
    sellTitle: 'ስልክዎን ይሽጡ',
    sellSubtitle: 'የስልኩን መረጃ እና ፎቶ ይላኩ፤ አድሚኑ አይቶ ፖስት ያደርገዋል።',
    sellSuccessTitle: 'ለአድሚን ተልኳል!',
    sellSuccessBody: 'አድሚኑ ሲያጸድቀው ወዲያውኑ በገጹ ላይ ይታያል።',
    submitAnother: 'ሌላ ይላኩ',
    adminTitle: 'የአድሚን ገጽ'
  }
};

export function formatBirr(num) {
  return Number(num || 0).toLocaleString('en-US');
}

export function formatPostDate(isoString, withTime = false) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-US', withTime
    ? { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }
    : { month: 'short', day: 'numeric', year: 'numeric' }
  );
}
