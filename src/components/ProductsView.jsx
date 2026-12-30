import { useState, useMemo, useEffect } from 'react'
import {
  Search, Plus, Minus, ShoppingBag, Package, RefreshCw, X, ArrowRight, Sparkles, Tag, Percent, Heart, Star, Flame
} from 'lucide-react'
import { getDiscountInfo, getCartMrpSavings } from '../utils/discounts'
import ProductIcon, { getProductTheme } from './ProductIcon'
import { sortCategoriesByAisle, sortProductsSupermarket, getCategoryDisplayLabel, normalizeSearchText } from '../utils/supermarketOrder'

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
  wishlistIds = [],
  onToggleWishlist,
  onGoToKiosk,
  onAskGrovia,
  showToast
}) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [collection, setCollection] = useState('all') // 'all' | 'bestsellers' | 'new' | 'toprated' | 'wishlist'
  const [brandFilter, setBrandFilter] = useState('All')
  const [variantFilter, setVariantFilter] = useState('All')
  const [priceBand, setPriceBand] = useState('all') // 'all' | 'u100' | '100-300' | '300p'
  const [minRating, setMinRating] = useState(0)
  const [onlyInStock, setOnlyInStock] = useState(false)
  const [onlyDiscounted, setOnlyDiscounted] = useState(false)
  const [sortBy, setSortBy] = useState('aisle')
  const [visibleCount, setVisibleCount] = useState(48)

  const wishlistSet = useMemo(() => new Set(wishlistIds), [wishlistIds])

  const brands = useMemo(() => {
    const s = new Set()
    for (const p of products) {
      if (category !== 'All' && p.category !== category) continue
      if (p.brand) s.add(p.brand)
    }
    return ['All', ...Array.from(s).sort((a, b) => a.localeCompare(b))]
  }, [products, category])

  const variants = useMemo(() => {
    const s = new Set()
    for (const p of products) {
      if (category !== 'All' && p.category !== category) continue
      if (brandFilter !== 'All' && p.brand !== brandFilter) continue
      if (p.variant) s.add(p.variant)
    }
    return ['All', ...Array.from(s).sort((a, b) => a.localeCompare(b))]
  }, [products, category, brandFilter])

  useEffect(() => {
    setVariantFilter('All')
  }, [category, brandFilter])

  const hasAnyPrices = useMemo(() => products.some(p => p.price !== null && p.price !== undefined && Number(p.price) > 0), [products])
  const hasAnyRatings = useMemo(() => products.some(p => p.rating !== null && p.rating !== undefined && Number(p.rating) > 0), [products])

  const colCounts = useMemo(() => {
    let best = 0, fresh = 0, top = 0
    for (const p of products) {
      if (p.isBestseller) best++
      if (p.isNewArrival) fresh++
      if (Number(p.rating || 0) >= 4.5) top++
    }
    return { best, fresh, top, wish: wishlistIds.length }
  }, [products, wishlistIds.length])

  useEffect(() => {
    setVisibleCount(48)
  }, [search, category, collection, brandFilter, priceBand, minRating, onlyInStock, onlyDiscounted, sortBy])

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

  const cartStats = useMemo(() => {
    let count = 0
    let total = 0
    let unpriced = 0
    for (const entry of cart) {
      count += 1
      const p = entry.product?.price
      if (p === null || p === undefined || Number(p) <= 0) unpriced += 1
      else total += Number(p) * Number(entry.qty || 0)
    }
    return {
      count,
      total: Math.round(total * 100) / 100,
      unpriced,
      savings: getCartMrpSavings(cart)
    }
  }, [cart])

  const availableCount = useMemo(
    () => products.filter(p => p.isAvailable && (p.stock === null || p.stock > 0)).length,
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
    const q = normalizeSearchText(search)
    const list = products.filter(p => {
      if (category !== 'All' && p.category !== category) return false
      if (collection === 'bestsellers' && !p.isBestseller) return false
      if (collection === 'new' && !p.isNewArrival) return false
      if (collection === 'toprated' && Number(p.rating || 0) < 4.5) return false
      if (collection === 'wishlist' && !wishlistSet.has(p.id)) return false
      if (brandFilter !== 'All' && p.brand !== brandFilter) return false
      if (variantFilter !== 'All' && p.variant !== variantFilter) return false
      if (minRating > 0 && Number(p.rating || 0) < minRating) return false
      if (priceBand === 'u100' && (p.price === null || p.price >= 100)) return false
      if (priceBand === '100-300' && (p.price === null || p.price < 100 || p.price > 300)) return false
      if (priceBand === '300p' && (p.price === null || p.price <= 300)) return false
      if (onlyInStock && (!p.isAvailable || (p.stock !== null && p.stock <= 0))) return false
      if (onlyDiscounted && !getDiscountInfo(p).hasDiscount) return false
      if (q) {
        return normalizeSearchText(`${p.productCode || ''} ${p.name} ${p.brand || ''} ${p.variant || ''} ${p.category} ${p.subcategory || ''} ${p.description}`).includes(q)
      }
      return true
    })
    if (sortBy === 'bestsellers') {
      return [...list].sort((a, b) => (b.isBestseller ? 1 : 0) - (a.isBestseller ? 1 : 0) || (b.reviewCount || 0) - (a.reviewCount || 0))
    }
    if (sortBy === 'rating-desc') {
      return [...list].sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0) || (b.reviewCount || 0) - (a.reviewCount || 0))
    }
    if (sortBy === 'newest') {
      return [...list].sort((a, b) => (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0) || Number(b.id) - Number(a.id))
    }
    if (sortBy === 'discount-desc') {
      return [...list].sort((a, b) => getDiscountInfo(b).percent - getDiscountInfo(a).percent || getDiscountInfo(b).savings - getDiscountInfo(a).savings)
    }
    if (sortBy === 'price-asc') return [...list].sort((a, b) => Number(a.price ?? 999999) - Number(b.price ?? 999999))
    if (sortBy === 'price-desc') return [...list].sort((a, b) => Number(b.price ?? -1) - Number(a.price ?? -1))
    if (sortBy === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name))
    return sortProductsSupermarket(list)
  }, [products, category, collection, brandFilter, variantFilter, priceBand, minRating, onlyInStock, onlyDiscounted, search, sortBy, wishlistSet])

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
            {colCounts.best > 0 && <option value="bestsellers">Best Sellers</option>}
            {hasAnyRatings && <option value="rating-desc">Highest Rated</option>}
            {colCounts.fresh > 0 && <option value="newest">Newest Arrivals</option>}
            {discountStats.count > 0 && <option value="discount-desc">Biggest Discount</option>}
            {hasAnyPrices && <option value="price-asc">Price: Low → High</option>}
            {hasAnyPrices && <option value="price-desc">Price: High → Low</option>}
            <option value="name">Name: A → Z</option>
          </select>
          <select className="sf-select" value={brandFilter} onChange={e => setBrandFilter(e.target.value)} aria-label="Filter by brand">
            {brands.map(b => <option key={b} value={b}>{b === 'All' ? 'All Brands' : b}</option>)}
          </select>
          {variants.length > 1 && (
            <select className="sf-select" value={variantFilter} onChange={e => setVariantFilter(e.target.value)} aria-label="Filter by variant">
              {variants.map(v => <option key={v} value={v}>{v === 'All' ? 'All Variants' : v}</option>)}
            </select>
          )}
          {hasAnyPrices && (
            <select className="sf-select" value={priceBand} onChange={e => setPriceBand(e.target.value)} aria-label="Filter by price">
              <option value="all">All Prices</option>
              <option value="u100">Under ₹100</option>
              <option value="100-300">₹100 – ₹300</option>
              <option value="300p">₹300+</option>
            </select>
          )}
          {hasAnyRatings && (
            <select className="sf-select" value={String(minRating)} onChange={e => setMinRating(Number(e.target.value))} aria-label="Filter by rating">
              <option value="0">All Ratings</option>
              <option value="4.5">4.5★ &amp; up</option>
              <option value="4">4.0★ &amp; up</option>
            </select>
          )}
          {discountStats.count > 0 && (
            <button
              type="button"
              className="sf-btn-secondary"
              style={onlyDiscounted ? { borderColor: 'var(--gold)', color: 'var(--gold)' } : undefined}
              onClick={() => setOnlyDiscounted(p => !p)}
            >
              <Tag size={13} /> {onlyDiscounted ? 'Deals Only ✓' : 'Deals Only'}
            </button>
          )}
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

        <div className="collection-row">
          {[
            { id: 'all', label: 'All Products', icon: Package, count: products.length },
            ...(colCounts.best > 0 ? [{ id: 'bestsellers', label: 'Best Sellers', icon: Flame, count: colCounts.best }] : []),
            ...(colCounts.fresh > 0 ? [{ id: 'new', label: 'New Arrivals', icon: Sparkles, count: colCounts.fresh }] : []),
            ...(colCounts.top > 0 ? [{ id: 'toprated', label: 'Top Rated 4.5★', icon: Star, count: colCounts.top }] : []),
            { id: 'wishlist', label: 'Wishlist', icon: Heart, count: colCounts.wish }
          ].map(item => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                className={`collection-pill ${collection === item.id ? 'active' : ''}`}
                onClick={() => setCollection(item.id)}
              >
                <Icon size={13} />
                <span>{item.label}</span>
                <span className="sf-cat-count">{item.count}</span>
              </button>
            )
          })}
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
            <button type="button" className="sf-btn-secondary" onClick={() => { setSearch(''); setCategory('All'); setCollection('all'); setBrandFilter('All'); setPriceBand('all'); setMinRating(0); setOnlyInStock(false); setOnlyDiscounted(false); setSortBy('aisle') }}>
              Reset Filters
            </button>
          </div>
        ) : (
          <>
          <div className="kiosk-grid">
            {filtered.slice(0, visibleCount).map(product => {
              const inBag = cartMap.get(product.id) || 0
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
                  title="Click to inspect product details & add to shopping list/cart"
                >
                  <div className="product-visual prod-clean-frame">
                    <ProductIcon product={product} size="card" />
                    <span className="prod-id-tl">{code}</span>
                    {disc.hasDiscount && <span className="prod-discount-tr">{disc.percent}% OFF</span>}
                    <button
                      type="button"
                      className={`wish-btn ${wishlistSet.has(product.id) ? 'active' : ''}`}
                      onClick={e => {
                        e.stopPropagation()
                        onToggleWishlist?.(product.id)
                      }}
                      aria-label={wishlistSet.has(product.id) ? 'Remove from wishlist' : 'Add to wishlist'}
                      title={wishlistSet.has(product.id) ? 'Saved in wishlist' : 'Save to wishlist'}
                    >
                      <Heart size={14} fill={wishlistSet.has(product.id) ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                  <div className="product-body">
                    <div className="prod-meta-row">
                      <span className="prod-cat">{product.brand || product.category}</span>
                      {product.variant && (
                        <span className="prod-variant-chip">{product.variant}</span>
                      )}
                    </div>
                    <h3 className="product-name">{product.name}</h3>
                    <div className="prod-meta-row" style={{ marginBottom: 4 }}>
                      <span style={{ fontSize: 10.5, color: 'var(--muted)' }}>
                        {getCategoryDisplayLabel(product.category)}{product.subcategory && product.subcategory !== product.category ? ` · ${product.subcategory}` : ''}
                      </span>
                      {hasStock && (
                        <span className={`prod-stock-pill ${out ? 'out' : low ? 'low' : ''}`}>
                          {out ? 'Out of stock' : low ? `Only ${product.stock} left` : `${product.stock} in stock`}
                        </span>
                      )}
                    </div>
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
                      {inBag > 0 ? (
                        <div className="qty-stepper">
                          <button type="button" onClick={() => onUpdateQty(product.id, inBag - 1)} aria-label="Decrease">
                            <Minus size={14} />
                          </button>
                          <span>{inBag}</span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, inBag + 1)}
                            disabled={hasStock && inBag >= product.stock}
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
                          onClick={() => {
                            const displayName = product.brand && !product.name.toLowerCase().startsWith(product.brand.toLowerCase())
                              ? `${product.brand} ${product.name}`
                              : product.name
                            onAskGrovia(`Tell me details about ${displayName} (${code}).`, product)
                          }}
                        >
                          <Search size={12} /> Ask Info
                        </button>
                        <button
                          type="button"
                          className="ask-ai-link-btn"
                          onClick={() => onAskGrovia(`Add ${product.name} to my shopping list`)}
                        >
                          <Sparkles size={12} /> Add to List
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

      {cartStats.count > 0 && (
        <div className="products-bag-bar" role="region" aria-label="Shopping bag summary">
          <div className="pbb-left">
            <span className="pbb-icon"><ShoppingBag size={18} /></span>
            <div className="pbb-text">
              <strong>
                {cartStats.count} item{cartStats.count === 1 ? '' : 's'} in bag
                {cartStats.unpriced === 0 ? ` · ₹${cartStats.total.toFixed(0)}` : cartStats.total > 0 ? ` · ₹${cartStats.total.toFixed(0)}+` : ''}
              </strong>
              <span>
                {cartStats.unpriced > 0
                  ? `${cartStats.unpriced} item(s) awaiting price`
                  : cartStats.savings > 0
                    ? `You save ₹${cartStats.savings.toFixed(0)} on MRP · Zero GST`
                    : 'Ready to order · Zero GST billing'}
              </span>
            </div>
          </div>
          <button type="button" className="pbb-cta" onClick={() => onGoToKiosk?.(true)}>
            View Bag &amp; Order <ArrowRight size={15} />
          </button>
        </div>
      )}
    </div>
  )
}
