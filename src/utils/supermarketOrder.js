// Exact category order matching the user's provided supermarket document
export const SUPERMARKET_AISLE_ORDER = [
  'Fruits',
  'Vegetables',
  'Rice & Grains',
  'Dals & Pulses',
  'Oils & Ghee',
  'Spices & Masala',
  'Dairy Products',
  'Bakery',
  'Snacks',
  'Chocolates',
  'Beverages',
  'Frozen Foods',
  'Ready-to-Cook',
  'Personal Care',
  'Household Cleaning',
  'Baby Care',
  'Kitchen Essentials'
]

const AISLE_INDEX = new Map(
  SUPERMARKET_AISLE_ORDER.map((name, idx) => [name.toLowerCase(), idx])
)

export function getAisleRank(category) {
  const key = String(category || '').trim().toLowerCase()
  return AISLE_INDEX.has(key) ? AISLE_INDEX.get(key) : 99
}

export function getCategoryDisplayLabel(category) {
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

export function normalizeSearchText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function sortProductsSupermarket(list) {
  return [...list].sort((a, b) => {
    const aisleDiff = getAisleRank(a.category) - getAisleRank(b.category)
    if (aisleDiff !== 0) return aisleDiff
    const codeA = String(a.productCode || '')
    const codeB = String(b.productCode || '')
    if (codeA && codeB) return codeA.localeCompare(codeB)
    return String(a.name || '').localeCompare(String(b.name || ''))
  })
}
