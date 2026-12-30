import { useState, useEffect, useMemo } from 'react'
import { X, Plus, Minus, ShoppingBag, Sparkles, Check, Trash2, Heart, Star } from 'lucide-react'
import ProductIcon, { getProductTheme } from './ProductIcon'
import { getDiscountInfo } from '../utils/discounts'

function detectUnitMode(unit = '') {
  const u = String(unit || '').trim().toLowerCase()
  if (u === 'kg' || u === '1 kg' || u === '1kg') {
    return {
      isWeight: true,
      step: 0.25,
      min: 0.25,
      presets: [
        { label: '250g', qty: 0.25 },
        { label: '500g', qty: 0.5 },
        { label: '1 kg', qty: 1 },
        { label: '2 kg', qty: 2 },
        { label: '5 kg', qty: 5 }
      ],
      format: q => (q < 1 ? `${Math.round(q * 1000)}g` : `${Number(q.toFixed(2))} kg`)
    }
  }
  if (u === 'litre' || u === 'liter' || u === '1 litre' || u === '1 liter' || u === '1 l' || u === 'l') {
    return {
      isWeight: true,
      step: 0.25,
      min: 0.25,
      presets: [
        { label: '250ml', qty: 0.25 },
        { label: '500ml', qty: 0.5 },
        { label: '1 L', qty: 1 },
        { label: '2 L', qty: 2 },
        { label: '5 L', qty: 5 }
      ],
      format: q => (q < 1 ? `${Math.round(q * 1000)}ml` : `${Number(q.toFixed(2))} L`)
    }
  }
  return {
    isWeight: false,
    step: 1,
    min: 1,
    presets: [
      { label: '1', qty: 1 },
      { label: '2', qty: 2 },
      { label: '3', qty: 3 },
      { label: '5', qty: 5 },
      { label: '10', qty: 10 }
    ],
    format: q => `${Number(q.toFixed(2))} × ${unit || 'unit'}`
  }
}

