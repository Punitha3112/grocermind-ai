import {
  ShoppingBasket, Package, Apple, Cherry, Citrus, Grape, Banana,
  Carrot, Leaf, Sprout, Salad, Wheat, Bean, Milk, Egg,
  Sandwich, Croissant, CakeSlice, Cookie, Candy, Coffee, CupSoda,
  GlassWater, Droplets, Flame, UtensilsCrossed, Soup, Pizza,
  IceCreamCone, Snowflake, Sparkles, SprayCan, Bath, HeartPulse,
  ShieldCheck, Pill, Baby, BatteryCharging, Lightbulb, Shirt,
  Trash2, Gift, ChefHat, Nut, Popcorn, Donut, CookingPot
} from 'lucide-react'

const THEME_MAP = {
  combo: { cls: 'vis-combo', accent: '#ffd166', bg: 'rgba(255, 209, 102, 0.22)', ring: 'rgba(255, 209, 102, 0.50)' },
  veg: { cls: 'vis-produce', accent: '#3ef095', bg: 'rgba(0, 235, 120, 0.20)', ring: 'rgba(0, 255, 136, 0.45)' },
  fruit: { cls: 'vis-fruit', accent: '#ff7b89', bg: 'rgba(255, 107, 129, 0.20)', ring: 'rgba(255, 123, 137, 0.46)' },
  dairy: { cls: 'vis-dairy', accent: '#60d6ff', bg: 'rgba(0, 200, 255, 0.20)', ring: 'rgba(96, 214, 255, 0.46)' },
  bakery: { cls: 'vis-bakery', accent: '#ffb86c', bg: 'rgba(255, 170, 85, 0.20)', ring: 'rgba(255, 184, 108, 0.46)' },
  grain: { cls: 'vis-pantry', accent: '#f6d365', bg: 'rgba(246, 211, 101, 0.20)', ring: 'rgba(246, 211, 101, 0.44)' },
  oil: { cls: 'vis-oil', accent: '#ffc94d', bg: 'rgba(255, 193, 7, 0.20)', ring: 'rgba(255, 209, 102, 0.46)' },
  spice: { cls: 'vis-spice', accent: '#ff8a5b', bg: 'rgba(255, 112, 67, 0.22)', ring: 'rgba(255, 138, 91, 0.48)' },
  snack: { cls: 'vis-snacks', accent: '#c084fc', bg: 'rgba(192, 132, 252, 0.20)', ring: 'rgba(192, 132, 252, 0.46)' },
  bev: { cls: 'vis-bev', accent: '#38bdf8', bg: 'rgba(56, 189, 248, 0.20)', ring: 'rgba(56, 189, 248, 0.46)' },
  coffee: { cls: 'vis-coffee', accent: '#d6a472', bg: 'rgba(180, 125, 75, 0.22)', ring: 'rgba(214, 164, 114, 0.46)' },
  ready: { cls: 'vis-ready', accent: '#fb7185', bg: 'rgba(251, 113, 133, 0.20)', ring: 'rgba(251, 113, 133, 0.44)' },
  dryfruit: { cls: 'vis-dryfruit', accent: '#f5b041', bg: 'rgba(245, 176, 65, 0.22)', ring: 'rgba(245, 176, 65, 0.46)' },
  frozen: { cls: 'vis-frozen', accent: '#67e8f9', bg: 'rgba(103, 232, 249, 0.20)', ring: 'rgba(103, 232, 249, 0.48)' },
  home: { cls: 'vis-home', accent: '#5eead4', bg: 'rgba(94, 234, 212, 0.20)', ring: 'rgba(94, 234, 212, 0.44)' },
  care: { cls: 'vis-care', accent: '#f472b6', bg: 'rgba(244, 114, 182, 0.20)', ring: 'rgba(244, 114, 182, 0.46)' }
}

