import { useState } from 'react'

const SCENE = `${import.meta.env.BASE_URL}login/merchant-bg.jpg`

function nextCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
  return Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

export function MerchantLogin({ onEnter }: { onEnter: () => void }) {
  const [tab, setTab] = useState<'password' | 'phone'>('password')
  const [username, setUsername] = useState('changnian')
  const [password, setPassword] = useState('changnian')
  const [showPassword, setShowPassword] = useState(false)
  const [captcha, setCaptcha] = useState('EDpP')
  const [code, setCode] = useState('EDpP')
  const [phone, setPhone] = useState('')
  const [sms, setSms] = useState('')
  const [hint, setHint] = useState('')

  const submit = () => {
    onEnter()
  }

  return (
    <div className="login-page">
      <div className="login-scene" style={{ ['--login-scene' as string]: `url(${SCENE})` }} />
      <div className="login-side">
      <form
        className="login-card"
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <div className="login-brand">
          <span className="login-mark" aria-hidden>
            <svg viewBox="0 0 24 24" width="22" height="22">
              <path
                fill="#2ec4c6"
                d="M12 2.2 20.2 7v10L12 21.8 3.8 17V7L12 2.2zm0 3.1L7.2 8.2v7.6L12 18.7l4.8-2.9V8.2L12 5.3z"
              />
              <circle cx="12" cy="12" r="2.2" fill="#2ec4c6" />
            </svg>
          </span>
          <strong>灵犀科技</strong>
          <i />
          <span>蜂巢云平台</span>
        </div>
        <div className="login-tabs" role="tablist">
          <button type="button" className={tab === 'password' ? 'on' : ''} onClick={() => { setTab('password'); setHint('') }}>
            密码登录
          </button>
          <button type="button" className={tab === 'phone' ? 'on' : ''} onClick={() => { setTab('phone'); setHint('') }}>
            手机号登录
          </button>
        </div>
        {tab === 'password' ? (
          <>
            <label className="login-field">
              <UserIcon />
              <input value={username} autoComplete="username" onChange={(event) => setUsername(event.target.value)} />
            </label>
            <label className="login-field">
              <LockIcon />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                autoComplete="current-password"
                onChange={(event) => setPassword(event.target.value)}
              />
              <button type="button" className="login-eye" aria-label={showPassword ? '隐藏密码' : '显示密码'} onClick={() => setShowPassword((value) => !value)}>
                <EyeIcon open={showPassword} />
              </button>
            </label>
            <div className="login-captcha">
              <label className="login-field">
                <ShieldIcon />
                <input value={captcha} placeholder="请输入验证码" onChange={(event) => setCaptcha(event.target.value)} />
              </label>
              <button
                type="button"
                className="login-code"
                aria-label="换一张验证码"
                onClick={() => {
                  const next = nextCode()
                  setCode(next)
                  setCaptcha(next)
                }}
              >
                {code.split('').map((char, index) => (
                  <em key={`${char}-${index}`} style={{ color: ['#2f6bff', '#e23b3b', '#2f6bff', '#243044'][index % 4] }}>
                    {char}
                  </em>
                ))}
              </button>
            </div>
          </>
        ) : (
          <>
            <label className="login-field">
              <UserIcon />
              <input value={phone} inputMode="numeric" placeholder="请输入手机号" onChange={(event) => setPhone(event.target.value)} />
            </label>
            <div className="login-captcha">
              <label className="login-field">
                <ShieldIcon />
                <input value={sms} placeholder="请输入验证码" onChange={(event) => setSms(event.target.value)} />
              </label>
              <button
                type="button"
                className="login-sms"
                onClick={() => {
                  setSms('2580')
                  setHint('')
                }}
              >
                获取验证码
              </button>
            </div>
          </>
        )}
        {hint ? <p className="login-hint">{hint}</p> : null}
        <button className="login-submit" type="submit">
          立即登录
        </button>
        <button
          className="login-forgot"
          type="button"
          onClick={() => setHint('请联系平台管理员重置密码')}
        >
          忘记密码
        </button>
      </form>
      </div>
    </div>
  )
}

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="8.5" r="3" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M6.5 18.2c1.2-2.4 3.1-3.4 5.5-3.4s4.3 1 5.5 3.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <rect x="6.5" y="10.5" width="11" height="8" rx="1.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M9 10.5V8.4a3 3 0 0 1 6 0v2.1" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  )
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <rect x="5.5" y="6" width="13" height="12" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8.5 12h7M8.5 9.2h4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M3.5 12S7 7.2 12 7.2 20.5 12 20.5 12 17 16.8 12 16.8 3.5 12 3.5 12z" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M4 5.5 19 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M9.2 9.4A7 7 0 0 0 4 12s3.2 4.6 8 4.6c1.2 0 2.3-.3 3.2-.8M14.6 14.2 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M10.2 7.6c.6-.2 1.2-.3 1.8-.3 4.8 0 8 4.7 8 4.7a16 16 0 0 1-2.4 2.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}
