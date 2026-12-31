import { useState, useRef, useEffect, useMemo } from 'react'
import {
  Plus, MessageSquare, ShoppingBasket, Wallet,
  CalendarDays, Package, ScanLine, Settings,
  Sun, Moon, Sparkles, Leaf, PanelLeftClose,
  PanelLeftOpen, Bot, ArrowUp, ArrowUpRight,
  ArrowLeft, ArrowRight, X, Copy, Check,
  AlertCircle, ShieldCheck, ChevronDown, ChevronRight,
  Pin, Pencil, Share, Link2, Lock, Unlock,
  FolderInput, FolderPlus, Folder, Archive,
  ArchiveRestore, Trash2, MoreHorizontal, Search,
  SlidersHorizontal, Download, Mic, MicOff,
  Volume2, VolumeX, Globe, AudioLines,
  Store, ShoppingBag, ReceiptText, QrCode, Truck, LogIn, LogOut, User
} from 'lucide-react'
import KioskView from './components/KioskView'
import ProductsView from './components/ProductsView'
import BillModal from './components/BillModal'
import PaymentQrModal from './components/PaymentQrModal'
import AdminView from './components/AdminView'
import MobilePayView from './components/MobilePayView'
import AuthModal from './components/AuthModal'
import ProductIcon from './components/ProductIcon'
import ProductDetailModal from './components/ProductDetailModal'
import { getDiscountInfo, getCartMrpSavings } from './utils/discounts'
import './styles/storefront.css'

const API_BASE = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5001' : '')).replace(/\/+$/, '')

function isAdminRoute() {
  if (typeof window === 'undefined') return false
  const p = window.location.pathname.replace(/\/+$/, '').toLowerCase()
  const h = window.location.hash.toLowerCase()
  const q = new URLSearchParams(window.location.search)
  return p === '/admin' || h === '#admin' || h === '#/admin' || q.has('admin')
}

