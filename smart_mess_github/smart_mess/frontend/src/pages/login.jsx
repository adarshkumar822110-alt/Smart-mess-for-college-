import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/auth'
import { useToast } from '../context/toast'
import { EyeIcon, EyeOffIcon, LockIcon, UserIcon, ChartIcon } from '../components/icons'
import styles from './login.module.css'

export default function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw]     = useState(false)
  const [loading, setLoading]   = useState(false)
  const { login } = useAuth()
  const { error } = useToast()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!username || !password) { error('Enter username and password'); return }
    setLoading(true)
    try {
      await login(username, password)
      navigate('/')
    } catch (err) {
      error(err.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.page}>
      {/* Outer glass container */}
      <div className={`${styles.container} glass`}>
        {/* Brand top-left */}
        <div className={styles.brand}>
          <div className={styles.brandIcon}><ChartIcon size={18} /></div>
          <span className={styles.brandName}>SMART MESS</span>
        </div>

        {/* Inner split card */}
        <div className={styles.card}>
          {/* Left panel */}
          <div className={`${styles.leftPanel} glass-subtle`}>
            <div className={styles.welcomeContent}>
              <div className={styles.welcomeOrbs}>
                <div className={styles.orb1} />
                <div className={styles.orb2} />
              </div>
              <h2 className={styles.welcomeTitle}>Welcome Back!</h2>
              <p className={styles.welcomeSub}>
              </p>
            </div>
          </div>

          {/* Right panel — form */}
          <div className={`${styles.rightPanel} glass-strong`}>
            <h1 className={styles.formTitle}>Login</h1>
            <p className={styles.formSub}>Sign in to your account</p>

            <form onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.field}>
                <label className={styles.label}>Username</label>
                <div className={styles.inputWrap}>
                  <input
                    className={`input-glass ${styles.input}`}
                    placeholder="Enter username"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    autoComplete="username"
                    autoFocus
                  />
                  <UserIcon size={16} className={styles.inputIcon} />
                </div>
              </div>

              <div className={styles.field}>
                <label className={styles.label}>Password</label>
                <div className={styles.inputWrap}>
                  <input
                    className={`input-glass ${styles.input}`}
                    type={showPw ? 'text' : 'password'}
                    placeholder="Enter password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                  <button type="button" className={styles.eyeBtn} onClick={() => setShowPw(v => !v)}>
                    {showPw ? <EyeOffIcon size={15} /> : <EyeIcon size={15} />}
                  </button>
                </div>
              </div>

              <div className={styles.options}>
                <label className={styles.remember}>
                  <input type="checkbox" />
                  <span>Remember me</span>
                </label>
                <button type="button" className={styles.forgotBtn}>Forgot password?</button>
              </div>

              <button
                type="submit"
                className={`btn btn-primary ${styles.submitBtn}`}
                disabled={loading}
              >
                {loading ? <Spinner /> : 'SIGN IN'}
              </button>

              <p className={styles.signupNote}>
                Don't have an account?{' '}
                <span style={{ color: '#1d6fce', fontWeight: 600 }}>Contact admin</span>
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

function Spinner() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ animation: 'spin 0.7s linear infinite' }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
    </svg>
  )
}
