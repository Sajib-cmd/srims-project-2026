import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

async function getStats(user) {
  const db = getDb();
  if (user.role === 'ADMIN') {
    const [[users]] = await db.query('SELECT COUNT(*) AS total FROM Users');
    const [[properties]] = await db.query('SELECT COUNT(*) AS total FROM Properties');
    const [[tenancies]] = await db.query("SELECT COUNT(*) AS total FROM Tenancies WHERE tenancy_status='ACTIVE'");
    const [[complaints]] = await db.query("SELECT COUNT(*) AS total FROM Complaints WHERE complaint_status IN ('SUBMITTED','IN_REVIEW')");
    return [['Registered users', users.total, 'Across all three roles'], ['Properties', properties.total, 'Registered properties'], ['Active tenancies', tenancies.total, 'Current occupancy records'], ['Open complaints', complaints.total, 'Awaiting administrative review']];
  }
  if (user.role === 'LANDLORD') {
    const [[properties]] = await db.execute('SELECT COUNT(DISTINCT p.property_id) AS total FROM Properties p JOIN Property_Ownership po ON po.property_id=p.property_id JOIN Landlords l ON l.landlord_id=po.landlord_id WHERE l.user_id=? AND po.ownership_end IS NULL', [user.user_id]);
    const [[units]] = await db.execute('SELECT COUNT(DISTINCT un.unit_id) AS total FROM Units un JOIN Properties p ON p.property_id=un.property_id JOIN Property_Ownership po ON po.property_id=p.property_id JOIN Landlords l ON l.landlord_id=po.landlord_id WHERE l.user_id=? AND po.ownership_end IS NULL', [user.user_id]);
    const [[tenancies]] = await db.execute("SELECT COUNT(DISTINCT t.tenancy_id) AS total FROM Tenancies t JOIN Units un ON un.unit_id=t.unit_id JOIN Property_Ownership po ON po.property_id=un.property_id JOIN Landlords l ON l.landlord_id=po.landlord_id WHERE l.user_id=? AND t.tenancy_status='ACTIVE' AND po.ownership_end IS NULL", [user.user_id]);
    const [[payments]] = await db.execute("SELECT COUNT(DISTINCT rp.payment_id) AS total FROM Rent_Payments rp JOIN Tenancies t ON t.tenancy_id=rp.tenancy_id JOIN Units un ON un.unit_id=t.unit_id JOIN Property_Ownership po ON po.property_id=un.property_id JOIN Landlords l ON l.landlord_id=po.landlord_id WHERE l.user_id=? AND rp.payment_status IN ('PENDING','OVERDUE') AND po.ownership_end IS NULL", [user.user_id]);
    return [['My properties', properties.total, 'Registered under your ownership'], ['Rental units', units.total, 'Apartments, flats and rooms'], ['Active tenants', tenancies.total, 'Current occupancy records'], ['Pending rent', payments.total, 'Payment entries awaiting settlement']];
  }
  const [[tenancies]] = await db.execute("SELECT COUNT(*) AS total FROM Tenancies t JOIN Tenants tn ON tn.tenant_id=t.tenant_id WHERE tn.user_id=? AND t.tenancy_status='ACTIVE'", [user.user_id]);
  const [[payments]] = await db.execute("SELECT COUNT(*) AS total FROM Rent_Payments rp JOIN Tenancies t ON t.tenancy_id=rp.tenancy_id JOIN Tenants tn ON tn.tenant_id=t.tenant_id WHERE tn.user_id=? AND rp.payment_status IN ('PENDING','OVERDUE')", [user.user_id]);
  const [[bills]] = await db.execute("SELECT COUNT(*) AS total FROM Utility_Bills b JOIN Tenancies t ON t.tenancy_id=b.tenancy_id JOIN Tenants tn ON tn.tenant_id=t.tenant_id WHERE tn.user_id=? AND b.bill_status IN ('UNPAID','OVERDUE')", [user.user_id]);
  const [[complaints]] = await db.execute('SELECT COUNT(*) AS total FROM Complaints c JOIN Tenants tn ON tn.tenant_id=c.tenant_id WHERE tn.user_id=?', [user.user_id]);
  return [['Current tenancy', tenancies.total, 'Active rental records'], ['Pending rent', payments.total, 'Payment entries to review'], ['Utility bills due', bills.total, 'Unpaid utility bills'], ['My complaints', complaints.total, 'Submitted complaint records']];
}

const shortcuts = [
  { href: '/dashboard/properties', title: 'Manage properties', desc: 'Property and ownership records', icon: '⌂' },
  { href: '/dashboard/tenancies', title: 'Manage tenancies', desc: 'Current and previous occupancy', icon: '↔' },
  { href: '/dashboard/payments', title: 'Payment records', desc: 'Monthly rent and history', icon: '৳' },
  { href: '/dashboard/complaints', title: 'Complaints', desc: 'Rental-related issues and reviews', icon: '✳' },
];

export default async function DashboardHome() {
  const user = await getCurrentUser();
  const stats = await getStats(user);
  return (
    <div className="overview-page">
      <div className="welcome-row"><div><div className="eyebrow">YOUR WORKSPACE</div><h1>Good to see you, {user.full_name.split(' ')[0]}.</h1><p>Here is a current snapshot of your rental management activity.</p></div><div className="welcome-date">SRIMS <span>·</span> {user.role}</div></div>
      <div className="stat-grid">{stats.map(([label, value, hint], index) => <article className="stat-card" key={label}><div className="stat-card-top"><span>{label}</span><i>{['◫','⌂','↔','৳'][index]}</i></div><strong>{Number(value).toLocaleString()}</strong><small>{hint}</small></article>)}</div>
      <div className="overview-grid"><section className="panel welcome-panel"><div className="eyebrow">SRIMS WORKFLOW</div><h2>Keep rental information <em>connected.</em></h2><p>Use the workspace to keep property ownership, tenancy, agreements, rent payments, utility bills, identity verification, and complaints organized in one relational database.</p><div className="welcome-tags"><span>Centralized records</span><span>Role-based access</span><span>Activity tracking</span></div></section><section className="panel quick-panel"><div className="panel-heading"><div><h2>Quick access</h2><p>Go to a workspace area</p></div></div><div className="quick-list">{shortcuts.map((item) => <Link href={item.href} key={item.href} className="quick-link"><span className="quick-icon">{item.icon}</span><span><b>{item.title}</b><small>{item.desc}</small></span><i>↗</i></Link>)}</div></section></div>
      <div className="overview-footnote">The dashboard figures are calculated from the database records currently accessible to your role.</div>
    </div>
  );
}
