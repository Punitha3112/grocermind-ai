import { useState } from 'react'
import { X, User, Lock, Mail, Phone, Eye, EyeOff, ShieldCheck, LogIn, UserPlus } from 'lucide-react'

export default function AuthModal({
  apiBase,
  initialMode = 'register',
  onSuccess,
  onClose
}) {
  const [mode, setMode] = useState(initialMode === 'login' ? 'login' : 'register')
  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login'
      const body = mode === 'register'
        ? {
            fullName: fullName.trim(),
            username: username.trim().toLowerCase(),
            email: email.trim(),
            phone: phone.trim(),
            password
          }
        : {
            username: username.trim().toLowerCase(),
            password
          }

      const res = await fetch(`${apiBase}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })
      const data = await res.json()
      if (!res.ok || !data.ok) {
        throw new Error(data.error || (mode === 'register' ? 'Could not create account.' : 'Invalid login details.'))
      }
      onSuccess?.(data.user, data.token, mode)
    } catch (err) {
      setError(err.message || 'Authentication failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="admin-login-card" style={{ position: 'relative', maxWidth: 440 }} onClick={e => e.stopPropagation()}>
        <button
          type="button"
          className="mini-icon-btn"
          onClick={onClose}
          aria-label="Close login modal"
          style={{ position: 'absolute', top: 14, right: 14 }}
        >
          <X size={16} />
        </button>

        <div className="admin-login-head" style={{ textAlign: 'center', marginBottom: 14 }}>
          <div className="admin-shield" style={{ margin: '0 auto 10px' }}>
            <ShieldCheck size={24} />
          </div>
          <h3 style={{ margin: 0, fontFamily: "'Space Grotesk', sans-serif", fontSize: 20 }}>
            {mode === 'register' ? 'Create Account' : 'Welcome Back'}
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--muted)' }}>
            Synced live with Neon Postgres · Fast checkout &amp; saved history
          </p>
        </div>

        <div className="sf-tabs" style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', marginBottom: 14 }}>
          <button
            type="button"
            className={`sf-tab ${mode === 'register' ? 'active' : ''}`}
            style={{ justifyContent: 'center' }}
            onClick={() => { setMode('register'); setError('') }}
          >
            <UserPlus size={14} /> Register
          </button>
          <button
            type="button"
            className={`sf-tab ${mode === 'login' ? 'active' : ''}`}
            style={{ justifyContent: 'center' }}
            onClick={() => { setMode('login'); setError('') }}
          >
            <LogIn size={14} /> Login
          </button>
        </div>

        <form onSubmit={handleSubmit} autoComplete="off" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {mode === 'register' && (
            <div className="sf-field">
              <label>Full Name *</label>
              <div className="input-with-icon">
                <User size={14} />
                <input
                  className="sf-input"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  required
                />
              </div>
            </div>
          )}

          <div className="sf-field">
            <label>Username *</label>
            <div className="input-with-icon">
              <User size={14} />
              <input
                className="sf-input"
                value={username}
                onChange={e => setUsername(e.target.value.replace(/\s+/g, ''))}
                placeholder="e.g. aarav_24"
                autoComplete="username"
                required
              />
            </div>
          </div>

          {mode === 'register' && (
            <div className="form-2col">
              <div className="sf-field">
                <label>Email (optional)</label>
                <div className="input-with-icon">
                  <Mail size={14} />
                  <input
                    className="sf-input"
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="name@example.com"
                  />
                </div>
              </div>
              <div className="sf-field">
                <label>Phone (optional)</label>
                <div className="input-with-icon">
                  <Phone size={14} />
                  <input
                    className="sf-input"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="9000012345"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="sf-field">
            <label>Password *</label>
            <div className="input-with-icon" style={{ position: 'relative' }}>
              <Lock size={14} />
              <input
                className="sf-input"
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                required
                style={{ paddingRight: 36 }}
              />
              <button
                type="button"
                className="mini-icon-btn"
                onClick={() => setShowPass(p => !p)}
                aria-label="Toggle password visibility"
                style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)' }}
              >
                {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {error && <div className="sf-error-box">{error}</div>}

          <button type="submit" className="sf-btn-primary" disabled={loading} style={{ width: '100%', height: 42, justifyContent: 'center', marginTop: 4 }}>
            {loading
              ? 'Please wait…'
              : mode === 'register'
                ? <><UserPlus size={15} /> Register &amp; Save to Neon</>
                : <><LogIn size={15} /> Sign In</>}
          </button>

          <button
            type="button"
            className="btn-ghost"
            onClick={onClose}
            style={{ width: '100%', marginTop: 2, fontSize: 12 }}
          >
            Continue browsing as guest
          </button>
        </form>
      </div>
    </div>
  )
}