export default function ProductDetailModal({
  product,
  inCartQty = 0,
  isWishlisted = false,
  onToggleWishlist,
  onSetCartQty,
  onAskGrovia,
  onClose,
  showToast
}) {
  const unitInfo = useMemo(() => detectUnitMode(product?.unit), [product?.unit])
  const hasStock = product?.stock !== null && product?.stock !== undefined
  const maxStock = hasStock ? Math.max(0, Number(product.stock)) : 0
  const hasPrice = product?.price !== null && product?.price !== undefined && Number(product.price) > 0
  const out = !product?.isAvailable || (hasStock && maxStock <= 0)
  const disc = useMemo(() => (hasPrice ? getDiscountInfo(product) : { hasDiscount: false, percent: 0, mrp: 0, savings: 0 }), [product, hasPrice])
  const code = product?.productCode || `GM-${String(product?.id || 0).padStart(3, '0')}`

  const [qtyInput, setQtyInput] = useState(() => (inCartQty > 0 ? String(inCartQty) : '1'))

  useEffect(() => {
    setQtyInput(inCartQty > 0 ? String(inCartQty) : '1')
  }, [product?.id, inCartQty])

  if (!product) return null

  const rawNum = parseFloat(qtyInput)
  const validQty = Number.isFinite(rawNum) && rawNum > 0
    ? Math.min(Math.round(rawNum * 100) / 100, maxStock > 0 ? maxStock : rawNum)
    : 0

  const unitPrice = Number(product.price || 0)
  const allocatedPrice = Math.round(unitPrice * validQty * 100) / 100
  const allocatedMrp = disc.hasDiscount ? Math.round(disc.mrp * validQty * 100) / 100 : 0
  const allocatedSavings = disc.hasDiscount ? Math.round((allocatedMrp - allocatedPrice) * 100) / 100 : 0

  const stepDown = () => {
    const base = validQty || unitInfo.min
    const next = Math.max(0, Math.round((base - unitInfo.step) * 100) / 100)
    setQtyInput(String(next))
  }

  const stepUp = () => {
    const base = validQty || 0
    const next = Math.round((base + unitInfo.step) * 100) / 100
    setQtyInput(String(maxStock > 0 ? Math.min(next, maxStock) : next))
  }

  const handleConfirm = () => {
    if (out) return
    if (validQty <= 0) {
      if (inCartQty > 0) {
        onSetCartQty(product, 0)
        showToast?.(`Removed ${product.name} from bag`)
      }
      onClose()
      return
    }
    onSetCartQty(product, validQty)
    showToast?.(
      hasPrice
        ? `${inCartQty > 0 ? 'Updated' : 'Added'} ${unitInfo.format(validQty)} ${product.name} — ₹${allocatedPrice.toFixed(2)}`
        : `${inCartQty > 0 ? 'Updated' : 'Added'} ${unitInfo.format(validQty)} ${product.name} in bag`
    )
    onClose()
  }

  const handleRemove = () => {
    onSetCartQty(product, 0)
    showToast?.(`Removed ${product.name} from bag`)
    onClose()
  }

  const availablePresets = unitInfo.presets.filter(p => maxStock <= 0 || p.qty <= maxStock)

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="pd-modal-card" onClick={e => e.stopPropagation()} role="dialog" aria-label={product.name}>
        <button type="button" className="mini-icon-btn pd-close-btn" onClick={onClose} aria-label="Close">
          <X size={16} />
        </button>

        <div className="pd-grid">
          <div className="pd-media prod-clean-frame">
            <ProductIcon product={product} size="card" />
            <span className="prod-id-tl">{code}</span>
            {disc.hasDiscount && <span className="prod-discount-tr">{disc.percent}% OFF</span>}
          </div>

          <div className="pd-info">
            <div className="prod-meta-row" style={{ marginBottom: 6 }}>
              <span className="prod-cat">{product.brand ? `${product.brand} · ` : ''}{product.category}</span>
              {product.variant && <span className="prod-variant-chip">{product.variant}</span>}
            </div>

            <h3 className="pd-title">{product.name}</h3>
            {hasStock && (
              <div style={{ marginTop: 4 }}>
                <span className={`prod-stock-pill ${out ? 'out' : maxStock <= 12 ? 'low' : ''}`}>
                  {out ? 'Out of stock' : maxStock <= 12 ? `Only ${maxStock} left` : `${maxStock} in stock`}
                </span>
              </div>
            )}
            <p className="pd-desc">
              {product.description || `${product.name} (${product.category})`}
            </p>

            <div className="pd-rate-row">
              {hasPrice ? (
                <>
                  <strong className="pd-rate-now">₹{unitPrice.toFixed(2)}</strong>
                  {product.unit && <span className="pd-rate-unit">/ {product.unit}</span>}
                  {disc.hasDiscount && (
                    <>
                      <span className="price-mrp">₹{disc.mrp.toFixed(0)}</span>
                      <span className="prod-save-pill">Save ₹{disc.savings.toFixed(0)}/{product.unit || 'unit'}</span>
                    </>
                  )}
                </>
              ) : (
                <span className="price-unset">Price not set in catalog yet</span>
              )}
            </div>

            <div className="pd-qty-box">
              <div className="pd-qty-head">
                <span>Select Quantity <em>(Optional)</em></span>
                {validQty > 0 && (
                  <button type="button" className="pd-clear-qty" onClick={() => setQtyInput('0')}>
                    Clear qty
                  </button>
                )}
              </div>

              {availablePresets.length > 0 && (
                <div className="pd-presets">
                  {availablePresets.map(preset => {
                    const active = Math.abs(validQty - preset.qty) < 0.001
                    const presetPrice = Math.round(unitPrice * preset.qty * 100) / 100
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        disabled={out}
                        className={`pd-preset-btn ${active ? 'active' : ''}`}
                        onClick={() => setQtyInput(String(preset.qty))}
                      >
                        <strong>{preset.label}</strong>
                        {hasPrice && <span>₹{presetPrice.toFixed(presetPrice % 1 === 0 ? 0 : 2)}</span>}
                      </button>
                    )
                  })}
                </div>
              )}

              <div className="pd-custom-row">
                <span className="pd-custom-label">Custom qty</span>
                <div className="pd-stepper">
                  <button type="button" onClick={stepDown} disabled={out || validQty <= 0} aria-label="Decrease quantity">
                    <Minus size={15} />
                  </button>
                  <input
                    type="number"
                    min="0"
                    max={maxStock > 0 ? maxStock : undefined}
                    step={unitInfo.step}
                    value={qtyInput}
                    disabled={out}
                    onChange={e => setQtyInput(e.target.value)}
                    aria-label="Custom quantity"
                  />
                  <button type="button" onClick={stepUp} disabled={out || (maxStock > 0 && validQty >= maxStock)} aria-label="Increase quantity">
                    <Plus size={15} />
                  </button>
                </div>
                <span className="pd-custom-unit">{product.unit}</span>
              </div>
            </div>

            <div className="pd-calc-card">
              <div className="pd-calc-line">
                <span>Product ID · Brand</span>
                <strong>{code}{product.brand ? ` · ${product.brand}` : ''}</strong>
              </div>
              {product.variant && (
                <div className="pd-calc-line">
                  <span>Variant / Flavour</span>
                  <strong>{product.variant}</strong>
                </div>
              )}
              {hasPrice && (
                <>
                  <div className="pd-calc-line">
                    <span>Unit Price × Quantity</span>
                    <strong>₹{unitPrice.toFixed(2)} × {validQty > 0 ? unitInfo.format(validQty) : '0'}</strong>
                  </div>
                  {disc.hasDiscount && validQty > 0 && (
                    <>
                      <div className="pd-calc-line">
                        <span>MRP Total</span>
                        <span style={{ textDecoration: 'line-through' }}>₹{allocatedMrp.toFixed(2)}</span>
                      </div>
                      <div className="pd-calc-line save">
                        <span>You Save ({disc.percent}% OFF)</span>
                        <strong>− ₹{allocatedSavings.toFixed(2)}</strong>
                      </div>
                    </>
                  )}
                  <div className="pd-calc-total">
                    <span>Allocated Total <small>(Zero GST)</small></span>
                    <strong>₹{allocatedPrice.toFixed(2)}</strong>
                  </div>
                </>
              )}
            </div>

            <div className="pd-actions">
              <button
                type="button"
                className="sf-btn-primary pd-add-btn"
                disabled={out}
                onClick={handleConfirm}
              >
                {out ? (
                  'Out of Stock'
                ) : validQty <= 0 ? (
                  <><Check size={15} /> {inCartQty > 0 ? 'Remove from Bag' : 'Done (Skip Adding)'}</>
                ) : hasPrice ? (
                  <><ShoppingBag size={15} /> {inCartQty > 0 ? 'Update Bag' : 'Add to Bag'} · ₹{allocatedPrice.toFixed(2)}</>
                ) : (
                  <><ShoppingBag size={15} /> {inCartQty > 0 ? 'Update Bag' : 'Add to Bag / List'}</>
                )}
              </button>

              <div className="pd-sub-actions">
                <button
                  type="button"
                  className="sf-btn-secondary"
                  style={{ height: 36, fontSize: 12, padding: '0 12px', color: isWishlisted ? '#fb7185' : undefined, borderColor: isWishlisted ? 'rgba(251,113,133,0.48)' : undefined }}
                  onClick={() => onToggleWishlist?.(product.id)}
                >
                  <Heart size={13} fill={isWishlisted ? 'currentColor' : 'none'} /> {isWishlisted ? 'Saved' : 'Wishlist'}
                </button>
                <button
                  type="button"
                  className="sf-btn-secondary"
                  style={{ flex: 1, height: 36, fontSize: 12 }}
                  onClick={() => {
                    const qText = validQty > 0 ? `${unitInfo.format(validQty)} of ${product.name}` : product.name
                    onClose()
                    onAskGrovia?.(`Tell me the price, stock, and discount details for ${qText} (${code}).`, product)
                  }}
                >
                  <Sparkles size={13} /> Ask AI About This
                </button>
                {inCartQty > 0 && (
                  <button
                    type="button"
                    className="sf-btn-danger"
                    style={{ height: 36, fontSize: 12, padding: '0 12px' }}
                    onClick={handleRemove}
                  >
                    <Trash2 size={13} /> Remove
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
