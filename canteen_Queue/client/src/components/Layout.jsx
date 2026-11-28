import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  ChefHat,
  ClipboardList,
  FileClock,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  Moon,
  ShoppingCart,
  Sun,
  Utensils,
  UserRound,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/Auth';
import { useCart } from '../context/Cart';
import { useToast } from '../context/Toast';
import { api, socket } from '../api';
import { useTheme } from '../context/Theme';

export default function Layout() {
  const { user, logout } = useAuth();
  const { clearCart, count } = useCart();
  const notify = useToast();
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [staffUnread, setStaffUnread] = useState(0);
  const notifiedOrderUpdates = useRef(new Set());
  const [socketConnected, setSocketConnected] = useState(socket.connected);
  const { theme, toggleTheme } = useTheme();
  const isStudent = user?.role === 'student';
  const isStaff = user?.role === 'staff';

  useEffect(() => {
    const connected = () => setSocketConnected(true);
    const disconnected = () => setSocketConnected(false);
    socket.on('connect', connected);
    socket.on('disconnect', disconnected);
    socket.on('connect_error', disconnected);
    setSocketConnected(socket.connected);
    return () => {
      socket.off('connect', connected);
      socket.off('disconnect', disconnected);
      socket.off('connect_error', disconnected);
    };
  }, []);

  useEffect(() => {
    if (!isStaff) return undefined;
    const newOrder = order => {
      setStaffUnread(current => current + 1);
      notify(`New order received: token #${String(order.token).padStart(3, '0')}.`);
    };
    const importantUpdate = order => {
      if (!['cancelled', 'ready'].includes(order.status)) return;
      const eventKey = `${order._id}:${order.status}`;
      if (notifiedOrderUpdates.current.has(eventKey)) return;
      notifiedOrderUpdates.current.add(eventKey);
      setStaffUnread(current => current + 1);
      notify(order.status === 'cancelled'
        ? `Order #${String(order.token).padStart(3, '0')} was cancelled.`
        : `Order #${String(order.token).padStart(3, '0')} is ready for pickup.`);
    };
    socket.on('order:new', newOrder);
    socket.on('order:updated', importantUpdate);
    return () => {
      socket.off('order:new', newOrder);
      socket.off('order:updated', importantUpdate);
    };
  }, [isStaff, notify]);

  const signOut = () => {
    const refreshToken = localStorage.getItem('cq_refresh');
    if (refreshToken) {
      api('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) })
        .catch(error => notify(`Signed out locally, but the server could not revoke this session: ${error.message}`, 'error'));
    }
    clearCart();
    logout();
    setProfileOpen(false);
    navigate('/login');
    notify('You have been logged out.');
  };

  const studentLinks = [
    { to: '/', label: 'Menu', Icon: Utensils },
    { to: '/history', label: 'My orders', Icon: ClipboardList },
    { to: '/checkout', label: 'Cart', Icon: ShoppingCart, badge: count },
  ];
  const links = user?.role === 'student'
    ? studentLinks
    : isStaff
      ? [
          { to: '/staff', label: 'Dashboard', Icon: LayoutDashboard },
          { to: '/staff/orders', label: 'Live orders', Icon: ChefHat, badge: staffUnread },
          { to: '/staff/menu', label: 'Menu management', Icon: Utensils },
          { to: '/staff/history', label: 'Order history', Icon: FileClock },
          { to: '/staff/reports', label: 'Sales & reports', Icon: BarChart3 },
          { to: '/staff/profile', label: 'Profile', Icon: UserRound },
        ]
      : [
          { to: '/admin', label: 'Overview', Icon: LayoutDashboard },
          { to: '/admin/users', label: 'Users', Icon: Users },
        ];

  return (
    <div className={`app-shell ${isStudent ? 'student-shell' : ''} ${isStaff ? 'staff-shell' : ''}`}>
      {sidebarExpanded && <button type="button" className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setSidebarExpanded(false)} />}
      <aside id="app-sidebar" className={`sidebar ${isStaff ? 'staff-sidebar' : ''} ${sidebarExpanded ? 'sidebar-expanded' : ''}`}>
        <div className="brand">
          <span className="brand-icon"><Utensils size={20} /></span>
          <span>Canteen<span className="brand-accent">Q</span></span>
        </div>
        <div className="side-label">WORKSPACE</div>
        {links.map(({ to, label, Icon, badge }) => (
          <NavLink
            end={to === '/' || to === '/staff'}
            key={to}
            to={to}
            aria-label={badge > 0 ? `${label}, ${isStudent ? `${badge} items` : `${badge} notifications`}` : label}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={() => {
              setSidebarExpanded(false);
              if (to === '/staff/orders') setStaffUnread(0);
            }}
          >
            <Icon size={18} />
            <span>{label}</span>
            {badge > 0 && <span className="nav-count-badge" aria-label={isStudent ? `${badge} items in cart` : `${badge} new orders`}>{badge}</span>}
          </NavLink>
        ))}
        {!isStaff && <button
          type="button"
          className={`nav-link profile-nav ${profileOpen ? 'active' : ''}`}
          onClick={() => {
            setProfileOpen(open => !open);
            setSidebarExpanded(false);
          }}
          aria-expanded={profileOpen}
          aria-label="Profile"
        >
          <UserRound size={18} />
          <span>Profile</span>
        </button>}
        <div className="sidebar-bottom">
          <div className="user-mini">
            <div className="avatar">{user?.profileImage ? <img src={user.profileImage} alt="" /> : user?.name?.[0]?.toUpperCase() || 'U'}</div>
            <div><b>{user?.name}</b><small>{user?.role}</small></div>
          </div>
          <button type="button" className="nav-link logout-link" onClick={() => {
            setSidebarExpanded(false);
            signOut();
          }} aria-label="Logout">
            <LogOut size={18} /><span>Logout</span>
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-brand">
            <button
                type="button"
                className="mobile-menu-toggle"
                aria-label={sidebarExpanded ? 'Close navigation' : 'Open navigation'}
                aria-expanded={sidebarExpanded}
                aria-controls="app-sidebar"
                onClick={() => setSidebarExpanded(open => !open)}
              >
                <MenuIcon size={19} />
              </button>
            <div className="topbar-brand-copy">
              <span className="eyebrow">CANTEEN ORDERING</span>
              <b>Good food. Zero queues.</b>
            </div>
          </div>
          <div className="top-right">
            <span className={`live-pill ${socketConnected ? 'is-connected' : 'is-disconnected'}`} aria-live="polite">
              <i />{socketConnected ? 'Live' : 'Offline'}
            </span>
            <button
              type="button"
              className="icon-button theme-toggle"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <div className="profile-anchor">
              <button
                type="button"
                className="profile-trigger"
                onClick={() => setProfileOpen(open => !open)}
                aria-expanded={profileOpen}
                aria-label="Open profile menu"
              >
                <span className="avatar">{user?.profileImage ? <img src={user.profileImage} alt="" /> : user?.name?.[0]?.toUpperCase() || 'U'}</span>
                <span className="profile-trigger-copy"><b>{user?.name}</b><small>Account</small></span>
              </button>
              {profileOpen && (
                <div className="profile-dropdown">
                  <div className="profile-dropdown-heading">
                    <span className="avatar">{user?.profileImage ? <img src={user.profileImage} alt="" /> : user?.name?.[0]?.toUpperCase() || 'U'}</span>
                    <div><b>{user?.name}</b><small>{user?.email}</small></div>
                  </div>
                  <span className="role-chip">{user?.role}</span>
                  <button type="button" className="profile-logout" onClick={signOut}>
                    <LogOut size={16} /> Log out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <section className="page-content"><Outlet /></section>
      </main>
    </div>
  );
}
