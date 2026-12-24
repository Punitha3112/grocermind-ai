import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  ShieldCheck, Lock, Eye, EyeOff, Plus, Pencil, Trash2,
  Package, ReceiptText, Wallet, AlertTriangle, LogOut,
  Search, X, RefreshCw, KeyRound, MessageSquare, Check
} from 'lucide-react'

const CATEGORIES = [
  'Combo Meals',
  'Fresh Produce',
  'Dairy & Eggs',
  'Pantry & Grains',
  'Bakery & Breakfast',
  'Snacks & Drinks',
  'Household'
]

const EMOJI_PRESETS = ['🧺', '🍿', '💪', '🍅', '🧅', '🥦', '🍌', '🥛', '🧀', '🥚', '🍚', '🫘', '🍞', '☕', '🥨', '🫙', '🍎', '🧈', '🍫', '🛒']

const EMPTY_FORM = {
  id: null,
  name: '',
  category: 'Fresh Produce',
  price: '',
  originalPrice: '',
  unit: 'kg',
  stock: '50',
  emoji: '🍅',
  imageUrl: '',
  description: '',
  badge: '',
  isFeatured: false,
  isAvailable: true
}

function formatDateTime(value) {
  if (!value) return '—'
  try {
    return new Date(value).toLocaleString([], {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
    })
  } catch {
    return String(value)
  }
}

