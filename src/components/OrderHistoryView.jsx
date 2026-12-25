import { useState, useMemo } from 'react'
import {
  ReceiptText, MessageSquare, RotateCcw, Search, RefreshCw,
  Trash2, ArrowUpRight, Wallet, ShoppingBag, Sparkles, Printer
} from 'lucide-react'
import BillModal from './BillModal'

function formatDateTime(value) {
  if (!value) return '—'
  try {
    return new Date(value).toLocaleString([], {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
    })
  } catch {
    return String(value)
  }
}

function cleanChatPreview(text) {
  return String(text || '')
    .replace(/\n?\s*\[QUICK_REPLIES\]:.*$/gim, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#+\s*/gm, '')
    .replace(/\s+/g, ' ')
    .trim() || 'No messages yet.'
}

export default function OrderHistoryView({
  orders,
  loadingOrders,
  onRefreshOrders,
  chats,
  onOpenChat,
  onDeleteChat,
  onReorder,
  onGoToKiosk,
  onAskGrovia
}) {
  const [tab, setTab] = useState('orders')
  const [search, setSearch] = useState('')
  const [billOrder, setBillOrder] = useState(null)

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return orders
    return orders.filter(o => {
      const itemsStr = (o.items || []).map(i => i.name).join(' ')
      return `${o.orderCode} ${o.customerName} ${o.orderType} ${o.status} ${itemsStr}`.toLowerCase().includes(q)
    })
  }, [orders, search])

  const filteredChats = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return chats
    return chats.filter(c => {
      const msgStr = (c.messages || []).map(m => m.text || '').join(' ')
      return `${c.title} ${msgStr}`.toLowerCase().includes(q)
    })
  }, [chats, search])

  const totalSpent = useMemo(
    () => orders.filter(o => o.status !== 'Cancelled').reduce((s, o) => s + Number(o.total || 0), 0),
    [orders]
  )

  return (
    <div className="sf-shell">
      <div className="sf-scroll">
        <div className="sf-header">
          <div>
            <h2>Orders &amp; AI History</h2>
            <p>Everything is persisted in Neon Postgres and accessible to Grovia AI.</p>
          </div>
          <div className="sf-tabs">
            <button
              type="button"
              className={`sf-tab ${tab === 'orders' ? 'active' : ''}`}
              onClick={() => setTab('orders')}
            >
              <ReceiptText size={15} /> Kiosk Orders ({orders.length})
            </button>
            <button
              type="button"
              className={`sf-tab ${tab === 'ai' ? 'active' : ''}`}
              onClick={() => setTab('ai')}
            >
              <MessageSquare size={15} /> AI History ({chats.length})
            </button>
          </div>
        </div>

        {/* KPI SUMMARY */}
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label"><span>Total Orders</span><ShoppingBag size={14} /></div>
            <div className="kpi-value">{orders.length}</div>
            <div className="kpi-sub">Saved in Neon</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label"><span>Total Spent</span><Wallet size={14} /></div>
            <div className="kpi-value">₹{totalSpent.toFixed(0)}</div>
            <div className="kpi-sub">Excl. cancelled</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label"><span>AI Conversations</span><MessageSquare size={14} /></div>
            <div className="kpi-value">{chats.length}</div>
            <div className="kpi-sub">Synced across restarts</div>
          </div>
        </div>

        {/* SEARCH BAR */}
        <div className="kiosk-toolbar" style={{ marginBottom: 14 }}>
          <div className="sf-search">
            <Search size={16} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={tab === 'orders' ? 'Search order code, item, or customer…' : 'Search AI chat history…'}
            />
          </div>
          <button type="button" className="sf-btn-secondary" onClick={onRefreshOrders}>
            <RefreshCw size={14} className={loadingOrders ? 'send-spinner' : ''} /> Sync Neon
          </button>
          <button
            type="button"
            className="sf-btn-secondary"
            onClick={() => onAskGrovia('Summarize my recent kiosk order history and total spending.')}
          >
            <Sparkles size={14} /> Analyze with AI
          </button>
        </div>

        {/* ORDERS TAB */}
        {tab === 'orders' && (
          filteredOrders.length === 0 ? (
            <div className="empty-state">
              <ReceiptText size={32} style={{ color: 'var(--green)' }} />
              <h3>No kiosk orders yet</h3>
              <p>Place your first KFC-style grocery order from the Order Kiosk to see it here.</p>
              <button type="button" className="sf-btn-primary" onClick={onGoToKiosk}>
                Open Order Kiosk <ArrowUpRight size={15} />
              </button>
            </div>
          ) : (
            <div className="history-list">
              {filteredOrders.map(order => {
                const statusClass = String(order.status || 'preparing').toLowerCase()
                return (
                  <div key={order.id} className="order-card">
                    <div className="order-card-top">
                      <div>
                        <div className="order-code">{order.invoiceNumber || order.orderCode} <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 500 }}>· {order.orderCode}</span></div>
                        <div className="order-meta">
                          {order.customerName}{order.customerPhone ? ` (${order.customerPhone})` : ''} · {order.orderType} · {order.paymentMethod || 'UPI'} · {formatDateTime(order.createdAt)}
                        </div>
                      </div>
                      <span className={`status-chip ${statusClass}`}>{order.status}</span>
                    </div>

                    <div className="order-items-strip">
                      {(order.items || []).map((item, idx) => (
                        <span key={idx} className="order-item-tag">
                          {item.emoji} {item.qty}× {item.name} — <strong>₹{Number(item.lineTotal).toFixed(0)}</strong>
                        </span>
                      ))}
                    </div>

                    {order.notes && (
                      <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                        Note: “{order.notes}”
                      </div>
                    )}

                    <div className="order-card-bottom">
                      <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                        Subtotal ₹{Number(order.subtotal).toFixed(2)}
                        {Number(order.discountAmount || 0) > 0 && (
                          <span style={{ color: 'var(--green)', fontWeight: 700 }}> − ₹{Number(order.discountAmount).toFixed(2)} ({order.couponCode})</span>
                        )}
                        {' '}+ GST ₹{Number(order.tax).toFixed(2)} ·{' '}
                        <strong style={{ color: 'var(--text)', fontSize: 15 }}>₹{Number(order.total).toFixed(2)}</strong>
                      </div>
                      <div className="row-btn-group">
                        <button type="button" className="sf-btn-primary" style={{ height: 36, fontSize: 12 }} onClick={() => setBillOrder(order)}>
                          <Printer size={13} /> View / Print Bill
                        </button>
                        <button type="button" className="sf-btn-secondary" onClick={() => onReorder(order)}>
                          <RotateCcw size={13} /> Reorder
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )
        )}

        {/* AI CHAT HISTORY TAB */}
        {tab === 'ai' && (
          filteredChats.length === 0 ? (
            <div className="empty-state">
              <MessageSquare size={32} style={{ color: 'var(--green)' }} />
              <h3>No saved AI conversations</h3>
              <p>Chat with Grovia and every conversation will be saved automatically in Neon Postgres.</p>
            </div>
          ) : (
            <div className="history-list">
              {filteredChats.map(chat => {
                const msgCount = (chat.messages || []).length
                const lastMsg = cleanChatPreview((chat.messages || []).slice(-1)[0]?.text)
                return (
                  <div key={chat.id} className="order-card">
                    <div className="order-card-top">
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div className="order-code" style={{ color: 'var(--text)' }}>{chat.title}</div>
                        <div className="order-meta">
                          {msgCount} messages · Updated {formatDateTime(chat.updatedAt)}
                          {chat.pinned ? ' · Pinned' : ''}{chat.archived ? ' · Archived' : ''}
                        </div>
                      </div>
                      <div className="row-btn-group">
                        <button type="button" className="sf-btn-secondary" onClick={() => onOpenChat(chat)}>
                          Open <ArrowUpRight size={13} />
                        </button>
                        <button
                          type="button"
                          className="mini-act danger"
                          onClick={() => onDeleteChat(chat.id)}
                          title="Delete conversation"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <p style={{ fontSize: 12.5, color: 'var(--muted)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {lastMsg}
                    </p>
                  </div>
                )
              })}
            </div>
          )
        )}
      </div>
      {billOrder && (
        <BillModal
          order={billOrder}
          onClose={() => setBillOrder(null)}
        />
      )}
    </div>
  )
}
