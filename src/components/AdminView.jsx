import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  ShieldCheck, Lock, Eye, EyeOff, Plus, Pencil, Trash2,
  Package, ReceiptText, Wallet, AlertTriangle, LogOut,
  Search, X, RefreshCw, KeyRound, MessageSquare, Check,
  Tag, Download, Printer, ChevronDown, ChevronUp, Percent, Users
} from 'lucide-react'
import BillModal from './BillModal'
import { getDiscountInfo } from '../utils/discounts'
import ProductIcon, { getProductTheme } from './ProductIcon'
import { SUPERMARKET_AISLE_ORDER, sortCategoriesByAisle, normalizeSearchText } from '../utils/supermarketOrder'

const CATEGORIES = SUPERMARKET_AISLE_ORDER

const EMOJI_PRESETS = ['🧺', '🍿', '💪', '🍲', '🍅', '🧅', '🥔', '🥦', '🍎', '🍌', '🥛', '🧀', '🥚', '🧈', '🍚', '🫘', '🌾', '🍞', '☕', '🍫', '🌶️', '🍊', '🥥', '🧴']

const EMPTY_FORM = {
  id: null,
  productCode: '',
  name: '',
  brand: '',
  variant: '',
  subcategory: '',
  category: 'Fruits',
  price: '',
  originalPrice: '',
  unit: 'piece',
  stock: '',
  emoji: '🛒',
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

function cleanChatPreview(text) {
  return String(text || '')
    .replace(/\n?\s*\[QUICK_REPLIES\]:.*$/gim, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#+\s*/gm, '')
    .replace(/\s+/g, ' ')
    .trim() || 'No messages yet.'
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
  const [chats, setChats] = useState([])
  const [customers, setCustomers] = useState([])
  const [coupons, setCoupons] = useState([])
  const [visibleProdRows, setVisibleProdRows] = useState(50)
  const [historySearch, setHistorySearch] = useState('')
  const [expandedChatId, setExpandedChatId] = useState(null)
  const [loadingDash, setLoadingDash] = useState(false)
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('All')
  const [lowStockOnly, setLowStockOnly] = useState(false)
  const [showRevenuePanel, setShowRevenuePanel] = useState(false)
  const [selectedIds, setSelectedIds] = useState([])
  const [inlineEdit, setInlineEdit] = useState(null) // { id, price, stock }
  const [billOrder, setBillOrder] = useState(null)
  const [showBulkDiscount, setShowBulkDiscount] = useState(false)
  const [bulkPct, setBulkPct] = useState('10')
  const [bulkScope, setBulkScope] = useState('all') // 'all' | 'category' | 'selected'
  const [applyingDiscount, setApplyingDiscount] = useState(false)

  // Coupon form
  const [couponForm, setCouponForm] = useState({
    code: '',
    description: '',
    discountType: 'percent',
    discountValue: '10',
    minOrder: '199',
    maxDiscount: '100'
  })
  const [couponMsg, setCouponMsg] = useState('')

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
    setChats([])
    setCustomers([])
    if (!silent) showToast('Signed out of Admin')
  }, [showToast])

  const loadDashboard = useCallback(async (activeToken) => {
    if (!activeToken) return
    setLoadingDash(true)
    try {
      const headers = { Authorization: `Bearer ${activeToken}` }
      const [sRes, oRes, cRes, hRes, uRes] = await Promise.all([
        fetch(`${apiBase}/api/admin/stats`, { headers }),
        fetch(`${apiBase}/api/admin/orders`, { headers }),
        fetch(`${apiBase}/api/admin/coupons`, { headers }),
        fetch(`${apiBase}/api/admin/chats`, { headers }),
        fetch(`${apiBase}/api/admin/customers`, { headers })
      ])
      if (sRes.status === 401 || oRes.status === 401 || cRes.status === 401 || hRes.status === 401 || uRes.status === 401) {
        logout(true)
        return
      }
      const [sData, oData, cData, hData, uData] = await Promise.all([
        sRes.json(), oRes.json(), cRes.json(), hRes.json(), uRes.json()
      ])
      if (sData.ok) setStats(sData.stats)
      if (oData.ok) setOrders(oData.orders || [])
      if (cData.ok) setCoupons(cData.coupons || [])
      if (hData.ok) setChats(hData.chats || [])
      if (uData.ok) setCustomers(uData.customers || [])
    } catch {
      showToast('Failed to load admin metrics')
    } finally {
      setLoadingDash(false)
    }
  }, [apiBase, logout, showToast])

  async function handleDeleteChat(chat) {
    try {
      const res = await fetch(`${apiBase}/api/admin/chats/${encodeURIComponent(chat.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.status === 401) { logout(); return }
      if (!res.ok) throw new Error('Delete failed')
      setChats(prev => prev.filter(c => c.id !== chat.id))
      if (expandedChatId === chat.id) setExpandedChatId(null)
      showToast('Deleted AI conversation')
      loadDashboard(token)
    } catch (err) {
      showToast(err.message)
    }
  }

  function exportCatalogCsv() {
    const rows = [
      ['ID', 'Name', 'Category', 'Unit', 'Price (INR)', 'MRP (INR)', 'Stock', 'Available', 'Badge'],
      ...products.map(p => [
        p.id, p.name, p.category, p.unit, p.price, p.originalPrice ?? '', p.stock, p.isAvailable ? 'Yes' : 'No', p.badge || ''
      ])
    ]
    const csv = '\uFEFF' + rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'grocermind-catalog.csv'
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    showToast('Exported catalog CSV')
  }

  function toggleSelectId(id) {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))
  }

  function toggleSelectAll() {
    if (selectedIds.length === filteredProducts.length && filteredProducts.length > 0) {
      setSelectedIds([])
    } else {
      setSelectedIds(filteredProducts.map(p => p.id))
    }
  }

  async function handleBulkDelete() {
    if (selectedIds.length === 0) return
    try {
      const res = await fetch(`${apiBase}/api/admin/products/bulk-delete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ ids: selectedIds })
      })
      if (res.status === 401) { logout(); return }
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Bulk delete failed')
      setSelectedIds([])
      showToast(`Deleted ${data.deletedCount} product(s)`)
      await Promise.all([onProductsChanged?.(), loadDashboard(token)])
    } catch (err) {
      showToast(err.message)
    }
  }

  async function handleApplyBulkDiscount(percentOverride, scopeOverride) {
    const pct = Number(percentOverride !== undefined ? percentOverride : bulkPct)
    if (!Number.isFinite(pct) || pct < 0 || pct > 90) {
      showToast('Enter a valid discount between 0% and 90%.')
      return
    }
    const scope = scopeOverride || bulkScope
    if (scope === 'selected' && selectedIds.length === 0) {
      showToast('Select at least one product first.')
      return
    }
    if (scope === 'category' && catFilter === 'All') {
      showToast('Pick a specific category in the filter dropdown first.')
      return
    }
    const label = scope === 'selected'
      ? `${selectedIds.length} selected product(s)`
      : scope === 'category'
        ? `all "${catFilter}" products`
        : `ALL ${products.length} products`
    const confirmMsg = pct === 0
      ? `Remove discounts and restore MRP for ${label}?`
      : `Apply ${pct}% OFF (calculated from MRP) to ${label}?`
    if (!window.confirm(confirmMsg)) return

    setApplyingDiscount(true)
    try {
      const res = await fetch(`${apiBase}/api/admin/products/bulk-discount`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          percent: pct,
          applyAll: scope === 'all',
          category: scope === 'category' ? catFilter : '',
          ids: scope === 'selected' ? selectedIds : []
        })
      })
      const data = await res.json()
      if (res.status === 401) { logout(); return }
      if (!res.ok) throw new Error(data.error || 'Could not update discounts')
      showToast(
        pct === 0
          ? `Restored MRP for ${data.updatedCount} product(s)`
          : `Applied ${pct}% OFF to ${data.updatedCount} product(s) in Neon!`
      )
      await Promise.all([onProductsChanged?.(), loadDashboard(token)])
    } catch (err) {
      showToast(err.message)
    } finally {
      setApplyingDiscount(false)
    }
  }

  function handleFormDiscountChange(rawPct) {
    if (rawPct === '') {
      setForm(p => ({ ...p, originalPrice: '' }))
      return
    }
    const pct = Math.max(0, Math.min(90, Number(rawPct)))
    if (!Number.isFinite(pct)) return
    setForm(p => {
      const curPrice = Number(p.price) || 0
      const curMrp = p.originalPrice !== '' ? Number(p.originalPrice) || 0 : 0
      if (pct === 0) {
        return {
          ...p,
          price: curMrp > curPrice ? String(curMrp) : p.price,
          originalPrice: ''
        }
      }
      const baseMrp = Math.max(curMrp, curPrice)
      if (baseMrp <= 0) return p
      const nextPrice = Math.max(1, Math.round(baseMrp * (1 - pct / 100)))
      return {
        ...p,
        originalPrice: String(baseMrp),
        price: String(nextPrice)
      }
    })
  }

  async function saveInlineEdit(productId) {
    if (!inlineEdit || inlineEdit.id !== productId) return
    const nextPrice = inlineEdit.price === '' ? null : Number(inlineEdit.price)
    const nextStock = inlineEdit.stock === '' ? null : Math.max(0, Math.floor(Number(inlineEdit.stock)))
    if (nextPrice !== null && (!Number.isFinite(nextPrice) || nextPrice < 0)) {
      showToast('Enter a valid non-negative price or leave blank.')
      return
    }
    if (nextStock !== null && !Number.isFinite(nextStock)) {
      showToast('Enter a valid stock integer or leave blank.')
      return
    }
    try {
      const res = await fetch(`${apiBase}/api/admin/products/${productId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          price: nextPrice,
          stock: nextStock
        })
      })
      if (res.status === 401) { logout(); return }
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Quick edit failed')
      setInlineEdit(null)
      showToast(`Updated price/stock for ${data.product.name}`)
      await Promise.all([onProductsChanged?.(), loadDashboard(token)])
    } catch (err) {
      showToast(err.message)
    }
  }

  async function handleCreateCoupon(e) {
    e.preventDefault()
    setCouponMsg('')
    try {
      const res = await fetch(`${apiBase}/api/admin/coupons`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          code: couponForm.code.trim().toUpperCase(),
          description: couponForm.description.trim(),
          discountType: couponForm.discountType,
          discountValue: Number(couponForm.discountValue),
          minOrder: Number(couponForm.minOrder) || 0,
          maxDiscount: couponForm.maxDiscount === '' ? null : Number(couponForm.maxDiscount),
          isActive: true
        })
      })
      if (res.status === 401) { logout(); return }
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not create coupon')
      setCouponForm({ code: '', description: '', discountType: 'percent', discountValue: '10', minOrder: '199', maxDiscount: '100' })
      showToast(`Created coupon ${data.coupon.code}`)
      loadDashboard(token)
    } catch (err) {
      setCouponMsg(err.message)
    }
  }

  async function toggleCouponActive(coupon) {
    try {
      const res = await fetch(`${apiBase}/api/admin/coupons/${coupon.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ isActive: !coupon.isActive })
      })
      if (res.status === 401) { logout(); return }
      if (!res.ok) throw new Error('Update failed')
      showToast(`${coupon.code} → ${!coupon.isActive ? 'Active' : 'Paused'}`)
      loadDashboard(token)
    } catch (err) {
      showToast(err.message)
    }
  }

  async function handleDeleteCoupon(coupon) {
    try {
      const res = await fetch(`${apiBase}/api/admin/coupons/${coupon.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.status === 401) { logout(); return }
      if (!res.ok) throw new Error('Delete failed')
      showToast(`Deleted coupon ${coupon.code}`)
      loadDashboard(token)
    } catch (err) {
      showToast(err.message)
    }
  }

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
      productCode: product.productCode || '',
      name: product.name || '',
      brand: product.brand || '',
      variant: product.variant || '',
      subcategory: product.subcategory || '',
      category: product.category || 'Fruits',
      price: product.price !== null && product.price !== undefined ? String(product.price) : '',
      originalPrice: product.originalPrice !== null && product.originalPrice !== undefined ? String(product.originalPrice) : '',
      unit: product.unit || 'piece',
      stock: product.stock !== null && product.stock !== undefined ? String(product.stock) : '',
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
          productCode: form.productCode.trim(),
          name: form.name.trim(),
          brand: form.brand.trim(),
          variant: form.variant.trim(),
          subcategory: form.subcategory.trim(),
          category: form.category,
          price: form.price === '' ? null : Number(form.price),
          originalPrice: form.originalPrice === '' ? null : Number(form.originalPrice),
          unit: form.unit.trim() || 'piece',
          stock: form.stock === '' ? null : Math.max(0, Math.floor(Number(form.stock) || 0)),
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

  async function handleDeleteCustomer(cust) {
    if (!window.confirm(`Delete user account @${cust.username}?`)) return
    try {
      const res = await fetch(`${apiBase}/api/admin/customers/${cust.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.status === 401) { logout(); return }
      if (!res.ok) throw new Error('Delete failed')
      setCustomers(prev => prev.filter(u => u.id !== cust.id))
      showToast(`Deleted user @${cust.username}`)
      loadDashboard(token)
    } catch (err) {
      showToast(err.message)
    }
  }

  const allCategoryOptions = useMemo(() => {
    const s = new Set(CATEGORIES)
    for (const p of products) if (p.category) s.add(p.category)
    return sortCategoriesByAisle(Array.from(s))
  }, [products])

  const filteredProducts = useMemo(() => {
    const q = normalizeSearchText(search)
    return products.filter(p => {
      if (lowStockOnly && p.isAvailable && (p.stock === null || p.stock > 12)) return false
      if (catFilter !== 'All' && p.category !== catFilter) return false
      if (q) {
        return normalizeSearchText(`${p.productCode || ''} ${p.brand || ''} ${p.name} ${p.variant || ''} ${p.category} ${p.subcategory || ''} ${p.badge}`).includes(q)
      }
      return true
    })
  }, [products, search, catFilter, lowStockOnly])

  const revenueBreakdown = useMemo(() => {
    const valid = orders
    const byPay = { UPI: 0, Card: 0, Cash: 0, 'Pay on Delivery': 0 }
    let discounts = 0
    const itemTotals = new Map()
    for (const o of valid) {
      const pm = byPay[o.paymentMethod] !== undefined ? o.paymentMethod : 'UPI'
      byPay[pm] += Number(o.total || 0)
      discounts += Number(o.discountAmount || 0)
      for (const it of o.items || []) {
        const prev = itemTotals.get(it.name) || { name: it.name, emoji: it.emoji || '🛒', qty: 0, revenue: 0 }
        prev.qty += Number(it.qty || 0)
        prev.revenue += Number(it.lineTotal || 0)
        itemTotals.set(it.name, prev)
      }
    }
    const topItems = Array.from(itemTotals.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 5)
    return { count: valid.length, byPay, discounts, topItems }
  }, [orders])

  function handleKpiClick(kind) {
    if (kind === 'products') {
      setTab('products')
      setLowStockOnly(false)
      setShowRevenuePanel(false)
      setCatFilter('All')
      setSearch('')
    } else if (kind === 'low-stock') {
      setTab('products')
      setLowStockOnly(true)
      setShowRevenuePanel(false)
      setCatFilter('All')
      setSearch('')
    } else if (kind === 'revenue') {
      setTab('orders')
      setLowStockOnly(false)
      setShowRevenuePanel(true)
    } else if (kind === 'orders') {
      setTab('orders')
      setLowStockOnly(false)
      setShowRevenuePanel(false)
    } else if (kind === 'chats') {
      setTab('history')
      setLowStockOnly(false)
      setShowRevenuePanel(false)
    }
  }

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
                <Package size={14} /> Products ({products.length})
              </button>
              <button type="button" className={`sf-tab ${tab === 'orders' ? 'active' : ''}`} onClick={() => setTab('orders')}>
                <ReceiptText size={14} /> Orders &amp; Bills ({orders.length})
              </button>
              <button type="button" className={`sf-tab ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>
                <MessageSquare size={14} /> AI History ({chats.length})
              </button>
              <button type="button" className={`sf-tab ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>
                <Users size={14} /> Users ({customers.length})
              </button>
              <button type="button" className={`sf-tab ${tab === 'coupons' ? 'active' : ''}`} onClick={() => setTab('coupons')}>
                <Tag size={14} /> Coupons ({coupons.length})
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

        {/* KPI STRIP (CLICKABLE QUICK NAVIGATION & FILTERS) */}
        <div className="kpi-grid">
          <button
            type="button"
            className={`kpi-card kpi-btn ${tab === 'products' && !lowStockOnly ? 'active' : ''}`}
            onClick={() => handleKpiClick('products')}
            title="Show all products"
          >
            <div className="kpi-label"><span>Products</span><Package size={14} /></div>
            <div className="kpi-value">{stats?.totalProducts ?? products.length}</div>
            <div className="kpi-sub">{stats?.categories ?? 0} categories →</div>
          </button>
          <button
            type="button"
            className={`kpi-card kpi-btn ${tab === 'orders' && showRevenuePanel ? 'active' : ''}`}
            onClick={() => handleKpiClick('revenue')}
            title="Open live revenue breakdown"
          >
            <div className="kpi-label"><span>Revenue</span><Wallet size={14} /></div>
            <div className="kpi-value">₹{Number(stats?.revenue ?? 0).toFixed(0)}</div>
            <div className="kpi-sub">Avg ₹{Number(stats?.avgOrderValue ?? 0).toFixed(0)}/order →</div>
          </button>
          <button
            type="button"
            className={`kpi-card kpi-btn ${tab === 'orders' && !showRevenuePanel ? 'active' : ''}`}
            onClick={() => handleKpiClick('orders')}
            title="View all orders & bills"
          >
            <div className="kpi-label"><span>Orders</span><ReceiptText size={14} /></div>
            <div className="kpi-value">{stats?.totalOrders ?? orders.length}</div>
            <div className="kpi-sub">Saved in Neon →</div>
          </button>
          <button
            type="button"
            className={`kpi-card kpi-btn ${tab === 'products' && lowStockOnly ? 'active gold' : ''}`}
            onClick={() => handleKpiClick('low-stock')}
            title="Filter low stock & unavailable products"
          >
            <div className="kpi-label"><span>Low Stock</span><AlertTriangle size={14} style={{ color: 'var(--gold)' }} /></div>
            <div className="kpi-value" style={{ color: (stats?.lowStock || 0) > 0 ? 'var(--gold)' : 'var(--text)' }}>
              {stats?.lowStock ?? 0}
            </div>
            <div className="kpi-sub">{stats?.outOfStock ?? 0} unavailable →</div>
          </button>
          <button
            type="button"
            className={`kpi-card kpi-btn ${tab === 'history' ? 'active' : ''}`}
            onClick={() => handleKpiClick('chats')}
            title="View all AI chat history"
          >
            <div className="kpi-label"><span>AI Chats</span><MessageSquare size={14} /></div>
            <div className="kpi-value">{stats?.totalChats ?? chats.length}</div>
            <div className="kpi-sub">Stored in Neon →</div>
          </button>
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
                {allCategoryOptions.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <button
                type="button"
                className="sf-btn-secondary"
                style={showBulkDiscount ? { borderColor: 'var(--gold)', color: 'var(--gold)' } : undefined}
                onClick={() => {
                  setShowBulkDiscount(p => !p)
                  if (selectedIds.length > 0) setBulkScope('selected')
                  else if (catFilter !== 'All') setBulkScope('category')
                  else setBulkScope('all')
                }}
              >
                <Percent size={14} /> Discounts
              </button>
              <button
                type="button"
                className="sf-btn-secondary"
                onClick={exportCatalogCsv}
              >
                <Download size={14} /> CSV
              </button>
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

            {lowStockOnly && (
              <div className="kpi-filter-banner">
                <span><AlertTriangle size={14} /> Showing <strong>Low Stock &amp; Unavailable</strong> items ({filteredProducts.length}) — click a stock badge to restock!</span>
                <button type="button" className="sf-btn-secondary" style={{ height: 30, fontSize: 11.5 }} onClick={() => setLowStockOnly(false)}>
                  Show All Products
                </button>
              </div>
            )}

            {showBulkDiscount && (
              <div className="bulk-discount-panel">
                <div className="bulk-disc-top">
                  <div>
                    <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 13.5, color: 'var(--gold)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Percent size={15} /> Storewide &amp; Bulk Product Discounts
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 2 }}>
                      Calculated safely from each item&apos;s true MRP in Neon Postgres (never double-discounts).
                    </div>
                  </div>
                  <button type="button" className="mini-icon-btn" onClick={() => setShowBulkDiscount(false)} aria-label="Close discounts panel">
                    <X size={15} />
                  </button>
                </div>

                <div className="bulk-disc-controls">
                  <select className="sf-select" value={bulkScope} onChange={e => setBulkScope(e.target.value)} style={{ minWidth: 190 }}>
                    <option value="all">All Products ({products.length})</option>
                    <option value="category" disabled={catFilter === 'All'}>
                      {catFilter === 'All' ? 'Pick category above first' : `Category: ${catFilter}`}
                    </option>
                    <option value="selected" disabled={selectedIds.length === 0}>
                      Selected Products ({selectedIds.length})
                    </option>
                  </select>

                  <div className="disc-quick-row">
                    {[5, 10, 15, 20, 25].map(pct => (
                      <button
                        key={pct}
                        type="button"
                        className={`disc-quick-btn ${Number(bulkPct) === pct ? 'active' : ''}`}
                        onClick={() => setBulkPct(String(pct))}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>

                  <input
                    className="sf-input"
                    type="number"
                    min="0"
                    max="90"
                    value={bulkPct}
                    onChange={e => setBulkPct(e.target.value)}
                    placeholder="%"
                    style={{ width: 78, height: 34, textAlign: 'center' }}
                  />

                  <button
                    type="button"
                    className="sf-btn-primary"
                    style={{ height: 34, fontSize: 12 }}
                    disabled={applyingDiscount}
                    onClick={() => handleApplyBulkDiscount()}
                  >
                    {applyingDiscount ? 'Applying…' : `Apply ${bulkPct || 0}% OFF`}
                  </button>

                  <button
                    type="button"
                    className="sf-btn-secondary"
                    style={{ height: 34, fontSize: 12 }}
                    disabled={applyingDiscount}
                    onClick={() => handleApplyBulkDiscount(0)}
                  >
                    Restore MRP (0%)
                  </button>
                </div>
              </div>
            )}

            {selectedIds.length > 0 && (
              <div className="bulk-bar">
                <span>{selectedIds.length} product(s) selected</span>
                <div className="row-btn-group">
                  <button
                    type="button"
                    className="sf-btn-secondary"
                    style={{ height: 32, fontSize: 11.5 }}
                    onClick={() => { setBulkScope('selected'); setShowBulkDiscount(true) }}
                  >
                    <Percent size={13} /> Set Discount
                  </button>
                  <button type="button" className="btn-ghost" onClick={() => setSelectedIds([])}>Clear</button>
                  <button type="button" className="sf-btn-danger" onClick={handleBulkDelete}>
                    <Trash2 size={14} /> Delete Selected
                  </button>
                </div>
              </div>
            )}

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th style={{ width: 38 }}>
                      <input
                        type="checkbox"
                        checked={filteredProducts.length > 0 && selectedIds.length === filteredProducts.length}
                        onChange={toggleSelectAll}
                        aria-label="Select all"
                      />
                    </th>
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
                      <td colSpan={7} style={{ textAlign: 'center', padding: 30, color: 'var(--muted)' }}>
                        No products found. Click <strong>+ Add Product</strong> to create one.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.slice(0, visibleProdRows).map(product => {
                      const isEditingInline = inlineEdit?.id === product.id
                      return (
                        <tr key={product.id}>
                          <td>
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(product.id)}
                              onChange={() => toggleSelectId(product.id)}
                              aria-label={`Select ${product.name}`}
                            />
                          </td>
                          <td>
                            <div className="admin-prod-cell">
                              <div className="admin-prod-thumb">
                                <ProductIcon product={product} size="sm" />
                              </div>
                              <div>
                                <div style={{ fontWeight: 700 }}>{product.name}</div>
                                <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                                  {product.productCode || `#${product.id}`}
                                  {product.brand ? ` · ${product.brand}` : ''}
                                  {product.variant ? ` · ${product.variant}` : ''}
                                  {product.unit ? ` · per ${product.unit}` : ''}
                                  {product.isFeatured ? ' · ⭐ Featured' : ''}
                                  {product.badge ? ` · ${product.badge}` : ''}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td><span className="order-item-tag">{product.category}</span></td>
                          <td>
                            {isEditingInline ? (
                              <input
                                className="inline-edit-input"
                                type="number"
                                step="0.01"
                                min="0"
                                value={inlineEdit.price}
                                onChange={e => setInlineEdit(prev => ({ ...prev, price: e.target.value }))}
                                onKeyDown={e => { if (e.key === 'Enter') saveInlineEdit(product.id); if (e.key === 'Escape') setInlineEdit(null) }}
                              />
                            ) : (
                              <div
                                style={{ cursor: 'pointer' }}
                                title="Click to quick-edit price & stock"
                                onClick={() => setInlineEdit({ id: product.id, price: product.price !== null ? String(product.price) : '', stock: product.stock !== null ? String(product.stock) : '' })}
                              >
                                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 15 }}>
                                  {product.price !== null && product.price !== undefined ? `₹${Number(product.price).toFixed(2)}` : 'Not set'}
                                </div>
                                {(() => {
                                  const d = getDiscountInfo(product)
                                  if (!d.hasDiscount) return null
                                  return (
                                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
                                      <span style={{ fontSize: 11, color: 'var(--muted)', textDecoration: 'line-through' }}>
                                        MRP ₹{d.mrp.toFixed(0)}
                                      </span>
                                      <span className="admin-disc-pill">{d.percent}% OFF</span>
                                    </div>
                                  )
                                })()}
                              </div>
                            )}
                          </td>
                          <td>
                            {isEditingInline ? (
                              <input
                                className="inline-edit-input"
                                type="number"
                                min="0"
                                value={inlineEdit.stock}
                                onChange={e => setInlineEdit(prev => ({ ...prev, stock: e.target.value }))}
                                onKeyDown={e => { if (e.key === 'Enter') saveInlineEdit(product.id); if (e.key === 'Escape') setInlineEdit(null) }}
                              />
                            ) : (
                              <span
                                className={`status-chip ${product.stock === 0 ? 'cancelled' : product.stock !== null && product.stock <= 12 ? 'preparing' : 'completed'}`}
                                style={{ cursor: 'pointer' }}
                                title="Click to quick-edit price & stock"
                                onClick={() => setInlineEdit({ id: product.id, price: product.price !== null ? String(product.price) : '', stock: product.stock !== null ? String(product.stock) : '' })}
                              >
                                {product.stock !== null && product.stock !== undefined ? `${product.stock} units` : 'Not set'}
                              </span>
                            )}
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
                              {isEditingInline ? (
                                <>
                                  <button type="button" className="mini-act" onClick={() => saveInlineEdit(product.id)} title="Save quick edit">
                                    <Check size={14} style={{ color: 'var(--green)' }} />
                                  </button>
                                  <button type="button" className="mini-act" onClick={() => setInlineEdit(null)} title="Cancel">
                                    <X size={14} />
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    className="mini-act"
                                    onClick={() => openEditModal(product)}
                                    title="Full edit product"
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
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
            {filteredProducts.length > visibleProdRows && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, padding: '14px 0 4px' }}>
                <button type="button" className="sf-btn-primary" onClick={() => setVisibleProdRows(r => r + 50)}>
                  Load More ({filteredProducts.length - visibleProdRows} remaining)
                </button>
                <button type="button" className="sf-btn-secondary" onClick={() => setVisibleProdRows(filteredProducts.length)}>
                  Show All ({filteredProducts.length})
                </button>
              </div>
            )}
          </>
        )}

        {/* TAB 2: ORDERS MANAGER */}
        {tab === 'orders' && (
          <>
            {showRevenuePanel && (
              <div className="rev-panel">
                <div className="rev-panel-head">
                  <div>
                    <h3>Live Revenue Breakdown</h3>
                    <p>{revenueBreakdown.count} recorded bill(s) · zero GST</p>
                  </div>
                  <button type="button" className="mini-icon-btn" onClick={() => setShowRevenuePanel(false)} title="Close breakdown">
                    <X size={16} />
                  </button>
                </div>
                <div className="rev-metrics-row">
                  <div className="rev-mini-box"><span>UPI Payments</span><strong>₹{revenueBreakdown.byPay.UPI.toFixed(2)}</strong></div>
                  <div className="rev-mini-box"><span>Card Payments</span><strong>₹{revenueBreakdown.byPay.Card.toFixed(2)}</strong></div>
                  <div className="rev-mini-box"><span>Cash Payments</span><strong>₹{revenueBreakdown.byPay.Cash.toFixed(2)}</strong></div>
                  <div className="rev-mini-box"><span>Pay on Delivery</span><strong>₹{revenueBreakdown.byPay['Pay on Delivery'].toFixed(2)}</strong></div>
                  <div className="rev-mini-box"><span>Coupon Discounts</span><strong style={{ color: 'var(--gold)' }}>₹{revenueBreakdown.discounts.toFixed(2)}</strong></div>
                </div>
                {revenueBreakdown.topItems.length > 0 && (
                  <div className="rev-top-items">
                    <span className="preview-label">Top Selling Items</span>
                    <div className="order-items-strip" style={{ marginTop: 6 }}>
                      {revenueBreakdown.topItems.map((it, idx) => (
                        <span key={idx} className="order-item-tag">
                          {it.emoji} {it.name} · {it.qty} sold · <strong>₹{it.revenue.toFixed(0)}</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {orders.length === 0 ? (
            <div className="empty-state">
              <ReceiptText size={32} style={{ color: 'var(--green)' }} />
              <h3>No orders yet</h3>
              <p>Orders placed from the Kiosk or Chat will appear here with bills and payment info.</p>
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
                    <span className="status-chip completed">{order.paymentMethod || 'UPI'}</span>
                  </div>
                  <div className="order-items-strip">
                    {(order.items || []).map((line, i) => (
                      <span key={i} className="order-item-tag">
                        {line.emoji} {line.qty}× {line.name} (₹{Number(line.lineTotal).toFixed(0)})
                      </span>
                    ))}
                  </div>
                  <div className="order-card-bottom">
                    <span className="order-meta">
                      {order.invoiceNumber || order.orderCode} · {order.paymentMethod || 'UPI'}
                      {Number(order.discountAmount || 0) > 0 ? ` · Saved ₹${Number(order.discountAmount).toFixed(0)} (${order.couponCode})` : ''}
                      {order.notes ? ` · “${order.notes}”` : ''}
                    </span>
                    <div className="row-btn-group" style={{ alignItems: 'center' }}>
                      <strong style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 16, color: 'var(--green)', marginRight: 6 }}>
                        ₹{Number(order.total).toFixed(2)}
                      </strong>
                      <button type="button" className="sf-btn-secondary" onClick={() => setBillOrder(order)}>
                        <Printer size={13} /> View Bill
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          </>
        )}

        {/* TAB 2B: AI CHAT HISTORY (OWNER ONLY) */}
        {tab === 'history' && (() => {
          const q = historySearch.trim().toLowerCase()
          const filteredChats = q
            ? chats.filter(c => {
                const msgStr = (c.messages || []).map(m => m.text || '').join(' ')
                return `${c.title} ${msgStr}`.toLowerCase().includes(q)
              })
            : chats

          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="kiosk-toolbar" style={{ marginBottom: 4 }}>
                <div className="sf-search">
                  <Search size={16} />
                  <input
                    value={historySearch}
                    onChange={e => setHistorySearch(e.target.value)}
                    placeholder="Search user AI conversations…"
                  />
                </div>
                <button type="button" className="sf-btn-secondary" onClick={() => loadDashboard(token)}>
                  <RefreshCw size={14} className={loadingDash ? 'send-spinner' : ''} /> Sync Neon
                </button>
              </div>

              {filteredChats.length === 0 ? (
                <div className="empty-state">
                  <MessageSquare size={32} style={{ color: 'var(--green)' }} />
                  <h3>No AI conversations found</h3>
                  <p>Customer chats with Grovia automatically save here inside Neon Postgres.</p>
                </div>
              ) : (
                <div className="history-list">
                  {filteredChats.map(chat => {
                    const msgs = Array.isArray(chat.messages) ? chat.messages : []
                    const isOpen = expandedChatId === chat.id
                    const preview = cleanChatPreview(msgs.slice(-1)[0]?.text)
                    return (
                      <div key={chat.id} className="order-card">
                        <div className="order-card-top">
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div className="order-code" style={{ color: 'var(--text)' }}>{chat.title}</div>
                            <div className="order-meta">
                              {msgs.length} messages · Updated {formatDateTime(chat.updatedAt)}
                              {chat.pinned ? ' · Pinned' : ''}{chat.archived ? ' · Archived' : ''}
                            </div>
                          </div>
                          <div className="row-btn-group">
                            <button
                              type="button"
                              className="sf-btn-secondary"
                              onClick={() => setExpandedChatId(isOpen ? null : chat.id)}
                            >
                              {isOpen ? <><ChevronUp size={14} /> Hide</> : <><ChevronDown size={14} /> View Chat</>}
                            </button>
                            <button
                              type="button"
                              className="mini-act danger"
                              onClick={() => handleDeleteChat(chat)}
                              title="Delete conversation from Neon"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        {!isOpen ? (
                          <p style={{ fontSize: 12.5, color: 'var(--muted)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {preview}
                          </p>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6, paddingTop: 10, borderTop: '1px dashed var(--line)', maxHeight: 340, overflowY: 'auto' }}>
                            {msgs.map((m, idx) => (
                              <div
                                key={idx}
                                style={{
                                  padding: '8px 12px',
                                  borderRadius: 12,
                                  border: '1px solid var(--line)',
                                  background: m.sender === 'You' ? 'rgba(0, 212, 255, 0.10)' : 'rgba(0, 255, 136, 0.06)',
                                  fontSize: 12.5,
                                  lineHeight: 1.5,
                                  whiteSpace: 'pre-wrap'
                                }}
                              >
                                <div style={{ fontSize: 10.5, fontWeight: 700, color: m.sender === 'You' ? 'var(--blue)' : 'var(--green)', marginBottom: 3 }}>
                                  {m.sender === 'You' ? 'Customer' : 'Grovia AI'}{m.time ? ` · ${m.time}` : ''}
                                </div>
                                {cleanChatPreview(m.text)}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })()}

        {/* TAB: REGISTERED USERS (NEON customer_users) */}
        {tab === 'users' && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Username</th>
                  <th>Email / Phone</th>
                  <th>Registered</th>
                  <th>Last Login</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: 30, color: 'var(--muted)' }}>
                      No registered users yet. Accounts created via <strong>Register</strong> appear here live from Neon Postgres.
                    </td>
                  </tr>
                ) : (
                  customers.map(u => (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 700 }}>{u.fullName}</td>
                      <td><span className="order-item-tag">@{u.username}</span></td>
                      <td style={{ fontSize: 12, color: 'var(--muted)' }}>
                        {u.email || '—'}{u.phone ? ` · ${u.phone}` : ''}
                      </td>
                      <td style={{ fontSize: 12 }}>{formatDateTime(u.createdAt)}</td>
                      <td style={{ fontSize: 12 }}>{formatDateTime(u.lastLoginAt)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <button type="button" className="mini-act danger" onClick={() => handleDeleteCustomer(u)} title="Delete user">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 3: COUPONS CRUD */}
        {tab === 'coupons' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <form className="order-card" onSubmit={handleCreateCoupon}>
              <div>
                <strong style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 15 }}>Create Promo / Festival Coupon</strong>
                <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 2 }}>
                  Active coupons appear automatically on the <strong>Order Kiosk hero banner</strong> &amp; inside <strong>Grovia AI</strong>. Use words like <code>FEST</code>, <code>PONGAL</code>, <code>DIWALI</code>, or <code>NEWYEAR</code> for a gold Festival badge!
                </div>
              </div>
              {couponMsg && <div className="sf-error-box" style={{ margin: 0 }}>{couponMsg}</div>}
              <div className="form-2col" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
                <input
                  className="sf-input"
                  value={couponForm.code}
                  onChange={e => setCouponForm(p => ({ ...p, code: e.target.value.toUpperCase() }))}
                  placeholder="Code (e.g. FEST20)"
                  maxLength={20}
                  required
                />
                <input
                  className="sf-input"
                  value={couponForm.description}
                  onChange={e => setCouponForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="Short description"
                  maxLength={140}
                />
                <select
                  className="sf-select"
                  value={couponForm.discountType}
                  onChange={e => setCouponForm(p => ({ ...p, discountType: e.target.value }))}
                >
                  <option value="percent">Percent (%)</option>
                  <option value="flat">Flat (₹)</option>
                </select>
                <input
                  className="sf-input"
                  type="number"
                  min="1"
                  value={couponForm.discountValue}
                  onChange={e => setCouponForm(p => ({ ...p, discountValue: e.target.value }))}
                  placeholder="Value"
                  required
                />
                <input
                  className="sf-input"
                  type="number"
                  min="0"
                  value={couponForm.minOrder}
                  onChange={e => setCouponForm(p => ({ ...p, minOrder: e.target.value }))}
                  placeholder="Min order ₹"
                />
                <input
                  className="sf-input"
                  type="number"
                  min="0"
                  value={couponForm.maxDiscount}
                  onChange={e => setCouponForm(p => ({ ...p, maxDiscount: e.target.value }))}
                  placeholder="Max off ₹"
                />
              </div>
              <div>
                <button type="submit" className="sf-btn-primary">
                  <Plus size={14} /> Add Coupon
                </button>
              </div>
            </form>

            <div className="coupon-grid">
              {coupons.map(c => {
                const isFest = /fest|diwali|deepavali|pongal|christmas|xmas|new\s*year|holi|eid|onam|navratri|ugadi|vishu|sankranti|holiday|special|season|mega|celebrat|bonanza/i.test(`${c.code} ${c.description}`)
                return (
                <div key={c.id} className="coupon-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span className="coupon-code-big">{c.code}</span>
                    <button
                      type="button"
                      className={`status-chip ${c.isActive ? 'completed' : 'cancelled'}`}
                      style={{ cursor: 'pointer' }}
                      onClick={() => toggleCouponActive(c)}
                    >
                      {c.isActive ? 'Active' : 'Paused'}
                    </button>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className={`kiosk-offer-tag ${isFest ? 'fest' : ''}`}>
                      {isFest ? '🎉 FESTIVAL OFFER' : '🏷️ LIVE OFFER'}
                    </span>
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>{c.description || `${c.discountType === 'percent' ? `${c.discountValue}%` : `₹${c.discountValue}`} OFF`}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text)' }}>
                    Min ₹{c.minOrder}{c.maxDiscount ? ` · Max off ₹${c.maxDiscount}` : ''} · Used <strong>{c.usageCount}</strong>×
                  </div>
                  <div>
                    <button type="button" className="sf-btn-danger" style={{ height: 32, fontSize: 11.5 }} onClick={() => handleDeleteCoupon(c)}>
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
                )
              })}
            </div>
          </div>
        )}

        {/* TAB 4: SECURITY */}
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
                      {allCategoryOptions.map(c => <option key={c} value={c}>{c}</option>)}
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
                    <label>Product Code</label>
                    <input
                      className="sf-input"
                      value={form.productCode}
                      onChange={e => setForm(p => ({ ...p, productCode: e.target.value }))}
                      placeholder="e.g., GM-192"
                      maxLength={32}
                    />
                  </div>
                  <div className="sf-field">
                    <label>Brand</label>
                    <input
                      className="sf-input"
                      value={form.brand}
                      onChange={e => setForm(p => ({ ...p, brand: e.target.value }))}
                      placeholder="e.g., Cadbury, Lay's"
                      maxLength={60}
                    />
                  </div>
                </div>

                <div className="form-2col">
                  <div className="sf-field">
                    <label>Variant / Flavour</label>
                    <input
                      className="sf-input"
                      value={form.variant}
                      onChange={e => setForm(p => ({ ...p, variant: e.target.value }))}
                      placeholder="e.g., Classic Salted, Silk"
                      maxLength={80}
                    />
                  </div>
                  <div className="sf-field">
                    <label>Subcategory</label>
                    <input
                      className="sf-input"
                      value={form.subcategory}
                      onChange={e => setForm(p => ({ ...p, subcategory: e.target.value }))}
                      placeholder="Optional"
                      maxLength={60}
                    />
                  </div>
                </div>

                <div className="form-3col">
                  <div className="sf-field">
                    <label>Selling Price (₹)</label>
                    <input
                      className="sf-input"
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.price}
                      onChange={e => setForm(p => ({ ...p, price: e.target.value }))}
                      placeholder="Leave blank if unset"
                    />
                  </div>
                  <div className="sf-field">
                    <label>MRP / Original (₹)</label>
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
                  <div className="sf-field">
                    <label>Discount (%)</label>
                    <input
                      className="sf-input"
                      type="number"
                      min="0"
                      max="90"
                      value={previewDiscount > 0 ? String(previewDiscount) : ''}
                      onChange={e => handleFormDiscountChange(e.target.value)}
                      placeholder="0–90%"
                    />
                  </div>
                </div>

                <div className="form-2col">
                  <div className="sf-field">
                    <label>Stock Qty</label>
                    <input
                      className="sf-input"
                      type="number"
                      min="0"
                      value={form.stock}
                      onChange={e => setForm(p => ({ ...p, stock: e.target.value }))}
                      placeholder="Leave blank if unset"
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
                  <label>Optional Image URL (/products/... or https://…)</label>
                  <input
                    className="sf-input"
                    value={form.imageUrl}
                    onChange={e => setForm(p => ({ ...p, imageUrl: e.target.value }))}
                    placeholder="Leave blank to show Image unavailable"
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
                  <div className={`product-visual ${getProductTheme(form.category).cls}`}>
                    <ProductIcon product={form} size="card" />
                    {form.badge && <span className="prod-badge-tl">{form.badge}</span>}
                    {previewDiscount > 0 && <span className="prod-discount-tr">{previewDiscount}% OFF</span>}
                  </div>
                  <div className="product-body">
                    <div className="prod-meta-row">
                      <span className="prod-cat">{form.brand ? `${form.brand} · ` : ''}{form.category}</span>
                      <span className="prod-stock-pill">{form.stock !== '' ? `${form.stock} in stock` : 'Stock unset'}</span>
                    </div>
                    <h3 className="product-name">{form.name || 'Product Name'}</h3>
                    <p className="product-desc">{form.description || form.variant || 'Short product description…'}</p>
                    <div className="product-footer">
                      <div className="price-stack">
                        {form.price !== '' && previewPrice > 0 ? (
                          <>
                            {previewMrp > previewPrice && (
                              <span className="price-mrp">₹{previewMrp.toFixed(0)}</span>
                            )}
                            <span className="price-now">
                              ₹{previewPrice.toFixed(0)}
                              <span className="price-unit"> / {form.unit || 'pc'}</span>
                            </span>
                          </>
                        ) : (
                          <span className="price-unset">Price not set</span>
                        )}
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

      {/* BILL / INVOICE MODAL */}
      {billOrder && (
        <BillModal
          order={billOrder}
          onClose={() => setBillOrder(null)}
        />
      )}
    </div>
  )
}
