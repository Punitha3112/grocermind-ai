// Natural online supermarket aisle order (Fresh Produce & Daily Essentials first, bundles last)
export const SUPERMARKET_AISLE_ORDER = [
  'Fresh Vegetables',
  'Fresh Fruits',
  'Fresh Produce',
  'Dairy & Eggs',
  'Bakery & Breakfast',
  'Rice, Grains & Flours',
  'Pulses & Dals',
  'Pantry & Grains',
  'Cooking Oils & Ghee',
  'Spices & Masalas',
  'Dry Fruits & Nuts',
  'Snacks & Biscuits',
  'Snacks & Drinks',
  'Beverages & Juices',
  'Tea, Coffee & Health Drinks',
  'Ready-to-Cook & Sauces',
  'Frozen & Ice Cream',
  'Household & Cleaning',
  'Household & Care',
  'Personal Care & Wellness',
  'Baby Care',
  'Pet Care',
  'Kitchen & Home Essentials',
  'Pooja Essentials',
  'Stationery',
  'Electronics & Accessories',
  'Organic Products',
  'Imported & Gourmet Foods',
  'Combo Meals'
]

const AISLE_INDEX = new Map(
  SUPERMARKET_AISLE_ORDER.map((name, idx) => [name.toLowerCase(), idx])
)

export function getAisleRank(category) {
  const key = String(category || '').trim().toLowerCase()
  return AISLE_INDEX.has(key) ? AISLE_INDEX.get(key) : 99
}

export function getCategoryDisplayLabel(category) {
  if (category === 'Combo Meals') return 'Value Bundles'
  return category
}

export function sortCategoriesByAisle(entries) {
  return [...entries].sort((a, b) => {
    const nameA = typeof a === 'string' ? a : a.name
    const nameB = typeof b === 'string' ? b : b.name
    const rankDiff = getAisleRank(nameA) - getAisleRank(nameB)
    if (rankDiff !== 0) return rankDiff
    return String(nameA).localeCompare(String(nameB))
  })
}

const HERO_STAPLE_PRIORITY = [
  'carrot',
  'tomato',
  'potato',
  'onion',
  'apple',
  'banana',
  'mango',
  'broccoli',
  'milk',
  'paneer',
  'egg',
  'bread',
  'basmati',
  'rice'
]

export function getStapleRank(product) {
  const n = String(product?.name || '').toLowerCase()
  for (let i = 0; i < HERO_STAPLE_PRIORITY.length; i++) {
    if (n.includes(HERO_STAPLE_PRIORITY[i])) return i
  }
  return 99
}

export function sortProductsSupermarket(list) {
  return [...list].sort((a, b) => {
    // 1. Always push Combo Meals / bundles behind individual supermarket products
    const bundleA = a.category === 'Combo Meals' ? 1 : 0
    const bundleB = b.category === 'Combo Meals' ? 1 : 0
    if (bundleA !== bundleB) return bundleA - bundleB

    // 2. Natural supermarket aisle order (Fresh Veg -> Fruits -> Dairy -> Bakery -> Staples -> ...)
    const aisleDiff = getAisleRank(a.category) - getAisleRank(b.category)
    if (aisleDiff !== 0) return aisleDiff

    // 3. Within Fresh Veg/Fruits/Dairy, show recognizable everyday items first (Carrot, Tomato, Potato, Onion...)
    const stapleDiff = getStapleRank(a) - getStapleRank(b)
    if (stapleDiff !== 0) return stapleDiff

    // 4. Alphabetical within aisle so every product has a clean, predictable spot
    return String(a.name || '').localeCompare(String(b.name || ''))
  })
}
