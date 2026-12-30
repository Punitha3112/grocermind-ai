import { useState, useMemo, useEffect } from 'react'
import {
  Search, Plus, Minus, ShoppingBag, Package, RefreshCw, X, ArrowRight, Sparkles, Tag, Percent
} from 'lucide-react'
import { getDiscountInfo } from '../utils/discounts'
import ProductIcon, { getProductTheme } from './ProductIcon'
import { sortCategoriesByAisle, sortProductsSupermarket, getCategoryDisplayLabel } from '../utils/supermarketOrder'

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
  onSelectProduct,
  onGoToKiosk,
  onAskGrovia,
  showToast
}) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [onlyInStock, setOnlyInStock] = useState(false)
  const [onlyDiscounted, setOnlyDiscounted] = useState(false)
  const [sortBy, setSortBy] = useState('aisle')
  const [visibleCount, setVisibleCount] = useState(48)

  useEffect(() => {
    setVisibleCount(48)
  }, [search, category, onlyInStock, onlyDiscounted, sortBy])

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
    for (const entry of cart) m.set(entry.product.id, entry.qty)
    return m
  }, [cart])

  const availableCount = useMemo(
    () => products.filter(p => p.isAvailable && p.stock > 0).length,
    [products]
  )

  const discountStats = useMemo(() => {
    let count = 0
    let maxPct = 0
    let totalSavings = 0
    for (const p of products) {
      const info = getDiscountInfo(p)
      if (info.hasDiscount) {
        count++
        if (info.percent > maxPct) maxPct = info.percent
        totalSavings += info.savings
      }
    }
    return { count, maxPct, totalSavings: Math.round(totalSavings) }
  }, [products])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = products.filter(p => {
      if (category !== 'All' && p.category !== category) return false
      if (onlyInStock && (!p.isAvailable || p.stock <= 0)) return false
      if (onlyDiscounted && !getDiscountInfo(p).hasDiscount) return false
      if (q) {
        return `${p.name} ${p.category} ${p.description} ${p.badge}`.toLowerCase().includes(q)
      }
      return true
    })
    if (sortBy === 'discount-desc') {
      return [...list].sort((a, b) => getDiscountInfo(b).percent - getDiscountInfo(a).percent || getDiscountInfo(b).savings - getDiscountInfo(a).savings)
    }
    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price)
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price)
    if (sortBy === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name))
    return sortProductsSupermarket(list)
  }, [products, category, onlyInStock, onlyDiscounted, search, sortBy])

  const bagCount = useMemo(() => cart.reduce((s, item) => s + (item.qty > 0 ? 1 : 0), 0), [cart])

  return (
    <div className="sf-shell">
      <div className="sf-scroll">
        <div className="sf-header">
          <div>
            <h2>Supermarket Products</h2>
            <p>
              <strong>{availableCount}</strong> of {products.length} items live in stock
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

        {discountStats.count > 0 && (
          <div className="deals-summary-bar">
            <div className="deals-summary-left">
              <div className="deals-icon-pill"><Percent size={16} /></div>
              <div>
                <div className="deals-title">Discounts &amp; Savings Zone</div>
                <div className="deals-sub">
                  <strong>{discountStats.count}</strong> of {products.length} products discounted · Up to <strong>{discountStats.maxPct}% OFF</strong> · Save up to <strong>₹{discountStats.totalSavings}</strong> across catalog
                </div>
              </div>
            </div>
            <button
              type="button"
              className={onlyDiscounted ? 'sf-btn-primary' : 'sf-btn-secondary'}
              style={{ height: 34, fontSize: 12 }}
              onClick={() => { setOnlyDiscounted(p => !p); if (!onlyDiscounted) setSortBy('discount-desc') }}
            >
              <Tag size={13} /> {onlyDiscounted ? `Showing Deals (${discountStats.count}) ✓` : `View All ${discountStats.count} Deals`}
            </button>
          </div>
        )}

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
          <select className="sf-select" value={sortBy} onChange={e => setSortBy(e.target.value)}>
            <option value="aisle">Sort: Supermarket Aisles</option>
            <option value="discount-desc">Biggest Discount</option>
            <option value="price-asc">Price: Low → High</option>
            <option value="price-desc">Price: High → Low</option>
            <option value="name">Name: A → Z</option>
          </select>
          <button
            type="button"
            className="sf-btn-secondary"
            style={onlyDiscounted ? { borderColor: 'var(--gold)', color: 'var(--gold)' } : undefined}
            onClick={() => setOnlyDiscounted(p => !p)}
          >
            <Tag size={13} /> {onlyDiscounted ? 'Deals Only ✓' : 'Deals Only'}
          </button>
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
              <span>{getCategoryDisplayLabel(cat.name)}</span>
              <span className="sf-cat-count">{cat.count}</span>
            </button>
          ))}
        </div>

        {loadingProducts && products.length === 0 ? (
          <div className="empty-state">
            <Package size={32} style={{ color: 'var(--green)' }} />
            <h3>Loading live products…</h3>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <Search size={30} style={{ color: 'var(--muted)' }} />
            <h3>No products match</h3>
            <p>Try clearing your search or category filter.</p>
            <button type="button" className="sf-btn-secondary" onClick={() => { setSearch(''); setCategory('All'); setOnlyInStock(false); setOnlyDiscounted(false); setSortBy('aisle') }}>
              Reset Filters
            </button>
          </div>
        ) : (
          <>
          <div className="kiosk-grid">
            {filtered.slice(0, visibleCount).map(product => {
              const inBag = cartMap.get(product.id) || 0
              const out = !product.isAvailable || product.stock <= 0
              const low = !out && product.stock <= 12
              const disc = getDiscountInfo(product)

              return (
                <article
                  key={product.id}
                  className={`product-card is-clickable ${out ? 'is-out' : ''}`}
                  onClick={() => onSelectProduct?.(product)}
                  title="Click to choose optional quantity & view allocated price"
                >
                  <div className={`product-visual ${getProductTheme(product.category).cls}`}>
                    <ProductIcon product={product} size="card" />
                    {product.badge && <span className="prod-badge-tl">{product.badge}</span>}
                    {disc.hasDiscount && <span className="prod-discount-tr">{disc.percent}% OFF</span>}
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
                    <div className="product-footer" onClick={e => e.stopPropagation()}>
                      <div className="price-stack">
                        {disc.hasDiscount && (
                          <span className="price-mrp-row">
                            <span className="price-mrp">₹{disc.mrp.toFixed(0)}</span>
                            <span className="prod-save-pill">Save ₹{disc.savings.toFixed(0)}</span>
                          </span>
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
                      <div className="prod-touch-actions" onClick={e => e.stopPropagation()}>
                        <button
                          type="button"
                          className="ask-ai-link-btn"
                          onClick={() => onAskGrovia(`Tell me the price, stock, and discount details for ${product.name}.`)}
                        >
                          <Search size={12} /> Ask Info
                        </button>
                        <button
                          type="button"
                          className="ask-ai-link-btn"
                          onClick={() => onAskGrovia(`Order 1 ${product.name}`)}
                        >
                          <Sparkles size={12} /> Quick Order
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
          {filtered.length > visibleCount && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, padding: '18px 0 8px' }}>
              <button
                type="button"
                className="sf-btn-primary"
                onClick={() => setVisibleCount(c => c + 48)}
              >
                Load More Products ({filtered.length - visibleCount} remaining)
              </button>
              <button
                type="button"
                className="sf-btn-secondary"
                onClick={() => setVisibleCount(filtered.length)}
              >
                Show All ({filtered.length})
              </button>
            </div>
          )}
          </>
        )}
      </div>
    </div>
  )
}
