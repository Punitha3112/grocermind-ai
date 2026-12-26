import { useEffect, useState, useRef } from 'react'
import QRCode from 'qrcode'
import {
  X, CheckCircle2, Smartphone, Copy, Check, ExternalLink, ShieldCheck
} from 'lucide-react'

export default function PaymentQrModal({
  apiBase,
  session,
  onPaid,
  onCancel,
  showToast
}) {
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [status, setStatus] = useState(session?.status || 'PENDING')
  const [copied, setCopied] = useState(false)
  const [pollError, setPollError] = useState('')
  const paidHandledRef = useRef(false)

  const payUrl = typeof window !== 'undefined' && session?.id
    ? `${window.location.origin}/pay/${encodeURIComponent(session.id)}`
    : ''

  useEffect(() => {
    if (!payUrl) return
    let active = true
    QRCode.toDataURL(payUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: '#042213',
        light: '#ffffff'
      },
      errorCorrectionLevel: 'M'
    })
      .then(url => { if (active) setQrDataUrl(url) })
      .catch(() => { if (active) setQrDataUrl('') })
    return () => { active = false }
  }, [payUrl])

  useEffect(() => {
    if (!session?.id) return
    paidHandledRef.current = false
    setStatus(session.status || 'PENDING')
    setPollError('')

    const interval = setInterval(async () => {
      if (paidHandledRef.current) return
      try {
        const res = await fetch(`${apiBase}/api/payments/${encodeURIComponent(session.id)}`)
        const data = await res.json()
        if (!res.ok || !data.ok) {
          setPollError(data.error || 'Checking payment status…')
          return
        }
        setPollError('')
        if (data.session?.status === 'PAID' && data.order) {
          paidHandledRef.current = true
          setStatus('PAID')
          clearInterval(interval)
          setTimeout(() => onPaid?.(data.order), 1200)
        }
      } catch {
        setPollError('Network hiccup — retrying…')
      }
    }, 2000)

    return () => clearInterval(interval)
  }, [apiBase, session?.id, session?.status, onPaid])

  if (!session) return null

  const discount = Number(session.discountAmount || 0)
  const cgst = Number(session.cgst || 0)
  const sgst = Number(session.sgst || 0)

  function handleCopyLink() {
    if (!payUrl) return
    navigator.clipboard?.writeText(payUrl)
      .then(() => {
        setCopied(true)
        showToast?.('Payment link copied!')
        setTimeout(() => setCopied(false), 1800)
      })
      .catch(() => {})
  }

  return (
    <div className="modal-backdrop" onClick={() => { if (status !== 'PAID') onCancel?.() }}>
      <div className="pay-qr-modal" onClick={e => e.stopPropagation()}>
        {status !== 'PAID' && (
          <button
            type="button"
            className="mini-icon-btn bill-close-btn"
            onClick={onCancel}
            aria-label="Cancel payment"
          >
            <X size={16} />
          </button>
        )}

        <div className="pay-qr-head">
          <span className="kiosk-hero-badge" style={{ marginBottom: 8 }}>
            <ShieldCheck size={11} /> SECURE MOBILE CHECKOUT · {session.id}
          </span>
          <h2>{status === 'PAID' ? 'Payment Successful!' : 'Review Bill & Scan to Pay'}</h2>
          <p className="bill-sub">
            {status === 'PAID'
              ? 'Generating your GST Tax Invoice…'
              : 'Scan the QR code below with your phone to complete payment.'}
          </p>
        </div>

        {/* BILL SUMMARY */}
        <div className="pay-bill-box">
          <div className="pay-bill-meta">
            <span><strong>{session.customerName || 'Walk-in Guest'}</strong>{session.customerPhone ? ` · ${session.customerPhone}` : ''}</span>
            <span className="status-chip ready">{session.orderType} · {session.paymentMethod}</span>
          </div>

          <div className="pay-bill-items">
            {(session.items || []).map((line, i) => (
              <div key={i} className="bill-row" style={{ color: 'var(--text)' }}>
                <span>{line.emoji || '🛒'} {line.qty}× {line.name}</span>
                <strong>₹{Number(line.lineTotal).toFixed(2)}</strong>
              </div>
            ))}
          </div>

          <div className="pay-bill-totals">
            <div className="bill-row"><span>Subtotal</span><span>₹{Number(session.subtotal).toFixed(2)}</span></div>
            {discount > 0 && (
              <div className="bill-row disc">
                <span>Coupon ({session.couponCode})</span>
                <span>− ₹{discount.toFixed(2)}</span>
              </div>
            )}
            <div className="bill-row"><span>CGST (2.5%) + SGST (2.5%)</span><span>₹{(cgst + sgst).toFixed(2)}</span></div>
            <div className="bill-row total"><span>Payable Amount</span><span>₹{Number(session.total).toFixed(2)}</span></div>
          </div>
        </div>

        {/* QR CODE SECTION DIRECTLY BELOW BILL */}
        {status === 'PAID' ? (
          <div className="pay-success-panel">
            <div className="pay-success-icon"><CheckCircle2 size={44} /></div>
            <h3>₹{Number(session.total).toFixed(2)} Paid!</h3>
            <p>Opening your Tax Invoice bill now…</p>
          </div>
        ) : (
          <div className="pay-qr-section">
            <div className="pay-qr-frame">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt={`Scan to pay ₹${Number(session.total).toFixed(2)}`} />
              ) : (
                <div className="pay-qr-loading">Generating QR…</div>
              )}
            </div>

            <div className="pay-wait-pill">
              <span className="pay-wait-dot" />
              <span>Waiting for mobile payment confirmation…</span>
            </div>

            <div className="pay-scan-hint">
              <Smartphone size={14} /> Open your phone camera &amp; scan to see the <strong>Pay ₹{Number(session.total).toFixed(0)}</strong> screen.
            </div>

            {pollError && <div className="pay-poll-err">{pollError}</div>}

            <div className="pay-qr-actions">
              <a
                className="sf-btn-secondary"
                href={payUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ textDecoration: 'none' }}
              >
                <ExternalLink size={14} /> Open Pay Link
              </a>
              <button type="button" className="sf-btn-secondary" onClick={handleCopyLink}>
                {copied ? <><Check size={14} /> Copied</> : <><Copy size={14} /> Copy Link</>}
              </button>
              <button type="button" className="btn-ghost" onClick={onCancel}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
