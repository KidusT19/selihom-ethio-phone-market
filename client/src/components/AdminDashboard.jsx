import { useEffect, useState } from 'react';
import { Check, LogOut, Pencil, PlusCircle, ShieldCheck, Trash2, X, XCircle } from 'lucide-react';
import ModalDialog from './ModalDialog';
import {
  adminApproveSubmission,
  adminCreateListing,
  adminDeleteListing,
  adminLogin,
  adminLogout,
  adminRejectSubmission,
  adminUpdateListing,
  fetchAdminDashboard,
  getStoredToken,
  setStoredToken
} from '../api';
import { formatBirr, formatPostDate } from '../i18n';
import { applyMarketWatermark } from '../utils/watermark';

const EMPTY_NEW = {
  brand: 'Samsung',
  model: '',
  storage: '128 GB',
  ram: '4 GB',
  priceEtb: '',
  conditionSummary: 'Original Display',
  description: '',
  neighborhood: 'Adama'
};

export default function AdminDashboard({ t, onListingsChanged }) {
  const [token, setToken] = useState(getStoredToken);
  const [pin, setPin] = useState('');
  const [authError, setAuthError] = useState('');
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('submissions');
  const [toast, setToast] = useState('');
  const [priceEdits, setPriceEdits] = useState({});
  const [newForm, setNewForm] = useState(EMPTY_NEW);
  const [newFiles, setNewFiles] = useState([]);
  const [newPreviews, setNewPreviews] = useState([]);
  const [editingItem, setEditingItem] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_NEW);
  const [savingEdit, setSavingEdit] = useState(false);

  async function loadDashboard(activeToken = token) {
    if (!activeToken) return;
    try {
      const res = await fetchAdminDashboard(activeToken);
      setData(res);
      setAuthError('');
    } catch (err) {
      if (err.message.includes('authentication')) {
        setStoredToken('');
        setToken('');
      }
      setAuthError(err.message);
    }
  }

  useEffect(() => {
    if (token) loadDashboard(token);
  }, [token]);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  }

  async function handleLogin(e) {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await adminLogin(pin);
      setStoredToken(res.token);
      setToken(res.token);
      setPin('');
    } catch (err) {
      setAuthError(err.message);
    }
  }

  async function handleLogout() {
    await adminLogout(token);
    setToken('');
    setData(null);
  }

  async function handleStatus(listing, nextStatus) {
    try {
      await adminUpdateListing(token, listing.id, { status: nextStatus });
      showToast(`${listing.model} -> ${nextStatus.toUpperCase()}`);
      await loadDashboard();
      onListingsChanged?.();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleDelete(listing) {
    if (!window.confirm(`Delete ${listing.model}?`)) return;
    try {
      await adminDeleteListing(token, listing.id);
      await loadDashboard();
      onListingsChanged?.();
    } catch (err) {
      showToast(err.message);
    }
  }

  function startEdit(listing) {
    setEditingItem(listing);
    setEditForm({
      brand: listing.brand || 'Samsung',
      model: listing.model || '',
      storage: listing.storage || '128 GB',
      ram: listing.ram || '4 GB',
      priceEtb: String(listing.priceEtb || ''),
      conditionSummary: listing.conditionSummary || '',
      description: listing.description || ''
    });
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    if (!editingItem) return;
    setSavingEdit(true);
    try {
      await adminUpdateListing(token, editingItem.id, {
        brand: editForm.brand,
        model: editForm.model,
        storage: editForm.storage,
        ram: editForm.ram,
        priceEtb: editForm.priceEtb,
        conditionSummary: editForm.conditionSummary,
        description: editForm.description
      });
      showToast(`Updated ${editForm.model}!`);
      setEditingItem(null);
      await loadDashboard();
      onListingsChanged?.();
    } catch (err) {
      showToast(err.message);
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleApprove(sub) {
    try {
      await adminApproveSubmission(token, sub.id, {
        priceEtb: priceEdits[sub.id] || sub.askingPriceEtb,
        adminInspected: true
      });
      showToast(`Published ${sub.model}!`);
      await loadDashboard();
      onListingsChanged?.();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleReject(sub) {
    try {
      await adminRejectSubmission(token, sub.id);
      await loadDashboard();
    } catch (err) {
      showToast(err.message);
    }
  }

  function handleAdminFiles(e) {
    const picked = Array.from(e.target.files || []);
    if (!picked.length) return;
    const next = [...newFiles, ...picked].slice(0, 5);
    newPreviews.forEach((u) => URL.revokeObjectURL(u));
    setNewFiles(next);
    setNewPreviews(next.map((f) => URL.createObjectURL(f)));
    e.target.value = '';
  }

  function removeAdminFile(idx) {
    URL.revokeObjectURL(newPreviews[idx]);
    setNewFiles(newFiles.filter((_, i) => i !== idx));
    setNewPreviews(newPreviews.filter((_, i) => i !== idx));
  }

  async function handleCreate(e) {
    e.preventDefault();
    if (newFiles.length < 2) {
      showToast('Please attach at least 2 photos for the post.');
      return;
    }
    try {
      const fd = new FormData();
      Object.entries(newForm).forEach(([k, v]) => fd.append(k, String(v)));
      const watermarked = await Promise.all(
        newFiles.map((f) => applyMarketWatermark(f, 'Super Phone Market'))
      );
      watermarked.forEach((f) => fd.append('photos', f));
      const res = await adminCreateListing(token, fd);
      setNewForm(EMPTY_NEW);
      newPreviews.forEach((u) => URL.revokeObjectURL(u));
      setNewFiles([]);
      setNewPreviews([]);
      setTab('listings');
      showToast(`Posted ${res.listing.model}!`);
      await loadDashboard();
      onListingsChanged?.();
    } catch (err) {
      showToast(err.message);
    }
  }

  if (!token) {
    return (
      <section className="page-card" style={{ maxInlineSize: 420 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <ShieldCheck size={24} color="var(--primary)" />
          <h1 style={{ margin: 0, fontSize: '1.3rem' }}>{t.adminTitle}</h1>
        </div>

        {authError && <div className="alert-banner alert-error">{authError}</div>}

        <form className="form-grid" onSubmit={handleLogin}>
          <div className="field">
            <label htmlFor="admin-pin">Admin PIN (Demo: 2026)</label>
            <input
              id="admin-pin"
              type="password"
              inputmode="numeric"
              required
              placeholder="Enter PIN"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Login
          </button>
        </form>
      </section>
    );
  }

  const pendingSubs = (data?.submissions || []).filter((s) => s.status === 'pending');

  return (
    <section>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <h1 style={{ margin: 0, fontSize: '1.4rem' }}>{t.adminTitle}</h1>
        <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
          <LogOut size={15} /> Logout
        </button>
      </div>

      {toast && (
        <div className="alert-banner alert-info" role="status">
          {toast}
        </div>
      )}

      <div className="tab-bar">
        <button
          type="button"
          className={`btn btn-sm ${tab === 'submissions' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setTab('submissions')}
        >
          Seller Inbox ({pendingSubs.length})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${tab === 'listings' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setTab('listings')}
        >
          Phones ({data?.listings?.length || 0})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${tab === 'new' ? 'btn-emerald' : 'btn-outline'}`}
          onClick={() => setTab('new')}
        >
          <PlusCircle size={15} /> Post Phone
        </button>
      </div>

      {tab === 'submissions' && (
        <div className="admin-list">
          {data?.submissions?.length === 0 && <p>No seller submissions.</p>}
          {data?.submissions?.map((sub) => (
            <div key={sub.id} className="admin-item">
              <div className="admin-item-info">
                <img className="admin-thumb" src={sub.images?.[0] || '/samples/samsung-a54.svg'} alt={sub.model} />
                <div>
                  <strong>{sub.model}</strong> ({sub.status}) · {sub.images?.length || 0} photos
                  <div style={{ fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
                    {sub.storage} / {sub.ram} · {formatBirr(sub.askingPriceEtb)} ብር
                  </div>
                  {sub.description && (
                    <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>{sub.description}</div>
                  )}
                  <div style={{ fontSize: '0.82rem', color: 'var(--ink-soft)' }}>
                    {sub.sellerName} · {sub.sellerPhone} {sub.sellerTelegram} · {formatPostDate(sub.createdAt, true)}
                  </div>
                </div>
              </div>

              {sub.status === 'pending' && (
                <div className="admin-actions">
                  <input
                    type="text"
                    inputmode="numeric"
                    aria-label="Final price"
                    style={{ inlineSize: 110, minBlockSize: 38, padding: '0.3rem 0.5rem' }}
                    value={priceEdits[sub.id] ?? String(sub.askingPriceEtb)}
                    onChange={(e) => setPriceEdits({ ...priceEdits, [sub.id]: e.target.value })}
                  />
                  <button type="button" className="btn btn-emerald btn-sm" onClick={() => handleApprove(sub)}>
                    <Check size={15} /> Post
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => handleReject(sub)}>
                    <XCircle size={15} /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'listings' && (
        <div className="admin-list">
          {data?.listings?.map((item) => (
            <div key={item.id} className="admin-item">
              <div className="admin-item-info">
                <img className="admin-thumb" src={item.images?.[0] || '/samples/samsung-a16.svg'} alt={item.model} />
                <div>
                  <strong>{item.model}</strong> · {item.images?.length || 0} photos
                  <div style={{ fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
                    {formatBirr(item.priceEtb)} ብር · {item.storage} / {item.ram}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--ink-soft)' }}>
                    {t.postedOn}: {formatPostDate(item.createdAt, true)}
                  </div>
                </div>
              </div>

              <div className="admin-actions">
                <button
                  type="button"
                  className={`btn btn-sm ${item.status === 'available' ? 'btn-emerald' : 'btn-outline'}`}
                  onClick={() => handleStatus(item, 'available')}
                >
                  Available
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${item.status === 'sold' ? 'btn-danger' : 'btn-outline'}`}
                  onClick={() => handleStatus(item, 'sold')}
                >
                  Sold
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => startEdit(item)}
                  aria-label={`Edit ${item.model}`}
                >
                  <Pencil size={14} /> Edit
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => handleDelete(item)}
                  aria-label={`Delete ${item.model}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'new' && (
        <form className="page-card form-grid" onSubmit={handleCreate}>
          <div className="form-grid form-grid-2">
            <div className="field">
              <label htmlFor="adm-brand">Brand</label>
              <select
                id="adm-brand"
                value={newForm.brand}
                onChange={(e) => setNewForm({ ...newForm, brand: e.target.value })}
              >
                <option value="Samsung">Samsung</option>
                <option value="iPhone">iPhone</option>
                <option value="Xiaomi">Xiaomi</option>
                <option value="Tecno">Tecno</option>
                <option value="Infinix">Infinix</option>
                <option value="Google">Google</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="adm-model">Model *</label>
              <input
                id="adm-model"
                required
                placeholder="Samsung A16 5G"
                value={newForm.model}
                onChange={(e) => setNewForm({ ...newForm, model: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="adm-storage">Storage</label>
              <input
                id="adm-storage"
                value={newForm.storage}
                onChange={(e) => setNewForm({ ...newForm, storage: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="adm-ram">RAM</label>
              <input
                id="adm-ram"
                value={newForm.ram}
                onChange={(e) => setNewForm({ ...newForm, ram: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="adm-price">Price (Birr) *</label>
              <input
                id="adm-price"
                required
                inputmode="numeric"
                pattern="[\d,]{3,9}"
                placeholder="27500"
                value={newForm.priceEtb}
                onChange={(e) => setNewForm({ ...newForm, priceEtb: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="adm-cond">Condition</label>
              <input
                id="adm-cond"
                value={newForm.conditionSummary}
                onChange={(e) => setNewForm({ ...newForm, conditionSummary: e.target.value })}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="adm-desc">Description *</label>
            <textarea
              id="adm-desc"
              required
              placeholder="Write phone description..."
              value={newForm.description}
              onChange={(e) => setNewForm({ ...newForm, description: e.target.value })}
            />
          </div>

          <div className="field">
            <label htmlFor="adm-photos">Photos * (At least 2 photos required, max 5)</label>
            <input
              id="adm-photos"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleAdminFiles}
            />
            <span style={{ fontSize: '0.82rem', color: newFiles.length >= 2 ? 'var(--available-ink)' : 'var(--ink-soft)', fontWeight: 600 }}>
              {newFiles.length} / 2 minimum photos attached
            </span>
            {newPreviews.length > 0 && (
              <div className="gallery-thumbs">
                {newPreviews.map((src, i) => (
                  <div key={src} className="thumb-wrap">
                    <img src={src} alt={`Admin preview ${i + 1}`} />
                    <button
                      type="button"
                      className="thumb-remove"
                      aria-label={`Remove photo ${i + 1}`}
                      onClick={() => removeAdminFile(i)}
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button type="submit" className="btn btn-emerald">
            Publish Phone
          </button>
        </form>
      )}

      <ModalDialog
        open={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        title={editingItem ? `Edit ${editingItem.model}` : 'Edit Phone'}
      >
        <form className="form-grid" onSubmit={handleSaveEdit}>
          <div className="form-grid form-grid-2">
            <div className="field">
              <label htmlFor="edit-brand">Brand</label>
              <select
                id="edit-brand"
                value={editForm.brand}
                onChange={(e) => setEditForm({ ...editForm, brand: e.target.value })}
              >
                <option value="Samsung">Samsung</option>
                <option value="iPhone">iPhone</option>
                <option value="Xiaomi">Xiaomi</option>
                <option value="Tecno">Tecno</option>
                <option value="Infinix">Infinix</option>
                <option value="Google">Google</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="edit-model">Model *</label>
              <input
                id="edit-model"
                required
                value={editForm.model}
                onChange={(e) => setEditForm({ ...editForm, model: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="edit-storage">Storage</label>
              <input
                id="edit-storage"
                value={editForm.storage}
                onChange={(e) => setEditForm({ ...editForm, storage: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="edit-ram">RAM</label>
              <input
                id="edit-ram"
                value={editForm.ram}
                onChange={(e) => setEditForm({ ...editForm, ram: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="edit-price">Price (Birr) *</label>
              <input
                id="edit-price"
                required
                inputmode="numeric"
                pattern="[\d,]{3,9}"
                value={editForm.priceEtb}
                onChange={(e) => setEditForm({ ...editForm, priceEtb: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="edit-cond">Condition</label>
              <input
                id="edit-cond"
                value={editForm.conditionSummary}
                onChange={(e) => setEditForm({ ...editForm, conditionSummary: e.target.value })}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="edit-desc">Description *</label>
            <textarea
              id="edit-desc"
              required
              value={editForm.description}
              onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={savingEdit}>
            {savingEdit ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </ModalDialog>
    </section>
  );
}
