'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';

const navItems = [
  { label: 'Overview', href: '/dashboard', icon: '◫', roles: ['ADMIN','LANDLORD','TENANT'] },
  { label: 'Properties', href: '/dashboard/properties', icon: '⌂', roles: ['ADMIN','LANDLORD','TENANT'] },
  { label: 'Units', href: '/dashboard/units', icon: '▦', roles: ['ADMIN','LANDLORD','TENANT'] },
  { label: 'Tenancies', href: '/dashboard/tenancies', icon: '↔', roles: ['ADMIN','LANDLORD','TENANT'] },
  { label: 'Agreements', href: '/dashboard/agreements', icon: '▣', roles: ['ADMIN','LANDLORD','TENANT'] },
  { label: 'Rent payments', href: '/dashboard/payments', icon: '৳', roles: ['ADMIN','LANDLORD','TENANT'] },
  { label: 'Utility bills', href: '/dashboard/utility-bills', icon: 'ϟ', roles: ['ADMIN','LANDLORD','TENANT'] },
  { label: 'Complaints', href: '/dashboard/complaints', icon: '✳', roles: ['ADMIN','LANDLORD','TENANT'] },
  { label: 'Notices', href: '/dashboard/notices', icon: '▤', roles: ['ADMIN','LANDLORD','TENANT'] },
  { label: 'Identity verification', href: '/dashboard/verifications', icon: '✓', roles: ['ADMIN','LANDLORD','TENANT'] },
  { label: 'My profile', href: '/dashboard/profile', icon: '◎', roles: ['ADMIN','LANDLORD','TENANT'] },
  { label: 'Administration', href: '/dashboard/admin', icon: '⚙', roles: ['ADMIN'] },
];

export default function DashboardShell({ user, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    setLoggingOut(true);
    try { await fetch('/api/auth/logout', { method: 'POST' }); router.push('/'); router.refresh(); }
    finally { setLoggingOut(false); }
  }

  const visibleItems = navItems.filter((item) => item.roles.includes(user.role));
  const initials = user.full_name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="dashboard-layout">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <Link href="/" className="brand sidebar-brand"><span className="brand-mark">S</span><span>SRIMS</span></Link>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="side-nav">
          {visibleItems.map((item) => <Link key={item.href} href={item.href} onClick={() => setMenuOpen(false)} className={`side-link ${pathname === item.href ? 'side-link-active' : ''}`}><span className="side-icon">{item.icon}</span>{item.label}{pathname === item.href && <i/>}</Link>)}
        </nav>
        <div className="sidebar-bottom"><div className="sidebar-help"><span>?</span><div><b>Need help?</b><small>Contact your system admin</small></div></div><button className="logout-link" onClick={logout} disabled={loggingOut}>↪ {loggingOut ? 'Signing out…' : 'Sign out'}</button></div>
      </aside>
      {menuOpen && <button className="mobile-overlay" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <div className="dashboard-main">
        <header className="dash-topbar"><button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">☰</button><div className="breadcrumb">SRIMS <span>/</span> Workspace</div><div className="top-user"><div className="top-user-meta"><b>{user.full_name}</b><small>{user.role.toLowerCase()}</small></div><span className="user-avatar">{initials}</span></div></header>
        <main className="dash-content">{children}</main>
        <footer className="dash-footer"><span>SRIMS · Smart Rental Information & Management System</span><span>Academic DBMS Project</span></footer>
      </div>
    </div>
  );
}