function getPaySessionIdFromUrl() {
  if (typeof window === 'undefined') return ''
  const m = window.location.pathname.match(/^\/pay\/([^/?#]+)/i)
  if (m && m[1]) return decodeURIComponent(m[1])
  const q = new URLSearchParams(window.location.search)
  return q.get('pay') || ''
}

const FUNNY_GROCERY_LINES = [
  'Arguing with onions without crying',
  'Checking if coriander came free',
  'Negotiating with the ₹2000 budget',
  'Bribing avocados to ripen faster',
  'Asking tomatoes if they are a fruit',
  'Hiding snacks from midnight cravings',
  'Finding broccoli a better PR team',
  'Untangling the instant noodles',
  'Counting grains of rice… almost done',
  'Scanning the fridge for hidden cheese'
]

const DEFAULT_PROJECTS = []

const LANGUAGES = [
  { id: 'Auto', label: 'Auto (All + Tanglish)', short: 'Auto', speech: 'en-IN' },
  { id: 'English', label: 'English', short: 'EN', speech: 'en-IN' },
  { id: 'Tanglish', label: 'Tanglish (Tamil in English)', short: 'Tanglish', speech: 'en-IN' },
  { id: 'Tamil', label: 'தமிழ் (Tamil)', short: 'தமிழ்', speech: 'ta-IN' },
  { id: 'Hindi', label: 'हिन्दी (Hindi)', short: 'हिन्दी', speech: 'hi-IN' },
  { id: 'Telugu', label: 'తెలుగు (Telugu)', short: 'తెలుగు', speech: 'te-IN' },
  { id: 'Malayalam', label: 'മലയാളം (Malayalam)', short: 'മലയാളം', speech: 'ml-IN' },
  { id: 'Kannada', label: 'ಕನ್ನಡ (Kannada)', short: 'ಕನ್ನಡ', speech: 'kn-IN' },
  { id: 'Spanish', label: 'Español (Spanish)', short: 'ES', speech: 'es-ES' },
  { id: 'French', label: 'Français (French)', short: 'FR', speech: 'fr-FR' },
  { id: 'German', label: 'Deutsch (German)', short: 'DE', speech: 'de-DE' },
  { id: 'Arabic', label: 'العربية (Arabic)', short: 'AR', speech: 'ar-SA' },
  { id: 'Chinese', label: '中文 (Chinese)', short: '中文', speech: 'zh-CN' },
  { id: 'Japanese', label: '日本語 (Japanese)', short: '日本語', speech: 'ja-JP' },
  { id: 'Korean', label: '한국어 (Korean)', short: '한국어', speech: 'ko-KR' },
  { id: 'Portuguese', label: 'Português (Portuguese)', short: 'PT', speech: 'pt-BR' },
  { id: 'Russian', label: 'Русский (Russian)', short: 'RU', speech: 'ru-RU' }
]

function detectSpeechLang(text, fallback) {
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta-IN'
  if (/[\u0900-\u097F]/.test(text)) return 'hi-IN'
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te-IN'
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml-IN'
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn-IN'
  if (/[\u0600-\u06FF]/.test(text)) return 'ar-SA'
  if (/[\u3040-\u30FF]/.test(text)) return 'ja-JP'
  if (/[\uAC00-\uD7AF]/.test(text)) return 'ko-KR'
  if (/[\u4E00-\u9FFF]/.test(text)) return 'zh-CN'
  if (/[\u0400-\u04FF]/.test(text)) return 'ru-RU'
  return fallback || 'en-IN'
}

const REACTIONS = ['👍', '❤️', '😂', '🔥']

const TOOL_BADGES = {
  manage_shopping_list: { label: '✅ List updated', tone: 'green' },
  manage_pantry: { label: '🥫 Pantry updated', tone: 'blue' },
  manage_budget: { label: '💰 Budget updated', tone: 'gold' },
  calculate_grocery_total: { label: '🧮 Math verified', tone: 'blue' },
  save_user_preference: { label: '🧠 Saved to memory', tone: 'gold' },
  search_store_catalog: { label: '🛍️ Store catalog checked', tone: 'green' },
  get_order_history: { label: '🧾 Order history read', tone: 'blue' },
  add_to_kiosk_cart: { label: '🛒 Added to bag', tone: 'green' },
  place_store_order: { label: '💳 Ready to pay', tone: 'gold' }
}

function parseReplyAndChips(text) {
  const raw = text || ''
  const match = raw.match(/\[QUICK_REPLIES\]:\s*(.+)$/im)
  const cleanText = raw.replace(/\n?\s*\[QUICK_REPLIES\]:.*$/gim, '').trim()
  const chips = match
    ? match[1]
        .split('|')
        .map(s => s.trim())
        .filter(Boolean)
        .slice(0, 4)
    : []
  return { cleanText, chips }
}
function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function stripMd(str) {
  return String(str || '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#+\s*/, '')
    .trim()
}

function makeFileBase(title) {
  return (title || 'grovia-grocery-list')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 42) || 'grovia-grocery-list'
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function exportMessageExcel(text, title) {
  const lines = String(text || '').split(/\r?\n/)
  const tableRows = []
  let category = 'General'

  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue

    // Skip markdown separator lines like |---|---|
    if (/^\|?[\s:-]+\|[\s|:-]*$/.test(line)) continue

    // Markdown table row
    if (line.includes('|') && line.split('|').length >= 3) {
      const cells = line
        .replace(/^\||\|$/g, '')
        .split('|')
        .map(c => stripMd(c))
      if (cells.some(Boolean)) tableRows.push(cells)
      continue
    }

    // Heading -> track as category
    if (/^#{1,4}\s+/.test(line)) {
      category = stripMd(line)
      continue
    }

    // Bullet or numbered list item
    const cleaned = stripMd(line.replace(/^([-*•]|\d+[.)])\s+/, ''))
    const priceMatch = cleaned.match(/₹\s*[\d,]+(?:\.\d{1,2})?/)
    const price = priceMatch ? priceMatch[0].replace(/\s+/g, '') : ''
    const parts = cleaned.split(/\s*[—–:]\s*/)
    const item = parts[0] || cleaned
    const details = parts.slice(1).join(' - ')
    tableRows.push([category, item, details, price])
  }

  const hasCustomHeader = lines.some(
    l => l.includes('|') && l.split('|').length >= 3
  )
  const finalRows = hasCustomHeader
    ? tableRows
    : [['Category', 'Item / Details', 'Qty / Notes', 'Est. Price (INR)'], ...tableRows]

  const csv =
    '\uFEFF' +
    finalRows
      .map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\r\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  triggerBlobDownload(blob, `${makeFileBase(title)}.csv`)
}

function buildExportHtml(text, title) {
  const safeTitle = escapeHtml(title || 'GrocerMind AI — Grocery List')
  const dateStr = new Date().toLocaleString()
  const lines = String(text || '').split(/\r?\n/)
  const out = []
  let inTable = false
  let tableHeaderDone = false
  let inList = false

  const closeOpen = () => {
    if (inTable) { out.push('</tbody></table>'); inTable = false; tableHeaderDone = false }
    if (inList) { out.push('</ul>'); inList = false }
  }

  const formatInline = str =>
    escapeHtml(str).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')

  for (const raw of lines) {
    const line = raw.trim()
    if (!line) { closeOpen(); continue }
    if (/^\|?[\s:-]+\|[\s|:-]*$/.test(line)) continue

    if (line.includes('|') && line.split('|').length >= 3) {
      if (inList) { out.push('</ul>'); inList = false }
      const cells = line.replace(/^\||\|$/g, '').split('|').map(c => c.trim())
      if (!inTable) {
        out.push('<table><thead><tr>')
        cells.forEach(c => out.push(`<th>${formatInline(c)}</th>`))
        out.push('</tr></thead><tbody>')
        inTable = true
        tableHeaderDone = true
      } else if (tableHeaderDone) {
        out.push('<tr>')
        cells.forEach(c => out.push(`<td>${formatInline(c)}</td>`))
        out.push('</tr>')
      }
      continue
    }

    if (/^#{1,4}\s+/.test(line)) {
      closeOpen()
      out.push(`<h2>${formatInline(line.replace(/^#+\s*/, ''))}</h2>`)
      continue
    }

    if (/^([-*•]|\d+[.)])\s+/.test(line)) {
      if (inTable) { out.push('</tbody></table>'); inTable = false; tableHeaderDone = false }
      if (!inList) { out.push('<ul>'); inList = true }
      out.push(`<li>${formatInline(line.replace(/^([-*•]|\d+[.)])\s+/, ''))}</li>`)
      continue
    }

    closeOpen()
    out.push(`<p>${formatInline(line)}</p>`)
  }
  closeOpen()

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word">
<head>
<meta charset="utf-8" />
<title>${safeTitle}</title>
<style>
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #12241a; padding: 28px; line-height: 1.55; }
  .head { border-bottom: 3px solid #00a854; padding-bottom: 12px; margin-bottom: 18px; }
  .brand { font-size: 20px; font-weight: 700; color: #008242; margin: 0; }
  .sub { font-size: 12px; color: #4e6357; margin: 4px 0 0; }
  h2 { color: #006c36; font-size: 15px; margin: 18px 0 6px; }
  p { margin: 6px 0; font-size: 13.5px; }
  ul { margin: 6px 0 10px 20px; padding: 0; }
  li { margin: 4px 0; font-size: 13.5px; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 13px; }
  th { background: #e8faf0; color: #064424; text-align: left; padding: 8px 10px; border: 1px solid #b5dec6; }
  td { padding: 7px 10px; border: 1px solid #d5e8dc; }
  tr:nth-child(even) td { background: #f8fcfa; }
  .foot { margin-top: 24px; padding-top: 10px; border-top: 1px solid #d5e8dc; font-size: 11px; color: #5f7267; }
</style>
</head>
<body>
  <div class="head">
    <p class="brand">GrocerMind AI · Grovia</p>
    <p class="sub">${safeTitle} &nbsp;|&nbsp; Generated: ${escapeHtml(dateStr)}</p>
  </div>
  ${out.join('\n  ')}
  <div class="foot">Exported from GrocerMind AI. Prices are estimates unless verified.</div>
</body>
</html>`
}

function exportMessageWord(text, title) {
  const html = buildExportHtml(text, title)
  const blob = new Blob(['\uFEFF', html], { type: 'application/msword;charset=utf-8' })
  triggerBlobDownload(blob, `${makeFileBase(title)}.doc`)
}

function exportMessagePdf(text, title) {
  const win = window.open('', '_blank', 'width=860,height=680')
  if (!win) return false
  win.document.open()
  win.document.write(buildExportHtml(text, title))
  win.document.close()
  win.focus()
  setTimeout(() => win.print(), 350)
  return true
}
function cleanTextForSpeech(text) {
  return (text || '')
    .replace(/\[QUICK_REPLIES\]:.*$/gim, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/[*#_`>~]+/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/₹/g, 'rupees ')
    .replace(/\s+/g, ' ')
    .trim()
}

function splitIntoSpeechChunks(text) {
  const clean = cleanTextForSpeech(text)
  if (!clean) return []
  const raw = clean.match(/[^.!?।\n]+[.!?।]?/g) || [clean]
  const chunks = []
  let current = ''
  for (const part of raw) {
    const trimmed = part.trim()
    if (!trimmed) continue
    if ((current + ' ' + trimmed).length <= 180) {
      current = current ? `${current} ${trimmed}` : trimmed
    } else {
      if (current) chunks.push(current)
      current = trimmed
    }
  }
  if (current) chunks.push(current)
  return chunks
}

function renderInlineMarkdown(text) {
  if (!text) return null
  const pattern = /(\*\*[^*\n]+\*\*|~~[^~\n]+~~|`[^`\n]+`|\*[^*\n]+\*)/g
  const parts = String(text).split(pattern)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={i} className="msg-strong">{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('~~') && part.endsWith('~~') && part.length > 4) {
      return <del key={i} className="msg-del">{part.slice(2, -2)}</del>
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={i} className="msg-code">{part.slice(1, -1)}</code>
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={i} className="msg-em">{part.slice(1, -1)}</em>
    }
    return <span key={i}>{part}</span>
  })
}

function renderFormattedText(text) {
  if (!text) return null
  const lines = String(text).split(/\r?\n/)
  const blocks = []
  let i = 0

  while (i < lines.length) {
    const rawLine = lines[i]
    const trimmed = rawLine.trim()

    if (!trimmed) {
      i++
      continue
    }

    // Markdown table
    if (trimmed.includes('|') && trimmed.split('|').length >= 3) {
      const tableLines = []
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim().split('|').length >= 3) {
        tableLines.push(lines[i].trim())
        i++
      }
      const dataRows = tableLines
        .filter(l => !/^\|?[\s:-]+\|[\s|:-]*$/.test(l))
        .map(l => l.replace(/^\||\|$/g, '').split('|').map(c => c.trim()))
      if (dataRows.length > 0) {
        const [header, ...body] = dataRows
        blocks.push(
          <div key={`tbl-${i}`} className="msg-table-wrap">
            <table className="msg-table">
              <thead>
                <tr>{header.map((h, hi) => <th key={hi}>{renderInlineMarkdown(h)}</th>)}</tr>
              </thead>
              <tbody>
                {body.map((row, ri) => (
                  <tr key={ri}>{row.map((cell, ci) => <td key={ci}>{renderInlineMarkdown(cell)}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        )
        continue
      }
    }

    // Headings
    const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/)
    if (hMatch) {
      blocks.push(<div key={`h-${i}`} className="msg-h">{renderInlineMarkdown(hMatch[2])}</div>)
      i++
      continue
    }

    // Bullet list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items = []
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''))
        i++
      }
      blocks.push(
        <ul key={`ul-${i}`} className="msg-ul">
          {items.map((item, idx) => <li key={idx}>{renderInlineMarkdown(item)}</li>)}
        </ul>
      )
      continue
    }

    // Numbered list
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items = []
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ''))
        i++
      }
      blocks.push(
        <ol key={`ol-${i}`} className="msg-ol">
          {items.map((item, idx) => <li key={idx}>{renderInlineMarkdown(item)}</li>)}
        </ol>
      )
      continue
    }

    // Paragraph (preserve adjacent non-block lines)
    const paraLines = []
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4})\s+/.test(lines[i].trim()) &&
      !/^[-*•]\s+/.test(lines[i].trim()) &&
      !/^\d+[.)]\s+/.test(lines[i].trim()) &&
      !(lines[i].trim().includes('|') && lines[i].trim().split('|').length >= 3)
    ) {
      paraLines.push(lines[i].trim())
      i++
    }
    blocks.push(
      <p key={`p-${i}`} className="msg-p">
        {paraLines.map((pl, pi) => (
          <span key={pi}>{pi > 0 && <br />}{renderInlineMarkdown(pl)}</span>
        ))}
      </p>
    )
  }

  return <div className="msg-md">{blocks}</div>
}

function GroviaLoader() {
  const [index, setIndex] = useState(
    () => Math.floor(Math.random() * FUNNY_GROCERY_LINES.length)
  )
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    const start = Date.now()
    const lineTimer = setInterval(() => {
      setIndex(prev => (prev + 1) % FUNNY_GROCERY_LINES.length)
    }, 1850)
    const clockTimer = setInterval(() => {
      setElapsed((Date.now() - start) / 1000)
    }, 100)
    return () => { clearInterval(lineTimer); clearInterval(clockTimer) }
  }, [])

  return (
    <div className="grovia-loader-pill" role="status" aria-live="polite">
      <span className="loader-basket-mini" aria-hidden="true"><ShoppingBasket size={14} /></span>
      <span key={index} className="loader-funny-text">{FUNNY_GROCERY_LINES[index]}</span>
      <span className="loader-dots" aria-hidden="true"><i /><i /><i /></span>
      <span className="loader-time-mini">{elapsed.toFixed(1)}s</span>
      <span className="loader-hairline" aria-hidden="true" />
    </div>
  )
}

function GroceryMarketBackground({ dark }) {
  const canvasRef = useRef(null)
  const darkRef = useRef(dark)

  useEffect(() => { darkRef.current = dark }, [dark])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let width = window.innerWidth, height = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 2)
    let animId = 0
    const pointer = { x: width * 0.5, y: height * 0.5, tx: width * 0.5, ty: height * 0.5, active: false }

    function resize() {
      width = window.innerWidth; height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr); canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`; canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()

    function pickRole(idx) {
      const m = idx % 10
      if (m === 1 || m === 6) return 'blue'
      if (m === 4) return 'gold'
      return 'green'
    }
    function roleColors(role, isDark) {
      if (role === 'blue') return { rgb: isDark ? [0, 212, 255] : [0, 126, 224], hex: isDark ? '#00d4ff' : '#0082e6' }
      if (role === 'gold') return { rgb: isDark ? [255, 209, 102] : [204, 134, 0], hex: isDark ? '#ffd166' : '#cc8600' }
      return { rgb: isDark ? [0, 255, 136] : [0, 168, 84], hex: isDark ? '#00ff88' : '#00b45a' }
    }

    const ICON_TYPES = ['leaf', 'avocado', 'basket', 'citrus', 'apple', 'carrot', 'receipt', 'bag', 'wheat', 'tag', 'bottle', 'tomato', 'cloche']

    function drawGroceryGlyph(type) {
      ctx.beginPath()
      switch (type) {
        case 'leaf':
          ctx.moveTo(0, 0.95); ctx.bezierCurveTo(-0.78, 0.42, -0.74, -0.58, 0.12, -0.95)
          ctx.bezierCurveTo(0.82, -0.44, 0.72, 0.56, 0, 0.95); ctx.closePath(); ctx.fill(); ctx.stroke()
          ctx.beginPath(); ctx.moveTo(0, 0.85); ctx.quadraticCurveTo(-0.04, 0, 0.1, -0.78)
          ctx.moveTo(0, 0.28); ctx.lineTo(0.32, 0.02); ctx.moveTo(-0.02, -0.1); ctx.lineTo(-0.3, -0.34); ctx.stroke()
          break
        case 'apple':
          ctx.moveTo(0, -0.42); ctx.bezierCurveTo(0.28, -0.72, 0.86, -0.55, 0.8, 0.1)
          ctx.bezierCurveTo(0.76, 0.62, 0.34, 0.92, 0.08, 0.78); ctx.lineTo(0, 0.72); ctx.lineTo(-0.08, 0.78)
          ctx.bezierCurveTo(-0.34, 0.92, -0.76, 0.62, -0.8, 0.1); ctx.bezierCurveTo(-0.86, -0.55, -0.28, -0.72, 0, -0.42)
          ctx.closePath(); ctx.fill(); ctx.stroke()
          ctx.beginPath(); ctx.moveTo(0, -0.42); ctx.quadraticCurveTo(-0.05, -0.82, 0.12, -0.95); ctx.stroke()
          ctx.beginPath(); ctx.moveTo(0.06, -0.66); ctx.quadraticCurveTo(0.45, -0.95, 0.54, -0.66); ctx.quadraticCurveTo(0.28, -0.52, 0.06, -0.66); ctx.stroke()
          break
        case 'avocado':
          ctx.moveTo(0, -0.95); ctx.bezierCurveTo(0.42, -0.95, 0.56, -0.28, 0.72, 0.18)
          ctx.bezierCurveTo(0.84, 0.68, 0.44, 0.98, 0, 0.98); ctx.bezierCurveTo(-0.44, 0.98, -0.84, 0.68, -0.72, 0.18)
          ctx.bezierCurveTo(-0.56, -0.28, -0.42, -0.95, 0, -0.95); ctx.closePath(); ctx.fill(); ctx.stroke()
          ctx.beginPath(); ctx.arc(0, 0.34, 0.3, 0, Math.PI * 2); ctx.stroke()
          ctx.beginPath(); ctx.arc(-0.09, 0.25, 0.09, Math.PI * 1.05, Math.PI * 1.75); ctx.stroke()
          break
        case 'citrus':
          ctx.arc(0, 0, 0.88, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
          ctx.beginPath(); ctx.arc(0, 0, 0.68, 0, Math.PI * 2); ctx.stroke()
          ctx.beginPath()
          for (let k = 0; k < 6; k++) { const ang = (k * Math.PI) / 3; ctx.moveTo(Math.cos(ang) * 0.14, Math.sin(ang) * 0.14); ctx.lineTo(Math.cos(ang) * 0.68, Math.sin(ang) * 0.68) }
          ctx.stroke()
          break
        case 'carrot':
          ctx.moveTo(-0.32, -0.34); ctx.quadraticCurveTo(0, -0.5, 0.32, -0.34)
          ctx.quadraticCurveTo(0.24, 0.32, 0, 0.98); ctx.quadraticCurveTo(-0.24, 0.32, -0.32, -0.34)
          ctx.closePath(); ctx.fill(); ctx.stroke()
          ctx.beginPath(); ctx.moveTo(-0.18, -0.02); ctx.lineTo(0.08, -0.02); ctx.moveTo(-0.04, 0.34); ctx.lineTo(0.14, 0.34)
          ctx.moveTo(0, -0.44); ctx.quadraticCurveTo(-0.1, -0.82, -0.36, -0.88)
          ctx.moveTo(0, -0.44); ctx.quadraticCurveTo(0.04, -0.88, 0, -0.98)
          ctx.moveTo(0, -0.44); ctx.quadraticCurveTo(0.14, -0.8, 0.38, -0.86); ctx.stroke()
          break
        case 'basket':
          ctx.moveTo(-0.86, -0.08); ctx.lineTo(0.86, -0.08); ctx.lineTo(0.64, 0.72)
          ctx.quadraticCurveTo(0.6, 0.84, 0.46, 0.84); ctx.lineTo(-0.46, 0.84); ctx.quadraticCurveTo(-0.6, 0.84, -0.64, 0.72)
          ctx.closePath(); ctx.fill(); ctx.stroke()
          ctx.beginPath(); ctx.moveTo(-0.46, -0.08); ctx.quadraticCurveTo(0, -0.96, 0.46, -0.08)
          ctx.moveTo(-0.32, 0.14); ctx.lineTo(-0.24, 0.62); ctx.moveTo(0, 0.14); ctx.lineTo(0, 0.62); ctx.moveTo(0.32, 0.14); ctx.lineTo(0.24, 0.62); ctx.stroke()
          break
        case 'bag':
          ctx.moveTo(-0.58, -0.4); ctx.lineTo(0.58, -0.4); ctx.lineTo(0.68, 0.82)
          ctx.quadraticCurveTo(0.68, 0.9, 0.56, 0.9); ctx.lineTo(-0.56, 0.9); ctx.quadraticCurveTo(-0.68, 0.9, -0.68, 0.82)
          ctx.closePath(); ctx.fill(); ctx.stroke()
          ctx.beginPath(); ctx.moveTo(-0.3, -0.4); ctx.arc(0, -0.4, 0.3, Math.PI, 0, false)
          ctx.moveTo(-0.18, 0.32); ctx.quadraticCurveTo(0, -0.08, 0.24, 0.12); ctx.quadraticCurveTo(0.08, 0.5, -0.18, 0.32); ctx.stroke()
          break
        case 'receipt':
          ctx.moveTo(-0.56, -0.88); ctx.lineTo(0.56, -0.88); ctx.lineTo(0.56, 0.82)
          ctx.lineTo(0.34, 0.66); ctx.lineTo(0.12, 0.84); ctx.lineTo(-0.12, 0.66); ctx.lineTo(-0.34, 0.84); ctx.lineTo(-0.56, 0.66)
          ctx.closePath(); ctx.fill(); ctx.stroke()
          ctx.beginPath(); ctx.moveTo(-0.32, -0.46); ctx.lineTo(0.32, -0.46); ctx.moveTo(-0.32, -0.14); ctx.lineTo(0.16, -0.14); ctx.moveTo(-0.32, 0.18); ctx.lineTo(0.3, 0.18); ctx.stroke()
          break
        case 'tag':
          ctx.moveTo(-0.82, -0.12); ctx.lineTo(-0.12, -0.82); ctx.lineTo(0.84, -0.82); ctx.lineTo(0.84, 0.14); ctx.lineTo(0.12, 0.86)
          ctx.closePath(); ctx.fill(); ctx.stroke()
          ctx.beginPath(); ctx.arc(0.42, -0.4, 0.14, 0, Math.PI * 2); ctx.moveTo(-0.28, 0.08); ctx.lineTo(0.18, 0.54); ctx.stroke()
          break
        case 'bottle':
          ctx.moveTo(-0.26, -0.92); ctx.lineTo(0.26, -0.92); ctx.lineTo(0.26, -0.62)
          ctx.quadraticCurveTo(0.52, -0.34, 0.52, -0.02); ctx.lineTo(0.52, 0.78); ctx.quadraticCurveTo(0.52, 0.92, 0.36, 0.92)
          ctx.lineTo(-0.36, 0.92); ctx.quadraticCurveTo(-0.52, 0.92, -0.52, 0.78); ctx.lineTo(-0.52, -0.02); ctx.quadraticCurveTo(-0.52, -0.34, -0.26, -0.62)
          ctx.closePath(); ctx.fill(); ctx.stroke()
          ctx.beginPath(); ctx.moveTo(-0.32, -0.74); ctx.lineTo(0.32, -0.74); ctx.moveTo(-0.5, 0.14); ctx.lineTo(0.5, 0.14); ctx.moveTo(-0.5, 0.54); ctx.lineTo(0.5, 0.54); ctx.stroke()
          break
        case 'wheat':
          ctx.moveTo(0, 0.96); ctx.quadraticCurveTo(-0.08, 0, 0.12, -0.94); ctx.stroke()
          for (let s = -1; s <= 1; s++) {
            const oy = s * 0.4 - 0.12
            ctx.beginPath(); ctx.ellipse(-0.24, oy, 0.18, 0.09, -0.55, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
            ctx.beginPath(); ctx.ellipse(0.28, oy - 0.06, 0.18, 0.09, 0.55, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
          }
          break
        case 'tomato':
          ctx.ellipse(0, 0.12, 0.78, 0.68, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
          ctx.beginPath(); ctx.moveTo(0, -0.5); ctx.lineTo(0.06, -0.88)
          ctx.moveTo(0, -0.5); ctx.quadraticCurveTo(-0.28, -0.64, -0.38, -0.34)
          ctx.moveTo(0, -0.5); ctx.quadraticCurveTo(0.28, -0.64, 0.38, -0.34)
          ctx.moveTo(0, -0.5); ctx.quadraticCurveTo(-0.1, -0.26, -0.18, -0.18)
          ctx.moveTo(0, -0.5); ctx.quadraticCurveTo(0.1, -0.26, 0.18, -0.18); ctx.stroke()
          break
        default:
          ctx.arc(0, 0.34, 0.72, Math.PI, 0, false); ctx.closePath(); ctx.fill(); ctx.stroke()
          ctx.beginPath(); ctx.moveTo(-0.92, 0.52); ctx.lineTo(0.92, 0.52); ctx.arc(0, -0.44, 0.1, 0, Math.PI * 2)
          ctx.moveTo(-0.24, -0.66); ctx.quadraticCurveTo(-0.32, -0.82, -0.18, -0.96)
          ctx.moveTo(0.22, -0.66); ctx.quadraticCurveTo(0.32, -0.82, 0.18, -0.96); ctx.stroke()
          break
      }
    }

    function drawBubble(x, y, r, wobble, role, isDark, glowBoost) {
      const c = roleColors(role, isDark)
      const alt = role === 'green' ? roleColors('blue', isDark) : roleColors('green', isDark)
      const rimAlpha = (isDark ? 0.34 : 0.38) + glowBoost * 0.28
      const fillAlpha = (isDark ? 0.14 : 0.18) + glowBoost * 0.10
      ctx.save(); ctx.translate(x, y); ctx.scale(1 + wobble * 0.055, 1 - wobble * 0.055)
      const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.08, 0, 0, r)
      grad.addColorStop(0, `rgba(255,255,255,${(isDark ? 0.18 : 0.44) + glowBoost * 0.12})`)
      grad.addColorStop(0.54, `rgba(${c.rgb[0]},${c.rgb[1]},${c.rgb[2]},${fillAlpha * 0.32})`)
      grad.addColorStop(0.84, `rgba(${c.rgb[0]},${c.rgb[1]},${c.rgb[2]},${fillAlpha})`)
      grad.addColorStop(1, `rgba(${alt.rgb[0]},${alt.rgb[1]},${alt.rgb[2]},${rimAlpha})`)
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = grad; ctx.fill()
      ctx.strokeStyle = `rgba(${c.rgb[0]},${c.rgb[1]},${c.rgb[2]},${rimAlpha})`
      ctx.lineWidth = r > 14 ? 1.25 : 1; ctx.shadowColor = c.hex; ctx.shadowBlur = isDark ? 8 + glowBoost * 10 : 4 + glowBoost * 6
      ctx.stroke(); ctx.shadowBlur = 0
      if (r >= 6) {
        ctx.beginPath(); ctx.arc(0, 0, r * 0.68, Math.PI * 1.12, Math.PI * 1.48)
        ctx.strokeStyle = `rgba(255,255,255,${isDark ? 0.54 : 0.80})`; ctx.lineWidth = Math.max(1, r * 0.10); ctx.lineCap = 'round'; ctx.stroke()
        ctx.beginPath(); ctx.arc(-r * 0.36, -r * 0.36, Math.max(1, r * 0.11), 0, Math.PI * 2)
        ctx.fillStyle = `rgba(255,255,255,${isDark ? 0.66 : 0.88})`; ctx.fill()
      }
      ctx.restore()
    }

    function drawSparkle(x, y, size, color, alpha) {
      ctx.save(); ctx.translate(x, y); ctx.fillStyle = `rgba(${color[0]},${color[1]},${color[2]},${alpha})`
      ctx.beginPath(); ctx.moveTo(0, -size); ctx.quadraticCurveTo(size * 0.12, -size * 0.12, size, 0)
      ctx.quadraticCurveTo(size * 0.12, size * 0.12, 0, size); ctx.quadraticCurveTo(-size * 0.12, size * 0.12, -size, 0)
      ctx.quadraticCurveTo(-size * 0.12, -size * 0.12, 0, -size); ctx.closePath(); ctx.fill(); ctx.restore()
    }

    const itemCount = Math.min(58, Math.max(36, Math.floor((width * height) / 23000)))
    const items = Array.from({ length: itemCount }, (_, idx) => {
      const edgeBias = idx % 3 === 0
      let x = Math.random() * width, y = Math.random() * height
      if (edgeBias) {
        if (idx % 2 === 0) x = Math.random() < 0.5 ? Math.random() * width * 0.34 : width * 0.66 + Math.random() * width * 0.34
        else y = Math.random() < 0.5 ? Math.random() * height * 0.28 : height * 0.72 + Math.random() * height * 0.28
      }
      const depth = 0.5 + Math.random() * 0.9
      return {
        x, y, rx: 0, ry: 0, rvx: 0, rvy: 0,
        vx: (Math.random() - 0.5) * 0.26 * depth, vy: -(0.14 + Math.random() * 0.28) * depth,
        size: (15 + Math.random() * 19) * (0.78 + depth * 0.34), rot: (Math.random() - 0.5) * 0.65,
        rotSpeed: (Math.random() - 0.5) * 0.0045, rotBoost: 0, phase: Math.random() * Math.PI * 2,
        depth, type: ICON_TYPES[idx % ICON_TYPES.length], role: pickRole(idx), glowBoost: 0
      }
    })

    const bubbleCount = Math.min(68, Math.max(46, Math.floor((width * height) / 18000)))
    function createBubble(idx, fromBottom = false) {
      const t = Math.random()
      const r = t < 0.52 ? 4 + Math.random() * 5.5 : t < 0.85 ? 10 + Math.random() * 9 : 20 + Math.random() * 14
      return {
        x: Math.random() * width, y: fromBottom ? height + r + Math.random() * 40 : Math.random() * height,
        rx: 0, ry: 0, rvx: 0, rvy: 0, vy: (0.28 + Math.random() * 0.62) * (1.25 - Math.min(0.65, r / 48)),
        vx: (Math.random() - 0.5) * 0.24, r, wobbleSpeed: 0.025 + Math.random() * 0.03,
        phase: Math.random() * Math.PI * 2, role: pickRole(idx + 3), glowBoost: 0
      }
    }
    const bubbles = Array.from({ length: bubbleCount }, (_, idx) => createBubble(idx, false))
    let pops = []
    const glints = Array.from({ length: 16 }, (_, idx) => ({
      x: Math.random() * width, y: Math.random() * height, size: 4.5 + Math.random() * 7,
      phase: Math.random() * Math.PI * 2, speed: 0.025 + Math.random() * 0.03, role: idx % 4 === 0 ? 'gold' : idx % 3 === 0 ? 'blue' : 'green'
    }))

    function handleMove(e) { pointer.tx = e.clientX; pointer.ty = e.clientY; pointer.active = true }
    function handleLeave() { pointer.active = false }
    function handleClick(e) {
      if (reducedMotion) return
      const mx = e.clientX, my = e.clientY
      bubbles.forEach((b, idx) => {
        const bx = b.x + b.rx, by = b.y + b.ry
        if (Math.hypot(bx - mx, by - my) < b.r + 18) {
          pops.push({
            x: bx, y: by, r: b.r * 0.85, maxR: b.r * 2.1, role: b.role, life: 1,
            dots: Array.from({ length: 6 }, (_, k) => ({ ang: (k * Math.PI) / 3 + Math.random() * 0.45, speed: 1.4 + Math.random() * 2.0, d: b.r * 0.4 }))
          })
          bubbles[idx] = createBubble(idx, true)
        }
      })
    }

    window.addEventListener('resize', resize)
    window.addEventListener('mousemove', handleMove)
    window.addEventListener('mouseleave', handleLeave)
    window.addEventListener('click', handleClick)

    let tick = 0
    function frame() {
      tick++
      const isDark = darkRef.current
      pointer.x += (pointer.tx - pointer.x) * 0.14; pointer.y += (pointer.ty - pointer.y) * 0.14
      ctx.clearRect(0, 0, width, height)

      if (pointer.active) {
        const aura = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 190)
        aura.addColorStop(0, isDark ? 'rgba(0,255,136,0.12)' : 'rgba(0,215,118,0.13)')
        aura.addColorStop(0.55, isDark ? 'rgba(0,212,255,0.05)' : 'rgba(0,152,240,0.05)')
        aura.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(pointer.x, pointer.y, 190, 0, Math.PI * 2); ctx.fill()
      }

      for (const b of bubbles) {
        if (!reducedMotion) {
          b.y -= b.vy; b.x += b.vx + Math.sin(tick * 0.018 + b.phase) * 0.28
          if (b.y < -b.r - 24) { b.y = height + b.r + 24; b.x = Math.random() * width; b.rx = b.ry = b.rvx = b.rvy = 0 }
          if (b.x < -b.r - 24) b.x = width + b.r + 24
          if (b.x > width + b.r + 24) b.x = -b.r - 24
          if (pointer.active) {
            const dx = b.x + b.rx - pointer.x, dy = b.y + b.ry - pointer.y, dist = Math.hypot(dx, dy), radius = 145 + b.r
            if (dist < radius) {
              const ux = dist > 0.001 ? dx / dist : Math.cos(b.phase), uy = dist > 0.001 ? dy / dist : Math.sin(b.phase)
              const force = Math.pow(1 - dist / radius, 1.35)
              b.rvx += ux * force * 2.2; b.rvy += uy * force * 2.2; b.glowBoost += (1 - b.glowBoost) * 0.16
            } else b.glowBoost += (0 - b.glowBoost) * 0.05
          } else b.glowBoost += (0 - b.glowBoost) * 0.05
          b.rvx = (b.rvx - b.rx * 0.009) * 0.88; b.rvy = (b.rvy - b.ry * 0.009) * 0.88
          b.rx = Math.max(-200, Math.min(200, b.rx + b.rvx)); b.ry = Math.max(-200, Math.min(200, b.ry + b.rvy))
        }
        drawBubble(b.x + b.rx, b.y + b.ry, b.r, Math.sin(tick * b.wobbleSpeed + b.phase), b.role, isDark, b.glowBoost)
      }

      pops = pops.filter(p => {
        const c = roleColors(p.role, isDark), a = Math.max(0, p.life)
        p.r += (p.maxR - p.r) * 0.22
        ctx.save(); ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.strokeStyle = `rgba(${c.rgb[0]},${c.rgb[1]},${c.rgb[2]},${a * 0.55})`; ctx.lineWidth = 1.4; ctx.stroke()
        for (const d of p.dots) {
          d.d += d.speed; ctx.beginPath()
          ctx.arc(p.x + Math.cos(d.ang) * d.d, p.y + Math.sin(d.ang) * d.d, 2.2 * a, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(${c.rgb[0]},${c.rgb[1]},${c.rgb[2]},${a * 0.78})`; ctx.fill()
        }
        ctx.restore(); p.life -= 0.055; return p.life > 0
      })

      const cx = width * 0.5, cy = height * 0.5
      for (const item of items) {
        if (!reducedMotion) {
          item.x += item.vx; item.y += item.vy; item.rot += item.rotSpeed
          if (item.y < -64) { item.y = height + 64; item.x = Math.random() * width; item.rx = item.ry = item.rvx = item.rvy = 0 }
          if (item.x < -64) item.x = width + 64
          if (item.x > width + 64) item.x = -64
        }
        const bob = Math.sin(tick * 0.018 + item.phase) * 7
        if (!reducedMotion && pointer.active) {
          const dx = item.x + item.rx - pointer.x, dy = item.y + item.ry + bob - pointer.y, dist = Math.hypot(dx, dy)
          const repelRadius = 155 + item.size * 0.9
          if (dist < repelRadius) {
            const ux = dist > 0.001 ? dx / dist : Math.cos(item.phase), uy = dist > 0.001 ? dy / dist : Math.sin(item.phase)
            const force = Math.pow(1 - dist / repelRadius, 1.35)
            item.rvx += ux * force * 2.6; item.rvy += uy * force * 2.6
            item.rotBoost += (ux >= 0 ? 1 : -1) * force * 0.055; item.glowBoost += (1 - item.glowBoost) * 0.18
          } else item.glowBoost += (0 - item.glowBoost) * 0.06
        } else item.glowBoost += (0 - item.glowBoost) * 0.06
        if (!reducedMotion) {
          item.rvx = (item.rvx - item.rx * 0.008) * 0.88; item.rvy = (item.rvy - item.ry * 0.008) * 0.88
          item.rx = Math.max(-220, Math.min(220, item.rx + item.rvx)); item.ry = Math.max(-220, Math.min(220, item.ry + item.rvy))
          item.rotBoost *= 0.93
        }
        const drawX = item.x + item.rx, drawY = item.y + item.ry + bob
        const centerFade = Math.min(1, Math.max(0.38, Math.hypot((drawX - cx) / (width * 0.42), (drawY - cy) / (height * 0.44)) * 0.86))
        const c = roleColors(item.role, isDark), scale = item.size * (1 + item.glowBoost * 0.10)
        ctx.save(); ctx.translate(drawX, drawY); ctx.rotate(item.rot + item.rotBoost + Math.sin(tick * 0.014 + item.phase) * 0.08)
        ctx.scale(scale, scale); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(0.055, 1.6 / scale)
        ctx.fillStyle = `rgba(${c.rgb[0]},${c.rgb[1]},${c.rgb[2]},${(isDark ? 0.07 : 0.08) * centerFade + item.glowBoost * 0.10})`
        ctx.strokeStyle = `rgba(${c.rgb[0]},${c.rgb[1]},${c.rgb[2]},${(isDark ? 0.28 : 0.27) * centerFade + item.glowBoost * (isDark ? 0.36 : 0.28)})`
        ctx.shadowColor = c.hex; ctx.shadowBlur = isDark ? 9 + item.glowBoost * 14 : 5 + item.glowBoost * 8
        drawGroceryGlyph(item.type); ctx.restore()
      }

      for (const g of glints) {
        const twinkle = Math.max(0, Math.sin(tick * g.speed + g.phase))
        if (twinkle < 0.08) continue
        drawSparkle(g.x, g.y, g.size * (0.45 + twinkle * 0.55), roleColors(g.role, isDark).rgb, twinkle * (isDark ? 0.50 : 0.42))
      }

      if (!reducedMotion) animId = requestAnimationFrame(frame)
    }
    frame()

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('mousemove', handleMove)
      window.removeEventListener('mouseleave', handleLeave)
      window.removeEventListener('click', handleClick)
    }
  }, [])

  return <canvas ref={canvasRef} className="market-canvas" aria-hidden="true" />
}

function App() {
  const savedPrefs = useMemo(() => {
    try { return JSON.parse(localStorage.getItem('grovia-ui-prefs') || '{}') }
    catch { return {} }
  }, [])

  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [dark, setDark] = useState(savedPrefs.dark ?? true)
  const [compactMode, setCompactMode] = useState(savedPrefs.compactMode ?? false)
  const [touchMode, setTouchMode] = useState(savedPrefs.touchMode ?? false)
  const [showTimestamps, setShowTimestamps] = useState(savedPrefs.showTimestamps ?? true)
  const [selectedLanguage, setSelectedLanguage] = useState(savedPrefs.language ?? 'Auto')
  const [autoSpeak, setAutoSpeak] = useState(savedPrefs.autoSpeak ?? false)
  const [showLanguages, setShowLanguages] = useState(false)

  // Voice Assistant state (Quick Mic + Live Hands-Free Mode)
  const [listening, setListening] = useState(false)
  const [speakingIndex, setSpeakingIndex] = useState(null)
  const [voiceModeOpen, setVoiceModeOpen] = useState(false)
  const [voicePhase, setVoicePhase] = useState('idle') // 'idle' | 'listening' | 'thinking' | 'speaking'
  const [voiceTranscript, setVoiceTranscript] = useState('')
  const [voiceCaption, setVoiceCaption] = useState('')
  const [voicePaused, setVoicePaused] = useState(false)

  const [paySessionId, setPaySessionId] = useState(() => getPaySessionIdFromUrl())
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [activeView, setActiveView] = useState(() => {
    if (getPaySessionIdFromUrl()) return 'Pay'
    return isAdminRoute() ? 'Admin' : 'Chat'
  })
  const [copiedIndex, setCopiedIndex] = useState(null)
  const [exportMenuIndex, setExportMenuIndex] = useState(null)
  const [messages, setMessages] = useState([])
  const [chats, setChats] = useState(() => {
    try { return JSON.parse(localStorage.getItem('grovia-chat-history') || '[]') }
    catch { return [] }
  })
  const [projects, setProjects] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('grovia-projects') || 'null')
           const hideIds = ['proj-weekly', 'proj-budget', 'proj-meal']
      return Array.isArray(saved)
        ? saved.filter(p => !hideIds.includes(p.id))
        : []
    } catch {
      return DEFAULT_PROJECTS
    }
  })
  const [expandedProjects, setExpandedProjects] = useState({})
  const [showArchived, setShowArchived] = useState(false)
  const [activeChatId, setActiveChatId] = useState(null)
  const activeChatIdRef = useRef(null)
  const [selectedMode, setSelectedMode] = useState('Auto')
  const [showModes, setShowModes] = useState(false)

  const [navStack, setNavStack] = useState([{ view: 'Chat', chatId: null }])
  const [navIndex, setNavIndex] = useState(0)

  // Live Storefront (Neon Postgres) state
  const [products, setProducts] = useState([])
  const [loadingProducts, setLoadingProducts] = useState(false)
  const [orders, setOrders] = useState([])
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [cart, setCart] = useState(() => {
    try { return JSON.parse(localStorage.getItem('grovia-kiosk-cart') || '[]') }
    catch { return [] }
  })
  const [chatPaySession, setChatPaySession] = useState(null)
  const [chatBillOrder, setChatBillOrder] = useState(null)
  const [chatCheckingOut, setChatCheckingOut] = useState('')
  const [authUser, setAuthUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('grovia-user-profile') || 'null') } catch { return null }
  })
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authModalMode, setAuthModalMode] = useState('register')
  const [showAccountMenu, setShowAccountMenu] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [autoOpenCartTick, setAutoOpenCartTick] = useState(0)
  const [wishlistIds, setWishlistIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem('grovia-wishlist') || '[]') } catch { return [] }
  })

  function toggleWishlist(productId) {
    setWishlistIds(prev => {
      const exists = prev.includes(productId)
      const next = exists ? prev.filter(id => id !== productId) : [...prev, productId]
      try { localStorage.setItem('grovia-wishlist', JSON.stringify(next)) } catch { /* ignore */ }
      showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist ♥')
      return next
    })
  }

  const [menuState, setMenuState] = useState(null)
  const [showProjectSub, setShowProjectSub] = useState(false)
  const [showSearch, setShowSearch] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showOptions, setShowOptions] = useState(false)
  const [renameModal, setRenameModal] = useState(null)
  const [projectModal, setProjectModal] = useState(null)
  const [toast, setToast] = useState(null)

  const chatEndRef = useRef(null)
  const textareaRef = useRef(null)
  const modeRef = useRef(null)
  const langRef = useRef(null)
  const optionsRef = useRef(null)
  const accountMenuRef = useRef(null)
  const menuRef = useRef(null)
  const searchInputRef = useRef(null)
  const modalInputRef = useRef(null)
  const copyTimerRef = useRef(null)
  const toastTimerRef = useRef(null)

  const recognitionRef = useRef(null)
  const speechSessionRef = useRef(0)
  const voiceModeOpenRef = useRef(false)
  const voicePausedRef = useRef(false)
  const sendMessageRef = useRef(null)
  const restartTimerRef = useRef(null)

  useEffect(() => { voiceModeOpenRef.current = voiceModeOpen }, [voiceModeOpen])
  useEffect(() => { voicePausedRef.current = voicePaused }, [voicePaused])

  // Warm up browser voices
  useEffect(() => {
    if (!window.speechSynthesis) return
    window.speechSynthesis.getVoices()
    const onVoices = () => window.speechSynthesis.getVoices()
    window.speechSynthesis.addEventListener?.('voiceschanged', onVoices)
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', onVoices)
  }, [])

  const currentLang = useMemo(
    () => LANGUAGES.find(l => l.id === selectedLanguage) || LANGUAGES[0],
    [selectedLanguage]
  )
  const activeChat = useMemo(() => chats.find(c => c.id === activeChatId) || null, [chats, activeChatId])
  const activeProject = useMemo(
    () => activeChat?.projectId ? projects.find(p => p.id === activeChat.projectId) : null,
    [activeChat, projects]
  )
  const isLocked = Boolean(activeChat?.locked)
  const pinnedChats = useMemo(() => chats.filter(c => !c.archived && c.pinned), [chats])
  const recentChats = useMemo(() => chats.filter(c => !c.archived && !c.pinned && !c.projectId), [chats])
  const archivedChats = useMemo(() => chats.filter(c => c.archived), [chats])

  const availableProducts = useMemo(
    () => products.filter(p => p.isAvailable && (p.stock === null || p.stock === undefined || p.stock > 0)),
    [products]
  )
  const menuItems = [
    { name: 'Chat', icon: MessageSquare, tag: 'AI' },
    { name: 'Products', icon: Package, tag: availableProducts.length > 0 ? String(availableProducts.length) : 'NEW' }
  ]
  const cartCount = useMemo(() => cart.reduce((s, item) => s + (item.qty > 0 ? 1 : 0), 0), [cart])
  const cartSubtotal = useMemo(
    () => Math.round(cart.reduce((s, item) => s + Number(item.product?.price || 0) * (item.qty || 0), 0) * 100) / 100,
    [cart]
  )
  const cartUnpricedCount = useMemo(
    () => cart.filter(i => i.product?.price === null || i.product?.price === undefined || Number(i.product.price) <= 0).length,
    [cart]
  )
  const cartMrpSavings = useMemo(() => getCartMrpSavings(cart), [cart])
  const suggestions = [
    { icon: ShoppingBasket, tag: 'AISLES', title: 'Fresh Vegetables & Fruits', description: 'Shop carrots, tomatoes, potatoes, onions & fruits', prompt: 'Show me fresh vegetables and fruits with prices and discounts.' },
    { icon: Package, tag: 'DAILY', title: 'Dairy, Bakery & Staples', description: 'Milk, eggs, bread, rice, dals & cooking oils', prompt: 'List available dairy, eggs, rice, and cooking oil products with prices.' },
    { icon: Search, tag: 'PRICES', title: 'Check Prices & Deals', description: 'Ask live stock, MRP discounts & offers', prompt: 'What supermarket products and active offers are on discount today?' },
    { icon: Wallet, tag: 'BUDGET', title: 'Smart Grocery List', description: 'Build a monthly list within your budget', prompt: 'Help me plan supermarket groceries within a budget of ₹2000.' }
  ]
  const quickChips = ['Price of carrot, tomato & onion', 'Fresh fruits & dairy deals', '₹2000 kulla grocery list podu', 'Order milk, bread & eggs']

  const featureMeta = {
    'Shopping List': {
      icon: ShoppingBasket, subtitle: 'Organize your grocery shopping in one clean flow.',
      actions: [
        { label: 'Weekly Essentials', desc: 'Fruits, veggies, dairy & pantry basics', prompt: 'Create a balanced weekly grocery list for 2 people.' },
        { label: 'Party & Hosting', desc: 'Snacks, drinks & crowd-pleasing ingredients', prompt: 'Help me build a grocery list for hosting 6 friends for dinner.' },
        { label: 'Pantry Restock', desc: 'Long-shelf spices, grains & cooking staples', prompt: 'Give me a complete Indian pantry restock checklist.' }
      ]
    },
    'Smart Budget': {
      icon: Wallet, subtitle: 'Plan your spending and stretch every rupee further.',
      actions: [
        { label: '₹1,500 Weekly Plan', desc: 'Tight budget without sacrificing nutrition', prompt: 'Plan nutritious groceries for a week under ₹1500.' },
        { label: '₹2,000 Family Basket', desc: 'Smart seasonal swaps & bulk staples', prompt: 'Help me plan groceries within a budget of ₹2000.' },
        { label: 'Cut Grocery Waste', desc: 'Practical habits to lower monthly bills', prompt: 'Give me practical tips to reduce my monthly grocery bill by 20%.' }
      ]
    },
    'Meal Planner': {
      icon: CalendarDays, subtitle: 'Discover recipes and structure your weekly meals.',
      actions: [
        { label: '7-Day Healthy Plan', desc: 'Breakfast, lunch & dinner mapped out', prompt: 'Suggest a healthy 7-day meal plan.' },
        { label: 'High-Protein Prep', desc: 'Easy batch-cooked weekday meals', prompt: 'Build a high-protein 5-day meal prep plan.' },
        { label: 'Quick 20-Min Dinners', desc: 'Minimal cleanup, big flavor', prompt: 'Suggest 7 quick dinner recipes under 20 minutes.' }
      ]
    },
    'Inventory': {
      icon: Package, subtitle: 'Keep track of everything in your fridge and pantry.',
      actions: [
        { label: 'Use Up Fridge Items', desc: 'Turn leftovers into fresh meals', prompt: 'Help me decide what to cook using common leftover vegetables, rice, and lentils.' },
        { label: 'Freshness Guide', desc: 'Store herbs & produce so they last longer', prompt: 'Share a storage guide to keep fruits and vegetables fresh longer.' },
        { label: 'Stock Checklist', desc: 'Audit what you have before shopping', prompt: 'Create a quick kitchen inventory checklist before I go shopping.' }
      ]
    },
    'Receipt Scanner': {
      icon: ScanLine, subtitle: 'Turn raw grocery receipts into clear spending insights.',
      actions: [
        { label: 'Categorize Items', desc: 'Group expenses into produce, dairy & snacks', prompt: 'How should I categorize my grocery receipt items to track spending clearly?' },
        { label: 'Spot Price Spikes', desc: 'Identify items that inflate your bill', prompt: 'Which grocery items commonly inflate weekly bills and what are smarter alternatives?' },
        { label: 'Monthly Audit', desc: 'Review your receipt totals systematically', prompt: 'Help me set up a simple monthly grocery receipt review template.' }
      ]
    }
  }

  function showToast(text) {
    setToast(text)
    clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => setToast(null), 2400)
  }

  function focusComposer() {
    requestAnimationFrame(() => textareaRef.current?.focus({ preventScroll: true }))
  }

  function stopSpeaking() {
    speechSessionRef.current++
    window.speechSynthesis?.cancel()
    setSpeakingIndex(null)
  }

  function speakText(text, index, onComplete) {
    if (!window.speechSynthesis) {
      showToast('Voice reply is not supported in this browser.')
      onComplete?.()
      return
    }
    if (index !== null && index !== undefined && speakingIndex === index && !onComplete) {
      stopSpeaking()
      return
    }
    stopSpeaking()

    const sessionId = ++speechSessionRef.current
    const chunks = splitIntoSpeechChunks(text)
    if (chunks.length === 0) {
      onComplete?.()
      return
    }

    const targetLang = detectSpeechLang(text, currentLang.speech)
    const voices = window.speechSynthesis.getVoices?.() || []
    const exact = voices.find(v => v.lang.toLowerCase() === targetLang.toLowerCase())
    const prefix = voices.find(v => v.lang.toLowerCase().startsWith(targetLang.slice(0, 2).toLowerCase()))
    const chosenVoice = exact || prefix || null

    if (index !== null && index !== undefined) setSpeakingIndex(index)

    let pos = 0
    function speakNext() {
      if (speechSessionRef.current !== sessionId) return
      if (pos >= chunks.length) {
        setSpeakingIndex(null)
        onComplete?.()
        return
      }
      const utter = new SpeechSynthesisUtterance(chunks[pos++])
      utter.lang = targetLang
      utter.rate = 1.0
      utter.pitch = 1.0
      if (chosenVoice) utter.voice = chosenVoice

      utter.onend = () => {
        if (speechSessionRef.current === sessionId) speakNext()
      }
      utter.onerror = () => {
        if (speechSessionRef.current === sessionId) {
          setSpeakingIndex(null)
          onComplete?.()
        }
      }
      window.speechSynthesis.speak(utter)
    }

    speakNext()
  }

  // Shared speech listener (used by both quick Mic & Live Voice Mode)
  function startRecognition({ liveMode = false }) {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRec) {
      showToast('Voice input needs Chrome or Edge.')
      if (liveMode) setVoicePhase('idle')
      return
    }

    clearTimeout(restartTimerRef.current)
    recognitionRef.current?.abort()
    stopSpeaking()

    const recognition = new SpeechRec()
    recognition.lang = currentLang.speech
    recognition.interimResults = true
    recognition.continuous = false
    recognition.maxAlternatives = 1

    let finalTranscript = ''

    recognition.onstart = () => {
      setListening(true)
      if (liveMode) {
        setVoicePhase('listening')
        setVoiceTranscript('')
      } else {
        showToast(`Listening (${currentLang.short})…`)
      }
    }

    recognition.onresult = event => {
      let interim = ''
      let finals = ''
      for (let i = 0; i < event.results.length; i++) {
        const t = event.results[i][0].transcript
        if (event.results[i].isFinal) finals += t
        else interim += t
      }
      finalTranscript = finals.trim()
      const combined = (finals + interim).trim()
      if (liveMode) setVoiceTranscript(combined)
      else setMessage(combined)
    }

    recognition.onerror = event => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        showToast('Microphone permission denied.')
        if (liveMode) { setVoicePaused(true); setVoicePhase('idle') }
      } else if (event.error === 'no-speech' && liveMode && voiceModeOpenRef.current && !voicePausedRef.current) {
        setVoicePhase('idle')
      } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
        showToast(`Voice error: ${event.error}`)
      }
      setListening(false)
    }

    recognition.onend = () => {
      setListening(false)
      if (finalTranscript) {
        // Automatically send AND speak reply back!
        if (liveMode) {
          setVoicePhase('thinking')
          setVoiceCaption('')
        }
        sendMessageRef.current?.(finalTranscript, { fromVoice: true, liveMode })
      } else if (liveMode) {
        setVoicePhase('idle')
      } else {
        focusComposer()
      }
    }

    recognitionRef.current = recognition
    try { recognition.start() } catch { setListening(false); if (liveMode) setVoicePhase('idle') }
  }

  function toggleQuickMic() {
    if (isLocked) { showToast('Unlock this chat to use voice input.'); return }
    if (listening) {
      recognitionRef.current?.stop()
      setListening(false)
      return
    }
    startRecognition({ liveMode: false })
  }

  function openLiveVoiceMode() {
    if (isLocked) { showToast('Unlock this chat to use Live Voice Mode.'); return }
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRec) { showToast('Live Voice needs Chrome or Edge.'); return }
    setVoicePaused(false)
    setVoiceTranscript('')
    setVoiceCaption('')
    setVoiceModeOpen(true)
    setTimeout(() => startRecognition({ liveMode: true }), 140)
  }

  function closeLiveVoiceMode() {
    clearTimeout(restartTimerRef.current)
    voiceModeOpenRef.current = false
    setVoiceModeOpen(false)
    setVoicePhase('idle')
    setVoiceTranscript('')
    setVoiceCaption('')
    setVoicePaused(false)
    recognitionRef.current?.abort()
    setListening(false)
    stopSpeaking()
    focusComposer()
  }

  function handleVoiceOrbClick() {
    if (voicePhase === 'speaking') {
      // Natural barge-in: tap orb to interrupt and speak again
      stopSpeaking()
      setVoicePaused(false)
      startRecognition({ liveMode: true })
    } else if (voicePhase === 'listening') {
      recognitionRef.current?.stop()
    } else if (voicePhase === 'idle') {
      setVoicePaused(false)
      startRecognition({ liveMode: true })
    }
  }

  function toggleVoicePause() {
    if (voicePaused) {
      setVoicePaused(false)
      startRecognition({ liveMode: true })
    } else {
      clearTimeout(restartTimerRef.current)
      setVoicePaused(true)
      recognitionRef.current?.abort()
      setListening(false)
      stopSpeaking()
      setVoicePhase('idle')
    }
  }

  function pushNav(view, chatId) {
    setNavStack(prev => {
      const sliced = prev.slice(0, navIndex + 1)
      const last = sliced[sliced.length - 1]
      if (last && last.view === view && last.chatId === chatId) return sliced
      const next = [...sliced, { view, chatId }].slice(-40)
      setNavIndex(next.length - 1)
      return next
    })
  }

  function applyNavEntry(entry) {
    if (!entry) return
    stopSpeaking()
    setActiveView(entry.view)
    if (entry.chatId) {
      const target = chats.find(c => c.id === entry.chatId)
      if (target) { activeChatIdRef.current = target.id; setActiveChatId(target.id); setMessages(target.messages || []) }
      else { activeChatIdRef.current = null; setActiveChatId(null); setMessages([]) }
    } else { activeChatIdRef.current = null; setActiveChatId(null); setMessages([]) }
    setMessage(''); focusComposer()
  }

  function goBack() { if (navIndex <= 0) return; const i = navIndex - 1; setNavIndex(i); applyNavEntry(navStack[i]) }
  function goForward() { if (navIndex >= navStack.length - 1) return; const i = navIndex + 1; setNavIndex(i); applyNavEntry(navStack[i]) }

  useEffect(() => {
    const paramId = new URLSearchParams(window.location.search).get('chat')
    if (paramId) {
      const found = chats.find(c => c.id === paramId)
      if (found) {
        activeChatIdRef.current = found.id; setActiveChatId(found.id)
        setMessages(found.messages || []); setActiveView('Chat')
        setNavStack([{ view: 'Chat', chatId: found.id }]); setNavIndex(0)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, loading])
  useEffect(() => { localStorage.setItem('grovia-chat-history', JSON.stringify(chats)) }, [chats])
  useEffect(() => { localStorage.setItem('grovia-kiosk-cart', JSON.stringify(cart)) }, [cart])
  useEffect(() => { localStorage.setItem('grovia-projects', JSON.stringify(projects)) }, [projects])

  async function refreshProducts() {
    setLoadingProducts(true)
    try {
      const res = await fetch(`${API_BASE}/api/products`)
      const data = await res.json()
      if (res.ok && data.ok) {
        const list = data.products || []
        setProducts(list)
        // Refresh cart snapshots with latest prices/stock (keep items when stock is unset/null!)
        setCart(prev => prev
          .map(entry => {
            const live = list.find(p => p.id === entry.product?.id)
            if (!live || !live.isAvailable) return null
            const hasStock = live.stock !== null && live.stock !== undefined
            if (hasStock && live.stock <= 0) return null
            return { product: live, qty: hasStock ? Math.min(entry.qty, live.stock) : entry.qty }
          })
          .filter(Boolean)
        )
      }
    } catch (err) {
      console.warn('Could not load products:', err.message)
    } finally {
      setLoadingProducts(false)
    }
  }

  async function refreshOrders() {
    setLoadingOrders(true)
    try {
      const res = await fetch(`${API_BASE}/api/orders`)
      const data = await res.json()
      if (res.ok && data.ok) setOrders(data.orders || [])
    } catch (err) {
      console.warn('Could not load orders:', err.message)
    } finally {
      setLoadingOrders(false)
    }
  }

  function syncChatToNeon(chat) {
    if (!chat?.id) return
    fetch(`${API_BASE}/api/chats/${encodeURIComponent(chat.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(chat)
    }).catch(() => {})
  }

  function deleteChatFromNeon(chatId) {
    if (!chatId) return
    fetch(`${API_BASE}/api/chats/${encodeURIComponent(chatId)}`, {
      method: 'DELETE'
    }).catch(() => {})
  }

  useEffect(() => {
    refreshProducts()
    refreshOrders()
    // Hydrate AI chat history from Neon Postgres
    fetch(`${API_BASE}/api/chats`)
      .then(r => r.json())
      .then(data => {
        if (!data?.ok || !Array.isArray(data.chats)) return
        setChats(localChats => {
          const map = new Map()
          for (const rc of data.chats) map.set(rc.id, rc)
          for (const lc of localChats) {
            if (!map.has(lc.id)) {
              map.set(lc.id, lc)
              syncChatToNeon(lc)
            }
          }
          return Array.from(map.values()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
        })
      })
      .catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function addToCart(product) {
    const hasStock = product?.stock !== null && product?.stock !== undefined
    if (!product || !product.isAvailable || (hasStock && product.stock <= 0)) return
    setCart(prev => {
      const existing = prev.find(i => i.product.id === product.id)
      if (existing) {
        const nextQty = Math.round((Number(existing.qty) + 1) * 100) / 100
        if (hasStock && nextQty > product.stock) return prev
        return prev.map(i => i.product.id === product.id ? { product, qty: nextQty } : i)
      }
      return [...prev, { product, qty: 1 }]
    })
  }

  function setCartItemQty(product, qty) {
    if (!product) return
    const cleanQty = Math.round((Number(qty) || 0) * 100) / 100
    setCart(prev => {
      if (cleanQty <= 0) return prev.filter(i => i.product.id !== product.id)
      const capped = Math.min(cleanQty, product.stock ?? 99)
      const existing = prev.find(i => i.product.id === product.id)
      if (existing) {
        return prev.map(i => i.product.id === product.id ? { product, qty: capped } : i)
      }
      return [...prev, { product, qty: capped }]
    })
  }

  function updateCartQty(productId, nextQty) {
    const cleanQty = Math.round((Number(nextQty) || 0) * 100) / 100
    setCart(prev => {
      if (cleanQty <= 0) return prev.filter(i => i.product.id !== productId)
      return prev.map(i => {
        if (i.product.id !== productId) return i
        const maxStock = i.product.stock ?? 99
        return { ...i, qty: Math.min(cleanQty, maxStock) }
      })
    })
  }

  function clearCart() {
    setCart([])
  }

  async function handleChatCheckoutQr() {
    if (cart.length === 0 || chatCheckingOut) return
    setChatCheckingOut('qr')
    try {
      const items = cart.map(i => ({ productId: i.product.id, qty: i.qty }))
      const summary = cart.map(i => `${i.qty}× ${i.product.name}`).join(', ')
      const res = await fetch(`${API_BASE}/api/payments/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: authUser?.fullName || 'Chat Customer',
          customerPhone: authUser?.phone || '',
          orderType: 'Pickup',
          paymentMethod: 'UPI',
          notes: 'Express QR checkout from Grovia Chat',
          items
        })
      })
      const data = await res.json()
      if (!res.ok || !data.ok) throw new Error(data.error || 'Could not start payment session.')
      const session = data.session
      setCart([])
      updateConversation(prev => [
        ...prev,
        { sender: 'You', text: `Checkout (${summary}) — QR / Online Pay`, time: formatTime() },
        {
          sender: 'Grovia',
          text: `Your payment link is ready for **${summary}** — **₹${Number(session.total).toFixed(2)}** (zero GST).\nScan the QR code below, open the **Pay Page**, or switch to **Pay on Delivery** anytime.`,
          time: formatTime(),
          paymentSessions: [session]
        }
      ])
      setChatPaySession(session)
      showToast(`QR Payment ready · ${session.id}`)
    } catch (err) {
      showToast(err.message || 'Could not start QR checkout')
    } finally {
      setChatCheckingOut('')
    }
  }

  async function handleChatCheckoutCod() {
    if (cart.length === 0 || chatCheckingOut) return
    setChatCheckingOut('cod')
    try {
      const items = cart.map(i => ({ productId: i.product.id, qty: i.qty }))
      const summary = cart.map(i => `${i.qty}× ${i.product.name}`).join(', ')
      const res = await fetch(`${API_BASE}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: authUser?.fullName || 'Chat Customer',
          customerPhone: authUser?.phone || '',
          orderType: 'Delivery',
          paymentMethod: 'Pay on Delivery',
          notes: 'Express Pay on Delivery from Grovia Chat',
          items
        })
      })
      const data = await res.json()
      if (!res.ok || !data.ok) throw new Error(data.error || 'Could not place order.')
      const order = data.order
      setCart([])
      updateConversation(prev => [
        ...prev,
        { sender: 'You', text: `Order (${summary}) — Pay on Delivery`, time: formatTime() },
        {
          sender: 'Grovia',
          text: `Your order is confirmed! 🎉\n- **Order Code:** ${order.orderCode}\n- **Invoice #:** ${order.invoiceNumber}\n- **Total:** ₹${Number(order.total).toFixed(2)} (zero GST)\n- **Payment:** Pay on Delivery`,
          time: formatTime(),
          placedOrders: [order]
        }
      ])
      setChatBillOrder(order)
      refreshProducts()
      refreshOrders()
      showToast(`Order placed (Pay on Delivery) · ${order.invoiceNumber}`)
    } catch (err) {
      showToast(err.message || 'Could not place Pay on Delivery order')
    } finally {
      setChatCheckingOut('')
    }
  }

  function handleReorder(order) {
    const byId = new Map(products.map(p => [p.id, p]))
    let added = 0
    setCart(prev => {
      const next = [...prev]
      for (const line of order.items || []) {
        const live = byId.get(line.productId)
        if (!live || !live.isAvailable) continue
        const hasStock = live.stock !== null && live.stock !== undefined
        if (hasStock && live.stock <= 0) continue
        const existingIdx = next.findIndex(i => i.product.id === live.id)
        const desiredQty = hasStock ? Math.min(line.qty || 1, live.stock) : (line.qty || 1)
        if (existingIdx >= 0) {
          next[existingIdx] = { product: live, qty: hasStock ? Math.min(next[existingIdx].qty + desiredQty, live.stock) : (next[existingIdx].qty + desiredQty) }
        } else {
          next.push({ product: live, qty: desiredQty })
        }
        added++
      }
      return next
    })
    if (added > 0) {
      setActiveView('Order Kiosk')
      pushNav('Order Kiosk', null)
      showToast(`Added ${added} item(s) from ${order.orderCode} to bag!`)
    } else {
      showToast('Those items are currently out of stock.')
    }
  }
  useEffect(() => {
    localStorage.setItem('grovia-ui-prefs', JSON.stringify({ dark, compactMode, touchMode, showTimestamps, language: selectedLanguage, autoSpeak }))
  }, [dark, compactMode, touchMode, showTimestamps, selectedLanguage, autoSpeak])

  useEffect(() => {
    const el = textareaRef.current; if (!el) return
    el.style.height = 'auto'; el.style.height = `${Math.min(el.scrollHeight, 140)}px`
  }, [message])

  // Verify saved customer session against Neon Postgres
  useEffect(() => {
    if (isAdminRoute() || getPaySessionIdFromUrl()) return
    const saved = localStorage.getItem('grovia-user-token')
    if (!saved) {
      if (!sessionStorage.getItem('grovia-auth-dismissed')) {
        setAuthModalMode('register')
        setAuthModalOpen(true)
      }
      return
    }
    fetch(`${API_BASE}/api/auth/me`, { headers: { Authorization: `Bearer ${saved}` } })
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(d => {
        if (d?.ok && d.user) {
          setAuthUser(d.user)
          try { localStorage.setItem('grovia-user-profile', JSON.stringify(d.user)) } catch { /* ignore */ }
        } else {
          throw new Error('expired')
        }
      })
      .catch(() => {
        localStorage.removeItem('grovia-user-token')
        localStorage.removeItem('grovia-user-profile')
        setAuthUser(null)
      })
  }, [])

  function handleAuthSuccess(user, token, mode) {
    setAuthUser(user)
    try {
      localStorage.setItem('grovia-user-token', token)
      localStorage.setItem('grovia-user-profile', JSON.stringify(user))
      sessionStorage.setItem('grovia-auth-dismissed', '1')
    } catch { /* ignore */ }
    setAuthModalOpen(false)
    showToast(mode === 'register' ? `Welcome, @${user.username}! Account created.` : `Signed in as @${user.username}`)
  }

  function handleAuthLogout() {
    setAuthUser(null)
    setShowAccountMenu(false)
    try {
      localStorage.removeItem('grovia-user-token')
      localStorage.removeItem('grovia-user-profile')
    } catch { /* ignore */ }
    showToast('Signed out')
  }

  function closeAuthModal() {
    setAuthModalOpen(false)
    try { sessionStorage.setItem('grovia-auth-dismissed', '1') } catch { /* ignore */ }
  }

  useEffect(() => {
    if (!loading && activeView === 'Chat' && !voiceModeOpen && !showSearch && !renameModal && !projectModal) focusComposer()
  }, [loading, activeView, voiceModeOpen, showSearch, renameModal, projectModal])

  useEffect(() => { if (showSearch) requestAnimationFrame(() => searchInputRef.current?.focus()) }, [showSearch])
  useEffect(() => { if (renameModal || projectModal) requestAnimationFrame(() => modalInputRef.current?.focus()) }, [renameModal, projectModal])

  useEffect(() => {
    function onOutside(e) {
      if (showModes && modeRef.current && !modeRef.current.contains(e.target)) setShowModes(false)
      if (showLanguages && langRef.current && !langRef.current.contains(e.target)) setShowLanguages(false)
      if (showOptions && optionsRef.current && !optionsRef.current.contains(e.target)) setShowOptions(false)
      if (showAccountMenu && accountMenuRef.current && !accountMenuRef.current.contains(e.target)) setShowAccountMenu(false)
            if (menuState && menuRef.current && !menuRef.current.contains(e.target)) { setMenuState(null); setShowProjectSub(false) }
      if (exportMenuIndex !== null && !e.target.closest?.('.export-wrap')) setExportMenuIndex(null)
    }
    window.addEventListener('mousedown', onOutside)
    return () => window.removeEventListener('mousedown', onOutside)
  }, [showModes, showLanguages, showOptions, showAccountMenu, menuState, exportMenuIndex])
  useEffect(() => {
    function onKey(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setShowSearch(prev => !prev); return }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault()
        window.history.pushState({}, '', '/admin')
        setActiveView('Admin')
        return
      }
      if (e.key === 'Escape') {
        if (voiceModeOpen) { closeLiveVoiceMode(); return }
        setMenuState(null); setShowProjectSub(false); setShowSearch(false)
        setShowOptions(false); setShowModes(false); setShowLanguages(false)
        setRenameModal(null); setProjectModal(null); return
      }
      if (!menuState || e.ctrlKey || e.metaKey || e.altKey) return
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return
      const k = e.key.toLowerCase()
      if (k === 'p') { e.preventDefault(); togglePin(menuState.chatId); setMenuState(null) }
      else if (k === 'r') { e.preventDefault(); startRename(menuState.chatId); setMenuState(null) }
      else if (k === 'a') { e.preventDefault(); toggleArchive(menuState.chatId); setMenuState(null) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menuState, chats, voiceModeOpen])

  useEffect(() => {
    return () => {
      clearTimeout(copyTimerRef.current); clearTimeout(toastTimerRef.current); clearTimeout(restartTimerRef.current)
      recognitionRef.current?.abort(); window.speechSynthesis?.cancel()
    }
  }, [])

  function formatTime() { return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }

  function updateConversation(updater) {
    setMessages(previous => {
      const next = typeof updater === 'function' ? updater(previous) : updater
      let id = activeChatIdRef.current
      const isNew = !id
      if (!id) {
        id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
        activeChatIdRef.current = id; setActiveChatId(id); pushNav('Chat', id)
      }
      setChats(previousChats => {
        const existing = previousChats.find(chat => chat.id === id)
        const firstUserMessage = next.find(item => item.sender === 'You')?.text || 'New chat'
        const title = existing?.title || firstUserMessage.slice(0, 34) + (firstUserMessage.length > 34 ? '…' : '')
        const updated = { pinned: false, locked: false, archived: false, projectId: null, ...existing, id, title, messages: next, updatedAt: Date.now() }
        syncChatToNeon(updated)
        return isNew ? [updated, ...previousChats] : [updated, ...previousChats.filter(chat => chat.id !== id)]
      })
      return next
    })
  }

  function openChat(chat) {
    stopSpeaking()
    activeChatIdRef.current = chat.id; setActiveChatId(chat.id)
    setMessages(chat.messages || []); setActiveView('Chat'); setMessage('')
    pushNav('Chat', chat.id); if (window.innerWidth <= 820) setSidebarOpen(false); focusComposer()
  }

    function openChatMenu(e, chatId) {
    e.stopPropagation()
    if (menuState?.chatId === chatId) { setMenuState(null); setShowProjectSub(false); return }
    const rect = e.currentTarget.getBoundingClientRect()
    const spaceBelow = window.innerHeight - rect.top
    const openUp = spaceBelow < 360
    setShowProjectSub(false)
    setMenuState({
      chatId,
      top: openUp ? 'auto' : Math.max(12, rect.top),
      bottom: openUp ? 12 : 'auto',
      left: Math.min(rect.right + 8, window.innerWidth - 230)
    })
  }

  function togglePin(chatId) {
    const t = chats.find(c => c.id === chatId); if (!t) return
    setChats(prev => prev.map(c => c.id === chatId ? { ...c, pinned: !t.pinned, archived: false } : c))
    showToast(!t.pinned ? 'Chat pinned' : 'Chat unpinned')
  }
  function startRename(chatId) { const t = chats.find(c => c.id === chatId); if (t) setRenameModal({ chatId, value: t.title }) }
  function confirmRename(e) {
    e.preventDefault(); if (!renameModal || !renameModal.value.trim()) return
    setChats(prev => prev.map(c => c.id === renameModal.chatId ? { ...c, title: renameModal.value.trim() } : c))
    setRenameModal(null); showToast('Chat renamed')
  }
  function formatTranscript(chat) {
    const lines = [`${chat.title} — GrocerMind AI (Grovia)`, '']
    for (const m of chat.messages || []) { lines.push(`${m.sender}${m.time ? ` (${m.time})` : ''}:`); lines.push(m.text); lines.push('') }
    return lines.join('\n')
  }
  async function shareChat(chatId) {
    const t = chats.find(c => c.id === chatId); if (!t) return
    const text = formatTranscript(t)
    if (navigator.share) { try { await navigator.share({ title: t.title, text }); return } catch { /* fallback */ } }
    navigator.clipboard?.writeText(text).then(() => showToast('Transcript copied to share')).catch(() => showToast('Could not copy'))
  }
  function copyChatLink(chatId) {
    const url = `${window.location.origin}${window.location.pathname}?chat=${encodeURIComponent(chatId)}`
    navigator.clipboard?.writeText(url).then(() => showToast('Chat link copied')).catch(() => showToast('Could not copy link'))
  }
  function exportChat(chat) {
    if (!chat) return
    const blob = new Blob([formatTranscript(chat)], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob), a = document.createElement('a')
    a.href = url; a.download = `${chat.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'grovia-chat'}.txt`
    a.click(); URL.revokeObjectURL(url); showToast('Exported chat as .txt')
  }
  function toggleLock(chatId) {
    const t = chats.find(c => c.id === chatId); if (!t) return
    setChats(prev => prev.map(c => c.id === chatId ? { ...c, locked: !t.locked } : c))
    showToast(!t.locked ? 'Chat locked' : 'Chat unlocked')
  }
  function moveToProject(chatId, projectId) {
    setChats(prev => prev.map(c => c.id === chatId ? { ...c, projectId, archived: false } : c))
    if (projectId) { setExpandedProjects(prev => ({ ...prev, [projectId]: true })); showToast(`Moved to ${projects.find(p => p.id === projectId)?.name || 'project'}`) }
    else showToast('Removed from project')
    setMenuState(null); setShowProjectSub(false)
  }
  function confirmCreateProject(e) {
    e.preventDefault(); if (!projectModal || !projectModal.value.trim()) return
    const name = projectModal.value.trim(), newProj = { id: `proj-${Date.now()}`, name }
    setProjects(prev => [...prev, newProj]); setExpandedProjects(prev => ({ ...prev, [newProj.id]: true }))
    if (projectModal.moveChatId) {
      setChats(prev => prev.map(c => c.id === projectModal.moveChatId ? { ...c, projectId: newProj.id, archived: false } : c))
      showToast(`Created "${name}" & moved chat`)
    } else showToast(`Project "${name}" created`)
    setProjectModal(null)
  }
  function toggleArchive(chatId) {
    const t = chats.find(c => c.id === chatId); if (!t) return
    const nextArchived = !t.archived
    setChats(prev => prev.map(c => c.id === chatId ? { ...c, archived: nextArchived, pinned: nextArchived ? false : c.pinned } : c))
    if (nextArchived && activeChatId === chatId) { activeChatIdRef.current = null; setActiveChatId(null); setMessages([]) }
    showToast(nextArchived ? 'Chat archived' : 'Chat restored from archive')
  }
  function deleteChat(chatId) {
    const t = chats.find(c => c.id === chatId); if (!t) return
    if (t.locked) { showToast('Unlock this chat before deleting'); return }
    setChats(prev => prev.filter(c => c.id !== chatId))
    deleteChatFromNeon(chatId)
    if (activeChatId === chatId) { activeChatIdRef.current = null; setActiveChatId(null); setMessages([]) }
    showToast('Chat deleted')
  }
  function clearArchivedChats() {
    const lockedCount = archivedChats.filter(c => c.locked).length
    setChats(prev => prev.filter(c => !c.archived || c.locked)); setShowOptions(false)
    showToast(lockedCount > 0 ? `Cleared unlocked archived (${lockedCount} locked kept)` : 'Archived chats cleared')
  }

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return chats.slice(0, 12)
    return chats.filter(c => {
      if (c.title.toLowerCase().includes(q)) return true
      const proj = c.projectId ? projects.find(p => p.id === c.projectId)?.name : ''
      if (proj && proj.toLowerCase().includes(q)) return true
      return (c.messages || []).some(m => (m.text || '').toLowerCase().includes(q))
    }).slice(0, 20)
  }, [chats, projects, searchQuery])

  async function sendMessage(customMessage, options = {}) {
    const { fromVoice = false, liveMode = false } = options
    const userMessage = (customMessage ?? message).trim()
    if (!userMessage || loading) return
    if (isLocked) { showToast('This chat is locked. Unlock it to send messages.'); return }

    stopSpeaking()
    if (listening && !liveMode) { recognitionRef.current?.stop(); setListening(false) }

    const historyPayload = messages
      .filter(item => !item.isError && item.text)
      .slice(-20)
      .map(item => ({ role: item.sender === 'You' ? 'user' : 'assistant', content: item.text }))

    const nextReplyIndex = messages.length + 1
    setActiveView('Chat')
    updateConversation(prev => [...prev, { sender: 'You', text: userMessage, time: formatTime() }])
    setMessage('')
    setLoading(true)
    setShowModes(false)
    setShowLanguages(false)
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
    if (!liveMode) focusComposer()

    try {
      const response = await fetch(`${API_BASE}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage,
          mode: selectedMode,
          language: selectedLanguage,
          history: historyPayload,
          cart: cart.map(i => ({
            id: i.product.id,
            productCode: i.product.productCode || '',
            name: i.product.name,
            qty: i.qty,
            price: i.product.price,
            unit: i.product.unit || ''
          }))
        })
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Server error')

      const replyText = data.reply || 'No AI response received.'
      const placedOrders = Array.isArray(data.placedOrders) ? data.placedOrders : []
      const paymentSessions = Array.isArray(data.paymentSessions) ? data.paymentSessions : []
      const cartAdditions = Array.isArray(data.cartAdditions) ? data.cartAdditions : []

      if (cartAdditions.length > 0) {
        setCart(prev => {
          const next = [...prev]
          for (const add of cartAdditions) {
            if (!add?.product?.id) continue
            const qty = Math.max(1, Number(add.qty) || 1)
            const maxStock = add.product.stock !== null && add.product.stock !== undefined ? add.product.stock : 99
            const safeQty = Math.min(qty, maxStock)
            const idx = next.findIndex(i => i.product.id === add.product.id)
            if (idx >= 0) {
              // Always SET exact requested quantity by default so chat commands never silently inflate/stack bag quantities!
              const targetQty = add.mode === 'increment' ? Math.min(next[idx].qty + safeQty, maxStock) : safeQty
              next[idx] = { product: add.product, qty: targetQty }
            } else {
              next.push({ product: add.product, qty: safeQty })
            }
          }
          return next
        })
        showToast(`Synced ${cartAdditions.length} item(s) in your bag!`)
      }

      if (paymentSessions.length > 0) {
        showToast('Bill ready! Review items below and tap Scan QR & Pay.')
      }

      if (placedOrders.length > 0) {
        refreshProducts()
        refreshOrders()
        showToast(`Order ${placedOrders[0].orderCode} placed!`)
      }

      updateConversation(prev => [...prev,{
        sender: 'Grovia',
        text: replyText,
        toolsUsed: Array.isArray(data.toolsUsed) ? [...new Set(data.toolsUsed.map(t => (typeof t === 'string' ? t : t?.name)).filter(Boolean))] : [],
        placedOrders,
        paymentSessions,
        reactions: [],
        time: formatTime()
      }])
      // Automatically speak back whenever asked by voice OR Live Voice Mode OR autoSpeak is ON!
      if (fromVoice || liveMode || autoSpeak) {
        if (liveMode && voiceModeOpenRef.current) {
          setVoicePhase('speaking')
          setVoiceCaption(cleanTextForSpeech(replyText))
          speakText(replyText, nextReplyIndex, () => {
            if (voiceModeOpenRef.current && !voicePausedRef.current) {
              setVoicePhase('idle')
              restartTimerRef.current = setTimeout(() => {
                if (voiceModeOpenRef.current && !voicePausedRef.current) {
                  startRecognition({ liveMode: true })
                }
              }, 260)
            } else {
              setVoicePhase('idle')
            }
          })
        } else {
          setTimeout(() => speakText(replyText, nextReplyIndex), 100)
        }
      }
    } catch (error) {
      console.error('Grovia Error:', error)
      const errText = 'Connection Error: ' + error.message
      updateConversation(prev => [...prev, { sender: 'Grovia', text: errText, isError: true, time: formatTime() }])
      if (liveMode && voiceModeOpenRef.current) {
        setVoiceCaption(errText)
        setVoicePhase('idle')
      }
    } finally {
      setLoading(false)
      if (!liveMode && !voiceModeOpenRef.current) focusComposer()
    }
  }

  sendMessageRef.current = sendMessage

    function handleCopy(text, index) {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedIndex(index); clearTimeout(copyTimerRef.current)
      copyTimerRef.current = setTimeout(() => setCopiedIndex(null), 1800)
    }).catch(() => {})
  }

  function toggleReaction(msgIndex, emoji) {
    updateConversation(prev =>
      prev.map((m, i) => {
        if (i !== msgIndex) return m
        const current = Array.isArray(m.reactions) ? m.reactions : []
        const exists = current.includes(emoji)
        return {
          ...m,
          reactions: exists ? current.filter(e => e !== emoji) : [...current, emoji]
        }
      })
    )
  }

  useEffect(() => {
    function onPopState() {
      const pid = getPaySessionIdFromUrl()
      setPaySessionId(pid)
      if (pid) setActiveView('Pay')
      else setActiveView(isAdminRoute() ? 'Admin' : 'Chat')
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  function openCustomerStore(view = 'Chat') {
    const p = window.location.pathname.replace(/\/+$/, '').toLowerCase()
    if (p === '/admin' || p.startsWith('/pay/') || window.location.hash.toLowerCase().includes('admin') || new URLSearchParams(window.location.search).has('admin') || new URLSearchParams(window.location.search).has('pay')) {
      window.history.pushState({}, '', '/')
    }
    setPaySessionId('')
    setActiveView(view)
    pushNav(view, null)
  }

  function newChat() {
    stopSpeaking(); activeChatIdRef.current = null; setActiveChatId(null)
    setMessages([]); setMessage(''); openCustomerStore('Chat')
    if (window.innerWidth <= 820) setSidebarOpen(false); focusComposer()
  }

  function handleNavClick(name) {
    if (window.location.pathname.replace(/\/+$/, '').toLowerCase() === '/admin') {
      window.history.pushState({}, '', '/')
    }
    setActiveView(name); pushNav(name, name === 'Chat' ? activeChatId : null)
    if (window.innerWidth <= 820) setSidebarOpen(false)
  }

  function handleAskGrovia(prompt, product = null) {
    handleNavClick('Chat')
    if (product) {
      const code = product.productCode || `GM-${String(product.id).padStart(3, '0')}`
      const hasPrice = product.price !== null && product.price !== undefined && Number(product.price) > 0
      const hasMrp = hasPrice && product.originalPrice !== null && product.originalPrice !== undefined && Number(product.originalPrice) > Number(product.price)
      const saveAmt = hasMrp ? Math.round((Number(product.originalPrice) - Number(product.price)) * 100) / 100 : 0
      const savePct = hasMrp ? Math.round((saveAmt / Number(product.originalPrice)) * 100) : 0
      const hasStock = product.stock !== null && product.stock !== undefined
      const stockText = !product.isAvailable || (hasStock && product.stock <= 0)
        ? 'Out of stock right now'
        : hasStock
          ? `${product.stock} ${product.unit || 'units'} available in stock`
          : 'Available'
      const lines = [
        `**${product.name}** (\`${code}\`)`,
        `- **Category:** ${product.category}${product.subcategory && product.subcategory !== product.category ? ` › ${product.subcategory}` : ''}`
      ]
      if (product.brand) lines.push(`- **Brand:** ${product.brand}`)
      if (product.variant) lines.push(`- **Variant / Flavour:** ${product.variant}`)
      if (hasPrice) {
        lines.push(`- **Price:** ₹${Number(product.price).toFixed(product.price % 1 === 0 ? 0 : 2)}${product.unit ? ` / ${product.unit}` : ''}${hasMrp ? ` ~~₹${Number(product.originalPrice).toFixed(0)}~~ (**Save ₹${saveAmt.toFixed(0)} · ${savePct}% OFF!**)` : ''}`)
      } else {
        lines.push(`- **Price:** Not set yet`)
      }
      lines.push(`- **Stock:** ${stockText}`)
      lines.push(`- **Billing:** Zero GST`)
      lines.push('', `Want to buy or add **${product.name}** to your bag? Type **"order 1 ${product.name}"** or **"add ${product.name} to list"**! 🛒`)
      updateConversation(prev => [
        ...prev,
        { sender: 'You', text: prompt, time: formatTime() },
        { sender: 'Grovia', text: lines.join('\n'), toolsUsed: ['search_store_catalog'], reactions: [], time: formatTime() }
      ])
      focusComposer()
      return
    }
    sendMessage(prompt)
  }

  function renderChatRow(chat) {
    const isMenuOpen = menuState?.chatId === chat.id
    return (
      <div key={chat.id} className={`history-row ${activeChatId === chat.id ? 'active' : ''} ${isMenuOpen ? 'menu-open' : ''}`}>
        <button className="history-item" onClick={() => openChat(chat)} onDoubleClick={() => startRename(chat.id)} title={chat.title}>
          {chat.pinned && <Pin size={11} className="row-flag pin" />}
          {chat.locked && <Lock size={11} className="row-flag lock" />}
          <span className="history-item-title">{chat.title}</span>
        </button>
        <div className="history-actions">
          <button className={`row-act-btn ${chat.pinned ? 'is-on' : ''}`} onClick={e => { e.stopPropagation(); togglePin(chat.id) }} title={chat.pinned ? 'Unpin' : 'Pin'}>
            <Pin size={12} />
          </button>
          <button className="row-act-btn" onClick={e => openChatMenu(e, chat.id)} title="More options">
            <MoreHorizontal size={14} />
          </button>
        </div>
      </div>
    )
  }

  const ActiveFeatureIcon = featureMeta[activeView]?.icon || Sparkles
  const menuChat = menuState ? chats.find(c => c.id === menuState.chatId) : null

  return (
    <div className={`app ${dark ? 'dark' : 'light'} ${touchMode ? 'touch-kiosk' : ''}`}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        html, body, #root {
          margin: 0 !important; padding: 0 !important; width: 100% !important;
          max-width: none !important; min-width: 100% !important; height: 100% !important;
          display: block !important; overflow: hidden !important; text-align: left !important;
          font-family: 'DM Sans', sans-serif;
        }
        button, textarea, input { font: inherit; }
        .app h1, .app h2, .app h3, .app p { color: var(--text); }

        .app {
          --bg: #020a06; --panel: rgba(3,20,11,0.32); --menu-bg: rgba(9,20,15,0.96);
          --panel-edge: rgba(0,255,136,0.28); --panel-highlight: rgba(176,255,214,0.14);
          --card: rgba(3,26,14,0.32); --card-hover: rgba(8,56,32,0.46);
          --text: #edfff5; --muted: #98bcae; --green: #00ff88; --green2: #2af598;
          --blue: #00d4ff; --gold: #ffd166; --danger: #f87171;
          --gold-soft: rgba(255,209,102,0.15); --gold-edge: rgba(255,209,102,0.42);
          --line: rgba(0,255,136,0.20); --hover: rgba(0,255,136,0.13);
          --shadow: 0 24px 70px rgba(0,0,0,0.48), 0 0 40px rgba(0,255,136,0.10);
          position: fixed; inset: 0; display: flex; gap: 12px; padding: 12px;
          width: 100vw; height: 100vh; height: 100dvh; overflow: hidden;
          isolation: isolate; text-align: left; color: var(--text); background: var(--bg);
        }
        .app.light {
          --bg: #eafff4; --panel: rgba(255,255,255,0.56); --menu-bg: rgba(252,255,253,0.97);
          --panel-edge: rgba(0,172,86,0.28); --panel-highlight: rgba(255,255,255,0.96);
          --card: rgba(255,255,255,0.60); --card-hover: rgba(255,255,255,0.88);
          --text: #052b17; --muted: #21543a; --green: #00994d; --green2: #00c462;
          --blue: #0082e6; --gold: #b87800; --danger: #dc2626;
          --gold-soft: rgba(235,168,12,0.16); --gold-edge: rgba(208,138,0,0.42);
          --line: rgba(0,148,74,0.20); --hover: rgba(0,200,100,0.13);
          --shadow: 0 20px 55px rgba(0,82,42,0.12), 0 0 34px rgba(0,215,110,0.14);
        }

        .scene-bg {
          position: fixed; inset: 0; z-index: 0; overflow: hidden; pointer-events: none;
          background:
            radial-gradient(ellipse 68% 58% at 76% 18%, rgba(0,255,136,0.20), transparent 62%),
            radial-gradient(ellipse 56% 52% at 14% 86%, rgba(0,212,255,0.16), transparent 60%),
            radial-gradient(ellipse 46% 40% at 48% 50%, rgba(255,209,102,0.08), transparent 66%),
            linear-gradient(155deg, #020b06 0%, #010905 55%, #02100b 100%);
        }
        .app.light .scene-bg {
          background:
            radial-gradient(ellipse 64% 56% at 80% 14%, rgba(0,232,118,0.26), transparent 60%),
            radial-gradient(ellipse 54% 52% at 12% 88%, rgba(0,185,255,0.20), transparent 58%),
            radial-gradient(ellipse 46% 40% at 52% 46%, rgba(255,214,112,0.22), transparent 64%),
            linear-gradient(145deg, #f4fff9 0%, #dffce9 52%, #d2f5ef 100%);
        }
        .market-canvas { position: fixed; inset: 0; z-index: 1; pointer-events: none; }
        .fresh-mist { position: absolute; border-radius: 50%; filter: blur(86px); opacity: 0.34; animation: mistDrift 14s ease-in-out infinite alternate; }
        .app.light .fresh-mist { opacity: 0.28; filter: blur(78px); }
        .fresh-mist.m1 { width: 620px; height: 520px; top: -150px; right: -80px; background: radial-gradient(circle,#00ff88 0%,#069c52 48%,transparent 72%); }
        .fresh-mist.m2 { width: 520px; height: 460px; bottom: -160px; left: 8%; background: radial-gradient(circle,#00d4ff 0%,#0077cc 48%,transparent 72%); opacity: 0.24; animation-delay: -5s; animation-duration: 17s; }
        .fresh-mist.m3 { width: 420px; height: 380px; top: 42%; left: 52%; background: radial-gradient(circle,#ffd166 0%,#d49000 44%,transparent 68%); opacity: 0.14; animation-delay: -9s; animation-duration: 20s; }
        .app.light .fresh-mist.m1 { background: radial-gradient(circle,#00e676 0%,#6bf8b6 50%,transparent 72%); }
        .app.light .fresh-mist.m2 { background: radial-gradient(circle,#38c4ff 0%,#a5e7ff 52%,transparent 72%); opacity: 0.24; }
        .app.light .fresh-mist.m3 { background: radial-gradient(circle,#ffd166 0%,#ffeaad 54%,transparent 68%); opacity: 0.24; }
        @keyframes mistDrift { from { transform: translate3d(0,0,0) scale(1); } to { transform: translate3d(-40px,28px,0) scale(1.16); } }
        .market-weave { position: absolute; inset: 0; background-image: radial-gradient(rgba(0,255,136,0.14) 1px, transparent 1px); background-size: 32px 32px; opacity: 0.52; -webkit-mask-image: radial-gradient(ellipse 88% 78% at 50% 50%, transparent 28%, rgba(0,0,0,0.75) 100%); mask-image: radial-gradient(ellipse 88% 78% at 50% 50%, transparent 28%, rgba(0,0,0,0.75) 100%); }
        .app.light .market-weave { background-image: radial-gradient(rgba(0,152,76,0.18) 1px, transparent 1px); opacity: 0.55; }

        /* SIDEBAR */
        .sidebar-backdrop { display: none; }
        .sidebar { position: relative; z-index: 4; width: 272px; min-width: 272px; height: 100%; display: flex; flex-direction: column; padding: 16px 12px 12px; border-radius: 24px; background: var(--panel); border: 1px solid var(--panel-edge); box-shadow: var(--shadow), inset 0 1px 0 var(--panel-highlight); backdrop-filter: blur(8px); overflow: hidden; transition: width 0.28s cubic-bezier(0.22,1,0.36,1), min-width 0.28s ease, padding 0.28s ease, opacity 0.22s ease, transform 0.28s ease; }
        .sidebar.closed { width: 0; min-width: 0; padding: 0; opacity: 0; border-width: 0; margin-right: -12px; pointer-events: none; }
        .brand-row { flex-shrink: 0; display: flex; align-items: center; justify-content: space-between; padding: 2px 6px; margin-bottom: 14px; }
        .brand { display: flex; align-items: center; gap: 11px; white-space: nowrap; }
        .brand-icon { width: 38px; height: 38px; flex-shrink: 0; border-radius: 12px; display: grid; place-items: center; color: #021d0f; background: linear-gradient(145deg,#8effc4 0%,#00e87a 58%,#00c4ff 100%); box-shadow: 0 0 24px rgba(0,255,136,0.44), inset 0 1px 0 rgba(255,255,255,0.65); }
        .app.light .brand-icon { color: #fff; background: linear-gradient(145deg,#00e072 0%,#00a854 58%,#0082e6 100%); }
        .brand-name { font-family: 'Space Grotesk', sans-serif; font-size: 18px; font-weight: 700; letter-spacing: -0.6px; line-height: 1.05; }
        .brand-name span { color: var(--green); }
        .brand-name .brand-dot { color: var(--gold); }
        .brand-sub { font-size: 9px; letter-spacing: 1.6px; font-weight: 600; color: var(--muted); margin-top: 3px; }
        .icon-button.mobile-close { display: none; }
        .new-chat { flex-shrink: 0; width: 100%; display: flex; align-items: center; justify-content: center; gap: 9px; padding: 10.5px 14px; border: 1px solid rgba(130,255,192,0.6); border-radius: 14px; color: #011f10; background: linear-gradient(125deg,#8effc4 0%,#00f080 56%,#00d4ff 100%); box-shadow: 0 0 28px rgba(0,255,136,0.34); cursor: pointer; font-size: 13px; font-weight: 700; margin-bottom: 14px; }
        .app.light .new-chat { color: #fff; border-color: rgba(0,170,86,0.35); background: linear-gradient(125deg,#00d46a 0%,#00a250 58%,#0082e6 100%); }
        .side-label { flex-shrink: 0; color: var(--muted); font-size: 9.5px; letter-spacing: 1.8px; font-weight: 700; padding: 0 10px; margin-bottom: 6px; }
        .nav { flex-shrink: 0; display: flex; flex-direction: column; gap: 3px; }
        .nav-button { position: relative; width: 100%; display: flex; align-items: center; gap: 11px; padding: 9px 11px; border: 1px solid transparent; border-radius: 12px; background: transparent; color: var(--muted); cursor: pointer; font-size: 13px; font-weight: 500; }
        .nav-button:hover { color: var(--text); background: var(--hover); border-color: var(--line); }
        .nav-button.active { color: var(--text); font-weight: 600; background: linear-gradient(90deg,rgba(0,255,136,0.22),rgba(0,212,255,0.06)); border-color: rgba(0,255,136,0.36); }
        .nav-button.active::before { content: ''; position: absolute; left: 3px; top: 8px; bottom: 8px; width: 3px; border-radius: 99px; background: linear-gradient(180deg,var(--green),var(--blue),var(--gold)); }
        .nav-button.active svg { color: var(--green); }
        .nav-tag { margin-left: auto; font-size: 9px; font-weight: 700; padding: 2px 7px; border-radius: 99px; color: var(--gold); background: var(--gold-soft); border: 1px solid var(--gold-edge); }

        .sidebar-scroll { flex: 1 1 0%; min-height: 0; overflow-y: auto; overflow-x: hidden; margin-top: 12px; padding: 2px 2px 10px 0; display: flex; flex-direction: column; gap: 12px; scrollbar-width: thin; scrollbar-color: rgba(0,255,136,0.30) transparent; }
        .sidebar-scroll::-webkit-scrollbar { width: 5px; }
        .sidebar-scroll::-webkit-scrollbar-button { display: none; height: 0; }
        .sidebar-scroll::-webkit-scrollbar-thumb { background: rgba(0,255,136,0.28); border-radius: 99px; }
        .history-group { display: flex; flex-direction: column; gap: 3px; flex-shrink: 0; }
        .history-heading-row { display: flex; align-items: center; justify-content: space-between; padding: 0 6px 3px 10px; }
        .history-heading { color: var(--muted); font-size: 9.5px; font-weight: 700; letter-spacing: 1.7px; }
        .mini-icon-btn { width: 22px; height: 22px; display: grid; place-items: center; border: 0; border-radius: 6px; background: transparent; color: var(--muted); cursor: pointer; }
        .mini-icon-btn:hover { background: var(--hover); color: var(--green); }
        .project-row { display: flex; align-items: center; gap: 7px; width: 100%; height: 32px; padding: 0 10px; border: 0; border-radius: 9px; background: transparent; color: var(--text); font-size: 12.5px; font-weight: 500; cursor: pointer; }
        .project-row:hover { background: var(--hover); }
        .project-row .proj-icon { color: var(--gold); flex-shrink: 0; }
        .project-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .project-count { font-size: 10.5px; color: var(--muted); }
        .project-children { display: flex; flex-direction: column; gap: 2px; padding-left: 14px; }
        .project-empty { font-size: 11px; color: var(--muted); padding: 4px 10px; opacity: 0.78; }
        .history-row { position: relative; display: flex; align-items: center; height: 36px; min-height: 36px; flex-shrink: 0; border: 1px solid transparent; border-radius: 11px; padding-right: 4px; }
        .history-row:hover { background: var(--hover); }
        .history-row.active { background: linear-gradient(90deg,rgba(0,255,136,0.18),rgba(0,212,255,0.05)); border-color: rgba(0,255,136,0.34); }
        .history-row.menu-open { background: var(--hover); border-color: var(--line); }
        .history-item { flex: 1; min-width: 0; height: 100%; display: flex; align-items: center; gap: 6px; padding: 0 6px 0 10px; border: 0; background: transparent; color: var(--muted); text-align: left; font-size: 12.5px; font-weight: 500; cursor: pointer; }
        .history-row:hover .history-item, .history-row.active .history-item, .history-row.menu-open .history-item { color: var(--text); }
        .history-row.active .history-item { font-weight: 600; }
        .history-item-title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .row-flag { flex-shrink: 0; opacity: 0.85; }
        .row-flag.pin { color: var(--green); }
        .row-flag.lock { color: var(--gold); }
        .history-actions { display: flex; align-items: center; gap: 1px; flex-shrink: 0; opacity: 0; transition: opacity 0.14s ease; }
        .history-row:hover .history-actions, .history-row.menu-open .history-actions, .history-row:focus-within .history-actions { opacity: 1; }
        .row-act-btn { width: 24px; height: 24px; display: grid; place-items: center; border: 0; border-radius: 7px; background: transparent; color: var(--muted); cursor: pointer; }
        .row-act-btn:hover { background: rgba(255,255,255,0.10); color: var(--text); }
        .row-act-btn.is-on { color: var(--green); }
        .history-empty { padding: 4px 10px; color: var(--muted); font-size: 11.5px; line-height: 1.5; }
        .archive-toggle { display: flex; align-items: center; gap: 6px; width: 100%; padding: 4px 10px; border: 0; border-radius: 8px; background: transparent; color: var(--muted); font-size: 9.5px; font-weight: 700; letter-spacing: 1.7px; cursor: pointer; }

        .sidebar-bottom { flex-shrink: 0; margin-top: 6px; padding-top: 10px; border-top: 1px solid var(--line); display: flex; flex-direction: column; gap: 6px; }
        .theme-switch { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 3px; border-radius: 12px; background: rgba(0,0,0,0.22); border: 1px solid var(--line); }
        .app.light .theme-switch { background: rgba(0,150,75,0.10); }
        .theme-opt { display: flex; align-items: center; justify-content: center; gap: 6px; padding: 6px 8px; border: 0; border-radius: 9px; background: transparent; color: var(--muted); font-size: 11px; font-weight: 600; cursor: pointer; }
        .theme-opt.active { color: var(--text); background: rgba(0,255,136,0.20); box-shadow: inset 0 0 0 1px rgba(0,255,136,0.40); }
        .app.light .theme-opt.active { background: #fff; color: #00753a; }
        .profile { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 14px; background: rgba(0,255,136,0.07); border: 1px solid var(--line); }
        .avatar { width: 34px; height: 34px; flex-shrink: 0; display: grid; place-items: center; border-radius: 11px; color: #021c0d; font-weight: 700; font-size: 13px; background: linear-gradient(135deg,#00ff88,#00d4ff 62%,#ffd166); }
        .profile-name { font-size: 12px; font-weight: 600; }
        .profile-sub { color: var(--muted); font-size: 10px; margin-top: 2px; }

        /* CONTEXT MENU */
        .context-menu { position: fixed; z-index: 120; width: 214px; padding: 6px; border-radius: 14px; background: var(--menu-bg); border: 1px solid var(--panel-edge); backdrop-filter: blur(20px); box-shadow: 0 22px 60px rgba(0,0,0,0.55); animation: popIn 0.14s ease; }
        @keyframes popIn { from { opacity: 0; transform: scale(0.95) translateY(-4px); } to { opacity: 1; transform: scale(1) translateY(0); } }
        .ctx-item { position: relative; width: 100%; display: flex; align-items: center; gap: 10px; padding:6.5px 10px; border: 0; border-radius: 9px; background: transparent; color: var(--text); font-size: 12.5px; font-weight: 500; text-align: left; cursor: pointer; }
        .ctx-item:hover { background: var(--hover); }
        .ctx-item.danger { color: var(--danger); }
        .ctx-kbd { margin-left: auto; font-size: 10.5px; color: var(--muted); font-weight: 600; }
        .ctx-arrow { margin-left: auto; color: var(--muted); }
        .ctx-divider { height: 1px; background: var(--line); margin: 4px 6px; }
        .ctx-submenu-wrap { position: relative; }
        .ctx-submenu { position: absolute; left: calc(100% + 6px); top: -6px; width: 196px; padding: 6px; border-radius: 13px; background: var(--menu-bg); border: 1px solid var(--panel-edge); backdrop-filter: blur(20px); box-shadow: 0 18px 46px rgba(0,0,0,0.5); }

        /* MAIN & TOPBAR */
        .main { position: relative; z-index: 2; flex: 1; min-width: 0; height: 100%; display: flex; flex-direction: column; border-radius: 24px; background: transparent; border: 1px solid var(--panel-edge); box-shadow: inset 0 1px 0 rgba(176,255,214,0.16), 0 0 36px rgba(0,255,136,0.10); overflow: hidden; }
        .topbar { position: relative; z-index: 20; height: 60px; flex-shrink: 0; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 0 18px; border-bottom: 1px solid var(--line); background: rgba(2,18,10,0.18); backdrop-filter: blur(6px); }
        .app.light .topbar { background: rgba(255,255,255,0.40); }
        .top-left, .top-right { display: flex; align-items: center; gap: 7px; min-width: 0; }
        .top-nav-group { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }
        .top-title { display: flex; align-items: center; gap: 8px; margin-left: 6px; min-width: 0; font-family: 'Space Grotesk', sans-serif; font-size: 14.5px; font-weight: 600; }
        .top-title-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 240px; }
        .top-badge { flex-shrink: 0; font-family: 'DM Sans', sans-serif; font-size: 9.5px; font-weight: 700; padding: 2px 8px; border-radius: 99px; color: var(--gold); background: var(--gold-soft); border: 1px solid var(--gold-edge); }
        .top-proj-pill { flex-shrink: 0; display: inline-flex; align-items: center; gap: 5px; font-family: 'DM Sans', sans-serif; font-size: 10.5px; font-weight: 600; padding: 2px 9px; border-radius: 99px; color: var(--blue); background: rgba(0,212,255,0.12); border: 1px solid rgba(0,212,255,0.34); }
        .icon-button { width: 34px; height: 34px; flex-shrink: 0; display: grid; place-items: center; border: 1px solid var(--line); background: rgba(0,0,0,0.16); color: var(--muted); border-radius: 10px; cursor: pointer; }
        .app.light .icon-button { background: rgba(255,255,255,0.62); color: var(--text); }
        .icon-button:hover:not(:disabled) { background: rgba(0,212,255,0.12); border-color: var(--blue); color: var(--blue); }
        .icon-button:disabled { opacity: 0.32; cursor: not-allowed; }
        .icon-button.ghost { border-color: transparent; background: transparent; }
        .icon-button.ghost:hover:not(:disabled) { border-color: var(--line); background: var(--hover); color: var(--green); }
        .options-wrap { position: relative; }
        .options-popover { position: absolute; right: 0; top: calc(100% + 8px); width: 238px; padding: 7px; border-radius: 14px; background: var(--menu-bg); border: 1px solid var(--panel-edge); backdrop-filter: blur(20px); box-shadow: 0 20px 54px rgba(0,0,0,0.50); z-index: 60; }
        .opt-row { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8.5px 10px; border: 0; border-radius: 9px; background: transparent; color: var(--text); font-size: 12.5px; cursor: pointer; text-align: left; }
        .opt-row:hover { background: var(--hover); }
        .opt-toggle { width: 30px; height: 17px; border-radius: 99px; background: rgba(148,163,184,0.28); position: relative; flex-shrink: 0; }
        .opt-toggle.on { background: var(--green); }
        .opt-toggle::after { content: ''; position: absolute; width: 13px; height: 13px; border-radius: 50%; top: 2px; left: 2px; background: #fff; transition: transform 0.2s ease; }
        .opt-toggle.on::after { transform: translateX(13px); background: #021c0d; }
        .status-pill { display: flex; align-items: center; gap: 7px; padding: 6px 12px; border-radius: 99px; border: 1px solid rgba(0,255,136,0.36); background: rgba(0,255,136,0.10); font-size: 11px; font-weight: 600; flex-shrink: 0; }
        .status-dot { width: 7px; height: 7px; border-radius: 50%; background: #00ff88; box-shadow: 0 0 12px #00ff88; animation: statusPulse 2s ease-in-out infinite; }
        @keyframes statusPulse { 0%,100% { opacity: 1; } 50% { opacity: 0.45; } }

        /* CONTENT */
        .content { flex: 1; min-height: 0; display: flex; flex-direction: column; width: 100%; padding: 0 26px 14px; overflow: hidden; }
        .scroll-stage { flex: 1 1 0%; min-height: 0; overflow-y: auto; overflow-x: hidden; display: flex; flex-direction: column; scrollbar-width: thin; scrollbar-color: rgba(0,255,136,0.35) transparent; padding: 14px 4px 12px; }
        .scroll-stage::-webkit-scrollbar { width: 6px; }
        .scroll-stage::-webkit-scrollbar-button { display: none; height: 0; }
        .scroll-stage::-webkit-scrollbar-thumb { background: rgba(0,255,136,0.32); border-radius: 99px; }

        /* HERO */
        .welcome { width: 100%; max-width: 820px; margin: auto; flex-shrink: 0; text-align: center; padding: 4px 0 12px; }
        .orb-stage { position: relative; width: 88px; height: 88px; margin: 0 auto 14px; display: grid; place-items: center; }
        .orb-halo { position: absolute; inset: -10px; border-radius: 50%; background: radial-gradient(circle at 38% 36%,rgba(0,255,136,0.44),transparent 62%), radial-gradient(circle at 66% 64%,rgba(0,212,255,0.26),transparent 62%); filter: blur(16px); animation: orbBreath 3.5s ease-in-out infinite; }
        .orb-orbit { position: absolute; inset: 0; border-radius: 26px; padding: 2px; background: conic-gradient(from 0deg,transparent 0%,#00ff88 30%,#00d4ff 56%,#ffd166 76%,transparent 92%); -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; animation: orbitSpin 5.5s linear infinite; }
        .orb-core { position: relative; width: 64px; height: 64px; border-radius: 20px; display: grid; place-items: center; color: #ecfff5; background: radial-gradient(circle at 28% 22%,#a8ffd2 0%,#00c969 44%,#024524 100%); box-shadow: 0 0 42px rgba(0,255,136,0.44); }
        @keyframes orbitSpin { to { transform: rotate(360deg); } }
        @keyframes orbBreath { 0%,100% { transform: scale(0.92); opacity: 0.72; } 50% { transform: scale(1.18); opacity: 1; } }
        .hero-pill { display: inline-flex; align-items: center; gap: 7px; padding: 5px 14px; border-radius: 99px; font-size: 10px; font-weight: 700; letter-spacing: 1.5px; color: var(--green); background: rgba(0,255,136,0.10); border: 1px solid var(--gold-edge); margin-bottom: 12px; }
        .hero-pill svg { color: var(--gold); }
        .app.light .hero-pill { color: #006b35; background: rgba(255,255,255,0.74); }
        .welcome h1 { font-family: 'Space Grotesk', sans-serif; font-size: clamp(34px,4.4vw,52px); font-weight: 700; letter-spacing: -2.2px; line-height: 1.09; margin: 0; color: #edfff5 !important; text-shadow: 0 2px 18px rgba(0,0,0,0.72); }
        .app.light .welcome h1 { color: #052b17 !important; text-shadow: none; }
        .gradient-text { display: inline-block; background: linear-gradient(100deg,#8cffc6 0%,#00ff88 28%,#00d4ff 58%,#ffd166 82%,#8cffc6 100%); background-size: 220% auto; -webkit-background-clip: text; background-clip: text; color: transparent !important; text-shadow: none !important; animation: textShimmer 5.2s linear infinite; }
        .app.light .gradient-text { background: linear-gradient(100deg,#00572b 0%,#00a050 32%,#0077cc 64%,#c47d00 86%,#00572b 100%); background-size: 220% auto; -webkit-background-clip: text; background-clip: text; }
        @keyframes textShimmer { to { background-position: 220% center; } }
        .welcome-description { margin: 14px auto 0; max-width: 520px; color: var(--muted); font-size: 14.5px; line-height: 1.7; text-shadow: 0 2px 18px rgba(0,0,0,0.72); }
        .welcome-description strong { color: var(--green); }
        .app.light .welcome-description { color: #133f29 !important; font-weight: 500; text-shadow: none; }
        .suggestions { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 11px; margin: 16px auto 0; max-width: 760px; }
        .suggestion { display: flex; flex-direction: column; align-items: flex-start; gap: 9px; padding: 14px 16px; text-align: left; color: var(--text); border: 1px solid var(--panel-edge); border-radius: 18px; background: var(--card); backdrop-filter: blur(8px); cursor: pointer; }
        .suggestion:hover { transform: translateY(-4px); background: var(--card-hover); border-color: var(--blue); }
        .suggestion-top { width: 100%; display: flex; align-items: center; justify-content: space-between; }
        .suggestion-icon { width: 40px; height: 40px; display: grid; place-items: center; border-radius: 13px; color: var(--green); background: rgba(0,255,136,0.14); border: 1px solid rgba(0,255,136,0.30); }
        .suggestion-right { display: flex; align-items: center; gap: 7px; }
        .suggestion-tag { font-size: 9px; font-weight: 700; padding: 3px 8px; border-radius: 99px; color: var(--gold); background: var(--gold-soft); border: 1px solid var(--gold-edge); }
        .suggestion-body strong { display: block; font-family: 'Space Grotesk', sans-serif; font-size: 14.5px; margin-bottom: 4px; }
        .suggestion-body span { display: block; color: var(--muted); font-size: 12px; line-height: 1.5; }

        /* CONVERSATION */
        .conversation { width: 100%; max-width: 860px; margin: 0 auto; padding: 6px 4px 12px; text-align: left; }
        .conversation.compact .message-row { margin: 11px 0; }
        .conversation.compact .message-bubble { padding: 9px 13px; font-size: 13.5px; line-height: 1.6; }
        .message-row { display: flex; gap: 13px; align-items: flex-start; margin: 22px 0; }
        .message-avatar { width: 34px; height: 34px; flex-shrink: 0; display: grid; place-items: center; border-radius: 12px; color: #021c0d; background: linear-gradient(135deg,#8effc4,#00e87a 56%,#00d4ff); }
        .message-avatar.loading-ring { animation: avatarPulse 1.6s ease-in-out infinite; }
        @keyframes avatarPulse { 0%,100% { box-shadow: 0 0 16px rgba(0,255,136,0.38),0 0 0 0 rgba(0,255,136,0.42); } 50% { box-shadow: 0 0 24px rgba(0,212,255,0.48),0 0 0 7px rgba(0,212,255,0); } }
        .app.light .message-avatar { color: #fff; background: linear-gradient(135deg,#00d96b,#009c4e 60%,#0082e6); }
        .message-content { flex: 1; min-width: 0; text-align: left; }
        .message-meta { display: flex; align-items: center; gap: 8px; margin: 1px 0 6px; }
        .message-name { font-size: 12px; font-weight: 700; color: var(--green); }
        .message-time { font-size: 10px; color: var(--muted); }
        .message-bubble { display: inline-block; max-width: 100%; padding: 13px 16px; border-radius: 6px 18px 18px 18px; border: 1px solid rgba(0,255,136,0.26); background: rgba(2,22,12,0.36); backdrop-filter: blur(8px); color: var(--text); font-size: 14px; line-height: 1.72; text-align: left; white-space: pre-wrap; overflow-wrap: anywhere; }
        .msg-strong { font-weight: 700; }
        .msg-em { font-style: italic; opacity: 0.92; }
        .msg-del { opacity: 0.6; text-decoration: line-through; }
        .msg-code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; padding: 1px 6px; border-radius: 6px; background: rgba(0,255,136,0.12); border: 1px solid rgba(0,255,136,0.22); }
        .app.light .msg-code { background: rgba(0,150,76,0.09); border-color: rgba(0,150,76,0.22); }
        .msg-md { white-space: normal; display: flex; flex-direction: column; gap: 8px; }
        .msg-h { font-size: 14.5px; font-weight: 800; color: var(--green); letter-spacing: -0.01em; margin-top: 2px; }
        .msg-p { margin: 0; line-height: 1.6; }
        .msg-ul, .msg-ol { margin: 0; padding-left: 19px; display: flex; flex-direction: column; gap: 4px; line-height: 1.55; }
        .msg-ul li::marker { color: var(--green); }
        .msg-table-wrap { overflow-x: auto; border-radius: 10px; border: 1px solid var(--line); }
        .msg-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
        .msg-table th { text-align: left; padding: 6px 10px; background: rgba(0,255,136,0.10); border-bottom: 1px solid var(--line); font-weight: 700; }
        .msg-table td { padding: 5px 10px; border-bottom: 1px solid rgba(255,255,255,0.06); }
        .app.light .msg-table td { border-bottom-color: rgba(0,0,0,0.06); }
        .msg-table tr:last-child td { border-bottom: none; }
        .app.light .message-bubble:not(.error) { background: rgba(255,255,255,0.80); border-color: var(--panel-edge); }
        .message-bubble.error { display: inline-flex; align-items: flex-start; gap: 9px; border-color: rgba(248,113,113,0.45); background: rgba(239,68,68,0.14); color: #fecaca; }
        .app.light .message-bubble.error { color: #991b1b; background: rgba(254,226,226,0.88); }
        .msg-actions { display: flex; align-items: center; gap: 6px; margin-top: 6px; }
        .copy-btn { display: inline-flex; align-items: center; gap: 5px; padding: 4px 9px; border: 1px solid var(--line); border-radius: 8px; background: rgba(0,0,0,0.20); color: var(--muted); font-size: 10.5px; font-weight: 600; cursor: pointer; }
        .app.light .copy-btn { background: rgba(255,255,255,0.74); }
        .copy-btn:hover { color: var(--gold); border-color: var(--gold-edge); background: var(--gold-soft); }
        .copy-btn.speaking { color: var(--blue); border-color: rgba(0,212,255,0.48); background: rgba(0,212,255,0.14); }
        .message-row.you { flex-direction: row-reverse; }
        .message-row.you .message-avatar { background: var(--gold-soft); color: var(--gold); border: 1px solid var(--gold-edge); font-size: 12px; font-weight: 700; }
        .message-row.you .message-meta { justify-content: flex-end; }
        .message-row.you .message-name { color: var(--blue); }
        .message-row.you .message-content { text-align: right; }
        .message-row.you .message-bubble { text-align: left; max-width: 82%; border-radius: 18px 6px 18px 18px; color: #eefef4; border-color: rgba(0,212,255,0.44); background: linear-gradient(135deg,rgba(0,152,82,0.56),rgba(0,122,172,0.54)); }
        .app.light .message-row.you .message-bubble { color: #fff; background: linear-gradient(135deg,#00a854,#0077cc); }

        /* LOADER */
        .grovia-loader-pill { position: relative; overflow: hidden; display: inline-flex; align-items: center; gap: 9px; max-width: 100%; padding: 8px 13px 10px 9px; border-radius: 6px 16px 16px 16px; border: 1px solid rgba(0,255,136,0.34); background: rgba(2,24,13,0.52); backdrop-filter: blur(10px); }
        .app.light .grovia-loader-pill { background: rgba(255,255,255,0.86); }
        .loader-basket-mini { width: 26px; height: 26px; flex-shrink: 0; border-radius: 9px; display: grid; place-items: center; color: var(--green); background: rgba(0,255,136,0.14); border: 1px solid rgba(0,255,136,0.32); animation: basketWiggle 1.4s ease-in-out infinite; }
        @keyframes basketWiggle { 0%,100% { transform: rotate(-6deg); } 50% { transform: rotate(6deg) translateY(-2px); } }
        .loader-funny-text { font-size: 13px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .loader-dots { display: inline-flex; gap: 3.5px; flex-shrink: 0; }
        .loader-dots i { display: block; width: 5px; height: 5px; border-radius: 50%; background: var(--green); animation: miniBounce 0.95s ease-in-out infinite; }
        .loader-dots i:nth-child(2) { background: var(--blue); animation-delay: 0.16s; }
        .loader-dots i:nth-child(3) { background: var(--gold); animation-delay: 0.32s; }
        @keyframes miniBounce { 0%,100% { opacity: 0.25; transform: translateY(0); } 50% { opacity: 1; transform: translateY(-3px); } }
        .loader-time-mini { font-family: 'Space Grotesk', sans-serif; font-size: 10.5px; font-weight: 600; color: var(--muted); padding-left: 6px; border-left: 1px solid var(--line); }
        .loader-hairline { position: absolute; left: 0; right: 0; bottom: 0; height: 2px; background: linear-gradient(90deg,transparent,var(--green),var(--blue),var(--gold),transparent); background-size: 200% 100%; animation: hairlineSlide 1.8s linear infinite; }
        @keyframes hairlineSlide { from { background-position: 200% 0; } to { background-position: -200% 0; } }
        .send-spinner { width: 17px; height: 17px; border-radius: 50%; border: 2.2px solid rgba(1,28,13,0.25); border-top-color: #011c0d; animation: orbitSpin 0.75s linear infinite; }

        /* COMPOSER */
        .composer-area { position: relative; z-index: 5; flex-shrink: 0; width: 100%; max-width: 860px; margin: 0 auto; padding-top: 6px; }
        .locked-banner { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 10px; padding: 9px 14px; border-radius: 14px; border: 1px solid var(--gold-edge); background: var(--gold-soft); color: var(--gold); font-size: 12.5px; font-weight: 600; }
        .locked-banner span { display: inline-flex; align-items: center; gap: 8px; }
        .locked-banner button { padding: 4px 11px; border-radius: 9px; border: 1px solid var(--gold-edge); background: transparent; color: var(--gold); font-size: 11.5px; font-weight: 700; cursor: pointer; }
        .quick-chips { display: flex; flex-wrap: wrap; justify-content: center; gap: 7px; margin-bottom: 10px; }
        .chip { display: inline-flex; align-items: center; gap: 5px; padding: 6px 12px; border-radius: 99px; border: 1px solid var(--line); background: rgba(0,255,136,0.07); backdrop-filter: blur(6px); color: var(--muted); font-size: 11px; font-weight: 500; cursor: pointer; }
        .chip svg { color: var(--gold); }
        .app.light .chip { background: rgba(255,255,255,0.66); color: var(--text); font-weight: 600; }
        .chip:hover { color: var(--blue); border-color: var(--blue); }

        .composer-top-pills { position: absolute; top: 11px; right: 13px; display: flex; align-items: center; gap: 6px; z-index: 30; }
        .pill-wrap { position: relative; }
        .mode-button { display: inline-flex; align-items: center; gap: 5px; min-height: 28px; padding: 4px 10px; border: 1px solid var(--line); border-radius: 999px; background: rgba(255,255,255,0.07); color: var(--text); font-size: 11px; cursor: pointer; white-space: nowrap; }
        .app.light .mode-button { background: rgba(255,255,255,0.72); }
        .mode-button.lang svg:first-child { color: var(--green); }
        .mode-chevron { transition: transform 0.18s ease; }
        .mode-chevron.is-open { transform: rotate(180deg); }
        .mode-dropdown { position: absolute; right: 0; bottom: calc(100% + 7px); width: 168px; max-height: 260px; overflow-y: auto; padding: 5px; border: 1px solid var(--line); border-radius: 12px; background: var(--menu-bg); backdrop-filter: blur(18px); box-shadow: 0 12px 30px rgba(0,0,0,0.36); z-index: 50; }
        .mode-dropdown.wide { width: 224px; }
        .mode-option { display: flex; width: 100%; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 9px; border: 0; border-radius: 7px; background: transparent; color: var(--text); font-size: 11.5px; text-align: left; cursor: pointer; }
        .mode-option:hover, .mode-option.active { background: rgba(0,255,136,0.10); }
        .mode-option.active svg { color: var(--green); flex-shrink: 0; }

        .composer { position: relative; padding: 12px 14px 11px; border: 1px solid rgba(0,255,136,0.44); border-radius: 22px; background: rgba(2,20,11,0.30); backdrop-filter: blur(8px); box-shadow: 0 12px 42px rgba(0,0,0,0.30), 0 0 28px rgba(0,255,136,0.12); }
        .composer.listening { border-color: var(--danger); box-shadow: 0 0 0 3px rgba(248,113,113,0.22), 0 0 34px rgba(248,113,113,0.22); }
        .app.light .composer { background: rgba(255,255,255,0.68); border-color: var(--panel-edge); }
        .composer textarea { display: block; width: 100%; min-height: 26px; max-height: 140px; resize: none; border: 0; outline: none; background: transparent; color: var(--text); font-size: 14px; line-height: 1.55; padding: 38px 6px 8px; text-align: left; }
        .composer textarea::placeholder { color: var(--muted); }
        .composer-bottom { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 0 2px; }
        .composer-hints { display: flex; align-items: center; gap: 12px; color: var(--muted); font-size: 10.5px; min-width: 0; }
        .composer-note { display: flex; align-items: center; gap: 6px; white-space: nowrap; }
        .composer-note svg { color: var(--gold); }
        .listening-pill { display: inline-flex; align-items: center; gap: 7px; color: var(--danger); font-weight: 700; font-size: 11.5px; }
        .listening-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--danger); animation: micPulse 1s ease-in-out infinite; }
        @keyframes micPulse { 0%,100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.45); opacity: 0.45; } }
        .kbd-hint { padding: 2px 7px; border-radius: 6px; border: 1px solid var(--line); font-size: 10px; }

        .composer-actions { display: flex; align-items: center; gap: 7px; flex-shrink: 0; }
        .mic-button, .live-voice-btn {
          width: 38px; height: 38px; display: grid; place-items: center;
          border: 1px solid var(--line); border-radius: 13px;
          background: rgba(0,255,136,0.10); color: var(--green); cursor: pointer; transition: all 0.2s ease;
        }
        .live-voice-btn { background: rgba(0,212,255,0.12); color: var(--blue); border-color: rgba(0,212,255,0.34); }
        .live-voice-btn:hover { background: rgba(0,212,255,0.22); transform: scale(1.05); }
        .app.light .mic-button { background: rgba(0,180,90,0.12); color: #007d40; }
        .mic-button.active { border-color: var(--danger); background: rgba(248,113,113,0.20); color: var(--danger); animation: micGlow 1.1s ease-in-out infinite; }
        @keyframes micGlow { 0%,100% { box-shadow: 0 0 0 0 rgba(248,113,113,0.45); } 50% { box-shadow: 0 0 0 7px rgba(248,113,113,0); } }
        .send-button { width: 38px; height: 38px; display: grid; place-items: center; border: 0; border-radius: 13px; color: #011c0d; background: linear-gradient(135deg,#00ff88,#00d4ff); cursor: pointer; }
        .app.light .send-button { color: #fff; background: linear-gradient(135deg,#00c462,#0082e6); }
        .send-button:disabled { opacity: 0.36; cursor: not-allowed; }
        .footer-note { text-align: center; color: var(--muted); font-size: 10px; margin: 9px 0 0; }

        /* ============================================
           FULL HANDS-FREE LIVE VOICE MODE OVERLAY
           ============================================ */

        .voice-overlay {
          position: fixed; inset: 0; z-index: 300;
          display: flex; flex-direction: column; align-items: center; justify-content: space-between;
          padding: 28px 24px 38px;
          background: radial-gradient(circle at 50% 42%, rgba(0, 62, 34, 0.72), rgba(1, 10, 6, 0.92) 68%);
          backdrop-filter: blur(22px);
          -webkit-backdrop-filter: blur(22px);
          animation: popIn 0.2s ease;
        }
        .app.light .voice-overlay {
          background: radial-gradient(circle at 50% 42%, rgba(210, 255, 232, 0.88), rgba(235, 252, 244, 0.95) 68%);
        }

        .voice-top { width: 100%; max-width: 720px; display: flex; align-items: center; justify-content: space-between; }
        .voice-brand { display: flex; align-items: center; gap: 10px; font-family: 'Space Grotesk', sans-serif; font-size: 15px; font-weight: 700; color: var(--text); }
        .voice-lang-select {
          display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px;
          border-radius: 99px; border: 1px solid var(--panel-edge); background: rgba(0,255,136,0.10);
          color: var(--text); font-size: 12px; font-weight: 600; cursor: pointer;
        }
        .voice-lang-select select { background: transparent; border: 0; outline: none; color: var(--text); font-weight: 600; cursor: pointer; }
        .voice-lang-select option { background: #081811; color: #edfff5; }
        .app.light .voice-lang-select option { background: #fff; color: #052b17; }

        .voice-center { display: flex; flex-direction: column; align-items: center; gap: 26px; text-align: center; max-width: 620px; }

        .voice-orb-btn {
          position: relative; width: 204px; height: 204px; border-radius: 50%; border: 0;
          background: transparent; display: grid; place-items: center; cursor: pointer;
        }
        .voice-ring {
          position: absolute; inset: 0; border-radius: 50%;
          border: 2px solid rgba(0,255,136,0.38);
          animation: ringPulse 2.4s ease-out infinite;
        }
        .voice-ring.r2 { animation-delay: 0.8s; }
        .voice-orb-btn.thinking .voice-ring { border-color: rgba(0,212,255,0.48); animation-duration: 1.4s; }
        .voice-orb-btn.speaking .voice-ring { border-color: rgba(255,209,102,0.52); animation-duration: 1.1s; }
        .voice-orb-btn.idle .voice-ring { animation: none; opacity: 0.25; }
        @keyframes ringPulse { 0% { transform: scale(0.76); opacity: 0.9; } 100% { transform: scale(1.26); opacity: 0; } }

        .voice-orb-core {
          position: relative; width: 146px; height: 146px; border-radius: 50%;
          display: grid; place-items: center; color: #011f10;
          background: radial-gradient(circle at 30% 25%, #b8ffd9 0%, #00f080 42%, #00a2d6 88%);
          box-shadow: 0 0 65px rgba(0,255,136,0.48), 0 0 35px rgba(0,212,255,0.28);
          transition: transform 0.2s ease, background 0.3s ease;
        }
        .voice-orb-btn.thinking .voice-orb-core {
          background: radial-gradient(circle at 30% 25%, #c8f4ff 0%, #00d4ff 48%, #0082e6 90%);
          box-shadow: 0 0 65px rgba(0,212,255,0.55);
          animation: orbSpinSoft 2s linear infinite;
        }
        .voice-orb-btn.speaking .voice-orb-core {
          background: radial-gradient(circle at 30% 25%, #fff0c2 0%, #ffd166 42%, #00e87a 92%);
          box-shadow: 0 0 70px rgba(255,209,102,0.48), 0 0 40px rgba(0,255,136,0.34);
          animation: orbSpeak 0.7s ease-in-out infinite alternate;
        }
        .voice-orb-btn.idle .voice-orb-core { opacity: 0.78; }
        @keyframes orbSpinSoft { to { transform: rotate(360deg); } }
        @keyframes orbSpeak { from { transform: scale(0.96); } to { transform: scale(1.06); } }

        .eq-bars { display: flex; align-items: center; gap: 6px; height: 48px; }
        .eq-bars i { display: block; width: 7px; height: 18px; border-radius: 99px; background: #011f10; animation: eqBounce 0.65s ease-in-out infinite alternate; }
        .eq-bars i:nth-child(2) { animation-delay: 0.12s; height: 34px; }
        .eq-bars i:nth-child(3) { animation-delay: 0.24s; height: 44px; }
        .eq-bars i:nth-child(4) { animation-delay: 0.36s; height: 28px; }
        .eq-bars i:nth-child(5) { animation-delay: 0.48s; height: 20px; }
        @keyframes eqBounce { from { transform: scaleY(0.35); } to { transform: scaleY(1.1); } }

        .voice-status { font-family: 'Space Grotesk', sans-serif; font-size: 20px; font-weight: 700; color: var(--text); }
        .voice-sub { font-size: 14px; line-height: 1.65; color: var(--muted); min-height: 46px; max-height: 150px; overflow-y: auto; padding: 0 12px; }

        .voice-controls { display: flex; align-items: center; gap: 14px; }
        .voice-ctrl-btn {
          height: 50px; padding: 0 22px; border-radius: 99px; border: 1px solid var(--panel-edge);
          background: rgba(255,255,255,0.08); color: var(--text); font-weight: 600; font-size: 13px;
          display: inline-flex; align-items: center; gap: 8px; cursor: pointer;
        }
        .voice-ctrl-btn.end { border-color: rgba(248,113,113,0.5); background: rgba(248,113,113,0.18); color: var(--danger); }

        /* MODALS & TOAST */
        .modal-backdrop { position: fixed; inset: 0; z-index: 200; display: grid; place-items: center; padding: 12px; overflow-y: auto; overscroll-behavior: contain; background: rgba(1,8,5,0.66); backdrop-filter: blur(8px); }
        .modal-card { width: min(480px, calc(100vw - 24px)); max-height: calc(100dvh - 24px); overflow-y: auto; border-radius: 20px; padding: 18px; background: var(--menu-bg); border: 1px solid var(--panel-edge); box-shadow: 0 28px 80px rgba(0,0,0,0.60); }
        .modal-card.search-card { width: min(560px, calc(100vw - 24px)); padding: 12px; }
        .modal-title { font-family: 'Space Grotesk', sans-serif; font-size: 16px; font-weight: 700; margin: 0 0 12px; display: flex; align-items: center; justify-content: space-between; }
        .modal-input { width: 100%; padding: 11px 13px; border-radius: 12px; border: 1px solid var(--panel-edge); background: rgba(255,255,255,0.05); color: var(--text); font-size: 13.5px; outline: none; }
        .modal-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 14px; }
        .btn-ghost { padding: 8px 14px; border-radius: 10px; border: 1px solid var(--line); background: transparent; color: var(--muted); font-size: 12.5px; font-weight: 600; cursor: pointer; }
        .btn-primary { padding: 8px 16px; border-radius: 10px; border: 0; background: linear-gradient(125deg,#00f080,#00c4ff); color: #011f10; font-size: 12.5px; font-weight: 700; cursor: pointer; }
        .search-bar { display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-bottom: 1px solid var(--line); margin-bottom: 8px; }
        .search-bar svg { color: var(--green); flex-shrink: 0; }
        .search-bar input { flex: 1; border: 0; outline: none; background: transparent; color: var(--text); font-size: 14px; }
        .search-results { max-height: 320px; overflow-y: auto; display: flex; flex-direction: column; gap: 3px; }
        .search-item { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 12px; border: 0; border-radius: 11px; background: transparent; color: var(--text); text-align: left; cursor: pointer; }
        .search-item:hover { background: var(--hover); }
        .search-item-main { min-width: 0; flex: 1; }
        .search-item-title { font-size: 13px; font-weight: 600; display: flex; align-items: center; gap: 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .search-item-sub { font-size: 11.5px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-top: 2px; }
        .search-empty { padding: 26px 12px; text-align: center; color: var(--muted); font-size: 12.5px; }
        .toast-pill { position: fixed; bottom: 26px; left: 50%; transform: translateX(-50%); z-index: 350; padding: 9px 18px; border-radius: 99px; background: var(--menu-bg); border: 1px solid var(--panel-edge); color: var(--text); font-size: 12.5px; font-weight: 600; box-shadow: 0 14px 40px rgba(0,0,0,0.48); pointer-events: none; }

        /* FEATURE PAGES */
        .feature-page { width: 100%; max-width: 820px; margin: auto; text-align: center; padding: 12px 0; }
        .feature-page h1 { font-family: 'Space Grotesk', sans-serif; font-size: clamp(28px,3.6vw,40px); margin: 0 0 10px; }
        .feature-page .feature-sub { color: var(--muted) !important; font-size: 14px; line-height: 1.7; margin: 0 auto 28px; max-width: 480px; }
        .feature-grid { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 12px; margin-bottom: 24px; text-align: left; }
        .feature-card { display: flex; flex-direction: column; justify-content: space-between; gap: 14px; padding: 18px; border-radius: 18px; border: 1px solid var(--panel-edge); background: var(--card); color: var(--text); cursor: pointer; text-align: left; }
        .feature-card strong { display: block; font-size: 14px; margin-bottom: 6px; }
        .feature-card span { display: block; color: var(--muted); font-size: 12px; line-height: 1.5; }
        .feature-card-cta { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; font-weight: 700; color: var(--gold); }
        .settings-card { max-width: 520px; margin: 0 auto 22px; padding: 20px; border-radius: 20px; border: 1px solid var(--panel-edge); background: var(--card); text-align: left; display: flex; flex-direction: column; gap: 14px; }
        .setting-row { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding-bottom: 14px; border-bottom: 1px solid var(--line); }
        .setting-row:last-child { padding-bottom: 0; border-bottom: 0; }
        .setting-row strong { display: block; font-size: 13px; margin-bottom: 3px; }
        .setting-row span { display: block; font-size: 11.5px; color: var(--muted); }
        .setting-badge { display: inline-flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 600; padding: 5px 10px; border-radius: 99px; color: var(--gold); background: var(--gold-soft); border: 1px solid var(--gold-edge); }
        .feature-action { display: inline-flex; align-items: center; gap: 8px; padding: 11px 20px; border: 1px solid var(--panel-edge); background: rgba(0,255,136,0.12); color: var(--green); font-weight: 600; font-size: 13px; border-radius: 13px; cursor: pointer; }
                .tool-badges {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-bottom: 6px;
        }
        .tool-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 10.5px;
          font-weight: 700;
          padding: 3px 9px;
          border-radius: 99px;
          border: 1px solid var(--panel-edge);
          background: rgba(0, 255, 136, 0.11);
          color: var(--green);
        }
        .tool-badge.blue {
          background: rgba(0, 212, 255, 0.11);
          border-color: rgba(0, 212, 255, 0.34);
          color: var(--blue);
        }
        .tool-badge.gold {
          background: var(--gold-soft);
          border-color: var(--gold-edge);
          color: var(--gold);
        }
        .react-bar {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          margin-left: 4px;
          padding-left: 8px;
          border-left: 1px solid var(--line);
        }
        .react-btn {
          border: 1px solid transparent;
          background: transparent;
          border-radius: 99px;
          padding: 2px 6px;
          font-size: 12.5px;
          line-height: 1.25;
          cursor: pointer;
          opacity: 0.62;
          transition: transform 0.16s ease, opacity 0.14s ease,
            background 0.14s ease, border-color 0.14s ease;
        }
        .react-btn:hover {
          opacity: 1;
          transform: scale(1.18);
          background: var(--hover);
        }
        .react-btn.active {
          opacity: 1;
          background: rgba(0, 255, 136, 0.14);
          border-color: rgba(0, 255, 136, 0.38);
          animation: reactPop 0.28s cubic-bezier(0.22, 1.4, 0.36, 1);
        }
        @keyframes reactPop {
          0% { transform: scale(0.8); }
          55% { transform: scale(1.28); }
          100% { transform: scale(1); }
        }
        .reply-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
          margin-top: 9px;
        }
        .reply-chip {
          border: 1px solid var(--panel-edge);
          background: var(--card);
          color: var(--text);
          border-radius: 99px;
          padding: 6px 12px;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          transition: transform 0.15s ease,
            border-color 0.15s ease, background 0.15s ease;
        }
        .reply-chip:hover {
          transform: translateY(-1px);
          border-color: var(--green);
          background: rgba(0, 255, 136, 0.12);
          color: var(--green);
        }
        .composer textarea { width: 100%; padding-right: 176px; }
        .export-wrap { position: relative; display: inline-flex; }
        .export-menu {
          position: absolute;
          left: 0;
          top: calc(100% + 6px);
          z-index: 60;
          min-width: 176px;
          padding: 5px;
          border-radius: 12px;
          border: 1px solid var(--panel-edge);
          background: var(--menu-bg);
          backdrop-filter: blur(18px);
          box-shadow: 0 14px 36px rgba(0, 0, 0, 0.42);
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .export-item {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 10px;
          border: 0;
          border-radius: 8px;
          background: transparent;
          color: var(--text);
          font-size: 12px;
          font-weight: 600;
          text-align: left;
          cursor: pointer;
          white-space: nowrap;
        }
        .export-item:hover { background: var(--hover); color: var(--green); }
        @media (max-width: 960px) { .feature-grid { grid-template-columns: 1fr; } .sidebar { width: 246px; min-width: 246px; } }
        @media (max-width: 820px) {
          .app { padding: 0; gap: 0; } .main { border-radius: 0; border: 0; }
          .sidebar-backdrop { display: block; position: fixed; inset: 0; z-index: 45; background: rgba(1,10,6,0.62); opacity: 0; pointer-events: none; transition: opacity 0.2s ease; }
          .sidebar-backdrop.show { opacity: 1; pointer-events: auto; }
          .sidebar { position: fixed; z-index: 50; left: 10px; top: 10px; bottom: 10px; height: auto; width: min(280px, calc(100vw - 20px)); min-width: 0; }
          .sidebar.closed { width: min(280px, calc(100vw - 20px)); min-width: 0; padding: 16px 12px 12px; opacity: 0; transform: translateX(-115%); pointer-events: none; margin-right: 0; }
          .icon-button.mobile-close { display: grid; }
          .topbar { padding: 0 10px; height: 56px; gap: 6px; } .top-title-text { max-width: 105px; }
          .content { padding: 0 12px 12px; } .kbd-hint, .status-text, .top-proj-pill { display: none; }
          .status-pill { padding: 7px; } .history-actions { opacity: 1; } .ctx-submenu { left: 12px; top: 100%; }
          .composer textarea { padding-right: 128px; }
        }
        @media (max-width: 640px) {
          .top-nav-group { display: none; }
          .topbar-auth-label { display: none; }
          .topbar-cart-btn { padding: 0 9px; font-size: 11.5px; }
          .top-title-text { max-width: 84px; }
          .composer-top-pills { position: static; justify-content: flex-end; margin-bottom: 6px; }
          .composer textarea { padding-right: 4px; }
        }
        @media (max-width: 560px) {
          .suggestions { grid-template-columns: 1fr; } .suggestion { flex-direction: row; align-items: center; }
          .suggestion-top { width: auto; } .suggestion-right { display: none; }
          .welcome h1 { font-size: 31px; } .loader-funny-text { white-space: normal; font-size: 12px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .fresh-mist, .orb-orbit, .orb-halo, .gradient-text, .status-dot,
          .loader-basket-mini, .loader-dots i, .loader-hairline, .send-spinner,
          .message-avatar.loading-ring, .mic-button.active, .listening-dot,
          .voice-ring, .voice-orb-core, .eq-bars i { animation: none !important; }
        }
      `}</style>

      {/* BACKGROUND */}
      <div className="scene-bg" aria-hidden="true">
        <div className="fresh-mist m1" /><div className="fresh-mist m2" /><div className="fresh-mist m3" />
        <div className="market-weave" />
        <GroceryMarketBackground dark={dark} />
      </div>

      {activeView !== 'Admin' && activeView !== 'Pay' && (
        <div className={`sidebar-backdrop ${sidebarOpen ? 'show' : ''}`} onClick={() => setSidebarOpen(false)} />
      )}

      {/* SIDEBAR (Public customer app only — hidden on private /admin Owner Portal & /pay mobile checkout) */}
      {activeView !== 'Admin' && activeView !== 'Pay' && (
      <aside className={`sidebar ${sidebarOpen ? '' : 'closed'}`}>
        <div className="brand-row">
          <div className="brand">
            <div className="brand-icon"><ShoppingBasket size={20} /></div>
            <div>
              <div className="brand-name">Grocer<span>Mind</span><span className="brand-dot">.</span></div>
              <div className="brand-sub">SMART GROCERY OS</div>
            </div>
          </div>
          <button className="icon-button mobile-close" onClick={() => setSidebarOpen(false)}><X size={17} /></button>
        </div>

        <button className="new-chat" onClick={newChat}><Plus size={17} strokeWidth={2.5} /> New Chat</button>

        <div className="side-label">WORKSPACE</div>
        <nav className="nav">
          {menuItems.map(item => {
            const Icon = item.icon
            return (
              <button key={item.name} className={`nav-button ${activeView === item.name ? 'active' : ''}`} onClick={() => handleNavClick(item.name)}>
                <Icon size={17} />
                <span>{item.name}</span>
                {item.name === 'Order Kiosk' && cartCount > 0
                  ? <span className="nav-cart-badge">{cartCount}</span>
                  : item.tag && <span className="nav-tag">{item.tag}</span>}
              </button>
            )
          })}
        </nav>

        <div className="sidebar-scroll">
          {pinnedChats.length > 0 && (
            <div className="history-group">
              <div className="history-heading-row"><div className="history-heading">PINNED</div></div>
              {pinnedChats.map(renderChatRow)}
            </div>
          )}

          <div className="history-group">
            <div className="history-heading-row">
              <div className="history-heading">PROJECTS</div>
              <button className="mini-icon-btn" onClick={() => setProjectModal({ value: '', moveChatId: null })} title="New project"><FolderPlus size={13} /></button>
            </div>
            {projects.map(proj => {
              const projItems = chats.filter(c => !c.archived && c.projectId === proj.id)
              const open = Boolean(expandedProjects[proj.id])
              return (
                <div key={proj.id}>
                  <button className="project-row" onClick={() => setExpandedProjects(prev => ({ ...prev, [proj.id]: !prev[proj.id] }))}>
                    {open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                    <Folder size={13} className="proj-icon" />
                    <span className="project-name">{proj.name}</span>
                    {projItems.length > 0 && <span className="project-count">{projItems.length}</span>}
                  </button>
                  {open && (
                    <div className="project-children">
                      {projItems.length === 0 ? <div className="project-empty">Empty — move a chat here</div> : projItems.map(renderChatRow)}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          <div className="history-group">
            <div className="history-heading-row"><div className="history-heading">RECENTS</div></div>
            {recentChats.length === 0 ? <div className="history-empty">Your conversations will appear here.</div> : recentChats.map(renderChatRow)}
          </div>

          {archivedChats.length > 0 && (
            <div className="history-group">
              <button className="archive-toggle" onClick={() => setShowArchived(prev => !prev)}>
                {showArchived ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                ARCHIVED ({archivedChats.length})
              </button>
              {showArchived && archivedChats.map(renderChatRow)}
            </div>
          )}
        </div>

        <div className="sidebar-bottom">
          <div className="theme-switch" role="group" aria-label="Theme mode">
            <button className={`theme-opt ${dark ? 'active' : ''}`} onClick={() => setDark(true)}><Moon size={13} /> Dark</button>
            <button className={`theme-opt ${!dark ? 'active' : ''}`} onClick={() => setDark(false)}><Sun size={13} /> Light</button>
          </div>
          <button className={`nav-button ${activeView === 'Settings' ? 'active' : ''}`} onClick={() => handleNavClick('Settings')}>
            <Settings size={17} /><span>Settings</span>
          </button>
          <div
            className="profile"
            style={{ cursor: 'pointer', justifyContent: 'space-between' }}
            onClick={() => {
              if (!authUser) { setAuthModalMode('login'); setAuthModalOpen(true) }
            }}
            title={authUser ? `Signed in as @${authUser.username}` : 'Click to Register or Login'}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <div className="avatar">{authUser ? authUser.fullName.charAt(0).toUpperCase() : 'G'}</div>
              <div style={{ minWidth: 0 }}>
                <div className="profile-name" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {authUser ? authUser.fullName : 'Sign In / Register'}
                </div>
                <div className="profile-sub">
                  {authUser ? `@${authUser.username}` : 'Sign in for faster checkout'}
                </div>
              </div>
            </div>
            {authUser && (
              <button
                type="button"
                className="mini-icon-btn"
                onClick={e => { e.stopPropagation(); handleAuthLogout() }}
                title="Sign out"
              >
                <LogOut size={14} />
              </button>
            )}
          </div>
        </div>
      </aside>
      )}

      {/* MAIN */}
      <main className="main">
        <header className="topbar">
          {activeView === 'Pay' ? (
            <>
              <div className="top-left">
                <div className="brand-icon" style={{ width: 32, height: 32, borderRadius: 10 }}><ShieldCheck size={17} /></div>
                <div className="top-title">
                  <span>GrocerMind Secure Pay</span>
                  <span className="top-badge">MOBILE</span>
                </div>
              </div>
              <div className="top-right">
                <button className="icon-button" onClick={() => setDark(prev => !prev)} title="Toggle theme">{dark ? <Sun size={16} /> : <Moon size={16} />}</button>
              </div>
            </>
          ) : activeView === 'Admin' ? (
            <>
              <div className="top-left">
                <div className="brand-icon" style={{ width: 32, height: 32, borderRadius: 10 }}><ShieldCheck size={17} /></div>
                <div className="top-title">
                  <span>GrocerMind Owner Portal</span>
                  <span className="top-badge">PRIVATE</span>
                </div>
              </div>
              <div className="top-right">
                <button
                  type="button"
                  className="sf-btn-secondary"
                  style={{ height: 34 }}
                  onClick={() => openCustomerStore('Order Kiosk')}
                >
                  <ArrowLeft size={14} /> Back to Store
                </button>
                <button className="icon-button" onClick={() => setDark(prev => !prev)} title="Toggle theme">{dark ? <Sun size={16} /> : <Moon size={16} />}</button>
              </div>
            </>
          ) : (
            <>
          <div className="top-left">
            <button className="icon-button ghost" onClick={() => setSidebarOpen(prev => !prev)} title="Toggle sidebar">
              {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
            </button>
            <div className="top-nav-group">
              <button className="icon-button ghost" onClick={goBack} disabled={navIndex <= 0} title="Back"><ArrowLeft size={16} /></button>
              <button className="icon-button ghost" onClick={goForward} disabled={navIndex >= navStack.length - 1} title="Forward"><ArrowRight size={16} /></button>
              <button className="icon-button ghost" onClick={() => { setSearchQuery(''); setShowSearch(true) }} title="Search chats (Ctrl+K)"><Search size={16} /></button>
            </div>
            <div className="top-title">
              {activeView === 'Chat' ? (
                <>
                  <span className="top-title-text">{activeChat ? activeChat.title : 'Grovia'}</span>
                  {!activeChat && <span className="top-badge">AI</span>}
                  {activeProject && <span className="top-proj-pill"><Folder size={11} />{activeProject.name}</span>}
                  {isLocked && <Lock size={13} style={{ color: 'var(--gold)', flexShrink: 0 }} />}
                </>
              ) : activeView}
            </div>
          </div>

          <div className="top-right">
            {authUser ? (
              <div className="options-wrap" ref={accountMenuRef}>
                <button
                  type="button"
                  className="topbar-cart-btn"
                  onClick={() => { setShowAccountMenu(p => !p); setShowOptions(false) }}
                  title={`Account: ${authUser.fullName} (@${authUser.username})`}
                  style={{ borderColor: 'rgba(0,255,136,0.35)' }}
                >
                  <User size={13} />
                  <span className="topbar-auth-label">@{authUser.username}</span>
                  <ChevronDown size={12} style={{ opacity: 0.75 }} />
                </button>
                {showAccountMenu && (
                  <div className="options-popover account-popover">
                    <div className="account-pop-head">
                      <div className="avatar" style={{ width: 34, height: 34, fontSize: 14, flexShrink: 0 }}>
                        {authUser.fullName?.charAt(0)?.toUpperCase() || 'U'}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div className="account-pop-name">{authUser.fullName}</div>
                        <div className="account-pop-handle">@{authUser.username}</div>
                      </div>
                    </div>
                    {(authUser.email || authUser.phone) && (
                      <div className="account-pop-meta">
                        {authUser.email && <div>{authUser.email}</div>}
                        {authUser.phone && <div>{authUser.phone}</div>}
                      </div>
                    )}
                    <div className="ctx-divider" />
                    <button
                      type="button"
                      className="opt-row"
                      style={{ color: 'var(--danger)' }}
                      onClick={handleAuthLogout}
                    >
                      <span>Sign Out</span>
                      <LogOut size={14} />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                className="topbar-cart-btn"
                onClick={() => { setAuthModalMode('register'); setAuthModalOpen(true) }}
                title="Register or Login"
                style={{ borderColor: 'var(--gold-edge)', color: 'var(--gold)' }}
              >
                <LogIn size={13} />
                <span className="topbar-auth-label">Login / Register</span>
              </button>
            )}
            <button
              type="button"
              className="topbar-cart-btn"
              onClick={() => handleNavClick('Order Kiosk')}
              title="Open Order Kiosk & Bag"
            >
              <ShoppingBag size={14} />
              <span>{cartCount > 0 ? `Bag (${cartCount})` : 'Kiosk'}</span>
            </button>
            <div className="status-pill"><span className="status-dot" /><span className="status-text">Grovia Online</span></div>
            {activeChat && (
              <button className="icon-button ghost" onClick={() => shareChat(activeChat.id)} title="Share chat"><Share size={16} /></button>
            )}
            <div className="options-wrap" ref={optionsRef}>
              <button className="icon-button ghost" onClick={() => setShowOptions(prev => !prev)} title="Voice & display options"><SlidersHorizontal size={16} /></button>
              {showOptions && (
                <div className="options-popover">
                  <button className="opt-row" onClick={() => setAutoSpeak(p => !p)}>
                    <span>Always speak typed replies</span>
                    <span className={`opt-toggle ${autoSpeak ? 'on' : ''}`} />
                  </button>
                  <div className="ctx-divider" />
                  <button className="opt-row" onClick={() => setShowTimestamps(p => !p)}>
                    <span>Show timestamps</span>
                    <span className={`opt-toggle ${showTimestamps ? 'on' : ''}`} />
                  </button>
                  <button className="opt-row" onClick={() => setCompactMode(p => !p)}>
                    <span>Compact messages</span>
                    <span className={`opt-toggle ${compactMode ? 'on' : ''}`} />
                  </button>
                  <button className="opt-row" onClick={() => setTouchMode(p => !p)}>
                    <span>Touch display mode</span>
                    <span className={`opt-toggle ${touchMode ? 'on' : ''}`} />
                  </button>
                  {activeChat && (
                    <>
                      <div className="ctx-divider" />
                      <button className="opt-row" onClick={() => { copyChatLink(activeChat.id); setShowOptions(false) }}><span>Copy chat link</span><Link2 size={14} style={{ color: 'var(--muted)' }} /></button>
                      <button className="opt-row" onClick={() => { exportChat(activeChat); setShowOptions(false) }}><span>Export as .txt</span><Download size={14} style={{ color: 'var(--muted)' }} /></button>
                    </>
                  )}
                  {archivedChats.length > 0 && (
                    <>
                      <div className="ctx-divider" />
                      <button className="opt-row" style={{ color: 'var(--danger)' }} onClick={clearArchivedChats}><span>Clear archived</span><Trash2 size={14} /></button>
                    </>
                  )}
                </div>
              )}
            </div>
            <button className="icon-button" onClick={() => setDark(prev => !prev)} title="Toggle theme">{dark ? <Sun size={16} /> : <Moon size={16} />}</button>
          </div>
            </>
          )}
        </header>

        <div className="content">
          {activeView === 'Chat' ? (
            <>
              <div className="scroll-stage">
                {messages.length === 0 ? (
                  <section className="welcome">
                    <div className="orb-stage"><div className="orb-halo" /><div className="orb-orbit" /><div className="orb-core"><ShoppingBasket size={32} /></div></div>
                    <div className="hero-pill"><Sparkles size={11} /> IN-STORE TOUCH DISPLAY · CHAT · QUERY · BUY</div>
                    <div className="suggestions">
                      {suggestions.map(item => {
                        const Icon = item.icon
                        return (
                          <button key={item.title} className="suggestion" onClick={() => sendMessage(item.prompt)}>
                            <div className="suggestion-top">
                              <div className="suggestion-icon"><Icon size={19} /></div>
                              <div className="suggestion-right"><span className="suggestion-tag">{item.tag}</span><ArrowUpRight size={16} /></div>
                            </div>
                            <div className="suggestion-body"><strong>{item.title}</strong><span>{item.description}</span></div>
                          </button>
                        )
                      })}
                    </div>
                  </section>
                ) : (
                  <div className={`conversation ${compactMode ? 'compact' : ''}`}>
                                       {messages.map((item, index) => {
                      const isBot = item.sender !== 'You' && !item.isError
                      const isLast = index === messages.length - 1
                      const parsed = isBot
                        ? parseReplyAndChips(item.text)
                        : { cleanText: item.text, chips: [] }
                      const badges = Array.isArray(item.toolsUsed)
                        ? item.toolsUsed.map(t => TOOL_BADGES[t]).filter(Boolean)
                        : []
                      const chosen = Array.isArray(item.reactions) ? item.reactions : []

                      return (
                        <div key={index} className={`message-row ${item.sender === 'You' ? 'you' : ''}`}>
                          <div className="message-avatar">{item.sender === 'You' ? 'Y' : <Bot size={17} />}</div>
                          <div className="message-content">
                            <div className="message-meta">
                              <span className="message-name">{item.sender === 'You' ? 'You' : 'Grovia'}</span>
                              {showTimestamps && item.time && <span className="message-time">{item.time}</span>}
                            </div>
                            {isBot && badges.length > 0 && (
                              <div className="tool-badges">
                                {badges.map((b, bi) => (
                                  <span key={bi} className={`tool-badge ${b.tone}`}>{b.label}</span>
                                ))}
                              </div>
                            )}
                            <div className={`message-bubble ${item.isError ? 'error' : ''}`}>
                              {item.isError && <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 3 }} />}
                              <span>{item.isError ? item.text : renderFormattedText(parsed.cleanText)}</span>
                            </div>
                            {isBot && Array.isArray(item.paymentSessions) && item.paymentSessions.length > 0 && (
                              <div className="chat-order-cards">
                                {item.paymentSessions.map((ps, pi) => (
                                  <div key={pi} className="chat-order-card" style={{ borderColor: 'var(--gold-edge)', background: 'linear-gradient(125deg, rgba(255,209,102,0.14), rgba(0,255,136,0.08))' }}>
                                    <div>
                                      <div className="chat-order-title" style={{ color: 'var(--gold)' }}>
                                        💳 Payment Ready · {ps.id}
                                      </div>
                                      <div className="chat-order-sub">
                                        {(() => {
                                          const arr = ps.items || []
                                          const head = arr.slice(0, 4).map(l => `${l.qty}× ${l.name}`).join(', ')
                                          const extra = arr.length > 4 ? ` + ${arr.length - 4} more` : ''
                                          return <>{head}{extra} · <strong>₹{Number(ps.total).toFixed(2)}</strong></>
                                        })()}
                                      </div>
                                    </div>
                                    <div className="row-btn-group">
                                      <button
                                        type="button"
                                        className="sf-btn-primary"
                                        style={{ height: 32, fontSize: 11.5, padding: '0 12px' }}
                                        onClick={() => setChatPaySession(ps)}
                                      >
                                        Scan QR &amp; Pay
                                      </button>
                                      <a
                                        className="sf-btn-secondary"
                                        href={`/pay/${encodeURIComponent(ps.id)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{ height: 32, fontSize: 11.5, textDecoration: 'none' }}
                                      >
                                        Pay Page
                                      </a>
                                      <button
                                        type="button"
                                        className="sf-btn-secondary"
                                        style={{ height: 32, fontSize: 11.5 }}
                                        onClick={async () => {
                                          try {
                                            const r = await fetch(`${API_BASE}/api/payments/${encodeURIComponent(ps.id)}/confirm`, {
                                              method: 'POST',
                                              headers: { 'Content-Type': 'application/json' },
                                              body: JSON.stringify({ paymentMethod: 'Pay on Delivery' })
                                            })
                                            const d = await r.json()
                                            if (!r.ok || !d.ok) throw new Error(d.error || 'Could not confirm')
                                            updateConversation(prev => prev.map(msg => {
                                              if (!Array.isArray(msg.paymentSessions)) return msg
                                              if (!msg.paymentSessions.some(x => x.id === ps.id)) return msg
                                              return {
                                                ...msg,
                                                paymentSessions: msg.paymentSessions.filter(x => x.id !== ps.id),
                                                placedOrders: [...(msg.placedOrders || []), d.order]
                                              }
                                            }))
                                            setChatBillOrder(d.order)
                                            refreshProducts()
                                            refreshOrders()
                                            showToast(`Order confirmed (Pay on Delivery) · ${d.order.invoiceNumber}`)
                                          } catch (err) {
                                            showToast(err.message)
                                          }
                                        }}
                                      >
                                        Pay on Delivery
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                            {isBot && Array.isArray(item.placedOrders) && item.placedOrders.length > 0 && (
                              <div className="chat-order-cards">
                                {item.placedOrders.map((ord, oi) => (
                                  <div key={oi} className="chat-order-card">
                                    <div>
                                      <div className="chat-order-title">
                                        ✅ Order Placed · {ord.invoiceNumber || ord.orderCode}
                                      </div>
                                      <div className="chat-order-sub">
                                        {(() => {
                                          const arr = ord.items || []
                                          const head = arr.slice(0, 4).map(l => `${l.qty}× ${l.name}`).join(', ')
                                          const extra = arr.length > 4 ? ` + ${arr.length - 4} more` : ''
                                          return <>{head}{extra} · <strong>₹{Number(ord.total).toFixed(2)}</strong></>
                                        })()}
                                      </div>
                                    </div>
                                    <div className="row-btn-group">
                                      <button
                                        type="button"
                                        className="sf-btn-primary"
                                        style={{ height: 32, fontSize: 11.5, padding: '0 12px' }}
                                        onClick={() => setChatBillOrder(ord)}
                                      >
                                        <ReceiptText size={13} /> View / Print Bill
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                            {isBot && (
                              <>
                                <div className="msg-actions">
  <button
    className="copy-btn"
    onClick={() => handleCopy(parsed.cleanText, index)}
  >
    {copiedIndex === index
      ? <><Check size={12} /> Copied</>
      : <><Copy size={12} /> Copy</>}
  </button>

  <button
    className={`copy-btn ${speakingIndex === index ? 'speaking' : ''}`}
    onClick={() => speakText(parsed.cleanText, index)}
  >
    {speakingIndex === index
      ? <><VolumeX size={12} /> Stop</>
      : <><Volume2 size={12} /> Listen</>}
  </button>

  <div className="export-wrap">
    <button
      type="button"
      className={`copy-btn ${exportMenuIndex === index ? 'speaking' : ''}`}
      onClick={() =>
        setExportMenuIndex(prev => (prev === index ? null : index))
      }
    >
      <Download size={12} /> Download
    </button>

    {exportMenuIndex === index && (
      <div className="export-menu">
        <button
          type="button"
          className="export-item"
          onClick={() => {
            exportMessageExcel(parsed.cleanText, activeChat?.title)
            setExportMenuIndex(null)
            showToast('Downloaded Excel (.csv)')
          }}
        >
          📊 Excel (.csv)
        </button>
        <button
          type="button"
          className="export-item"
          onClick={() => {
            exportMessageWord(parsed.cleanText, activeChat?.title)
            setExportMenuIndex(null)
            showToast('Downloaded Word (.doc)')
          }}
        >
          📝 Word (.doc)
        </button>
        <button
          type="button"
          className="export-item"
          onClick={() => {
            const ok = exportMessagePdf(parsed.cleanText, activeChat?.title)
            setExportMenuIndex(null)
            showToast(
              ok
                ? 'Choose "Save as PDF" to download'
                : 'Allow pop-ups to save PDF'
            )
          }}
        >
          📄 PDF (Save / Print)
        </button>
      </div>
    )}
  </div>
</div>
                                {isLast && !loading && parsed.chips.length > 0 && (
                                  <div className="reply-chips">
                                    {parsed.chips.map((chip, ci) => (
                                      <button
                                        key={ci}
                                        type="button"
                                        className="reply-chip"
                                        onClick={() => sendMessage(chip)}
                                      >
                                        {chip}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      )
                    })}
                    {loading && (
                      <div className="message-row">
                        <div className="message-avatar loading-ring"><Bot size={17} /></div>
                        <div className="message-content"><div className="message-meta"><span className="message-name">Grovia</span></div><GroviaLoader /></div>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>
                )}
              </div>

              <div className="composer-area">
                {isLocked && (
                  <div className="locked-banner">
                    <span><Lock size={14} /> This chat is locked. Unlock it to continue chatting.</span>
                    <button onClick={() => toggleLock(activeChat.id)}>Unlock</button>
                  </div>
                )}

                {cart.length > 0 && (
                  <div className="chat-bag-tray" aria-label="Express checkout bag">
                    <div className="chat-bag-head">
                      <div className="chat-bag-title">
                        <ShoppingBag size={14} />
                        <span>Express Checkout</span>
                        <span className="chat-bag-pill">{cartCount} item{cartCount === 1 ? '' : 's'}</span>
                        <strong className="chat-bag-total">
                          {cartUnpricedCount > 0 ? (cartSubtotal > 0 ? `₹${cartSubtotal.toFixed(0)}+` : 'Price not set') : `₹${cartSubtotal.toFixed(0)}`}
                        </strong>
                        {cartMrpSavings > 0 && (
                          <span className="prod-save-pill">Save ₹{cartMrpSavings.toFixed(0)}</span>
                        )}
                        <span className="chat-bag-nogst">{cartUnpricedCount > 0 ? `${cartUnpricedCount} unpriced` : 'Zero GST'}</span>
                      </div>
                      <div className="chat-bag-head-actions">
                        <button
                          type="button"
                          className="chat-bag-link"
                          onClick={() => handleNavClick('Order Kiosk')}
                          title="Open Order Kiosk for coupons, combos & full bag"
                        >
                          <Store size={12} /> Kiosk
                        </button>
                        <button
                          type="button"
                          className="chat-bag-clear"
                          onClick={clearCart}
                          title="Clear bag"
                          disabled={Boolean(chatCheckingOut)}
                        >
                          <X size={13} />
                        </button>
                      </div>
                    </div>

                    <div className="chat-bag-chips">
                      {cart.map(({ product, qty }) => (
                        <div key={product.id} className="chat-bag-chip">
                          <ProductIcon product={product} size="xs" />
                          <span className="chat-bag-chip-name">{product.name}</span>
                          <span className="chat-bag-chip-price">
                            {product.price !== null && product.price !== undefined && Number(product.price) > 0
                              ? `₹${(Number(product.price) * qty).toFixed(0)}`
                              : '—'}
                          </span>
                          <span className="chat-bag-qty">
                            <button
                              type="button"
                              aria-label={`Decrease ${product.name}`}
                              onClick={() => updateCartQty(product.id, qty - 1)}
                              disabled={Boolean(chatCheckingOut)}
                            >
                              −
                            </button>
                            <span>{qty}</span>
                            <button
                              type="button"
                              aria-label={`Increase ${product.name}`}
                              onClick={() => updateCartQty(product.id, qty + 1)}
                              disabled={Boolean(chatCheckingOut) || qty >= (product.stock ?? 99)}
                            >
                              +
                            </button>
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="chat-bag-actions">
                      <button
                        type="button"
                        className="chat-bag-btn-qr"
                        onClick={handleChatCheckoutQr}
                        disabled={Boolean(chatCheckingOut) || cartUnpricedCount > 0}
                        title={cartUnpricedCount > 0 ? 'Set real prices in /admin before generating a bill' : undefined}
                      >
                        <QrCode size={14} />
                        {chatCheckingOut === 'qr'
                          ? 'Creating QR…'
                          : cartUnpricedCount > 0
                            ? 'Price Pending'
                            : `Pay with QR · ₹${cartSubtotal.toFixed(0)}`}
                      </button>
                      <button
                        type="button"
                        className="chat-bag-btn-cod"
                        onClick={handleChatCheckoutCod}
                        disabled={Boolean(chatCheckingOut) || cartUnpricedCount > 0}
                        title={cartUnpricedCount > 0 ? 'Set real prices in /admin before placing order' : undefined}
                      >
                        <Truck size={14} />
                        {chatCheckingOut === 'cod' ? 'Placing Order…' : 'Pay on Delivery'}
                      </button>
                    </div>
                  </div>
                )}

                {messages.length === 0 && (
                  <div className="quick-chips">
                    {quickChips.map(chip => (
                      <button key={chip} className="chip" onClick={() => sendMessage(chip)}><Leaf size={11} />{chip}</button>
                    ))}
                  </div>
                )}

                <div className={`composer ${listening && !voiceModeOpen ? 'listening' : ''}`}>
                  <div className="composer-top-pills">
                    <div className="pill-wrap" ref={langRef}>
                      <button type="button" className="mode-button lang" onClick={() => { setShowLanguages(p => !p); setShowModes(false) }}>
                        <Globe size={12} />{currentLang.short}<ChevronDown size={12} className={showLanguages ? 'mode-chevron is-open' : 'mode-chevron'} />
                      </button>
                      {showLanguages && (
                        <div className="mode-dropdown wide">
                          {LANGUAGES.map(lang => (
                            <button type="button" key={lang.id} className={`mode-option ${selectedLanguage === lang.id ? 'active' : ''}`}
                              onClick={() => { setSelectedLanguage(lang.id); setShowLanguages(false); showToast(`Language: ${lang.label}`); focusComposer() }}>
                              <span>{lang.label}</span>{selectedLanguage === lang.id && <Check size={13} />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="pill-wrap" ref={modeRef}>
                      <button type="button" className="mode-button" onClick={() => { setShowModes(p => !p); setShowLanguages(false) }}>
                        {selectedMode}<ChevronDown size={12} className={showModes ? 'mode-chevron is-open' : 'mode-chevron'} />
                      </button>
                      {showModes && (
                        <div className="mode-dropdown">
                          {['Auto', 'Shopping List', 'Smart Planner', 'Meal Planner'].map(mode => (
                            <button type="button" key={mode} className={`mode-option ${selectedMode === mode ? 'active' : ''}`}
                              onClick={() => { setSelectedMode(mode); setShowModes(false); focusComposer() }}>
                              <span>{mode}</span>{selectedMode === mode && <Check size={13} />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <textarea
                    ref={textareaRef} rows={1} value={message}
                    onChange={e => setMessage(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() } }}
                    placeholder={isLocked ? 'Unlock this chat to send messages…' : listening && !voiceModeOpen ? `Listening in ${currentLang.label}…` : 'Ask or speak…'}
                    readOnly={isLocked}
                  />

                  <div className="composer-bottom">
                    <div className="composer-hints">
                      {listening && !voiceModeOpen ? (
                        <span className="listening-pill"><i className="listening-dot" /> Listening — will answer by voice</span>
                      ) : (
                        <>
                          <span className="composer-note"><Sparkles size={12} /> Powered by Grovia AI</span>
                          <span className="kbd-hint">Enter ↵ to send</span>
                        </>
                      )}
                    </div>
                    <div className="composer-actions">
                      <button type="button" className={`mic-button ${listening && !voiceModeOpen ? 'active' : ''}`} onClick={toggleQuickMic} title="Ask by voice (auto voice reply)">
                        {listening && !voiceModeOpen ? <MicOff size={18} /> : <Mic size={18} />}
                      </button>
                      <button type="button" className="live-voice-btn" onClick={openLiveVoiceMode} title="Open hands-free Live Voice Mode">
                        <AudioLines size={18} />
                      </button>
                      <button className={`send-button ${loading ? 'is-loading' : ''}`} onClick={() => sendMessage()} disabled={loading || isLocked || !message.trim()}>
                        {loading ? <span className="send-spinner" /> : <ArrowUp size={19} strokeWidth={2.5} />}
                      </button>
                    </div>
                  </div>
                </div>
                <p className="footer-note">Grovia can make mistakes. Check important nutrition and pricing info.</p>
              </div>
            </>
          ) : activeView === 'Products' ? (
            <ProductsView
              products={products}
              loadingProducts={loadingProducts}
              onRefreshProducts={refreshProducts}
              cart={cart}
              onAddToCart={addToCart}
              onUpdateQty={updateCartQty}
              onSelectProduct={setSelectedProduct}
              wishlistIds={wishlistIds}
              onToggleWishlist={toggleWishlist}
              onGoToKiosk={openBag => {
                handleNavClick('Order Kiosk')
                if (openBag) setAutoOpenCartTick(t => t + 1)
              }}
              onAskGrovia={handleAskGrovia}
              authUser={authUser}
              showToast={showToast}
            />
          ) : activeView === 'Order Kiosk' ? (
            <KioskView
              apiBase={API_BASE}
              products={products}
              loadingProducts={loadingProducts}
              onRefreshProducts={refreshProducts}
              cart={cart}
              onAddToCart={addToCart}
              onUpdateQty={updateCartQty}
              onSelectProduct={setSelectedProduct}
              onClearCart={clearCart}
              onOrderPlaced={() => refreshOrders()}
              onAskGrovia={handleAskGrovia}
              authUser={authUser}
              autoOpenCartTick={autoOpenCartTick}
              showToast={showToast}
            />
          ) : activeView === 'Pay' ? (
            <MobilePayView
              apiBase={API_BASE}
              paymentId={paySessionId}
              onGoToStore={() => openCustomerStore('Order Kiosk')}
            />
          ) : activeView === 'Admin' ? (
            <AdminView
              apiBase={API_BASE}
              products={products}
              onProductsChanged={refreshProducts}
              onOrdersChanged={refreshOrders}
              onBackToStore={() => openCustomerStore('Order Kiosk')}
              showToast={showToast}
            />
          ) : (
            <div className="scroll-stage">
              <section className="feature-page">
                <div className="orb-stage"><div className="orb-halo" /><div className="orb-orbit" /><div className="orb-core"><ActiveFeatureIcon size={30} /></div></div>
                <h1>{activeView}</h1>
                <p className="feature-sub">{activeView === 'Settings' ? 'Manage your GrocerMind voice, language & workspace preferences.' : featureMeta[activeView]?.subtitle}</p>
                {activeView === 'Settings' ? (
                  <div className="settings-card">
                    <div className="setting-row"><div><strong>Appearance Mode</strong><span>Switch between Dark and Light</span></div><button className="feature-action" style={{ padding: '7px 13px', fontSize: 12 }} onClick={() => setDark(p => !p)}>{dark ? <Sun size={14} /> : <Moon size={14} />} {dark ? 'Light Mode' : 'Dark Mode'}</button></div>
                    <div className="setting-row"><div><strong>Language</strong><span>Current: {currentLang.label}</span></div><span className="setting-badge"><Globe size={13} /> {currentLang.short}</span></div>
                    <div className="setting-row"><div><strong>Always Speak Typed Replies</strong><span>Voice questions always reply by voice automatically</span></div><button className="copy-btn" onClick={() => setAutoSpeak(p => !p)}>{autoSpeak ? 'ON' : 'OFF'}</button></div>
                    <div className="setting-row"><div><strong>Touch Display Mode</strong><span>Larger buttons &amp; spacing for big store touchscreens</span></div><button className="copy-btn" onClick={() => setTouchMode(p => !p)}>{touchMode ? 'ON' : 'OFF'}</button></div>
                    <div className="setting-row"><div><strong>AI Backend Endpoint</strong><span>{API_BASE || (typeof window !== 'undefined' ? window.location.origin : '')}/api/chat</span></div><span className="setting-badge"><ShieldCheck size={13} /> {!API_BASE || (!API_BASE.includes('localhost') && !API_BASE.includes('127.0.0.1')) ? 'Live' : 'Local'}</span></div>
                    <div className="setting-row"><div><strong>Saved Conversations</strong><span>{chats.length} total ({archivedChats.length} archived)</span></div><button className="copy-btn" onClick={newChat}>New chat</button></div>
                  </div>
                ) : (
                  <div className="feature-grid">
                    {featureMeta[activeView]?.actions.map(action => (
                      <button key={action.label} className="feature-card" onClick={() => sendMessage(action.prompt)}>
                        <div><strong>{action.label}</strong><span>{action.desc}</span></div>
                        <span className="feature-card-cta">Ask Grovia <ArrowUpRight size={13} /></span>
                      </button>
                    ))}
                  </div>
                )}
                <button className="feature-action" onClick={() => handleNavClick('Chat')}><Bot size={16} /> Return to Grovia</button>
              </section>
            </div>
          )}
        </div>
      </main>

      {/* HANDS-FREE LIVE VOICE MODE OVERLAY */}
      {voiceModeOpen && (
        <div className="voice-overlay" role="dialog" aria-modal="true" aria-label="Grovia Live Voice Assistant">
          <div className="voice-top">
            <div className="voice-brand"><AudioLines size={18} style={{ color: 'var(--green)' }} /> Grovia Live Voice</div>
            <label className="voice-lang-select">
              <Globe size={14} style={{ color: 'var(--green)' }} />
              <select value={selectedLanguage} onChange={e => setSelectedLanguage(e.target.value)}>
                {LANGUAGES.map(l => <option key={l.id} value={l.id}>{l.label}</option>)}
              </select>
            </label>
          </div>

          <div className="voice-center">
            <button type="button" className={`voice-orb-btn ${voicePhase}`} onClick={handleVoiceOrbClick} title="Tap to speak or interrupt">
              <span className="voice-ring" /><span className="voice-ring r2" />
              <span className="voice-orb-core">
                {voicePhase === 'speaking' ? (
                  <span className="eq-bars"><i /><i /><i /><i /><i /></span>
                ) : voicePhase === 'thinking' ? (
                  <Sparkles size={46} />
                ) : (
                  <Mic size={46} />
                )}
              </span>
            </button>

            <div>
              <div className="voice-status">
                {voicePhase === 'listening' && `Listening (${currentLang.short})…`}
                {voicePhase === 'thinking' && 'Grovia is thinking…'}
                {voicePhase === 'speaking' && 'Grovia is speaking…'}
                {voicePhase === 'idle' && (voicePaused ? 'Paused — tap Resume' : 'Tap the orb to speak')}
              </div>
              <p className="voice-sub">
                {voicePhase === 'listening'
                  ? (voiceTranscript || 'Speak naturally in English, Tanglish, Tamil, Hindi, or any language.')
                  : voicePhase === 'thinking'
                    ? (voiceTranscript || 'Preparing your grocery answer…')
                    : (voiceCaption || 'Grovia will answer back in voice and listen again automatically.')}
              </p>
            </div>
          </div>

          <div className="voice-controls">
            <button type="button" className="voice-ctrl-btn" onClick={toggleVoicePause}>
              {voicePaused ? <><Mic size={16} /> Resume</> : <><MicOff size={16} /> Pause</>}
            </button>
            <button type="button" className="voice-ctrl-btn end" onClick={closeLiveVoiceMode}>
              <X size={16} /> End Voice
            </button>
          </div>
        </div>
      )}

      {/* CONTEXT MENU */}
      {menuChat && menuState && (
        <div  
  ref={menuRef}
  className="context-menu"
  style={{ top: menuState.top, bottom: menuState.bottom, left: menuState.left }}
>
          <button className="ctx-item" onClick={() => { togglePin(menuChat.id); setMenuState(null) }}><Pin size={15} /><span>{menuChat.pinned ? 'Unpin' : 'Pin'}</span><span className="ctx-kbd">P</span></button>
          <button className="ctx-item" onClick={() => { startRename(menuChat.id); setMenuState(null) }}><Pencil size={15} /><span>Rename</span><span className="ctx-kbd">R</span></button>
          <button className="ctx-item" onClick={() => { shareChat(menuChat.id); setMenuState(null) }}><Share size={15} /><span>Share</span></button>
          <button className="ctx-item" onClick={() => { copyChatLink(menuChat.id); setMenuState(null) }}><Link2 size={15} /><span>Copy link</span></button>
          <div className="ctx-divider" />
          <button className="ctx-item" onClick={() => { toggleLock(menuChat.id); setMenuState(null) }}>{menuChat.locked ? <Unlock size={15} /> : <Lock size={15} />}<span>{menuChat.locked ? 'Unlock' : 'Lock'}</span></button>
          <div className="ctx-divider" />
          <div className="ctx-submenu-wrap" onMouseEnter={() => setShowProjectSub(true)} onMouseLeave={() => setShowProjectSub(false)}>
            <button className="ctx-item" onClick={() => setShowProjectSub(p => !p)}><FolderInput size={15} /><span>Move to project</span><ChevronRight size={14} className="ctx-arrow" /></button>
            {showProjectSub && (
              <div className="ctx-submenu">
                <button className="ctx-item" onClick={() => moveToProject(menuChat.id, null)}><X size={14} /><span>No project</span>{!menuChat.projectId && <Check size={13} className="ctx-arrow" style={{ color: 'var(--green)' }} />}</button>
                <div className="ctx-divider" />
                {projects.map(p => (
                  <button key={p.id} className="ctx-item" onClick={() => moveToProject(menuChat.id, p.id)}><Folder size={14} style={{ color: 'var(--gold)' }} /><span className="project-name">{p.name}</span>{menuChat.projectId === p.id && <Check size={13} className="ctx-arrow" style={{ color: 'var(--green)' }} />}</button>
                ))}
                <div className="ctx-divider" />
                <button className="ctx-item" onClick={() => { setProjectModal({ value: '', moveChatId: menuChat.id }); setMenuState(null); setShowProjectSub(false) }}><FolderPlus size={14} style={{ color: 'var(--green)' }} /><span>New project</span></button>
              </div>
            )}
          </div>
          <div className="ctx-divider" />
          <button className="ctx-item" onClick={() => { toggleArchive(menuChat.id); setMenuState(null) }}>{menuChat.archived ? <ArchiveRestore size={15} /> : <Archive size={15} />}<span>{menuChat.archived ? 'Unarchive' : 'Archive'}</span><span className="ctx-kbd">A</span></button>
          <button className="ctx-item danger" onClick={() => { deleteChat(menuChat.id); setMenuState(null) }}><Trash2 size={15} /><span>Delete</span></button>
        </div>
      )}

      {/* MODALS */}
      {showSearch && (
        <div className="modal-backdrop" onClick={() => setShowSearch(false)}>
          <div className="modal-card search-card" onClick={e => e.stopPropagation()}>
            <div className="search-bar"><Search size={16} /><input ref={searchInputRef} value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search chats, messages, or projects…" /><button className="mini-icon-btn" onClick={() => setShowSearch(false)}><X size={15} /></button></div>
            <div className="search-results">
              {searchResults.length === 0 ? <div className="search-empty">No matching chats found.</div> : searchResults.map(c => (
                <button key={c.id} className="search-item" onClick={() => { openChat(c); setShowSearch(false) }}>
                  <div className="search-item-main">
                    <div className="search-item-title">{c.pinned && <Pin size={11} style={{ color: 'var(--green)' }} />}{c.locked && <Lock size={11} style={{ color: 'var(--gold)' }} />}<span>{c.title}</span></div>
                    <div className="search-item-sub">{((c.messages || []).slice(-1)[0]?.text || '').slice(0, 80)}</div>
                  </div>
                  {c.projectId && <span className="top-proj-pill">{projects.find(p => p.id === c.projectId)?.name}</span>}
                  {c.archived && <span className="top-badge">Archived</span>}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {renameModal && (
        <div className="modal-backdrop" onClick={() => setRenameModal(null)}>
          <form className="modal-card" onClick={e => e.stopPropagation()} onSubmit={confirmRename}>
            <div className="modal-title"><span>Rename chat</span><button type="button" className="mini-icon-btn" onClick={() => setRenameModal(null)}><X size={15} /></button></div>
            <input ref={modalInputRef} className="modal-input" value={renameModal.value} onChange={e => setRenameModal(prev => ({ ...prev, value: e.target.value }))} placeholder="Enter chat name…" maxLength={80} />
            <div className="modal-actions"><button type="button" className="btn-ghost" onClick={() => setRenameModal(null)}>Cancel</button><button type="submit" className="btn-primary">Save</button></div>
          </form>
        </div>
      )}

      {projectModal && (
        <div className="modal-backdrop" onClick={() => setProjectModal(null)}>
          <form className="modal-card" onClick={e => e.stopPropagation()} onSubmit={confirmCreateProject}>
            <div className="modal-title"><span>New project</span><button type="button" className="mini-icon-btn" onClick={() => setProjectModal(null)}><X size={15} /></button></div>
            <input ref={modalInputRef} className="modal-input" value={projectModal.value} onChange={e => setProjectModal(prev => ({ ...prev, value: e.target.value }))} placeholder="e.g., Monthly Pantry, Festival List…" maxLength={50} />
            <div className="modal-actions"><button type="button" className="btn-ghost" onClick={() => setProjectModal(null)}>Cancel</button><button type="submit" className="btn-primary">Create</button></div>
          </form>
        </div>
      )}

      {chatPaySession && (
        <PaymentQrModal
          apiBase={API_BASE}
          session={chatPaySession}
          onPaid={order => {
            const paidId = chatPaySession.id
            setChatPaySession(null)
            setChatBillOrder(order)
            updateConversation(prev => prev.map(msg => {
              if (!Array.isArray(msg.paymentSessions)) return msg
              const matched = msg.paymentSessions.some(ps => ps.id === paidId)
              if (!matched) return msg
              return {
                ...msg,
                paymentSessions: msg.paymentSessions.filter(ps => ps.id !== paidId),
                placedOrders: [...(msg.placedOrders || []), order]
              }
            }))
            refreshProducts()
            refreshOrders()
            showToast(`Payment successful! Bill ${order.invoiceNumber} generated!`)
          }}
          onCancel={() => setChatPaySession(null)}
          showToast={showToast}
        />
      )}

      {chatBillOrder && (
        <BillModal
          order={chatBillOrder}
          isFreshOrder
          onClose={() => setChatBillOrder(null)}
          onNewOrder={() => setChatBillOrder(null)}
        />
      )}

      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          inCartQty={cart.find(i => i.product.id === selectedProduct.id)?.qty || 0}
          isWishlisted={wishlistIds.includes(selectedProduct.id)}
          onToggleWishlist={toggleWishlist}
          onSetCartQty={setCartItemQty}
          onAskGrovia={handleAskGrovia}
          onClose={() => setSelectedProduct(null)}
          showToast={showToast}
        />
      )}

      {authModalOpen && (
        <AuthModal
          apiBase={API_BASE}
          initialMode={authModalMode}
          onSuccess={handleAuthSuccess}
          onClose={closeAuthModal}
        />
      )}

      {toast && <div className="toast-pill">{toast}</div>}
    </div>
  )
}

export default App