import Link from 'next/link';

const features = [
  ['01', 'Property & ownership', 'Register properties, manage ownership records, and organize apartments and individual units.'],
  ['02', 'Tenant & rental history', 'Maintain tenant profiles, tenancy periods, and previous residential records.'],
  ['03', 'Agreements & payments', 'Keep rental agreements, monthly rent records, and utility bills in one place.'],
  ['04', 'Verification & oversight', 'Record identity verification requests, review complaints, publish notices, and monitor audit logs.'],
];

export default function HomePage() {
  return (
    <main className="landing">
      <nav className="topbar wrap">
        <Link href="/" className="brand"><span className="brand-mark">S</span><span>SRIMS</span></Link>
        <div className="top-links"><a href="#features">Features</a><a href="#roles">User roles</a><Link className="button button-ghost" href="/login">Sign in</Link><Link className="button button-primary" href="/register">Create account</Link></div>
      </nav>

      <section className="hero wrap">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> SMART RENTAL INFORMATION & MANAGEMENT SYSTEM</div>
          <h1>Rental information, <em>finally</em> in one place.</h1>
          <p className="hero-text">A centralized platform for landlords, tenants, and administrators to manage property records, rental agreements, payments, and residential history.</p>
          <div className="hero-actions"><Link href="/register" className="button button-primary button-large">Get started <span>↗</span></Link><Link href="/login" className="button button-light button-large">Open dashboard</Link></div>
          <div className="hero-note"><span className="note-check">✓</span> Built for structured rental management in urban Bangladesh</div>
        </div>
        <div className="hero-art" aria-label="Rental management dashboard preview">
          <div className="art-grid"></div>
          <div className="floating-card card-main">
            <div className="mock-head"><div><small>PROPERTY OVERVIEW</small><strong>Rental portfolio</strong></div><span className="mock-dots">•••</span></div>
            <div className="mock-stats"><div><small>PROPERTIES</small><b>08</b></div><div><small>UNITS</small><b>24</b></div><div><small>OCCUPIED</small><b>19</b></div></div>
            <div className="mock-chart"><div className="chart-label"><span>Occupancy summary</span><b>79%</b></div><div className="chart-bar"><i></i></div><div className="chart-legend"><span><i className="legend-blue"></i> Occupied</span><span><i className="legend-gray"></i> Available</span></div></div>
            <div className="mock-row"><span className="mock-avatar">AK</span><div><b>Apartment 4B</b><small>Tenant record · Active</small></div><span className="status-pill">Active</span></div>
            <div className="mock-row"><span className="mock-avatar avatar-olive">NR</span><div><b>Monthly rent</b><small>Payment record · Updated</small></div><span className="status-pill">Paid</span></div>
          </div>
          <div className="float-tag"><span>✓</span> Organized records</div>
          <div className="art-caption">A clearer view of every tenancy.</div>
        </div>
      </section>

      <section className="trust-strip"><div className="wrap trust-inner"><span>ONE CENTRALIZED DATABASE</span><i></i><span>ROLE-BASED ACCESS</span><i></i><span>RENTAL HISTORY</span><i></i><span>ADMINISTRATIVE MONITORING</span></div></section>

      <section className="section wrap" id="features">
        <div className="section-heading"><div><div className="eyebrow">THE PLATFORM</div><h2>Everything connected.<br/><em>Nothing scattered.</em></h2></div><p>SRIMS brings the everyday work of rental management into a structured relational information system.</p></div>
        <div className="feature-grid">{features.map(([num, title, description]) => <article className="feature-card" key={num}><span className="feature-number">{num}</span><h3>{title}</h3><p>{description}</p><span className="feature-arrow">↗</span></article>)}</div>
      </section>

      <section className="role-section" id="roles"><div className="wrap role-wrap"><div className="eyebrow">THREE CONNECTED STAKEHOLDERS</div><h2>One system. <em>Three perspectives.</em></h2><div className="role-grid"><article><span className="role-icon">A</span><h3>Central Administration</h3><p>Manage users, review verification requests, oversee complaints and notices, and generate area-wise reports.</p></article><article><span className="role-icon">L</span><h3>Landlords</h3><p>Register properties, organize units, add tenants, manage agreements, and record rent and utility payments.</p></article><article><span className="role-icon">T</span><h3>Tenants</h3><p>Maintain personal details, view rental history and payment records, and submit rental-related complaints.</p></article></div></div></section>

      <footer className="footer wrap"><Link href="/" className="brand"><span className="brand-mark">S</span><span>SRIMS</span></Link><span>Smart Rental Information & Management System</span><span>Academic DBMS Project</span></footer>
    </main>
  );
}
