import { X, Printer, Download, FileSpreadsheet, CheckCircle2, ReceiptText } from 'lucide-react'

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function formatBillDate(value) {
  try {
    return new Date(value || Date.now()).toLocaleString([], {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch {
    return String(value || '')
  }
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function buildPrintableInvoiceHtml(order) {
  const invNo = escapeHtml(order.invoiceNumber || `INV-${order.orderCode}`)
  const cgst = order.cgst ?? Math.round((Number(order.tax || 0) / 2) * 100) / 100
  const sgst = order.sgst ?? Math.round((Number(order.tax || 0) / 2) * 100) / 100
  const discount = Number(order.discountAmount || 0)
  const rowsHtml = (order.items || [])
    .map(
      (line, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>${escapeHtml(line.emoji || '')} ${escapeHtml(line.name)} <span style="color:#5c6f65;font-size:11px;">(${escapeHtml(line.unit || 'pc')})</span></td>
        <td style="text-align:center;">${Number(line.qty)}</td>
        <td style="text-align:right;">₹${Number(line.price).toFixed(2)}</td>
        <td style="text-align:right;font-weight:600;">₹${Number(line.lineTotal).toFixed(2)}</td>
      </tr>`
    )
    .join('')

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Tax Invoice — ${invNo}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #0e261a; background: #f4faf6; margin: 0; padding: 28px; }
  .sheet { max-width: 720px; margin: 0 auto; background: #fff; border: 1px solid #cce6d6; border-radius: 14px; padding: 30px; box-shadow: 0 12px 36px rgba(0,0,0,0.08); }
  .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #00a854; padding-bottom: 16px; margin-bottom: 18px; gap: 16px; }
  .brand { font-size: 24px; font-weight: 800; color: #007d3e; margin: 0; }
  .sub { font-size: 12px; color: #4c6458; margin: 3px 0 0; line-height: 1.5; }
  .inv-tag { text-align: right; }
  .inv-tag h2 { margin: 0; font-size: 18px; letter-spacing: 1px; color: #0b2e1b; }
  .inv-tag .code { font-size: 13px; font-weight: 700; color: #007d3e; margin-top: 4px; }
  .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 18px; padding: 12px 14px; background: #f2fbf6; border: 1px solid #d2ebdc; border-radius: 10px; font-size: 12.5px; }
  .meta div strong { display: block; color: #006c36; font-size: 10.5px; letter-spacing: 0.7px; text-transform: uppercase; margin-bottom: 2px; }
  table { width: 100%; border-collapse: collapse; margin: 14px 0 18px; font-size: 13px; }
  th { background: #e6f9ee; color: #054424; padding: 9px 10px; border: 1px solid #bce2cb; text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.6px; }
  td { padding: 9px 10px; border: 1px solid #d6ebe0; }
  tr:nth-child(even) td { background: #f9fcfa; }
  .totals { width: 290px; margin-left: auto; border: 1px solid #cce6d6; border-radius: 10px; padding: 12px 14px; background: #f9fdfb; font-size: 13px; }
  .t-row { display: flex; justify-content: space-between; margin: 5px 0; color: #365043; }
  .t-row.disc { color: #008242; font-weight: 700; }
  .t-row.grand { border-top: 2px solid #00a854; margin-top: 8px; padding-top: 8px; font-size: 16px; font-weight: 800; color: #062b17; }
  .foot { margin-top: 24px; padding-top: 12px; border-top: 1px dashed #b9d9c6; text-align: center; font-size: 11.5px; color: #546c60; }
  @media print { body { background: #fff; padding: 0; } .sheet { border: 0; box-shadow: none; padding: 10px; } }
</style>
</head>
<body>
  <div class="sheet">
    <div class="top">
      <div>
        <h1 class="brand">GrocerMind Fresh Mart</h1>
        <p class="sub">Smart AI Grocery Kiosk · Powered by Grovia<br/>GSTIN: 33AABCG1234F1Z5 · Chennai, Tamil Nadu</p>
      </div>
      <div class="inv-tag">
        <h2>TAX INVOICE</h2>
        <div class="code">${invNo}</div>
        <div class="sub">Order: ${escapeHtml(order.orderCode)}</div>
      </div>
    </div>

    <div class="meta">
      <div>
        <strong>Billed To</strong>
        ${escapeHtml(order.customerName || 'Walk-in Guest')}${order.customerPhone ? `<br/>Phone: ${escapeHtml(order.customerPhone)}` : ''}
      </div>
      <div style="text-align:right;">
        <strong>Order Details</strong>
        Date: ${escapeHtml(formatBillDate(order.createdAt))}<br/>
        ${escapeHtml(order.orderType)} · Paid via ${escapeHtml(order.paymentMethod || 'UPI')}
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:38px;">#</th>
          <th>Item Description</th>
          <th style="width:64px;text-align:center;">Qty</th>
          <th style="width:105px;text-align:right;">Rate (₹)</th>
          <th style="width:115px;text-align:right;">Amount (₹)</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <div class="totals">
      <div class="t-row"><span>Subtotal</span><span>₹${Number(order.subtotal).toFixed(2)}</span></div>
      ${discount > 0 ? `<div class="t-row disc"><span>Discount (${escapeHtml(order.couponCode || 'PROMO')})</span><span>− ₹${discount.toFixed(2)}</span></div>` : ''}
      <div class="t-row"><span>CGST (2.5%)</span><span>₹${Number(cgst).toFixed(2)}</span></div>
      <div class="t-row"><span>SGST (2.5%)</span><span>₹${Number(sgst).toFixed(2)}</span></div>
      <div class="t-row grand"><span>Grand Total</span><span>₹${Number(order.total).toFixed(2)}</span></div>
    </div>

    ${order.notes ? `<p class="sub" style="margin-top:14px;"><strong>Note:</strong> ${escapeHtml(order.notes)}</p>` : ''}

    <div class="foot">
      Thank you for shopping with <strong>GrocerMind AI</strong>! 🛒<br/>
      This is a computer-generated tax invoice stored securely in Neon Postgres.
    </div>
  </div>
</body>
</html>`
}

export default function BillModal({ order, isFreshOrder = false, onClose, onViewHistory, onNewOrder }) {
  if (!order) return null

  const invoiceNo = order.invoiceNumber || `INV-${order.orderCode}`
  const cgst = order.cgst ?? Math.round((Number(order.tax || 0) / 2) * 100) / 100
  const sgst = order.sgst ?? Math.round((Number(order.tax || 0) / 2) * 100) / 100
  const discount = Number(order.discountAmount || 0)

  function handlePrintBill() {
    const win = window.open('', '_blank', 'width=820,height=720')
    if (!win) {
      window.print()
      return
    }
    win.document.open()
    win.document.write(buildPrintableInvoiceHtml(order))
    win.document.close()
    win.focus()
    setTimeout(() => win.print(), 300)
  }

  function handleDownloadCsv() {
    const rows = [
      ['Invoice Number', invoiceNo],
      ['Order Code', order.orderCode],
      ['Customer', order.customerName || 'Walk-in Guest'],
      ['Phone', order.customerPhone || ''],
      ['Order Type', order.orderType],
      ['Payment Method', order.paymentMethod || 'UPI'],
      ['Date', formatBillDate(order.createdAt)],
      [],
      ['Item', 'Unit', 'Qty', 'Rate (INR)', 'Amount (INR)'],
      ...(order.items || []).map(l => [l.name, l.unit || 'pc', l.qty, Number(l.price).toFixed(2), Number(l.lineTotal).toFixed(2)]),
      [],
      ['Subtotal', '', '', '', Number(order.subtotal).toFixed(2)],
      ...(discount > 0 ? [[`Coupon (${order.couponCode})`, '', '', '', `-${discount.toFixed(2)}`]] : []),
      ['CGST (2.5%)', '', '', '', Number(cgst).toFixed(2)],
      ['SGST (2.5%)', '', '', '', Number(sgst).toFixed(2)],
      ['Grand Total', '', '', '', Number(order.total).toFixed(2)]
    ]
    const csv = '\uFEFF' + rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n')
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `${invoiceNo}.csv`)
  }

  function handleDownloadHtml() {
    const html = buildPrintableInvoiceHtml(order)
    downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8;' }), `${invoiceNo}.html`)
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="bill-modal" onClick={e => e.stopPropagation()}>
        <button type="button" className="mini-icon-btn bill-close-btn" onClick={onClose} aria-label="Close bill">
          <X size={16} />
        </button>

        <div className="bill-head">
          <div className="receipt-check" style={{ margin: '0 auto 10px', width: 52, height: 52 }}>
            {isFreshOrder ? <CheckCircle2 size={28} /> : <ReceiptText size={26} />}
          </div>
          <h2>{isFreshOrder ? 'Order Confirmed — Tax Invoice' : 'Tax Invoice / Bill'}</h2>
          <p className="bill-sub">GrocerMind Fresh Mart · GSTIN: 33AABCG1234F1Z5</p>
          <div className="bill-badges">
            <span className="receipt-code" style={{ margin: 0 }}>{invoiceNo}</span>
            <span className="status-chip ready">{order.orderCode}</span>
            <span className="status-chip completed">{order.paymentMethod || 'UPI'}</span>
          </div>
        </div>

        <div className="bill-meta-grid">
          <div>
            <span>Customer</span>
            <strong>{order.customerName || 'Walk-in Guest'}</strong>
            {order.customerPhone && <small>{order.customerPhone}</small>}
          </div>
          <div style={{ textAlign: 'right' }}>
            <span>Issued</span>
            <strong>{formatBillDate(order.createdAt)}</strong>
            <small>{order.orderType} · {order.status}</small>
          </div>
        </div>

        <div className="bill-table-wrap">
          <table className="bill-table">
            <thead>
              <tr>
                <th>Item</th>
                <th style={{ textAlign: 'center' }}>Qty</th>
                <th style={{ textAlign: 'right' }}>Rate</th>
                <th style={{ textAlign: 'right' }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {(order.items || []).map((line, i) => (
                <tr key={i}>
                  <td>
                    <span>{line.emoji || '🛒'} {line.name}</span>
                    <small> / {line.unit || 'pc'}</small>
                  </td>
                  <td style={{ textAlign: 'center' }}>{line.qty}</td>
                  <td style={{ textAlign: 'right' }}>₹{Number(line.price).toFixed(2)}</td>
                  <td style={{ textAlign: 'right', fontWeight: 700 }}>₹{Number(line.lineTotal).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bill-summary">
          <div className="bill-row"><span>Subtotal</span><span>₹{Number(order.subtotal).toFixed(2)}</span></div>
          {discount > 0 && (
            <div className="bill-row disc">
              <span>Coupon Discount ({order.couponCode})</span>
              <span>− ₹{discount.toFixed(2)}</span>
            </div>
          )}
          <div className="bill-row"><span>CGST (2.5%)</span><span>₹{Number(cgst).toFixed(2)}</span></div>
          <div className="bill-row"><span>SGST (2.5%)</span><span>₹{Number(sgst).toFixed(2)}</span></div>
          <div className="bill-row total"><span>Grand Total</span><span>₹{Number(order.total).toFixed(2)}</span></div>
        </div>

        {order.notes && (
          <div className="bill-note">Note: “{order.notes}”</div>
        )}

        <div className="bill-actions">
          <button type="button" className="sf-btn-primary" onClick={handlePrintBill}>
            <Printer size={15} /> Print / Save PDF
          </button>
          <button type="button" className="sf-btn-secondary" onClick={handleDownloadCsv}>
            <FileSpreadsheet size={14} /> Excel (.csv)
          </button>
          <button type="button" className="sf-btn-secondary" onClick={handleDownloadHtml}>
            <Download size={14} /> Save Bill
          </button>
        </div>

        <div className="bill-footer-links">
          {onViewHistory && (
            <button type="button" className="btn-ghost" onClick={onViewHistory}>
              View Order History
            </button>
          )}
          {onNewOrder ? (
            <button type="button" className="btn-ghost" onClick={onNewOrder}>
              Start New Order
            </button>
          ) : (
            <button type="button" className="btn-ghost" onClick={onClose}>
              Close
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
