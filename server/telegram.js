/**
 * Formats a phone listing into the @SuperPhoneMarket Telegram channel post,
 * and optionally syncs it to Telegram when TELEGRAM_BOT_TOKEN is configured.
 */

function formatEtb(amount) {
  return Number(amount || 0).toLocaleString('en-US');
}

function formatTelegramPost(listing, baseUrl = 'https://selihom-ethio-phone-market-lwts-seven.vercel.app') {
  const statusBanner =
    listing.status === 'sold'
      ? '🔴 SOLD / ተሽጧል\n\n'
      : listing.status === 'reserved'
      ? '🟡 RESERVED / ተይዟል\n\n'
      : '';

  const tags = [];
  if (listing.negotiable) tags.push('Negotiable (ድርድር አለው)');
  if (listing.tradeInAccepted) tags.push('Trade-in OK (ለውጥ ይቻላል)');
  if (listing.conditionChecks?.adminInspected) tags.push('Verified in Adama ✅');

  const priceLine =
    listing.previousPriceEtb && listing.previousPriceEtb > listing.priceEtb
      ? `💰 ${formatEtb(listing.priceEtb)} ብር (Was ${formatEtb(listing.previousPriceEtb)} ብር)`
      : `💰 ${formatEtb(listing.priceEtb)} ብር`;

  const lines = [
    `${statusBanner}📦 ${listing.model}`,
    '',
    `⚡ ${listing.storage} / ${listing.ram}`,
    `⚡ ${listing.conditionSummary || 'Original Condition'}`,
    listing.description ? `📝 ${listing.description}` : null,
    listing.neighborhood ? `📍 ${listing.neighborhood}` : null,
    listing.createdAt
      ? `📅 Posted: ${new Date(listing.createdAt).toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: 'numeric',
          minute: '2-digit'
        })}`
      : null,
    '',
    priceLine,
    tags.length ? `🏷️ ${tags.join(' · ')}` : null,
    '',
    `📲 ${listing.contactPhone || '0981898606'}`,
    `💬 ${listing.contactTelegram || '@yikuneni_19_21'}`,
    `🌐 ${baseUrl}/?phone=${encodeURIComponent(listing.id)}`,
    '',
    '@SuperPhoneMarket'
  ].filter((line) => line !== null);

  return lines.join('\n');
}

async function sendTelegramMessage(text, photoUrl = '') {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHANNEL_ID || '@SuperPhoneMarket';
  if (!token) {
    return { synced: false, reason: 'TELEGRAM_BOT_TOKEN not configured (preview only).' };
  }

  // Prefer sendPhoto when a public HTTPS photo URL is available
  if (photoUrl && photoUrl.startsWith('https://')) {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        photo: photoUrl,
        caption: text.slice(0, 1020)
      })
    });
    const data = await res.json();
    if (data.ok) {
      return { synced: true, messageId: data.result.message_id, isPhoto: true };
    }
  }

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      disable_web_page_preview: false
    })
  });
  const data = await res.json();
  if (!data.ok) {
    return { synced: false, reason: data.description || 'Telegram API error' };
  }
  return { synced: true, messageId: data.result.message_id };
}

async function editTelegramMessage(messageId, text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHANNEL_ID || '@SuperPhoneMarket';
  if (!token || !messageId) {
    return { synced: false, reason: 'Telegram bot or message_id unavailable.' };
  }

  // Try editMessageCaption first (if original post used sendPhoto), then fallback to editMessageText
  const capRes = await fetch(`https://api.telegram.org/bot${token}/editMessageCaption`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      message_id: messageId,
      caption: text.slice(0, 1020)
    })
  });
  const capData = await capRes.json();
  if (capData.ok) return { synced: true };

  const res = await fetch(`https://api.telegram.org/bot${token}/editMessageText`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      message_id: messageId,
      text
    })
  });
  const data = await res.json();
  if (!data.ok) {
    return { synced: false, reason: data.description || 'Telegram edit error' };
  }
  return { synced: true };
}

async function notifyAdminNewSubmission(submission) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
  if (!token || !adminChatId) return { notified: false };

  const text = [
    '📥 New Seller Submission!',
    `🆔 ${submission.id}`,
    `📱 ${submission.model} (${submission.storage} / ${submission.ram})`,
    `💰 Asking: ${formatEtb(submission.askingPriceEtb)} ብር`,
    `👤 ${submission.sellerName} · ${submission.sellerPhone} (${submission.sellerTelegram || 'no TG'})`,
    `📍 ${submission.neighborhood}`
  ].join('\n');

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: adminChatId, text })
    });
    const data = await res.json();
    return { notified: Boolean(data.ok) };
  } catch {
    return { notified: false };
  }
}

module.exports = {
  formatTelegramPost,
  sendTelegramMessage,
  editTelegramMessage,
  notifyAdminNewSubmission
};
