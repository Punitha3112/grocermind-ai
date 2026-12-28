import { useState, useMemo } from 'react'
import {
  Search, Plus, Minus, ShoppingBag, Package, RefreshCw, X, ArrowRight, Sparkles
} from 'lucide-react'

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

export default function ProductsView({
  products,
  loadingProducts,
  onRefreshProducts,
  cart,
  onAddToCart,
  onUpdateQty,
  onGoToKiosk,
  onAskGrovia,
  showToast
}) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [onlyInStock, setOnlyInStock] = useState(false)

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
    for (const entry of cart) m.set(entry.product.id, entry.qty)
    return m
  }, [cart])

  const availableCount = useMemo(
    () => products.filter(p => p.isAvailable && p.stock > 0).length,
    [products]
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return products.filter(p => {
      if (category !== 'All' && p.category !== category) return false
      if (onlyInStock && (!p.isAvailable || p.stock <= 0)) return false
      if (q) {
        return `${p.name} ${p.category} ${p.description} ${p.badge}`.toLowerCase().includes(q)
      }
      return true
    })
  }, [products, category, onlyInStock, search])

  const bagCount = useMemo(() => cart.reduce((s, item) => s + (item.qty || 0), 0), [cart])

  return (
    <div className="sf-shell">
      <div className="sf-scroll">
        <div className="sf-header">
          <div>
            <h2>Available Products</h2>
            <p>
              <strong>{availableCount}</strong> of {products.length} items live in stock · Synced from Neon Postgres
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="sf-btn-secondary" onClick={onRefreshProducts}>
              <RefreshCw size={14} className={loadingProducts ? 'send-spinner' : ''} /> Refresh
            </button>
            <button type="button" className="sf-btn-primary" onClick={onGoToKiosk}>
              <ShoppingBag size={15} /> Go to Checkout{bagCount > 0 ? ` (${bagCount})` : ''} <ArrowRight size={14} />
            </button>
          </div>
        </div>

        <div className="kiosk-toolbar">
          <div className="sf-search">
            <Search size={16} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search products, categories, or promos…"
            />
            {search && (
              <button type="button" className="mini-icon-btn" onClick={() => setSearch('')}>
                <X size={14} />
              </button>
            )}
          </div>
          <button
            type="button"
            className="sf-btn-secondary"
            style={onlyInStock ? { borderColor: 'var(--green)', color: 'var(--green)' } : undefined}
            onClick={() => setOnlyInStock(p => !p)}
          >
            {onlyInStock ? 'In Stock Only ✓' : 'In Stock Only'}
          </button>
          <button
            type="button"
            className="sf-btn-secondary"
            onClick={() => onAskGrovia('Suggest a smart ₹500 grocery order from our available products.')}
          >
            <Sparkles size={14} /> Order via AI Chat
          </button>
        </div>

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

        {loadingProducts && products.length === 0 ? (
          <div className="empty-state">
            <Package size={32} style={{ color: 'var(--green)' }} />
            <h3>Loading live products from Neon…</h3>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <Search size={30} style={{ color: 'var(--muted)' }} />
            <h3>No products match</h3>
            <p>Try clearing your search or category filter.</p>
            <button type="button" className="sf-btn-secondary" onClick={() => { setSearch(''); setCategory('All'); setOnlyInStock(false) }}>
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="kiosk-grid">
            {filtered.map(product => {
              const inBag = cartMap.get(product.id) || 0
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
                        {out ? 'Out of stock' : low ? `Only ${product.stock} left` : `${product.stock} available`}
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
                      {inBag > 0 ? (
                        <div className="qty-stepper">
                          <button type="button" onClick={() => onUpdateQty(product.id, inBag - 1)} aria-label="Decrease">
                            <Minus size={14} />
                          </button>
                          <span>{inBag}</span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, inBag + 1)}
                            disabled={inBag >= product.stock}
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
                          onClick={() => { onAddToCart(product); showToast(`Added ${product.name} to bag!`) }}
                        >
                          {out ? 'Sold Out' : <><Plus size={14} /> Add</>}
                        </button>
                      )}
                    </div>
                    {!out && (
                      <button
                        type="button"
                        className="ask-ai-link-btn"
                        style={{ marginTop: 8 }}
                        onClick={() => onAskGrovia(`Order 1 ${product.name}`)}
                      >
                        <Sparkles size={12} /> Quick Order via AI
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
