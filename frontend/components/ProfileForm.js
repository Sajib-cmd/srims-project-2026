'use client';

import { useEffect, useState } from 'react';

export default function ProfileForm() {
  const [profile, setProfile] = useState({ full_name: '', email: '', phone: '', role: '', date_of_birth: '', present_address: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [otpCode, setOtpCode] = useState('');
  const [otpBusy, setOtpBusy] = useState(false);

  useEffect(() => {
    fetch('/api/profile').then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load profile.');
      setProfile((old) => ({ ...old, ...data.user, date_of_birth: data.user.date_of_birth ? String(data.user.date_of_birth).slice(0, 10) : '' }));
    }).catch((error) => setMessage({ error: true, text: error.message })).finally(() => setLoading(false));
  }, []);

  function change(event) { setProfile((old) => ({ ...old, [event.target.name]: event.target.value })); }
  async function otpAction(path, payload = {}) {
    setOtpBusy(true); setMessage(null);
    try {
      const response = await fetch(`/api/otp/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || 'OTP request failed.');
      setMessage({ error: false, text: data.message });
      if (path === 'verify') { const updated = await fetch('/api/profile').then((r) => r.json()); setProfile((old) => ({ ...old, phone_verification_status: updated.user.phone_verification_status, phone_verified_at: updated.user.phone_verified_at })); setOtpCode(''); }
    } catch (error) { setMessage({ error: true, text: error.message }); }
    finally { setOtpBusy(false); }
  }

  async function submit(event) {
    event.preventDefault(); setSaving(true); setMessage(null);
    try {
      const response = await fetch('/api/profile', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(profile) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Update failed.');
      setMessage({ error: false, text: data.message });
    } catch (error) { setMessage({ error: true, text: error.message }); }
    finally { setSaving(false); }
  }

  return <div className="resource-page"><div className="page-heading"><div><div className="eyebrow">ACCOUNT SETTINGS</div><h1>My profile</h1><p>Maintain the contact and profile information associated with your SRIMS account.</p></div><div className="page-heading-mark">◎</div></div>{message && <div className={`alert ${message.error ? 'alert-error' : 'alert-success'}`}>{message.text}</div>}<section className="panel"><div className="panel-heading"><div><h2>Personal information</h2><p>Account role: {profile.role || '—'}</p></div></div>{loading ? <div className="table-state">Loading profile…</div> : <form className="resource-form" onSubmit={submit}><label>Full name<input name="full_name" value={profile.full_name || ''} onChange={change} required maxLength={150}/></label><label>Email address<input value={profile.email || ''} disabled/><small className="field-help">Email address is used as the account login ID.</small></label><label>Phone number<input name="phone" value={profile.phone || ''} onChange={change} maxLength={25} placeholder="+8801XXXXXXXXX"/><small className="field-help">Save the phone number before requesting OTP verification.</small></label>{profile.role === 'TENANT' && <><label>Date of birth<input type="date" name="date_of_birth" value={profile.date_of_birth || ''} onChange={change}/></label><label className="field-wide">Present address<textarea name="present_address" value={profile.present_address || ''} onChange={change} rows={3}/></label></>}{profile.role === 'LANDLORD' && <div className="field-wide verification-note">Landlord verification status: <b>{profile.verification_status || 'PENDING'}</b>. Submit an identity verification request from the Identity Verification section.</div>}<div className="field-wide phone-verification"><div><b>Phone OTP verification</b><span>Status: {profile.phone_verification_status || 'NOT_STARTED'}</span></div><button className="button button-light button-small" type="button" onClick={() => otpAction('request')} disabled={otpBusy || !profile.phone}>Request OTP</button><label>6-digit code<input value={otpCode} onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0,6))} inputMode="numeric" maxLength={6} placeholder="Enter OTP from server terminal (development)"/></label><button className="button button-primary button-small" type="button" onClick={() => otpAction('verify', { code: otpCode })} disabled={otpBusy || otpCode.length !== 6}>Verify phone</button><small className="field-help">Development mode only: the demo code is printed in the Node.js server terminal. Production SMS delivery needs an SMS gateway.</small></div><div className="form-actions"><button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button><span>Personal information is stored in the SRIMS Users and role-specific profile tables.</span></div></form>}</section></div>;
}
