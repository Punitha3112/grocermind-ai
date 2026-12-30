import { Package } from 'lucide-react'

const THEME_MAP = {
  combo: { cls: 'vis-combo', img: '/products/combos.jpg' },
  veg: { cls: 'vis-produce', img: '/products/vegetables.jpg' },
  fruit: { cls: 'vis-fruit', img: '/products/fruits.jpg' },
  dairy: { cls: 'vis-dairy', img: '/products/dairy.jpg' },
  bakery: { cls: 'vis-bakery', img: '/products/bakery.jpg' },
  grain: { cls: 'vis-pantry', img: '/products/grains.jpg' },
  pulses: { cls: 'vis-pantry', img: '/products/pulses.jpg' },
  oil: { cls: 'vis-oil', img: '/products/oils.jpg' },
  spice: { cls: 'vis-spice', img: '/products/spices.jpg' },
  snack: { cls: 'vis-snacks', img: '/products/snacks.jpg' },
  bev: { cls: 'vis-bev', img: '/products/beverages.jpg' },
  coffee: { cls: 'vis-coffee', img: '/products/coffee.jpg' },
  ready: { cls: 'vis-ready', img: '/products/ready.jpg' },
  dryfruit: { cls: 'vis-dryfruit', img: '/products/dryfruits.jpg' },
  frozen: { cls: 'vis-frozen', img: '/products/frozen.jpg' },
  home: { cls: 'vis-home', img: '/products/household.jpg' },
  care: { cls: 'vis-care', img: '/products/personalcare.jpg' }
}

function getThemeKey(product) {
  const name = String(product?.name || '').toLowerCase()
  const cat = String(product?.category || '').toLowerCase()

  if (cat.includes('combo') || /combo|bucket|bundle|party box/.test(name)) return 'combo'
  if (cat.includes('fruit') || /\b(apple|mango|banana|grape|berry|berries|orange|lemon|lime|kiwi|pear|plum|peach|guava|papaya|melon|pineapple|avocado|lychee|pomegranate|fig|sapota|dragon)\b/.test(name)) {
    if (!/juice|nectar|jam|ice cream|sorbet|syrup|squash|soap|lotion|wash|tea|dried/.test(name)) return 'fruit'
  }
  if (cat.includes('veg') || cat.includes('produce')) return 'veg'
  if (cat.includes('dairy') || cat.includes('egg')) return 'dairy'
  if (cat.includes('bakery') || cat.includes('breakfast')) return 'bakery'
  if (cat.includes('oil') || cat.includes('ghee')) return 'oil'
  if (cat.includes('spice') || cat.includes('masala')) return 'spice'
  if (cat.includes('pulse') || cat.includes('dal') || /\b(dal|rajma|chana|moong|urad|masoor|lobia|soya|vatana)\b/.test(name)) return 'pulses'
  if (cat.includes('rice') || cat.includes('grain') || cat.includes('flour') || cat.includes('pantry')) return 'grain'
  if (cat.includes('tea') || cat.includes('coffee') || cat.includes('health')) return 'coffee'
  if (cat.includes('beverage') || cat.includes('juice')) return 'bev'
  if (cat.includes('dry fruit') || cat.includes('nut')) return 'dryfruit'
  if (cat.includes('frozen') || cat.includes('ice cream')) return 'frozen'
  if (cat.includes('ready') || cat.includes('sauce')) return 'ready'
  if (cat.includes('household') || cat.includes('clean')) return 'home'
  if (cat.includes('personal') || cat.includes('wellness')) return 'care'
  if (cat.includes('snack') || cat.includes('biscuit') || cat.includes('drink')) {
    if (/coffee|tea|chai/.test(name)) return 'coffee'
    return 'snack'
  }
  return 'combos' in THEME_MAP ? 'combo' : 'veg'
}

export function getProductTheme(category) {
  return THEME_MAP[getThemeKey({ category })] || THEME_MAP.veg
}

export function getProductImageSrc(product) {
  if (product?.imageUrl) return product.imageUrl
  const key = getThemeKey(product)
  return (THEME_MAP[key] || THEME_MAP.veg).img
}

export default function ProductIcon({ product, size = 'card' }) {
  const src = getProductImageSrc(product)
  const alt = product?.name || product?.category || 'Grocery product'

  if (!src) {
    return (
      <span className={size === 'card' ? 'prod-fallback-box' : 'prod-icon-sm'}>
        <Package size={size === 'xs' ? 12 : size === 'sm' ? 16 : 28} />
      </span>
    )
  }

  if (size === 'sm') {
    return <img src={src} alt={alt} loading="lazy" className="prod-thumb-sm" />
  }

  if (size === 'xs') {
    return <img src={src} alt={alt} loading="lazy" className="prod-thumb-xs" />
  }

  return (
    <>
      <img src={src} alt={alt} loading="lazy" className="prod-photo-img" />
      <div className="prod-photo-scrim" aria-hidden="true" />
    </>
  )
}
