'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function AuthForm({ mode }) {
  const router = useRouter();
  const isRegister = mode === 'register';
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '', role: 'TENANT' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function update(event) { setForm((old) => ({ ...old, [event.target.name]: event.target.value })); }

  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      const response = await fetch(`/api/auth/${isRegister ? 'register' : 'login'}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'The request could not be completed.');
      router.push('/dashboard'); router.refresh();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return (
    <main className="auth-page">
      <div className="auth-decoration"><div className="auth-brand"><span className="brand-mark">S</span> SRIMS</div><div className="auth-quote"><span className="eyebrow">SMART RENTAL MANAGEMENT</span><h1>Make every rental record <em>count.</em></h1><p>One organized workspace for properties, people, agreements, and payments.</p></div><div className="auth-bottom">Academic DBMS Project · SRIMS</div></div>
      <section className="auth-content">
        <Link href="/" className="back-link">← Back to home</Link>
        <div className="auth-card">
          <span className="eyebrow">{isRegister ? 'JOIN THE PLATFORM' : 'WELCOME BACK'}</span>
          <h2>{isRegister ? 'Create your account' : 'Sign in to SRIMS'}</h2>
          <p className="auth-subtitle">{isRegister ? 'Choose your role to get started.' : 'Enter your account details to continue.'}</p>
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={submit} className="form-stack">
            {isRegister && <label>Full name<input name="full_name" value={form.full_name} onChange={update} placeholder="Your full name" required maxLength={150}/></label>}
            <label>Email address<input type="email" name="email" value={form.email} onChange={update} placeholder="name@example.com" required autoComplete="email"/></label>
            {isRegister && <label>Phone number <span className="optional">Optional</span><input name="phone" value={form.phone} onChange={update} placeholder="+8801XXXXXXXXX" maxLength={25}/></label>}
            <label>Password<input type="password" name="password" value={form.password} onChange={update} placeholder="At least 8 characters" required minLength={8} autoComplete={isRegister ? 'new-password' : 'current-password'}/></label>
            {isRegister && <label>Account type<select name="role" value={form.role} onChange={update}><option value="TENANT">Tenant</option><option value="LANDLORD">Landlord</option></select></label>}
            <button className="button button-primary button-large submit-button" type="submit" disabled={busy}>{busy ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'} <span>↗</span></button>
          </form>
          <div className="auth-switch">{isRegister ? 'Already registered?' : 'New to SRIMS?'} <Link href={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link></div>
          <div className="auth-security">Your password is stored as a secure hash. SRIMS uses role-based access controls.</div>
        </div>
      </section>
    </main>
  );
}