function getThemeKey(category = '') {
  const c = String(category).toLowerCase()
  if (c.includes('combo')) return 'combo'
  if (c.includes('fruit')) return 'fruit'
  if (c.includes('veg') || c.includes('produce')) return 'veg'
  if (c.includes('dairy') || c.includes('egg')) return 'dairy'
  if (c.includes('bakery') || c.includes('breakfast')) return 'bakery'
  if (c.includes('oil') || c.includes('ghee')) return 'oil'
  if (c.includes('spice') || c.includes('masala')) return 'spice'
  if (c.includes('pulse') || c.includes('dal') || c.includes('rice') || c.includes('grain') || c.includes('flour') || c.includes('pantry')) return 'grain'
  if (c.includes('tea') || c.includes('coffee') || c.includes('health')) return 'coffee'
  if (c.includes('beverage') || c.includes('juice')) return 'bev'
  if (c.includes('dry fruit') || c.includes('nut')) return 'dryfruit'
  if (c.includes('frozen') || c.includes('ice cream')) return 'frozen'
  if (c.includes('ready') || c.includes('sauce')) return 'ready'
  if (c.includes('household') || c.includes('clean')) return 'home'
  if (c.includes('personal') || c.includes('wellness')) return 'care'
  if (c.includes('snack') || c.includes('biscuit') || c.includes('drink')) return 'snack'
  return 'veg'
}

export function getProductTheme(category) {
  return THEME_MAP[getThemeKey(category)] || THEME_MAP.veg
}

