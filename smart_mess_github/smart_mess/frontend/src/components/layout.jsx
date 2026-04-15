import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/auth'
import { useToast } from '../context/toast'
import {
  HomeIcon, MenuIcon, DishIcon, UsersIcon, QrIcon,
  StarIcon, ThumbsIcon, LogoutIcon, ChartIcon, UserIcon
} from './icons'
import styles from './layout.module.css'

const navItems = [
  { to: '/',         label: 'Dashboard',  Icon: HomeIcon,  roles: ['admin','staff','student'] },
  { to: '/menus',    label: 'Menus',      Icon: MenuIcon,  roles: ['admin','staff','student'] },
  { to: '/dishes',   label: 'Dishes',     Icon: DishIcon,  roles: ['admin','staff'] },
  { to: '/scanner',  label: 'Scanner',    Icon: QrIcon,    roles: ['admin','staff'] },
  { to: '/qr-scans', label: 'QR Scans',   Icon: QrIcon,    roles: ['admin','staff'] },
  { to: '/ratings',  label: 'Ratings',    Icon: StarIcon,   roles: ['admin','staff','student'] },
  { to: '/polls',    label: 'Polls',      Icon: ThumbsIcon, roles: ['admin','staff','student'] },
  { to: '/my-qr',   label: 'My QR Code', Icon: QrIcon,    roles: ['student'] },
  { to: '/users',    label: 'Users',      Icon: UsersIcon, roles: ['admin','staff'] },
]

export default function Layout({ children }) {
  const { user, logout } = useAuth()
  const { success } = useToast()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(false)

  const handleLogout = async () => {
    await logout()
    success('Logged out successfully')
    navigate('/login')
  }

  const visible = navItems.filter(n => user && n.roles.includes(user.role))

  return (
    <div className={styles.layout}>
      <aside className={`${styles.sidebar} glass ${collapsed ? styles.collapsed : ''}`}>
        {/* Logo */}
        <div className={styles.logo}>
          <div className={styles.logoMark}>
            <ChartIcon size={20} />
          </div>
          {!collapsed && (
            <div className={styles.logoText}>
              <span className={styles.logoName}>Smart Mess</span>
              <span className={styles.logoSub}>Management</span>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className={styles.nav}>
          {visible.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
              }
            >
              <Icon size={18} className={styles.navIcon} />
              {!collapsed && <span className={styles.navLabel}>{label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* User + logout */}
        <div className={styles.sidebarFooter}>
          {!collapsed && user && (
            <div className={styles.userInfo}>
              <div className={styles.userAvatar}>
                {(user.name || user.username)[0].toUpperCase()}
              </div>
              <div className={styles.userMeta}>
                <span className={styles.userName}>{user.name || user.username}</span>
                <span className={`badge badge-${user.role === 'admin' ? 'amber' : user.role === 'staff' ? 'teal' : 'blue'}`}>
                  {user.role}
                </span>
              </div>
            </div>
          )}
          <button className={`btn btn-glass ${styles.logoutBtn}`} onClick={handleLogout} title="Logout">
            <LogoutIcon size={16} />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>

        {/* Collapse toggle */}
        <button
          className={styles.collapseBtn}
          onClick={() => setCollapsed(c => !c)}
          title={collapsed ? 'Expand' : 'Collapse'}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d={collapsed ? 'M9 18l6-6-6-6' : 'M15 18l-6-6 6-6'} />
          </svg>
        </button>
      </aside>

      <main className={styles.main}>
        <div className={styles.content}>
          {children}
        </div>
      </main>
    </div>
  )
}