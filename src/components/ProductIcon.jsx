import { useState, useEffect } from 'react'
import { ImageOff } from 'lucide-react'

const THEME_MAP = {
  fruits: { cls: 'vis-fruit' },
  vegetables: { cls: 'vis-produce' },
  rice: { cls: 'vis-pantry' },
  dals: { cls: 'vis-pantry' },
  oils: { cls: 'vis-oil' },
  spices: { cls: 'vis-spice' },
  dairy: { cls: 'vis-dairy' },
  bakery: { cls: 'vis-bakery' },
  snacks: { cls: 'vis-snacks' },
  chocolates: { cls: 'vis-coffee' },
  beverages: { cls: 'vis-bev' },
  frozen: { cls: 'vis-frozen' },
  ready: { cls: 'vis-ready' },
  personal: { cls: 'vis-care' },
  household: { cls: 'vis-home' },
  baby: { cls: 'vis-care' },
  kitchen: { cls: 'vis-home' }
}

export function getProductTheme(category = '') {
  const c = String(category).toLowerCase()
  if (c.includes('fruit')) return THEME_MAP.fruits
  if (c.includes('veg')) return THEME_MAP.vegetables
  if (c.includes('rice') || c.includes('grain')) return THEME_MAP.rice
  if (c.includes('dal') || c.includes('pulse')) return THEME_MAP.dals
  if (c.includes('oil') || c.includes('ghee')) return THEME_MAP.oils
  if (c.includes('spice') || c.includes('masala')) return THEME_MAP.spices
  if (c.includes('dairy')) return THEME_MAP.dairy
  if (c.includes('bakery')) return THEME_MAP.bakery
  if (c.includes('snack')) return THEME_MAP.snacks
  if (c.includes('chocolate')) return THEME_MAP.chocolates
  if (c.includes('beverage')) return THEME_MAP.beverages
  if (c.includes('frozen')) return THEME_MAP.frozen
  if (c.includes('ready')) return THEME_MAP.ready
  if (c.includes('personal')) return THEME_MAP.personal
  if (c.includes('household')) return THEME_MAP.household
  if (c.includes('baby')) return THEME_MAP.baby
  if (c.includes('kitchen')) return THEME_MAP.kitchen
  return { cls: 'vis-produce' }
}

// Strict exact image ONLY — NEVER fall back to generic, category, stock, or emoji images!
export function getProductImageSrc(product) {
  const url = String(product?.imageUrl || '').trim()
  return url
}

export default function ProductIcon({ product, size = 'card' }) {
  const primarySrc = getProductImageSrc(product)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [primarySrc])

  const alt = product?.brand
    ? `${product.brand} ${product?.variant || product?.name || ''}`.trim()
    : (product?.name || 'Product image')

  if (!primarySrc || failed) {
    if (size === 'xs') {
      return (
        <span className="prod-img-unavail xs" title="Image unavailable">
          <ImageOff size={11} />
        </span>
      )
    }
    if (size === 'sm') {
      return (
        <span className="prod-img-unavail sm" title="Image unavailable">
          <ImageOff size={14} />
        </span>
      )
    }
    return (
      <div className="prod-img-unavail card" role="img" aria-label={`Image unavailable for ${alt}`}>
        <ImageOff size={24} />
        <span>Image unavailable</span>
      </div>
    )
  }

  if (size === 'sm') {
    return (
      <img
        src={primarySrc}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className="prod-thumb-sm exact-fit"
      />
    )
  }

  if (size === 'xs') {
    return (
      <img
        src={primarySrc}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className="prod-thumb-xs exact-fit"
      />
    )
  }

  return (
    <img
      src={primarySrc}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className="prod-photo-img exact-fit"
    />
  )
}
