export function getDiscountInfo(product) {
  const price = Number(product?.price || 0)
  const rawMrp = product?.originalPrice !== null && product?.originalPrice !== undefined
    ? Number(product.originalPrice)
    : 0
  const hasDiscount = Number.isFinite(rawMrp) && Number.isFinite(price) && rawMrp > price && price >= 0
  if (!hasDiscount) {
    return { mrp: 0, price, percent: 0, savings: 0, hasDiscount: false }
  }
  const savings = Math.round((rawMrp - price) * 100) / 100
  const percent = Math.round(((rawMrp - price) / rawMrp) * 100)
  if (percent <= 0 || savings <= 0) {
    return { mrp: 0, price, percent: 0, savings: 0, hasDiscount: false }
  }
  return { mrp: rawMrp, price, percent, savings, hasDiscount: true }
}

export function getCartMrpSavings(cart = []) {
  let total = 0
  for (const entry of cart) {
    const info = getDiscountInfo(entry?.product)
    if (info.hasDiscount) {
      total += info.savings * Number(entry?.qty || 0)
    }
  }
  return Math.round(total * 100) / 100
}