export default function AdminView({
  apiBase,
  products,
  onProductsChanged,
  onOrdersChanged,
  onBackToStore,
  showToast
}) {
  const [token, setToken] = useState('')
  const [adminUser, setAdminUser] = useState(null)
  const [checkingAuth, setCheckingAuth] = useState(false)

  // Always clear any legacy persisted admin token so refresh requires re-login
  useEffect(() => {
    try {
      sessionStorage.removeItem('grovia-admin-token')
      localStorage.removeItem('grovia-admin-token')
    } catch { /* ignore */ }
  }, [])

  // Login form (always blank, never persisted)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loginError, setLoginError] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)

  // Dashboard state
  const [tab, setTab] = useState('products')
  const [stats, setStats] = useState(null)
  const [orders, setOrders] = useState([])
  const [loadingDash, setLoadingDash] = useState(false)
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('All')

  // Product modal
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  // Delete confirm modal
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // Change password form
  const [curPass, setCurPass] = useState('')
  const [newPass, setNewPass] = useState('')
  const [pwMsg, setPwMsg] = useState({ type: '', text: '' })

  const logout = useCallback((silent = false) => {
    try {
      sessionStorage.removeItem('grovia-admin-token')
      localStorage.removeItem('grovia-admin-token')
    } catch { /* ignore */ }
    setToken('')
    setAdminUser(null)
    setUsername('')
    setPassword('')
    setStats(null)
    setOrders([])
    if (!silent) showToast('Signed out of Admin')
  }, [showToast])

  const loadDashboard = useCallback(async (activeToken) => {
    if (!activeToken) return
    setLoadingDash(true)
    try {
      const headers = { Authorization: `Bearer ${activeToken}` }
      const [sRes, oRes] = await Promise.all([
        fetch(`${apiBase}/api/admin/stats`, { headers }),
        fetch(`${apiBase}/api/admin/orders`, { headers })
      ])
      if (sRes.status === 401 || oRes.status === 401) {
        logout(true)
        return
      }
      const sData = await sRes.json()
      const oData = await oRes.json()
      if (sData.ok) setStats(sData.stats)
      if (oData.ok) setOrders(oData.orders || [])
    } catch {
      showToast('Failed to load admin metrics')
    } finally {
      setLoadingDash(false)
    }
  }, [apiBase, logout, showToast])

  useEffect(() => {
    if (!token) {
      setCheckingAuth(false)
      return
    }
    let cancelled = false
    async function verify() {
      try {
        const res = await fetch(`${apiBase}/api/admin/me`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (!res.ok) throw new Error('expired')
        const data = await res.json()
        if (!cancelled) {
          setAdminUser(data.admin)
          loadDashboard(token)
        }
      } catch {
        if (!cancelled) logout(true)
      } finally {
        if (!cancelled) setCheckingAuth(false)
      }
    }
    verify()
    return () => { cancelled = true }
  }, [apiBase, token, loadDashboard, logout])

  async function handleLogin(e) {
    e.preventDefault()
    setLoginError('')
    setLoggingIn(true)
    try {
      const res = await fetch(`${apiBase}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Login failed')
      setToken(data.token)
      setAdminUser(data.admin)
      setUsername('')
      setPassword('')
      showToast(`Welcome back, ${data.admin.username}!`)
      loadDashboard(data.token)
    } catch (err) {
      setLoginError(err.message)
    } finally {
      setLoggingIn(false)
    }
  }

  function openCreateModal() {
    setForm(EMPTY_FORM)
    setFormError('')
    setModalOpen(true)
  }

  function openEditModal(product) {
    setForm({
      id: product.id,
      name: product.name || '',
      category: product.category || 'Fresh Produce',
      price: String(product.price ?? ''),
      originalPrice: product.originalPrice !== null && product.originalPrice !== undefined ? String(product.originalPrice) : '',
      unit: product.unit || 'piece',
      stock: String(product.stock ?? 0),
      emoji: product.emoji || '🛒',
      imageUrl: product.imageUrl || '',
      description: product.description || '',
      badge: product.badge || '',
      isFeatured: Boolean(product.isFeatured),
      isAvailable: Boolean(product.isAvailable)
    })
    setFormError('')
    setModalOpen(true)
  }

  async function handleSaveProduct(e) {
    e.preventDefault()
    setFormError('')
    setSaving(true)
    try {
      const isEdit = Boolean(form.id)
      const url = isEdit
        ? `${apiBase}/api/admin/products/${form.id}`
        : `${apiBase}/api/admin/products`
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: form.name.trim(),
          category: form.category,
          price: Number(form.price),
          originalPrice: form.originalPrice === '' ? null : Number(form.originalPrice),
          unit: form.unit.trim() || 'piece',
          stock: Math.max(0, Math.floor(Number(form.stock) || 0)),
          emoji: form.emoji.trim() || '🛒',
          imageUrl: form.imageUrl.trim(),
          description: form.description.trim(),
          badge: form.badge.trim(),
          isFeatured: form.isFeatured,
          isAvailable: form.isAvailable
        })
      })
      const data = await res.json()
      if (res.status === 401) { logout(); return }
      if (!res.ok) throw new Error(data.error || 'Could not save product')

      setModalOpen(false)
      showToast(isEdit ? `Updated "${data.product.name}"` : `Added "${data.product.name}"`)
      await Promise.all([onProductsChanged?.(), loadDashboard(token)])
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function toggleAvailability(product) {
    try {
      const res = await fetch(`${apiBase}/api/admin/products/${product.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ isAvailable: !product.isAvailable })
      })
      if (res.status === 401) { logout(); return }
      if (!res.ok) throw new Error('Update failed')
      showToast(`${product.name} → ${!product.isAvailable ? 'Live' : 'Hidden'}`)
      await Promise.all([onProductsChanged?.(), loadDashboard(token)])
    } catch (err) {
      showToast(err.message)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`${apiBase}/api/admin/products/${deleteTarget.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.status === 401) { logout(); return }
      if (!res.ok) throw new Error('Delete failed')
      showToast(`Deleted "${deleteTarget.name}"`)
      setDeleteTarget(null)
      await Promise.all([onProductsChanged?.(), loadDashboard(token)])
    } catch (err) {
      showToast(err.message)
    } finally {
      setDeleting(false)
    }
  }

  async function handleOrderStatus(orderId, status) {
    try {
      const res = await fetch(`${apiBase}/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      })
      if (res.status === 401) { logout(); return }
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not update status')
      setOrders(prev => prev.map(o => (o.id === orderId ? data.order : o)))
      onOrdersChanged?.()
      loadDashboard(token)
      showToast(`Order ${data.order.orderCode} → ${status}`)
    } catch (err) {
      showToast(err.message)
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault()
    setPwMsg({ type: '', text: '' })
    try {
      const res = await fetch(`${apiBase}/api/admin/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ currentPassword: curPass, newPassword: newPass })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not change password')
      setCurPass('')
      setNewPass('')
      setPwMsg({ type: 'ok', text: 'Admin password updated in Neon Postgres!' })
    } catch (err) {
      setPwMsg({ type: 'err', text: err.message })
    }
  }

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase()
    return products.filter(p => {
      if (catFilter !== 'All' && p.category !== catFilter) return false
      if (q) {
        return `${p.name} ${p.category} ${p.badge}`.toLowerCase().includes(q)
      }
      return true
    })
  }, [products, search, catFilter])

  // ---- AUTH GATE ----
  if (checkingAuth) {
    return (
      <div className="sf-shell">
        <div className="sf-scroll" style={{ display: 'flex' }}>
          <div className="admin-login-wrap" style={{ textAlign: 'center', color: 'var(--muted)' }}>
            Verifying admin session…
          </div>
        </div>
      </div>
    )
  }

  if (!adminUser) {
    return (
      <div className="sf-shell">
        <div className="sf-scroll" style={{ display: 'flex' }}>
          <div className="admin-login-wrap">
            <form className="admin-login-card" onSubmit={handleLogin} autoComplete="off">
              <div className="admin-shield"><ShieldCheck size={30} /></div>
              <h2>Owner Portal</h2>
              <p className="sub">Private store console — sign in to manage products, pricing, stock &amp; orders in Neon Postgres.</p>

              {loginError && <div className="sf-error-box">{loginError}</div>}

              <div className="sf-field">
                <label>Username</label>
                <input
                  className="sf-input"
                  name="owner-user"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="Enter username"
                  autoComplete="off"
                  spellCheck={false}
                  required
                />
              </div>

              <div className="sf-field">
                <label>Password</label>
                <div className="sf-input-wrap">
                  <input
                    className="sf-input"
                    name="owner-pass"
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Enter password"
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="sf-input-icon-btn"
                    onClick={() => setShowPass(p => !p)}
                    aria-label="Toggle password"
                  >
                    {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <button type="submit" className="place-order-btn" disabled={loggingIn} style={{ marginTop: 8 }}>
                <Lock size={15} /> {loggingIn ? 'Signing in…' : 'Sign In as Owner'}
              </button>
              {onBackToStore && (
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ width: '100%', marginTop: 10, justifyContent: 'center' }}
                  onClick={onBackToStore}
                >
                  ← Return to Public Store
                </button>
              )}
            </form>
          </div>
        </div>
      </div>
    )
  }

  // ---- AUTHENTICATED ADMIN DASHBOARD ----
  const previewPrice = Number(form.price) || 0
  const previewMrp = form.originalPrice !== '' ? Number(form.originalPrice) : 0
  const previewDiscount = previewMrp > previewPrice && previewPrice > 0
    ? Math.round(((previewMrp - previewPrice) / previewMrp) * 100)
    : 0

  return (
    <div className="sf-shell">
      <div className="sf-scroll">
        <div className="sf-header">
          <div>
            <h2>Owner Control Center</h2>
            <p>Signed in as <strong>{adminUser.username}</strong> · Live CRUD synced with Neon Postgres</p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <div className="sf-tabs">
              <button type="button" className={`sf-tab ${tab === 'products' ? 'active' : ''}`} onClick={() => setTab('products')}>
                <Package size={14} /> Products
              </button>
              <button type="button" className={`sf-tab ${tab === 'orders' ? 'active' : ''}`} onClick={() => setTab('orders')}>
                <ReceiptText size={14} /> Orders ({orders.length})
              </button>
              <button type="button" className={`sf-tab ${tab === 'security' ? 'active' : ''}`} onClick={() => setTab('security')}>
                <KeyRound size={14} /> Security
              </button>
            </div>
            <button type="button" className="sf-btn-danger" onClick={() => logout(false)}>
              <LogOut size={14} /> Logout
            </button>
          </div>
        </div>

        {/* KPI STRIP */}
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label"><span>Products</span><Package size={14} /></div>
            <div className="kpi-value">{stats?.totalProducts ?? products.length}</div>
            <div className="kpi-sub">{stats?.categories ?? 0} categories</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label"><span>Revenue</span><Wallet size={14} /></div>
            <div className="kpi-value">₹{Number(stats?.revenue ?? 0).toFixed(0)}</div>
            <div className="kpi-sub">Avg ₹{Number(stats?.avgOrderValue ?? 0).toFixed(0)}/order</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label"><span>Orders</span><ReceiptText size={14} /></div>
            <div className="kpi-value">{stats?.totalOrders ?? orders.length}</div>
            <div className="kpi-sub">{stats?.preparingOrders ?? 0} preparing</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label"><span>Low Stock</span><AlertTriangle size={14} style={{ color: 'var(--gold)' }} /></div>
            <div className="kpi-value" style={{ color: (stats?.lowStock || 0) > 0 ? 'var(--gold)' : 'var(--text)' }}>
              {stats?.lowStock ?? 0}
            </div>
            <div className="kpi-sub">{stats?.outOfStock ?? 0} unavailable</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label"><span>AI Chats</span><MessageSquare size={14} /></div>
            <div className="kpi-value">{stats?.totalChats ?? 0}</div>
            <div className="kpi-sub">Stored in Neon</div>
          </div>
        </div>

        {/* TAB 1: PRODUCTS CRUD */}
        {tab === 'products' && (
          <>
            <div className="kiosk-toolbar">
              <div className="sf-search">
                <Search size={16} />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search products to edit or delete…"
                />
              </div>
              <select className="sf-select" value={catFilter} onChange={e => setCatFilter(e.target.value)}>
                <option value="All">All Categories</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <button
                type="button"
                className="sf-btn-secondary"
                onClick={() => { onProductsChanged?.(); loadDashboard(token) }}
              >
                <RefreshCw size={14} className={loadingDash ? 'send-spinner' : ''} /> Refresh
              </button>
              <button type="button" className="sf-btn-primary" onClick={openCreateModal}>
                <Plus size={15} /> Add Product
              </button>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price / Cost</th>
                    <th>Stock</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: 30, color: 'var(--muted)' }}>
                        No products found. Click <strong>+ Add Product</strong> to create one.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map(product => (
                      <tr key={product.id}>
                        <td>
                          <div className="admin-prod-cell">
                            <div className="admin-prod-thumb">
                              {product.imageUrl ? <img src={product.imageUrl} alt={product.name} /> : (product.emoji || '🛒')}
                            </div>
                            <div>
                              <div style={{ fontWeight: 700 }}>{product.name}</div>
                              <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                                #{product.id} · per {product.unit}
                                {product.isFeatured ? ' · ⭐ Featured' : ''}
                                {product.badge ? ` · ${product.badge}` : ''}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td><span className="order-item-tag">{product.category}</span></td>
                        <td>
                          <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 15 }}>
                            ₹{product.price.toFixed(2)}
                          </div>
                          {product.originalPrice && product.originalPrice > product.price && (
                            <div style={{ fontSize: 11, color: 'var(--muted)', textDecoration: 'line-through' }}>
                              MRP ₹{product.originalPrice.toFixed(2)}
                            </div>
                          )}
                        </td>
                        <td>
                          <span className={`status-chip ${product.stock === 0 ? 'cancelled' : product.stock <= 12 ? 'preparing' : 'completed'}`}>
                            {product.stock} units
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className={`status-chip ${product.isAvailable ? 'completed' : 'cancelled'}`}
                            style={{ cursor: 'pointer' }}
                            onClick={() => toggleAvailability(product)}
                            title="Click to toggle availability"
                          >
                            {product.isAvailable ? 'Live' : 'Hidden'}
                          </button>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div className="row-btn-group">
                            <button
                              type="button"
                              className="mini-act"
                              onClick={() => openEditModal(product)}
                              title="Edit product"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              className="mini-act danger"
                              onClick={() => setDeleteTarget(product)}
                              title="Delete product"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* TAB 2: ORDERS MANAGER */}
        {tab === 'orders' && (
          orders.length === 0 ? (
            <div className="empty-state">
              <ReceiptText size={32} style={{ color: 'var(--green)' }} />
              <h3>No orders yet</h3>
              <p>Orders placed from the Kiosk will appear here for live status management.</p>
            </div>
          ) : (
            <div className="history-list">
              {orders.map(order => (
                <div key={order.id} className="order-card">
                  <div className="order-card-top">
                    <div>
                      <div className="order-code">{order.orderCode}</div>
                      <div className="order-meta">
                        {order.customerName} · {order.orderType} · {formatDateTime(order.createdAt)}
                      </div>
                    </div>
                    <select
                      className="sf-select"
                      style={{ height: 34 }}
                      value={order.status}
                      onChange={e => handleOrderStatus(order.id, e.target.value)}
                    >
                      <option value="Preparing">Preparing</option>
                      <option value="Ready">Ready</option>
                      <option value="Completed">Completed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                  <div className="order-items-strip">
                    {(order.items || []).map((line, i) => (
                      <span key={i} className="order-item-tag">
                        {line.emoji} {line.qty}× {line.name} (₹{Number(line.lineTotal).toFixed(0)})
                      </span>
                    ))}
                  </div>
                  <div className="order-card-bottom">
                    <span className="order-meta">{order.notes ? `Note: “${order.notes}”` : 'No special notes'}</span>
                    <strong style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 16, color: 'var(--green)' }}>
                      ₹{Number(order.total).toFixed(2)}
                    </strong>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* TAB 3: SECURITY */}
        {tab === 'security' && (
          <form className="admin-login-card" style={{ maxWidth: 460 }} onSubmit={handleChangePassword}>
            <h2 style={{ textAlign: 'left', marginBottom: 4 }}>Change Admin Password</h2>
            <p className="sub" style={{ textAlign: 'left' }}>
              Updates your hashed password securely inside Neon Postgres (<code>admin_users</code>).
            </p>
            {pwMsg.text && (
              <div
                className={pwMsg.type === 'err' ? 'sf-error-box' : 'status-chip completed'}
                style={{ width: '100%', marginBottom: 12, padding: '9px 12px', borderRadius: 11 }}
              >
                {pwMsg.type === 'ok' && <Check size={14} />} {pwMsg.text}
              </div>
            )}
            <div className="sf-field">
              <label>Current Password</label>
              <input className="sf-input" type="password" value={curPass} onChange={e => setCurPass(e.target.value)} required />
            </div>
            <div className="sf-field">
              <label>New Password (min 6 chars)</label>
              <input className="sf-input" type="password" minLength={6} value={newPass} onChange={e => setNewPass(e.target.value)} required />
            </div>
            <button type="submit" className="sf-btn-primary" style={{ width: '100%' }}>
              <KeyRound size={15} /> Update Password
            </button>
          </form>
        )}
      </div>

      {/* CREATE / EDIT PRODUCT MODAL WITH LIVE KIOSK PREVIEW */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <form className="admin-modal" onClick={e => e.stopPropagation()} onSubmit={handleSaveProduct}>
            <div className="modal-title">
              <span>{form.id ? 'Edit Product' : 'Add New Product'}</span>
              <button type="button" className="mini-icon-btn" onClick={() => setModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            {formError && <div className="sf-error-box">{formError}</div>}

            <div className="admin-modal-grid">
              <div>
                <div className="sf-field">
                  <label>Product Name *</label>
                  <input
                    className="sf-input"
                    value={form.name}
                    onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                    placeholder="e.g., Fresh Malabar Mangoes"
                    maxLength={80}
                    required
                  />
                </div>

                <div className="form-2col">
                  <div className="sf-field">
                    <label>Category *</label>
                    <select
                      className="sf-input"
                      style={{ background: 'var(--menu-bg)' }}
                      value={form.category}
                      onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
                    >
                      {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="sf-field">
                    <label>Unit *</label>
                    <input
                      className="sf-input"
                      value={form.unit}
                      onChange={e => setForm(p => ({ ...p, unit: e.target.value }))}
                      placeholder="kg, litre, pack, bundle"
                      required
                    />
                  </div>
                </div>

                <div className="form-2col">
                  <div className="sf-field">
                    <label>Selling Price (₹) *</label>
                    <input
                      className="sf-input"
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.price}
                      onChange={e => setForm(p => ({ ...p, price: e.target.value }))}
                      placeholder="99"
                      required
                    />
                  </div>
                  <div className="sf-field">
                    <label>MRP / Original Price (₹)</label>
                    <input
                      className="sf-input"
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.originalPrice}
                      onChange={e => setForm(p => ({ ...p, originalPrice: e.target.value }))}
                      placeholder="Optional"
                    />
                  </div>
                </div>

                <div className="form-2col">
                  <div className="sf-field">
                    <label>Stock Qty *</label>
                    <input
                      className="sf-input"
                      type="number"
                      min="0"
                      value={form.stock}
                      onChange={e => setForm(p => ({ ...p, stock: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="sf-field">
                    <label>Promo Badge</label>
                    <input
                      className="sf-input"
                      value={form.badge}
                      onChange={e => setForm(p => ({ ...p, badge: e.target.value }))}
                      placeholder="Bestseller, Fresh, Hot Deal"
                      maxLength={24}
                    />
                  </div>
                </div>

                <div className="sf-field">
                  <label>Emoji Icon</label>
                  <input
                    className="sf-input"
                    value={form.emoji}
                    onChange={e => setForm(p => ({ ...p, emoji: e.target.value }))}
                    maxLength={8}
                  />
                  <div className="emoji-picker-row">
                    {EMOJI_PRESETS.map(em => (
                      <button
                        type="button"
                        key={em}
                        className={`emoji-opt ${form.emoji === em ? 'active' : ''}`}
                        onClick={() => setForm(p => ({ ...p, emoji: em }))}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="sf-field">
                  <label>Optional Image URL (https://…)</label>
                  <input
                    className="sf-input"
                    value={form.imageUrl}
                    onChange={e => setForm(p => ({ ...p, imageUrl: e.target.value }))}
                    placeholder="Leave blank to show emoji artwork"
                  />
                </div>

                <div className="sf-field">
                  <label>Description</label>
                  <textarea
                    className="sf-input"
                    rows={2}
                    value={form.description}
                    onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                    placeholder="Short appetizing description for the Kiosk card…"
                    maxLength={320}
                  />
                </div>

                <div className="sf-check-row">
                  <label>
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={e => setForm(p => ({ ...p, isFeatured: e.target.checked }))}
                    />
                    Featured on Kiosk banner
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={form.isAvailable}
                      onChange={e => setForm(p => ({ ...p, isAvailable: e.target.checked }))}
                    />
                    Visible &amp; Available
                  </label>
                </div>
              </div>

              {/* LIVE KIOSK CARD PREVIEW */}
              <div className="preview-col">
                <span className="preview-label">Live Kiosk Preview</span>
                <div className="product-card">
                  <div className="product-visual vis-combo">
                    {form.imageUrl ? (
                      <img src={form.imageUrl} alt="preview" />
                    ) : (
                      <span className="product-emoji">{form.emoji || '🛒'}</span>
                    )}
                    {form.badge && <span className="prod-badge-tl">{form.badge}</span>}
                    {previewDiscount > 0 && <span className="prod-discount-tr">{previewDiscount}% OFF</span>}
                  </div>
                  <div className="product-body">
                    <div className="prod-meta-row">
                      <span className="prod-cat">{form.category}</span>
                      <span className="prod-stock-pill">{form.stock || 0} in stock</span>
                    </div>
                    <h3 className="product-name">{form.name || 'Product Name'}</h3>
                    <p className="product-desc">{form.description || 'Short appetizing description…'}</p>
                    <div className="product-footer">
                      <div className="price-stack">
                        {previewMrp > previewPrice && previewPrice > 0 && (
                          <span className="price-mrp">₹{previewMrp.toFixed(0)}</span>
                        )}
                        <span className="price-now">
                          ₹{previewPrice.toFixed(0)}
                          <span className="price-unit"> / {form.unit || 'pc'}</span>
                        </span>
                      </div>
                      <span className="kiosk-add-btn" style={{ pointerEvents: 'none' }}><Plus size={14} /> Add</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-actions">
              <button type="button" className="btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className="sf-btn-primary" disabled={saving}>
                {saving ? 'Saving to Neon…' : form.id ? 'Save Changes' : 'Create Product'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteTarget && (
        <div className="modal-backdrop" onClick={() => setDeleteTarget(null)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-title">
              <span>Delete Product?</span>
              <button type="button" className="mini-icon-btn" onClick={() => setDeleteTarget(null)}><X size={15} /></button>
            </div>
            <p style={{ fontSize: 13.5, color: 'var(--muted)', lineHeight: 1.55, margin: 0 }}>
              Are you sure you want to permanently remove <strong style={{ color: 'var(--text)' }}>{deleteTarget.emoji} {deleteTarget.name}</strong> from Neon Postgres?
            </p>
            <div className="modal-actions">
              <button type="button" className="btn-ghost" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button type="button" className="sf-btn-danger" disabled={deleting} onClick={confirmDelete}>
                <Trash2 size={14} /> {deleting ? 'Deleting…' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
