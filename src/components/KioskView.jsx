import { useState, useMemo, useEffect, useCallback } from 'react'
import {
  Search, Plus, Minus, ShoppingBag, Trash2,
  Sparkles, RefreshCw, X, ArrowRight, Flame, Package, Tag,
  ChevronLeft, ChevronRight, Check
} from 'lucide-react'
import BillModal from './BillModal'
import PaymentQrModal from './PaymentQrModal'
import { getDiscountInfo, getCartMrpSavings } from '../utils/discounts'
import ProductIcon, { getProductTheme } from './ProductIcon'
import { sortCategoriesByAisle, sortProductsSupermarket, getCategoryDisplayLabel, normalizeSearchText } from '../utils/supermarketOrder'

const FESTIVAL_REGEX = /fest|diwali|deepavali|pongal|christmas|xmas|new\s*year|holi|eid|onam|navratri|ugadi|vishu|sankranti|holiday|special|season|mega|celebrat|bonanza/i

function isFestivalCoupon(coupon) {
  return FESTIVAL_REGEX.test(`${coupon?.code || ''} ${coupon?.description || ''}`)
}

function formatCouponDiscount(coupon) {
  if (!coupon) return ''
  return coupon.discountType === 'percent'
    ? `${Number(coupon.discountValue)}% OFF`
    : `₹${Number(coupon.discountValue)} OFF`
}

function getVisualClass(category) {
  const c = String(category || '').toLowerCase()
  if (c.includes('combo')) return 'vis-combo'
  if (c.includes('produce') || c.includes('veg') || c.includes('fruit')) return 'vis-produce'
  if (c.includes('dairy') || c.includes('egg')) return 'vis-dairy'
  if (c.includes('pantry') || c.includes('grain') || c.includes('spice')) return 'vis-pantry'
  if (c.includes('bakery') || c.includes('breakfast')) return 'vis-bakery'
  if (c.includes('snack') || c.includes('drink') || c.includes('beverage') || c.includes('juice')) return 'vis-snacks'
  return 'vis-produce'
}

