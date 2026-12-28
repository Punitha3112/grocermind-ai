import { useEffect, useState } from 'react'
import {
  CheckCircle2, Lock, ShoppingBasket, Smartphone, CreditCard, Banknote,
  Truck, ReceiptText, ArrowLeft, Loader2, AlertCircle
} from 'lucide-react'
import BillModal from './BillModal'

const PAY_METHODS = [
  { id: 'UPI', label: 'UPI', sub: 'GPay / PhonePe / Paytm', icon: Smartphone },
  { id: 'Card', label: 'Card', sub: 'Debit / Credit', icon: CreditCard },
  { id: 'Cash', label: 'Cash', sub: 'Counter Pay', icon: Banknote },
  { id: 'Pay on Delivery', label: 'Pay on Delivery', sub: 'Cash / UPI at Doorstep', icon: Truck }
]

export default function MobilePayView({ apiBase, paymentId, onGoToStore }) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [session, setSession] = useState(null)
  const [order, setOrder] = useState(null)
  const [method, setMethod] = useState('UPI')
  const [paying, setPaying] = useState(false)
  const [payError, setPayError] = useState('')
  const [showBill, setShowBill] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setError('')
      try {
        const res = await fetch(`${apiBase}/api/payments/${encodeURIComponent(paymentId)}`)
        const data = await res.json()
        if (!res.ok || !data.ok) throw new Error(data.error || 'Payment link not found or expired.')
        if (!active) return
        setSession(data.session)
        setMethod(data.session?.paymentMethod || 'UPI')
        if (data.order) setOrder(data.order)
      } catch (err) {
        if (active) setError(err.message)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [apiBase, paymentId])

  async function handlePayNow() {
    if (paying || !session) return
    setPaying(true)
    setPayError('')
    try {
      const res = await fetch(`${apiBase}/api/payments/${encodeURIComponent(session.id)}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentMethod: method })
      })
      const data = await res.json()
      if (!res.ok || !data.ok) throw new Error(data.error || 'Payment failed. Please try again.')
      setSession(data.session)
      setOrder(data.order)
    } catch (err) {
      setPayError(err.message)
    } finally {
      setPaying(false)
    }
  }

  return (
    <div className="mobile-pay-shell">
      <div className="mobile-pay-card">
        <div className="mobile-pay-brand">
          <div className="brand-icon" style={{ width: 38, height: 38, borderRadius: 12 }}>
            <ShoppingBasket size={20} />
          </div>
          <div>
            <div className="brand-name" style={{ fontSize: 17 }}>Grocer<span>Mind</span> Fresh Mart</div>
            <div className="brand-sub">SECURE CHECKOUT · {paymentId}</div>
          </div>
        </div>

        {loading ? (
          <div className="mobile-pay-center">
            <Loader2 size={32} className="spin-icon" style={{ color: 'var(--green)' }} />
            <p>Loading your bill…</p>
          </div>
        ) : error ? (
          <div className="mobile-pay-center">
            <AlertCircle size={36} style={{ color: 'var(--danger)' }} />
            <h3>Payment Link Unavailable</h3>
            <p>{error}</p>
            <button type="button" className="sf-btn-secondary" onClick={onGoToStore}>
              <ArrowLeft size={14} /> Open Store
            </button>
          </div>
        ) : session?.status === 'PAID' && order ? (
          <div className="mobile-pay-success">
            <div className="pay-success-icon lg"><CheckCircle2 size={50} /></div>
            <h2>{order.paymentMethod === 'Pay on Delivery' ? 'Order Confirmed (Pay on Delivery)!' : 'Payment Successful!'}</h2>
            <p className="bill-sub">
              Your order is confirmed and synced live with the store kiosk &amp; Neon Postgres.
            </p>
            <div className="receipt-code" style={{ margin: '6px 0 12px' }}>
              {order.invoiceNumber || order.orderCode}
            </div>
            <div className="pay-bill-box" style={{ width: '100%', textAlign: 'left' }}>
              <div className="bill-row"><span>Amount Paid</span><strong style={{ color: 'var(--green)' }}>₹{Number(order.total).toFixed(2)}</strong></div>
              <div className="bill-row"><span>Order Code</span><strong>{order.orderCode}</strong></div>
              <div className="bill-row"><span>Payment Mode</span><strong>{order.paymentMethod}</strong></div>
              <div className="bill-row"><span>Order Type</span><strong>{order.orderType}</strong></div>
            </div>
            <button
              type="button"
              className="place-order-btn"
              style={{ marginTop: 14 }}
              onClick={() => setShowBill(true)}
            >
              <ReceiptText size={16} /> View / Print Bill
            </button>
            <button
              type="button"
              className="btn-ghost"
              style={{ width: '100%', marginTop: 8, justifyContent: 'center' }}
              onClick={onGoToStore}
            >
              ← Return to GrocerMind Store
            </button>
          </div>
        ) : (
          <>
            <div className="mobile-pay-amount">
              <span>Amount to Pay</span>
              <strong>₹{Number(session.total).toFixed(2)}</strong>
              <small>{session.customerName || 'Walk-in Guest'} · {session.orderType}</small>
            </div>

            <div className="pay-bill-box">
              <div className="pay-bill-items">
                {(session.items || []).map((line, idx) => (
                  <div key={idx} className="bill-row" style={{ color: 'var(--text)' }}>
                    <span>{line.emoji || '🛒'} {line.qty}× {line.name}</span>
                    <strong>₹{Number(line.lineTotal).toFixed(2)}</strong>
                  </div>
                ))}
              </div>
              <div className="pay-bill-totals">
                <div className="bill-row"><span>Subtotal</span><span>₹{Number(session.subtotal).toFixed(2)}</span></div>
                {Number(session.discountAmount || 0) > 0 && (
                  <div className="bill-row disc">
                    <span>Discount ({session.couponCode})</span>
                    <span>− ₹{Number(session.discountAmount).toFixed(2)}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="mobile-pay-methods">
              <span className="preview-label" style={{ display: 'block', marginBottom: 8 }}>Select Payment Option</span>
              {PAY_METHODS.map(pm => {
                const Icon = pm.icon
                return (
                  <button
                    key={pm.id}
                    type="button"
                    className={`mobile-pm-btn ${method === pm.id ? 'active' : ''}`}
                    onClick={() => setMethod(pm.id)}
                  >
                    <Icon size={18} />
                    <div style={{ textAlign: 'left', flex: 1 }}>
                      <strong>{pm.label}</strong>
                      <small>{pm.sub}</small>
                    </div>
                    <span className="mobile-pm-radio" />
                  </button>
                )
              })}
            </div>

            {payError && <div className="sf-error-box">{payError}</div>}

            <button
              type="button"
              className="place-order-btn"
              style={{ height: 50, fontSize: 15.5, marginTop: 6 }}
              disabled={paying}
              onClick={handlePayNow}
            >
              {paying
                ? <><Loader2 size={18} className="spin-icon" /> Confirming…</>
                : method === 'Pay on Delivery'
                  ? <><Truck size={16} /> Confirm Pay on Delivery · ₹{Number(session.total).toFixed(2)}</>
                  : <><Lock size={16} /> Pay ₹{Number(session.total).toFixed(2)} Now</>}
            </button>

            <p className="mobile-pay-foot">
              Tap <strong>Pay Now</strong> to confirm payment — the kiosk screen will update immediately and generate your bill.
            </p>
          </>
        )}
      </div>

      {showBill && order && (
        <BillModal
          order={order}
          isFreshOrder
          onClose={() => setShowBill(false)}
          onNewOrder={() => { setShowBill(false); onGoToStore?.() }}
        />
      )}
    </div>
  )
}