export function pickProductIcon(product) {
  const name = String(product?.name || '').toLowerCase()
  const cat = String(product?.category || '').toLowerCase()

  // Combos & kits
  if (/combo|bucket|bundle|kit|box/.test(name) || cat.includes('combo')) {
    return /party|gift|fest/.test(name) ? Gift : ShoppingBasket
  }

  // Dairy & Eggs
  if (/\begg/.test(name)) return Egg
  if (/milk|lassi|buttermilk|cream|yogurt|curd|paneer|cheese|butter|ghee|tofu/.test(name)) return Milk

  // Beverages, Tea & Coffee
  if (/coffee|espresso|brew|chai|tea|matcha|kahwa|latte|cocoa|malt/.test(name)) return Coffee
  if (/juice|orange|lemon|lime|mosambi|citrus|mandarin|kinnow|squash|marmalade/.test(name)) return Citrus
  if (/water|soda|tonic|sparkling|electrolyte|kombucha|coconut/.test(name)) return GlassWater
  if (/cola|ale|nectar|sharbat|syrup|drink/.test(name)) return CupSoda

  // Fruits
  if (/banana/.test(name)) return Banana
  if (/strawberry|cherry|lychee|plum|peach|cranberr|blueberr|berr/.test(name)) return Cherry
  if (/grape|raisin|fig|anjeer|prune|date/.test(name)) return Grape
  if (/apple|pear|guava|pomegranate|mango|papaya|melon|kiwi|pineapple|avocado|sapota|starfruit|dragon/.test(name)) return Apple

  // Vegetables & Herbs
  if (/spinach|palak|lettuce|cabbage|mint|coriander|curry|methi|herb|moringa|amaranthus|basil|leaf|leaves/.test(name)) return Leaf
  if (/broccoli|cauliflower|sprout|peas|beans|drumstick/.test(name)) return Sprout
  if (/carrot|beetroot|radish|potato|turnip|yam|arbi|ginger|garlic|onion|tomato|capsicum|bell pepper|brinjal|gourd|corn|cucumber|pumpkin|zucchini|mushroom/.test(name)) return Carrot

  // Bakery & Breakfast
  if (/croissant|puff|khari|roll/.test(name)) return Croissant
  if (/muffin|cake|pancake|pastry/.test(name)) return CakeSlice
  if (/donut|doughnut/.test(name)) return Donut
  if (/bread|loaf|bun|pav|kulcha|wrap|tortilla|paratha|thepla|roti|papad|khakhra/.test(name)) return Sandwich
  if (/cookie|biscuit|rusk|cracker|wafer|choco|granola|muesli|oat|flake|poha|cereal|bar/.test(name)) return Cookie

  // Snacks, Candy & Nuts
  if (/popcorn/.test(name)) return Popcorn
  if (/candy|lozenge|drop|chocolate|honey|jam|spread|syrup|sugar/.test(name)) return Candy
  if (/almond|cashew|walnut|pistachio|peanut|hazelnut|nut|seed|makhana|trail/.test(name)) return Nut

  // Ready-to-cook, Sauces, Pasta & Noodles
  if (/pizza/.test(name)) return Pizza
  if (/soup|rasam|sambar|dal makhani|palak paneer|chole|rajma|curry/.test(name)) return Soup
  if (/pasta|penne|fusilli|spaghetti|macaroni|noodle|vermicelli|biryani|pulao|momo|fries|tikki|nugget/.test(name)) return CookingPot
  if (/sauce|ketchup|mayo|chutney|pesto|salsa|pickle|vinegar|dip/.test(name)) return UtensilsCrossed

  // Frozen & Ice Cream
  if (/ice cream|kulfi|sorbet/.test(name)) return IceCreamCone
  if (/frozen|froz/.test(name) || cat.includes('frozen')) return Snowflake

  // Oils, Spices, Rice, Grains & Pulses
  if (/oil|ghee|essence/.test(name) || cat.includes('oil')) return Droplets
  if (/chilli|pepper|masala|spice|clove|cinnamon|cardamom|saffron|turmeric|cumin|mustard|fennel|ajwain|oregano|peri|bbq|salt|hing|star anise|nutmeg|bay/.test(name) || cat.includes('spice')) return Flame
  if (/dal|moong|urad|chana|masoor|rajma|lobia|soybean|soya|pea|bean|vatana|gram|moth/.test(name) || cat.includes('pulse') || cat.includes('dal')) return Bean
  if (/rice|atta|flour|rava|sooji|maida|besan|millet|quinoa|barley|dalia|sabudana|ragi|jowar|bajra|sattu|oats/.test(name) || cat.includes('grain') || cat.includes('rice')) return Wheat

  // Household & Personal Care
  if (/battery/.test(name)) return BatteryCharging
  if (/bulb|led|lamp/.test(name)) return Lightbulb
  if (/garbage|bin|liner/.test(name)) return Trash2
  if (/laundry|detergent|fabric|softener|stain/.test(name)) return Shirt
  if (/dishwash|floor|toilet|glass|spray|freshener|cleaner|vaporizer|foil|wrap|tissue|napkin|paper|cloth|sponge|scrubber|agarbatti|camphor|match/.test(name) || cat.includes('household')) return SprayCan
  if (/baby/.test(name)) return Baby
  if (/bandage|antiseptic|balm|relief|immunity|protein|whey/.test(name)) return HeartPulse
  if (/soap|wash|shampoo|conditioner|lotion|cream|sunscreen|lip|deo|shaving|razor|mouthwash|tooth|floss|serum|talc|wipes|sanitizer|cotton/.test(name) || cat.includes('personal')) return Bath

  // Category fallback
  if (cat.includes('fruit')) return Apple
  if (cat.includes('veg') || cat.includes('produce')) return Salad
  if (cat.includes('bakery')) return Croissant
  if (cat.includes('spice')) return Flame
  if (cat.includes('coffee') || cat.includes('tea')) return Coffee
  if (cat.includes('beverage')) return CupSoda
  if (cat.includes('dairy')) return Milk
  if (cat.includes('ready')) return ChefHat
  if (cat.includes('snack')) return Cookie
  if (cat.includes('dry fruit')) return Nut
  if (cat.includes('care')) return Sparkles
  return Package
}

export default function ProductIcon({ product, size = 'card' }) {
  const theme = getProductTheme(product?.category)
  const Icon = pickProductIcon(product)

  if (product?.imageUrl) {
    return (
      <img
        src={product.imageUrl}
        alt={product.name || 'Product'}
        loading="lazy"
        className="prod-real-img"
      />
    )
  }

  if (size === 'sm') {
    return (
      <span
        className="prod-icon-sm"
        style={{ background: theme.bg, borderColor: theme.ring, color: theme.accent }}
      >
        <Icon size={17} strokeWidth={1.9} />
      </span>
    )
  }

  if (size === 'xs') {
    return (
      <span
        className="prod-icon-xs"
        style={{ background: theme.bg, borderColor: theme.ring, color: theme.accent }}
      >
        <Icon size={13} strokeWidth={2} />
      </span>
    )
  }

  return (
    <div
      className="prod-icon-medallion"
      style={{
        '--pi-accent': theme.accent,
        '--pi-bg': theme.bg,
        '--pi-ring': theme.ring
      }}
    >
      <div className="prod-icon-glow" />
      <div className="prod-icon-ring">
        <Icon size={40} strokeWidth={1.7} />
      </div>
    </div>
  )
}