export default function KioskView({
  apiBase,
  products,
  loadingProducts,
  onRefreshProducts,
  cart,
  onAddToCart,
  onUpdateQty,
  onSelectProduct,
  onClearCart,
  onOrderPlaced,
  onAskGrovia,
  authUser,
  autoOpenCartTick = 0,
  showToast
}) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [sortBy, setSortBy] = useState('aisle')
  const [onlyInStock, setOnlyInStock] = useState(false)
  const [onlyDiscounted, setOnlyDiscounted] = useState(false)
  const [visibleCount, setVisibleCount] = useState(48)
  const [orderType, setOrderType] = useState('In-Store')
  const [paymentMethod, setPaymentMethod] = useState('UPI')
  const [customerName, setCustomerName] = useState(() => authUser?.fullName || '')
  const [customerPhone, setCustomerPhone] = useState(() => authUser?.phone || '')

  useEffect(() => {
    setVisibleCount(48)
  }, [search, category, onlyInStock, onlyDiscounted, sortBy])

  useEffect(() => {
    if (authUser?.fullName && !customerName) setCustomerName(authUser.fullName)
    if (authUser?.phone && !customerPhone) setCustomerPhone(authUser.phone)
  }, [authUser])
  const [notes, setNotes] = useState('')
  const [availableCoupons, setAvailableCoupons] = useState([])
  const [activeOfferIdx, setActiveOfferIdx] = useState(0)
  const [offerPaused, setOfferPaused] = useState(false)
  const [couponInput, setCouponInput] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState(null)
  const [couponError, setCouponError] = useState('')
  const [checkingCoupon, setCheckingCoupon] = useState(false)
  const [placing, setPlacing] = useState(false)
  const [paymentSession, setPaymentSession] = useState(null)
  const [receipt, setReceipt] = useState(null)
  const [mobileCartOpen, setMobileCartOpen] = useState(false)
  const [showCustomerBox, setShowCustomerBox] = useState(false)
  const [showPromoBox, setShowPromoBox] = useState(false)

  useEffect(() => {
    if (autoOpenCartTick > 0) setMobileCartOpen(true)
  }, [autoOpenCartTick])

  const loadCoupons = useCallback(() => {
    fetch(`${apiBase}/api/coupons`)
      .then(r => r.json())
      .then(d => {
        if (d?.ok && Array.isArray(d.coupons)) {
          setAvailableCoupons(d.coupons)
          setActiveOfferIdx(0)
        }
      })
      .catch(() => {})
  }, [apiBase])

  useEffect(() => {
    loadCoupons()
  }, [loadCoupons])

  useEffect(() => {
    if (availableCoupons.length <= 1 || offerPaused) return
    const timer = setInterval(() => {
      setActiveOfferIdx(prev => (prev + 1) % availableCoupons.length)
    }, 4500)
    return () => clearInterval(timer)
  }, [availableCoupons.length, offerPaused])

  const activeOffer = availableCoupons.length > 0
    ? availableCoupons[activeOfferIdx % availableCoupons.length]
    : null

  const categories = useMemo(() => {
    const counts = new Map()
    for (const p of products) {
      counts.set(p.category, (counts.get(p.category) || 0) + 1)
    }
    const sorted = sortCategoriesByAisle(
      Array.from(counts.entries()).map(([name, count]) => ({ name, count }))
    )
    return [
      { name: 'All', count: products.length },
      ...sorted
    ]
  }, [products])

  const cartMap = useMemo(() => {
    const m = new Map()
    for (const item of cart) m.set(item.product.id, item.qty)
    return m
  }, [cart])

  const filteredProducts = useMemo(() => {
    const q = normalizeSearchText(search)
    const list = products.filter(p => {
      if (category !== 'All' && p.category !== category) return false
      if (onlyInStock && (!p.isAvailable || (p.stock !== null && p.stock !== undefined && p.stock <= 0))) return false
      if (onlyDiscounted && !getDiscountInfo(p).hasDiscount) return false
      if (q) {
        const hay = normalizeSearchText(`${p.productCode || ''} ${p.brand || ''} ${p.name} ${p.variant || ''} ${p.category} ${p.subcategory || ''} ${p.description}`)
        if (!hay.includes(q)) return false
      }
      return true
    })

    if (sortBy === 'discount-desc') {
      return [...list].sort((a, b) => getDiscountInfo(b).percent - getDiscountInfo(a).percent || getDiscountInfo(b).savings - getDiscountInfo(a).savings)
    }
    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => Number(a.price ?? 9999999) - Number(b.price ?? 9999999))
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => Number(b.price ?? -1) - Number(a.price ?? -1))
    }
    if (sortBy === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name))
    return sortProductsSupermarket(list)
  }, [products, category, onlyInStock, onlyDiscounted, search, sortBy])

  const mrpSavings = useMemo(() => getCartMrpSavings(cart), [cart])
  const hasAnyPrices = useMemo(() => products.some(p => p.price !== null && p.price !== undefined && Number(p.price) > 0), [products])
  const discountedCount = useMemo(() => products.filter(p => p.price !== null && p.price > 0 && getDiscountInfo(p).hasDiscount).length, [products])

  const subtotal = useMemo(
    () => Math.round(cart.reduce((s, item) => s + Number(item.product?.price || 0) * item.qty, 0) * 100) / 100,
    [cart]
  )
  const discountAmount = useMemo(() => {
    if (!appliedCoupon || subtotal < Number(appliedCoupon.minOrder || 0)) return 0
    let d = appliedCoupon.discountType === 'percent'
      ? (subtotal * appliedCoupon.discountValue) / 100
      : appliedCoupon.discountValue
    if (appliedCoupon.maxDiscount !== null && appliedCoupon.maxDiscount > 0) {
      d = Math.min(d, appliedCoupon.maxDiscount)
    }
    return Math.round(Math.min(d, subtotal) * 100) / 100
  }, [appliedCoupon, subtotal])

  const grandTotal = useMemo(() => Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100), [subtotal, discountAmount])
  const totalUnits = useMemo(() => cart.reduce((s, item) => s + (item.qty > 0 ? 1 : 0), 0), [cart])

  const unpricedCount = useMemo(
    () => cart.filter(i => i.product?.price === null || i.product?.price === undefined || Number(i.product.price) <= 0).length,
    [cart]
  )

  const comboDeal = useMemo(() => {
    const inStock = products.filter(p => p.isAvailable && (p.stock === null || p.stock === undefined || p.stock > 0))
    return sortProductsSupermarket(inStock)[0] || null
  }, [products])

  async function applyCouponCode(codeOverride) {
    const code = String(codeOverride ?? couponInput).trim().toUpperCase()
    if (!code) return
    setCheckingCoupon(true)
    setCouponError('')
    try {
      const res = await fetch(`${apiBase}/api/coupons/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotal })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Invalid coupon')
      setAppliedCoupon(data.coupon)
      setCouponInput(data.coupon.code)
      showToast(`Applied ${data.coupon.code} — saved ₹${data.discountAmount.toFixed(0)}!`)
    } catch (err) {
      setAppliedCoupon(null)
      setCouponError(err.message)
    } finally {
      setCheckingCoupon(false)
    }
  }

  function removeCoupon() {
    setAppliedCoupon(null)
    setCouponInput('')
    setCouponError('')
  }

  async function handlePlaceOrder() {
    if (cart.length === 0 || placing) return
    setPlacing(true)
    try {
      const activeCouponCode = appliedCoupon && subtotal >= Number(appliedCoupon.minOrder || 0) ? appliedCoupon.code : ''
      const payload = {
        customerName: customerName.trim() || 'Walk-in Guest',
        customerPhone: customerPhone.trim(),
        orderType: paymentMethod === 'Pay on Delivery' ? 'Delivery' : orderType,
        paymentMethod,
        couponCode: activeCouponCode,
        notes: notes.trim(),
        items: cart.map(item => ({ productId: item.product.id, qty: item.qty }))
      }

      if (paymentMethod === 'Pay on Delivery') {
        const res = await fetch(`${apiBase}/api/orders`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || 'Could not place order')
        setReceipt(data.order)
        onClearCart()
        setNotes('')
        removeCoupon()
        setMobileCartOpen(false)
        onOrderPlaced?.(data.order)
        onRefreshProducts?.()
        showToast(`Order placed (Pay on Delivery)! Bill ${data.order.invoiceNumber} ready!`)
        return
      }

      const res = await fetch(`${apiBase}/api/payments/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not start payment')

      setPaymentSession(data.session)
      setMobileCartOpen(false)
      showToast('Scan the QR code below the bill to pay!')
    } catch (err) {
      showToast(err.message || 'Could not place order')
    } finally {
      setPlacing(false)
    }
  }

  function handlePaymentSuccess(order) {
    setPaymentSession(null)
    setReceipt(order)
    onClearCart()
    setNotes('')
    removeCoupon()
    onOrderPlaced?.(order)
    onRefreshProducts?.()
    showToast(`Payment successful! Bill ${order.invoiceNumber} generated!`)
  }

  function handleHeroCouponClick(coupon) {
    if (!coupon) return
    setCouponInput(coupon.code)
    setCouponError('')
    setShowPromoBox(true)
    if (cart.length > 0 && unpricedCount === 0 && subtotal >= Number(coupon.minOrder || 0)) {
      applyCouponCode(coupon.code)
      return
    }
    navigator.clipboard?.writeText(coupon.code).catch(() => {})
    if (unpricedCount > 0) {
      showToast(`Code ${coupon.code} copied! Some items in your bag don't have prices set yet.`)
    } else if (cart.length === 0) {
      showToast(`Code ${coupon.code} copied! Add ₹${coupon.minOrder || 0}+ to apply.`)
    } else {
      const need = Math.max(1, Math.ceil(Number(coupon.minOrder || 0) - subtotal))
      showToast(`Code ${coupon.code} copied! Add ₹${need} more to unlock.`)
    }
  }

  function handleAskGroviaFromCart() {
    if (cart.length === 0) {
      onAskGrovia('Suggest popular grocery items from our live store catalog.')
      return
    }
    const listText = cart.map(i => `${i.qty}× ${i.product.name}`).join(', ')
    if (unpricedCount > 0) {
      onAskGrovia(`I have ${listText} in my kiosk bag (prices are not set yet for ${unpricedCount} item(s)). Tell me about these products and suggest complementary items from the store!`)
    } else {
      onAskGrovia(`I have ${listText} (₹${grandTotal}) in my kiosk cart. Suggest recipes I can make and any missing essentials from the store!`)
    }
  }

  return (
    <div className="sf-shell">
      <div className="kiosk-layout">
        {/* LEFT: SELF-ORDER CATALOG */}
        <div className="kiosk-main">
          <div className="kiosk-scroll">
            {/* HERO BANNER */}
            <div className="kiosk-hero">
              <div className="kiosk-hero-copy">
                <div className="kiosk-hero-badge"><Flame size={11} /> SELF-ORDER TOUCH DISPLAY · LIVE STORE CATALOG</div>
                <h2>Tap. Fill Your Basket. Order Fresh.</h2>
                <p>
                  Built for in-store touchscreens — query products with Grovia AI, tap to add,
                  and pay via QR code or Pay on Delivery with zero GST billing.
                </p>
                <div className="kiosk-hero-actions">
                  {comboDeal && (
                    <button
                      type="button"
                      className="sf-btn-primary"
                      onClick={() => { onAddToCart(comboDeal); showToast(`Added ${comboDeal.name}`) }}
                    >
                      <Plus size={15} /> Quick Add: {comboDeal.name}{comboDeal.price ? ` (₹${comboDeal.price})` : ''}
                    </button>
                  )}
                  <button
                    type="button"
                    className="sf-btn-secondary"
                    onClick={() => onAskGrovia('What are the best deals, festival offers, and coupons in the GrocerMind store right now?')}
                  >
                    <Sparkles size={14} /> Ask Grovia for Deals
                  </button>
                </div>
              </div>

              {/* LIVE FESTIVAL & DAILY OFFERS SPOTLIGHT (fills circled hero area) */}
              <div
                className={`kiosk-offers-card ${activeOffer && isFestivalCoupon(activeOffer) ? 'is-festival' : ''}`}
                onMouseEnter={() => setOfferPaused(true)}
                onMouseLeave={() => setOfferPaused(false)}
              >
                {activeOffer ? (
                  <>
                    <div className="kiosk-offer-top">
                      <span className={`kiosk-offer-tag ${isFestivalCoupon(activeOffer) ? 'fest' : ''}`}>
                        {isFestivalCoupon(activeOffer) ? '🎉 FESTIVAL OFFER' : '🏷️ LIVE OFFER'}
                      </span>
                      {availableCoupons.length > 1 && (
                        <div className="kiosk-offer-nav">
                          <button
                            type="button"
                            aria-label="Previous offer"
                            onClick={() => setActiveOfferIdx(prev => (prev - 1 + availableCoupons.length) % availableCoupons.length)}
                          >
                            <ChevronLeft size={13} />
                          </button>
                          <button
                            type="button"
                            aria-label="Next offer"
                            onClick={() => setActiveOfferIdx(prev => (prev + 1) % availableCoupons.length)}
                          >
                            <ChevronRight size={13} />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="kiosk-offer-value">{formatCouponDiscount(activeOffer)}</div>
                    <div className="kiosk-offer-desc">
                      {activeOffer.description || `Min order ₹${activeOffer.minOrder}${activeOffer.maxDiscount ? ` · Max off ₹${activeOffer.maxDiscount}` : ''}`}
                    </div>

                    <div className="kiosk-offer-bottom">
                      <span className="kiosk-offer-code">
                        <Tag size={11} /> {activeOffer.code}
                      </span>
                      <button
                        type="button"
                        className={`kiosk-offer-apply ${appliedCoupon?.code === activeOffer.code ? 'is-applied' : ''}`}
                        onClick={() => handleHeroCouponClick(activeOffer)}
                      >
                        {appliedCoupon?.code === activeOffer.code
                          ? <><Check size={12} /> Applied</>
                          : cart.length > 0 && subtotal >= Number(activeOffer.minOrder || 0)
                            ? 'Apply'
                            : 'Use Code'}
                      </button>
                    </div>

                    {availableCoupons.length > 1 && (
                      <div className="kiosk-offer-dots">
                        {availableCoupons.map((c, idx) => (
                          <button
                            key={c.id}
                            type="button"
                            className={idx === (activeOfferIdx % availableCoupons.length) ? 'active' : ''}
                            aria-label={`Show offer ${c.code}`}
                            onClick={() => setActiveOfferIdx(idx)}
                          />
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="kiosk-offer-empty">
                    <span className="kiosk-offer-tag">🏷️ DEALS &amp; OFFERS</span>
                    <strong>Fresh prices daily</strong>
                    <small>Festival coupons &amp; special promos appear here automatically.</small>
                  </div>
                )}
              </div>

              <div className="kiosk-hero-art" aria-hidden="true">
                <ProductIcon product={comboDeal || { name: 'Carrot', category: 'Fresh Vegetables' }} size="card" />
              </div>
            </div>

            {/* SEARCH & FILTER BAR */}
            <div className="kiosk-toolbar">
              <div className="sf-search">
                <Search size={16} />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search groceries…"
                />
                {search && (
                  <button type="button" className="mini-icon-btn" onClick={() => setSearch('')}>
                    <X size={14} />
                  </button>
                )}
              </div>

              <select className="sf-select" value={sortBy} onChange={e => setSortBy(e.target.value)}>
                <option value="aisle">Sort: Supermarket Aisles</option>
                {discountedCount > 0 && <option value="discount-desc">Biggest Discount</option>}
                {hasAnyPrices && <option value="price-asc">Price: Low → High</option>}
                {hasAnyPrices && <option value="price-desc">Price: High → Low</option>}
                <option value="name">Name: A → Z</option>
              </select>

              {discountedCount > 0 && (
                <button
                  type="button"
                  className={`sf-btn-secondary ${onlyDiscounted ? 'active' : ''}`}
                  style={onlyDiscounted ? { borderColor: 'var(--gold)', color: 'var(--gold)' } : undefined}
                  onClick={() => setOnlyDiscounted(p => !p)}
                >
                  <Tag size={13} /> {onlyDiscounted ? `Deals (${discountedCount}) ✓` : `Deals (${discountedCount})`}
                </button>
              )}

              <button
                type="button"
                className={`sf-btn-secondary ${onlyInStock ? 'active' : ''}`}
                style={onlyInStock ? { borderColor: 'var(--green)', color: 'var(--green)' } : undefined}
                onClick={() => setOnlyInStock(p => !p)}
              >
                In Stock Only
              </button>

              <button type="button" className="sf-btn-secondary" onClick={() => { onRefreshProducts?.(); loadCoupons() }} title="Refresh live catalog & offers">
                <RefreshCw size={14} className={loadingProducts ? 'send-spinner' : ''} /> Refresh
              </button>
            </div>

            {/* CATEGORY PILLS */}
            <div className="sf-pill-row">
              {categories.map(cat => (
                <button
                  key={cat.name}
                  type="button"
                  className={`sf-cat-pill ${category === cat.name ? 'active' : ''}`}
                  onClick={() => setCategory(cat.name)}
                >
                  <span>{getCategoryDisplayLabel(cat.name)}</span>
                  <span className="sf-cat-count">{cat.count}</span>
                </button>
              ))}
            </div>

            {/* PRODUCT GRID */}
            {loadingProducts && products.length === 0 ? (
              <div className="empty-state">
                <Package size={32} style={{ color: 'var(--green)' }} />
                <h3>Loading live catalog…</h3>
                <p>Fetching product details and availability.</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="empty-state">
                <Search size={30} style={{ color: 'var(--muted)' }} />
                <h3>No matching products</h3>
                <p>Try clearing filters or add new items from the Admin console.</p>
                <button type="button" className="sf-btn-secondary" onClick={() => { setSearch(''); setCategory('All'); setOnlyInStock(false); setOnlyDiscounted(false); setSortBy('aisle') }}>
                  Reset Filters
                </button>
              </div>
            ) : (
              <>
              <div className="kiosk-grid">
                {filteredProducts.slice(0, visibleCount).map(product => {
                  const inCartQty = cartMap.get(product.id) || 0
                  const hasPrice = product.price !== null && product.price !== undefined && Number(product.price) > 0
                  const hasStock = product.stock !== null && product.stock !== undefined
                  const out = !product.isAvailable || (hasStock && product.stock <= 0)
                  const low = !out && hasStock && product.stock <= 12
                  const disc = hasPrice ? getDiscountInfo(product) : { hasDiscount: false, percent: 0, mrp: 0, savings: 0 }
                  const code = product.productCode || `GM-${String(product.id).padStart(3, '0')}`

                  return (
                    <article
                      key={product.id}
                      className={`product-card is-clickable ${out ? 'is-out' : ''}`}
                      onClick={() => onSelectProduct?.(product)}
                      title="Click to inspect product details & add to bag"
                    >
                      <div className="product-visual prod-clean-frame">
                        <ProductIcon product={product} size="card" />
                        <span className="prod-id-tl">{code}</span>
                        {disc.hasDiscount && <span className="prod-discount-tr">{disc.percent}% OFF</span>}
                      </div>

                      <div className="product-body">
                        <div className="prod-meta-row">
                          <span className="prod-cat">{product.brand || product.category}</span>
                          {product.variant && <span className="prod-variant-chip">{product.variant}</span>}
                        </div>

                        <h3 className="product-name">{product.name}</h3>
                        <p className="product-desc">{product.category}{product.subcategory && product.subcategory !== product.category ? ` · ${product.subcategory}` : ''}</p>

                        <div className="product-footer" onClick={e => e.stopPropagation()}>
                          <div className="price-stack">
                            {hasPrice ? (
                              <>
                                {disc.hasDiscount && (
                                  <span className="price-mrp-row">
                                    <span className="price-mrp">₹{disc.mrp.toFixed(0)}</span>
                                    <span className="prod-save-pill">Save ₹{disc.savings.toFixed(0)}</span>
                                  </span>
                                )}
                                <span className="price-now">
                                  ₹{Number(product.price).toFixed(0)}
                                  {product.unit && <span className="price-unit"> / {product.unit}</span>}
                                </span>
                              </>
                            ) : (
                              <span className="price-unset">Price not set</span>
                            )}
                          </div>

                          {inCartQty > 0 ? (
                            <div className="qty-stepper">
                              <button type="button" onClick={() => onUpdateQty(product.id, inCartQty - 1)} aria-label="Decrease">
                                <Minus size={14} />
                              </button>
                              <span>{inCartQty}</span>
                              <button
                                type="button"
                                onClick={() => onUpdateQty(product.id, inCartQty + 1)}
                                disabled={hasStock && inCartQty >= product.stock}
                                aria-label="Increase"
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="kiosk-add-btn"
                              disabled={out}
                              onClick={() => onAddToCart(product)}
                            >
                              {out ? 'Sold Out' : <><Plus size={14} /> Add</>}
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
              {filteredProducts.length > visibleCount && (
                <div style={{ display: 'flex', justifyContent: 'center', gap: 10, padding: '18px 0 8px' }}>
                  <button
                    type="button"
                    className="sf-btn-primary"
                    onClick={() => setVisibleCount(c => c + 48)}
                  >
                    Load More Products ({filteredProducts.length - visibleCount} remaining)
                  </button>
                  <button
                    type="button"
                    className="sf-btn-secondary"
                    onClick={() => setVisibleCount(filteredProducts.length)}
                  >
                    Show All ({filteredProducts.length})
                  </button>
                </div>
              )}
              </>
            )}
          </div>
        </div>

        {/* MOBILE BACKDROP */}
        <div className={`cart-backdrop ${mobileCartOpen ? 'show' : ''}`} onClick={() => setMobileCartOpen(false)} />

        {/* RIGHT: PERSISTENT KFC-STYLE ORDER BAG */}
        <aside className={`kiosk-cart ${mobileCartOpen ? 'open' : ''}`}>
          <div className="cart-head">
            <div className="cart-title">
              <ShoppingBag size={18} style={{ color: 'var(--green)' }} />
              <span>Your Bag</span>
              <span className="cart-count-pill">{totalUnits}</span>
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              {cart.length > 0 && (
                <button type="button" className="mini-icon-btn" onClick={onClearCart} title="Clear bag">
                  <Trash2 size={14} />
                </button>
              )}
              <button
                type="button"
                className="icon-button mobile-close"
                style={{ width: 28, height: 28 }}
                onClick={() => setMobileCartOpen(false)}
              >
                <X size={15} />
              </button>
            </div>
          </div>

          <div className="cart-items">
            {cart.length === 0 ? (
              <div className="cart-empty">
                <div className="cart-empty-icon"><ShoppingBag size={26} /></div>
                <strong>Your bag is empty</strong>
                <p>Tap <strong>+ Add</strong> on any supermarket product to start your order.</p>
              </div>
            ) : (
              cart.map(({ product, qty }) => (
                <div key={product.id} className="cart-row">
                  <ProductIcon product={product} size="sm" />
                  <div className="cart-row-info">
                    <div className="cart-row-name">{product.name}</div>
                    <div className="cart-row-sub">{product.price ? `₹${product.price}${product.unit ? ` / ${product.unit}` : ''}` : (product.variant || product.brand || 'Price not set')}</div>
                  </div>
                  <div className="cart-row-right">
                    <span className="cart-row-total">{product.price ? `₹${(Number(product.price) * qty).toFixed(0)}` : '—'}</span>
                    <div className="qty-stepper sm">
                      <button type="button" onClick={() => onUpdateQty(product.id, qty - 1)}><Minus size={11} /></button>
                      <span>{qty}</span>
                      <button type="button" onClick={() => onUpdateQty(product.id, qty + 1)} disabled={product.stock !== null && product.stock !== undefined && qty >= product.stock}>
                        <Plus size={11} />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="cart-footer">
            <div className="cart-opt-row">
              <button
                type="button"
                className={`cart-opt-chip ${showCustomerBox || customerName || customerPhone ? 'active' : ''}`}
                onClick={() => setShowCustomerBox(v => !v)}
              >
                {customerName ? customerName : '+ Name / Phone'}
              </button>
              <button
                type="button"
                className={`cart-opt-chip ${showPromoBox || appliedCoupon ? 'active' : ''}`}
                onClick={() => setShowPromoBox(v => !v)}
              >
                <Tag size={11} />
                {appliedCoupon ? `${appliedCoupon.code} (−₹${discountAmount.toFixed(0)})` : 'Promo Code'}
              </button>
            </div>

            {showCustomerBox && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                <input
                  className="cart-input"
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  placeholder="Name (optional)"
                  maxLength={60}
                />
                <input
                  className="cart-input"
                  value={customerPhone}
                  onChange={e => setCustomerPhone(e.target.value)}
                  placeholder="Phone (for bill)"
                  maxLength={20}
                />
              </div>
            )}

            {showPromoBox && (
              <>
                <div className="coupon-box">
                  <input
                    className="cart-input"
                    value={couponInput}
                    onChange={e => { setCouponInput(e.target.value.toUpperCase()); setCouponError('') }}
                    placeholder="Promo code (FRESH10)"
                    maxLength={20}
                  />
                  {appliedCoupon ? (
                    <button type="button" className="coupon-apply-btn" style={{ color: 'var(--danger)', borderColor: 'rgba(248,113,113,0.4)' }} onClick={removeCoupon}>
                      Remove
                    </button>
                  ) : (
                    <button type="button" className="coupon-apply-btn" disabled={checkingCoupon || cart.length === 0} onClick={() => applyCouponCode()}>
                      <Tag size={11} /> Apply
                    </button>
                  )}
                </div>

                {availableCoupons.length > 0 && cart.length > 0 && (
                  <div className="coupon-chips">
                    {availableCoupons.slice(0, 3).map(c => (
                      <button
                        key={c.id}
                        type="button"
                        className={`coupon-chip ${appliedCoupon?.code === c.code ? 'active' : ''}`}
                        onClick={() => applyCouponCode(c.code)}
                        title={c.description}
                      >
                        {c.code}
                      </button>
                    ))}
                  </div>
                )}

                {couponError && (
                  <div style={{ fontSize: 10.5, color: 'var(--danger)', fontWeight: 600 }}>{couponError}</div>
                )}
              </>
            )}

            <div className="pay-row" role="group" aria-label="Payment method">
              {['UPI', 'Card', 'Cash', 'Pay on Delivery'].map(pm => (
                <button
                  key={pm}
                  type="button"
                  className={`pay-opt ${paymentMethod === pm ? 'active' : ''}`}
                  onClick={() => {
                    setPaymentMethod(pm)
                    if (pm === 'Pay on Delivery') setOrderType('Delivery')
                  }}
                >
                  {pm}
                </button>
              ))}
            </div>

            <div className="bill-lines">
              {mrpSavings > 0 && (
                <div className="bill-row disc">
                  <span>MRP Savings</span>
                  <span>− ₹{mrpSavings.toFixed(2)}</span>
                </div>
              )}
              <div className="bill-row">
                <span>Subtotal</span>
                <span>{unpricedCount > 0 ? (subtotal > 0 ? `₹${subtotal.toFixed(2)}+` : 'Pending') : `₹${subtotal.toFixed(2)}`}</span>
              </div>
              {discountAmount > 0 && (
                <div className="bill-row disc">
                  <span>Coupon ({appliedCoupon?.code})</span>
                  <span>− ₹{discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="bill-row total">
                <span>Total</span>
                <span>{unpricedCount > 0 ? 'Price not set' : `₹${grandTotal.toFixed(2)}`}</span>
              </div>
            </div>

            <button
              type="button"
              className="place-order-btn"
              disabled={cart.length === 0 || placing || unpricedCount > 0}
              title={unpricedCount > 0 ? 'Prices are not set yet for some items in your bag' : undefined}
              onClick={handlePlaceOrder}
            >
              {placing
                ? 'Processing…'
                : unpricedCount > 0
                  ? <>Prices Pending ({unpricedCount} item{unpricedCount === 1 ? '' : 's'})</>
                  : paymentMethod === 'Pay on Delivery'
                    ? <>Place Order (Pay on Delivery) · ₹{grandTotal.toFixed(0)} <ArrowRight size={16} /></>
                    : <>Place Order &amp; Show QR · ₹{grandTotal.toFixed(0)} <ArrowRight size={16} /></>}
            </button>

            <button type="button" className="ask-ai-link-btn" onClick={handleAskGroviaFromCart}>
              <Sparkles size={13} /> {cart.length > 0 ? 'Ask Grovia about my cart' : 'Ask Grovia to build a combo'}
            </button>
          </div>
        </aside>
      </div>

      {/* MOBILE FLOATING CART BUTTON */}
      <button type="button" className="mobile-cart-fab" onClick={() => setMobileCartOpen(true)}>
        <ShoppingBag size={16} />
        <span>{unpricedCount > 0 ? `Bag (${totalUnits}) · Pending` : `Bag (${totalUnits}) · ₹${grandTotal.toFixed(0)}`}</span>
      </button>

      {/* BILL & SCANNABLE MOBILE QR PAYMENT MODAL */}
      {paymentSession && (
        <PaymentQrModal
          apiBase={apiBase}
          session={paymentSession}
          onPaid={handlePaymentSuccess}
          onCancel={() => setPaymentSession(null)}
          showToast={showToast}
        />
      )}

      {/* BILL / INVOICE CONFIRMATION MODAL */}
      {receipt && (
        <BillModal
          order={receipt}
          isFreshOrder
          onClose={() => setReceipt(null)}
          onNewOrder={() => setReceipt(null)}
        />
      )}
    </div>
  )
}
