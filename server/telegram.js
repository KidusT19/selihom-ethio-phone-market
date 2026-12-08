/**
 * Formats a phone listing into the familiar @SuperPhoneMarket Telegram channel post,
 * and optionally syncs it to Telegram when TELEGRAM_BOT_TOKEN is configured.
 */

function formatEtb(amount) {
  return Number(amount || 0).toLocaleString('en-US');
}

function formatTelegramPost(listing, baseUrl = 'http://localhost:5173') {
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

  const lines = [
    `${statusBanner}📦 ${listing.model}`,
    '',
    `⚡ ${listing.storage} / ${listing.ram}`,
    `⚡ ${listing.conditionSummary || 'Original Condition'}`,
    listing.batteryHealth ? `🔋 Battery: ${listing.batteryHealth}` : null,
    listing.neighborhood ? `📍 ${listing.neighborhood}` : null,
    listing.createdAt ? `📅 Posted: ${new Date(listing.createdAt).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })}` : null,
    '',
    `💰 ${formatEtb(listing.priceEtb)} ብር`,
    tags.length ? `🏷️ ${tags.join(' · ')}` : null,
    '',
    `📲 ${listing.contactPhone || '0981898606'}`,
    `💬 ${listing.contactTelegram || '@super_adama_admin'}`,
    `🌐 ${baseUrl}/?phone=${encodeURIComponent(listing.id)}`,
    '',
    '@SuperPhoneMarket'
  ].filter((line) => line !== null);

  return lines.join('\n');
}

async function sendTelegramMessage(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHANNEL_ID || '@SuperPhoneMarket';
  if (!token) {
    return { synced: false, reason: 'TELEGRAM_BOT_TOKEN not configured (preview only).' };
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
