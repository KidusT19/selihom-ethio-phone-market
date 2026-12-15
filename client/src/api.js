const TOKEN_KEY = 'spm_admin_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setStoredToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function handleJson(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchListings(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      qs.set(k, String(v));
    }
  });
  const res = await fetch(`/api/listings?${qs.toString()}`);
  return handleJson(res);
}

export async function fetchListingDetail(id, trackView = false) {
  const res = await fetch(`/api/listings/${encodeURIComponent(id)}?trackView=${trackView ? '1' : '0'}`);
  return handleJson(res);
}

export async function submitSellerPhone(formData) {
  const res = await fetch('/api/submissions', {
    method: 'POST',
    body: formData
  });
  return handleJson(res);
}

export async function trackSubmission(code) {
  const res = await fetch(`/api/submissions/track/${encodeURIComponent(code.trim())}`);
  return handleJson(res);
}

export async function submitHoldRequest(payload) {
  const res = await fetch('/api/holds', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return handleJson(res);
}

export async function submitBuyerRequest(payload) {
  const res = await fetch('/api/requests', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return handleJson(res);
}

export async function adminLogin(pin) {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin })
  });
  return handleJson(res);
}

export async function adminLogout(token) {
  await fetch('/api/admin/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  }).catch(() => {});
  setStoredToken('');
}

export async function fetchAdminDashboard(token) {
  const res = await fetch('/api/admin/dashboard', {
    headers: { Authorization: `Bearer ${token}` }
  });
  return handleJson(res);
}

export async function adminCreateListing(token, formData) {
  const res = await fetch('/api/admin/listings', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData
  });
  return handleJson(res);
}

export async function adminUpdateListing(token, id, patchOrFormData) {
  const isFormData = patchOrFormData instanceof FormData;
  const res = await fetch(`/api/admin/listings/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: isFormData
      ? { Authorization: `Bearer ${token}` }
      : { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: isFormData ? patchOrFormData : JSON.stringify(patchOrFormData)
  });
  return handleJson(res);
}

export async function adminSyncTelegram(token, id) {
  const res = await fetch(`/api/admin/listings/${encodeURIComponent(id)}/telegram-sync`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  });
  return handleJson(res);
}

export async function adminDeleteListing(token, id) {
  const res = await fetch(`/api/admin/listings/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }
  });
  return handleJson(res);
}

export async function adminApproveSubmission(token, id, overrides = {}) {
  const res = await fetch(`/api/admin/submissions/${encodeURIComponent(id)}/approve`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(overrides)
  });
  return handleJson(res);
}

export async function adminRejectSubmission(token, id, reason = '') {
  const res = await fetch(`/api/admin/submissions/${encodeURIComponent(id)}/reject`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ reason })
  });
  return handleJson(res);
}

export async function adminUpdateHold(token, id, status) {
  const res = await fetch(`/api/admin/holds/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ status })
  });
  return handleJson(res);
}

export async function adminUpdateRequestStatus(token, id, status) {
  const res = await fetch(`/api/admin/requests/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ status })
  });
  return handleJson(res);
}
