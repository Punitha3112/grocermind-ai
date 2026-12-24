import { useState, useMemo } from 'react'
import {
  Search, Plus, Minus, ShoppingBag, Trash2, CheckCircle2,
  Sparkles, RefreshCw, X, Printer, ArrowRight, Flame, Package
} from 'lucide-react'

function getVisualClass(category) {
  const c = String(category || '').toLowerCase()
  if (c.includes('combo')) return 'vis-combo'
  if (c.includes('produce') || c.includes('veg') || c.includes('fruit')) return 'vis-produce'
  if (c.includes('dairy') || c.includes('egg')) return 'vis-dairy'
  if (c.includes('pantry') || c.includes('grain')) return 'vis-pantry'
  if (c.includes('bakery') || c.includes('breakfast')) return 'vis-bakery'
  if (c.includes('snack') || c.includes('drink')) return 'vis-snacks'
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
  onClearCart,
  onOrderPlaced,
  onAskGrovia,
  onViewHistory,
  showToast
}) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [sortBy, setSortBy] = useState('featured')
  const [onlyInStock, setOnlyInStock] = useState(false)
  const [orderType, setOrderType] = useState('Pickup')
  const [customerName, setCustomerName] = useState('')
  const [notes, setNotes] = useState('')
  const [placing, setPlacing] = useState(false)
  const [receipt, setReceipt] = useState(null)
  const [mobileCartOpen, setMobileCartOpen] = useState(false)

  const categories = useMemo(() => {
    const counts = new Map()
    for (const p of products) {
      counts.set(p.category, (counts.get(p.category) || 0) + 1)
    }
    return [
      { name: 'All', count: products.length },
      ...Array.from(counts.entries()).map(([name, count]) => ({ name, count }))
    ]
  }, [products])

  const cartMap = useMemo(() => {
    const m = new Map()
    for (const item of cart) m.set(item.product.id, item.qty)
    return m
  }, [cart])

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = products.filter(p => {
      if (category !== 'All' && p.category !== category) return false
      if (onlyInStock && (!p.isAvailable || p.stock <= 0)) return false
      if (q) {
        const hay = `${p.name} ${p.category} ${p.description} ${p.badge}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price
      if (sortBy === 'price-desc') return b.price - a.price
      if (sortBy === 'name') return a.name.localeCompare(b.name)
      return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0)
    })
  }, [products, category, onlyInStock, search, sortBy])

  const subtotal = useMemo(
    () => Math.round(cart.reduce((s, item) => s + item.product.price * item.qty, 0) * 100) / 100,
    [cart]
  )
  const tax = useMemo(() => Math.round(subtotal * 0.05 * 100) / 100, [subtotal])
  const grandTotal = useMemo(() => Math.round((subtotal + tax) * 100) / 100, [subtotal, tax])
  const totalUnits = useMemo(() => cart.reduce((s, item) => s + item.qty, 0), [cart])

  const comboDeal = useMemo(
    () => products.find(p => p.isFeatured && p.isAvailable && p.stock > 0) || null,
    [products]
  )

  async function handlePlaceOrder() {
    if (cart.length === 0 || placing) return
    setPlacing(true)
    try {
      const res = await fetch(`${apiBase}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim() || 'Walk-in Guest',
          orderType,
          notes: notes.trim(),
          items: cart.map(item => ({ productId: item.product.id, qty: item.qty }))
        })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Order failed')

      setReceipt(data.order)
      onClearCart()
      setNotes('')
      setMobileCartOpen(false)
      onOrderPlaced?.(data.order)
      onRefreshProducts?.()
      showToast(`Order ${data.order.orderCode} placed!`)
    } catch (err) {
      showToast(err.message || 'Could not place order')
    } finally {
      setPlacing(false)
    }
  }

  function handleAskGroviaFromCart() {
    if (cart.length === 0) {
      onAskGrovia('Suggest a smart ₹500 grocery combo from our live store catalog.')
      return
    }
    const listText = cart.map(i => `${i.qty}× ${i.product.name}`).join(', ')
    onAskGrovia(`I have ${listText} (₹${grandTotal}) in my kiosk cart. Suggest recipes I can make and any missing essentials from the store!`)
  }

  return (
    <div className="sf-shell">
      <div className="kiosk-layout">
        {/* LEFT: SELF-ORDER CATALOG */}
        <div className="kiosk-main">
          <div className="kiosk-scroll">
            {/* HERO BANNER */}
            <div className="kiosk-hero">
              <div>
                <div className="kiosk-hero-badge"><Flame size={11} /> SELF-ORDER KIOSK · LIVE NEON DB</div>
                <h2>Tap. Fill Your Basket. Order Fresh.</h2>
                <p>
                  KFC-style quick grocery ordering powered by live prices from Neon Postgres.
                  Every order saves directly to history and syncs with Grovia AI.
                </p>
                <div className="kiosk-hero-actions">
                  {comboDeal && (
                    <button
                      type="button"
                      className="sf-btn-primary"
                      onClick={() => { onAddToCart(comboDeal); showToast(`Added ${comboDeal.name}`) }}
                    >
                      <Plus size={15} /> Quick Add: {comboDeal.name} (₹{comboDeal.price})
                    </button>
                  )}
                  <button
                    type="button"
                    className="sf-btn-secondary"
                    onClick={() => onAskGrovia('What are the best deals and combos in the GrocerMind store right now?')}
                  >
                    <Sparkles size={14} /> Ask Grovia for Deals
                  </button>
                </div>
              </div>
              <div className="kiosk-hero-art" aria-hidden="true">
                {comboDeal?.emoji || '🛒'}
              </div>
            </div>

            {/* SEARCH & FILTER BAR */}
            <div className="kiosk-toolbar">
              <div className="sf-search">
                <Search size={16} />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search rice, milk, paneer, combos…"
                />
                {search && (
                  <button type="button" className="mini-icon-btn" onClick={() => setSearch('')}>
                    <X size={14} />
                  </button>
                )}
              </div>

              <select className="sf-select" value={sortBy} onChange={e => setSortBy(e.target.value)}>
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low → High</option>
                <option value="price-desc">Price: High → Low</option>
                <option value="name">Name: A → Z</option>
              </select>

              <button
                type="button"
                className={`sf-btn-secondary ${onlyInStock ? 'active' : ''}`}
                style={onlyInStock ? { borderColor: 'var(--green)', color: 'var(--green)' } : undefined}
                onClick={() => setOnlyInStock(p => !p)}
              >
                In Stock Only
              </button>

              <button type="button" className="sf-btn-secondary" onClick={onRefreshProducts} title="Refresh live catalog">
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
                  <span>{cat.name}</span>
                  <span className="sf-cat-count">{cat.count}</span>
                </button>
              ))}
            </div>

            {/* PRODUCT GRID */}
            {loadingProducts && products.length === 0 ? (
              <div className="empty-state">
                <Package size={32} style={{ color: 'var(--green)' }} />
                <h3>Loading live catalog from Neon…</h3>
                <p>Fetching fresh prices and stock counts.</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="empty-state">
                <Search size={30} style={{ color: 'var(--muted)' }} />
                <h3>No matching products</h3>
                <p>Try clearing filters or add new items from the Admin console.</p>
                <button type="button" className="sf-btn-secondary" onClick={() => { setSearch(''); setCategory('All'); setOnlyInStock(false) }}>
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="kiosk-grid">
                {filteredProducts.map(product => {
                  const inCartQty = cartMap.get(product.id) || 0
                  const out = !product.isAvailable || product.stock <= 0
                  const low = !out && product.stock <= 12
                  const discount = product.originalPrice && product.originalPrice > product.price
                    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
                    : 0

                  return (
                    <article key={product.id} className={`product-card ${out ? 'is-out' : ''}`}>
                      <div className={`product-visual ${getVisualClass(product.category)}`}>
                        {product.imageUrl ? (
                          <img src={product.imageUrl} alt={product.name} loading="lazy" />
                        ) : (
                          <span className="product-emoji">{product.emoji || '🛒'}</span>
                        )}
                        {product.badge && <span className="prod-badge-tl">{product.badge}</span>}
                        {discount > 0 && <span className="prod-discount-tr">{discount}% OFF</span>}
                      </div>

                      <div className="product-body">
                        <div className="prod-meta-row">
                          <span className="prod-cat">{product.category}</span>
                          <span className={`prod-stock-pill ${out ? 'out' : low ? 'low' : ''}`}>
                            {out ? 'Out of stock' : low ? `Only ${product.stock} left` : `${product.stock} in stock`}
                          </span>
                        </div>

                        <h3 className="product-name">{product.name}</h3>
                        <p className="product-desc">{product.description || `Fresh ${product.category.toLowerCase()} item`}</p>

                        <div className="product-footer">
                          <div className="price-stack">
                            {product.originalPrice && product.originalPrice > product.price && (
                              <span className="price-mrp">₹{product.originalPrice.toFixed(0)}</span>
                            )}
                            <span className="price-now">
                              ₹{product.price.toFixed(0)}
                              <span className="price-unit"> / {product.unit}</span>
                            </span>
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
                                disabled={inCartQty >= product.stock}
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

          <div className="order-type-switch" role="group" aria-label="Order Type">
            {['Pickup', 'Delivery', 'In-Store'].map(type => (
              <button
                key={type}
                type="button"
                className={`order-type-btn ${orderType === type ? 'active' : ''}`}
                onClick={() => setOrderType(type)}
              >
                {type}
              </button>
            ))}
          </div>

          <div className="cart-items">
            {cart.length === 0 ? (
              <div className="cart-empty">
                <div className="cart-empty-icon"><ShoppingBag size={26} /></div>
                <strong>Your bag is empty</strong>
                <p>Tap <strong>+ Add</strong> on any product or combo bucket to start your self-order.</p>
              </div>
            ) : (
              cart.map(({ product, qty }) => (
                <div key={product.id} className="cart-row">
                  <div className="cart-row-emoji">{product.emoji || '🛒'}</div>
                  <div className="cart-row-info">
                    <div className="cart-row-name">{product.name}</div>
                    <div className="cart-row-sub">₹{product.price} / {product.unit}</div>
                  </div>
                  <div className="cart-row-right">
                    <span className="cart-row-total">₹{(product.price * qty).toFixed(0)}</span>
                    <div className="qty-stepper sm">
                      <button type="button" onClick={() => onUpdateQty(product.id, qty - 1)}><Minus size={11} /></button>
                      <span>{qty}</span>
                      <button type="button" onClick={() => onUpdateQty(product.id, qty + 1)} disabled={qty >= product.stock}>
                        <Plus size={11} />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="cart-footer">
            <input
              className="cart-input"
              value={customerName}
              onChange={e => setCustomerName(e.target.value)}
              placeholder="Your name (optional)"
              maxLength={60}
            />
            <input
              className="cart-input"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Order note (e.g. ripe tomatoes)"
              maxLength={200}
            />

            <div className="bill-lines">
              <div className="bill-row"><span>Subtotal</span><span>₹{subtotal.toFixed(2)}</span></div>
              <div className="bill-row"><span>GST (5%)</span><span>₹{tax.toFixed(2)}</span></div>
              <div className="bill-row total"><span>Total</span><span>₹{grandTotal.toFixed(2)}</span></div>
            </div>

            <button
              type="button"
              className="place-order-btn"
              disabled={cart.length === 0 || placing}
              onClick={handlePlaceOrder}
            >
              {placing ? 'Placing Order…' : <>Place {orderType} Order · ₹{grandTotal.toFixed(0)} <ArrowRight size={16} /></>}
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
        <span>Bag ({totalUnits}) · ₹{grandTotal.toFixed(0)}</span>
      </button>

      {/* ORDER RECEIPT CONFIRMATION MODAL */}
      {receipt && (
        <div className="modal-backdrop" onClick={() => setReceipt(null)}>
          <div className="receipt-card" onClick={e => e.stopPropagation()}>
            <div className="receipt-check"><CheckCircle2 size={32} /></div>
            <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", margin: '0 0 2px' }}>Order Confirmed!</h2>
            <p style={{ fontSize: 12.5, color: 'var(--muted)', margin: 0 }}>
              Saved to Neon Postgres &amp; synced with Grovia AI
            </p>
            <div className="receipt-code">{receipt.orderCode}</div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>
              {receipt.customerName} · <strong>{receipt.orderType}</strong> · Status: <strong style={{ color: 'var(--gold)' }}>{receipt.status}</strong>
            </div>

            <div className="receipt-lines">
              {(receipt.items || []).map((line, i) => (
                <div key={i} className="receipt-line">
                  <span>{line.emoji} {line.qty}× {line.name}</span>
                  <strong>₹{Number(line.lineTotal).toFixed(2)}</strong>
                </div>
              ))}
              <div className="receipt-line" style={{ color: 'var(--muted)', marginTop: 4 }}>
                <span>Subtotal</span><span>₹{Number(receipt.subtotal).toFixed(2)}</span>
              </div>
              <div className="receipt-line" style={{ color: 'var(--muted)' }}>
                <span>GST (5%)</span><span>₹{Number(receipt.tax).toFixed(2)}</span>
              </div>
              <div className="receipt-line grand">
                <span>Grand Total</span><span>₹{Number(receipt.total).toFixed(2)}</span>
              </div>
            </div>

            <div className="modal-actions" style={{ justifyContent: 'center' }}>
              <button type="button" className="sf-btn-secondary" onClick={() => window.print()}>
                <Printer size={14} /> Print
              </button>
              <button
                type="button"
                className="sf-btn-secondary"
                onClick={() => { setReceipt(null); onViewHistory?.() }}
              >
                View History
              </button>
              <button type="button" className="sf-btn-primary" onClick={() => setReceipt(null)}>
                New Order
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
