'use client';

import { useCallback, useEffect, useState } from 'react';

function displayValue(value) {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return JSON.stringify(value);
  if (typeof value === 'number' && Number.isInteger(value)) return value.toLocaleString();
  return String(value);
}

function statusClass(value) {
  const text = String(value || '').toLowerCase();
  if (['paid','active','verified','resolved','available'].includes(text)) return 'badge-success';
  if (['pending','submitted','in_review','unpaid','occupied'].includes(text)) return 'badge-warning';
  if (['rejected','cancelled','overdue','inactive','maintenance'].includes(text)) return 'badge-danger';
  return 'badge-neutral';
}

async function fetchResourceData(type) {
  const [meResponse, response] = await Promise.all([
    fetch('/api/auth/me'),
    fetch(`/api/resources?type=${encodeURIComponent(type)}`),
  ]);
  const me = await meResponse.json();
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Unable to load records.');
  return { user: me.user || null, rows: data.data || [] };
}

export default function ResourceManager({
  type, title, description, fields = [], columns = [], idKey = 'id', createRoles = [], actionField = null, actionRoles = [], emptyText = 'No records found.',
}) {
  const [rows, setRows] = useState([]);
  const [values, setValues] = useState({});
  const [actionValues, setActionValues] = useState({});
  const [noteValues, setNoteValues] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const [user, setUser] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { user: loadedUser, rows: loadedRows } = await fetchResourceData(type);
      setUser(loadedUser);
      setRows(loadedRows);
    } catch (error) { setNotice({ kind: 'error', text: error.message }); }
    finally { setLoading(false); }
  }, [type]);

  useEffect(() => {
    let active = true;

    fetchResourceData(type)
      .then(({ user: loadedUser, rows: loadedRows }) => {
        if (!active) return;
        setUser(loadedUser);
        setRows(loadedRows);
      })
      .catch((error) => {
        if (active) setNotice({ kind: 'error', text: error.message });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [type]);

  function updateField(name, value) { setValues((old) => ({ ...old, [name]: value })); }

  async function createRecord(event) {
    event.preventDefault(); setSaving(true); setNotice(null);
    try {
      const response = await fetch(`/api/resources?type=${encodeURIComponent(type)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to save this record.');
      setValues({}); setNotice({ kind: 'success', text: data.message || 'Record saved successfully.' }); await load();
    } catch (error) { setNotice({ kind: 'error', text: error.message }); }
    finally { setSaving(false); }
  }

  async function updateRecord(row) {
    const id = row[idKey];
    const value = actionValues[id];
    if (value === undefined) { setNotice({ kind: 'error', text: 'Choose an update value first.' }); return; }
    setNotice(null);
    try {
      const payload = { id, [actionField.name]: value };
      if (actionField.noteName) payload[actionField.noteName] = noteValues[id] || '';
      const response = await fetch(`/api/resources?type=${encodeURIComponent(type)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Update failed.');
      setNotice({ kind: 'success', text: data.message || 'Record updated.' }); await load();
    } catch (error) { setNotice({ kind: 'error', text: error.message }); }
  }

  const canCreate = user && createRoles.includes(user.role) && fields.length > 0;
  const canAct = user && actionField && actionRoles.includes(user.role);
  const visibleColumns = columns.length ? columns : (rows[0] ? Object.keys(rows[0]).filter((key) => !['password_hash'].includes(key)).slice(0, 7) : []);

  return (
    <div className="resource-page">
      <div className="page-heading"><div><div className="eyebrow">SRIMS RECORDS</div><h1>{title}</h1><p>{description}</p></div><div className="page-heading-mark">{type === 'properties' ? '⌂' : type === 'payments' ? '৳' : '▤'}</div></div>
      {notice && <div className={`alert ${notice.kind === 'error' ? 'alert-error' : 'alert-success'}`}>{notice.text}</div>}

      {canCreate && <section className="panel form-panel"><div className="panel-heading"><div><h2>Add new record</h2><p>Complete the required fields below.</p></div><span className="panel-step">NEW ENTRY</span></div><form className="resource-form" onSubmit={createRecord}>
        {fields.map((field) => <label key={field.name} className={field.wide ? 'field-wide' : ''}>{field.label}{field.optional && <span className="optional">Optional</span>}
          {field.type === 'textarea' ? <textarea value={values[field.name] || ''} onChange={(e) => updateField(field.name, e.target.value)} placeholder={field.placeholder || ''} required={!field.optional} rows={3}/>
            : field.type === 'select' ? <select value={values[field.name] ?? field.defaultValue ?? ''} onChange={(e) => updateField(field.name, e.target.value)} required={!field.optional}><option value="">Select {field.label.toLowerCase()}</option>{field.options.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}</select>
            : <input type={field.type || 'text'} value={values[field.name] || ''} onChange={(e) => updateField(field.name, e.target.value)} placeholder={field.placeholder || ''} required={!field.optional} min={field.min} step={field.step} maxLength={field.maxLength}/>}</label>)}
        <div className="form-actions"><button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save record'} <span>↗</span></button><span>Changes are saved to the SRIMS database.</span></div>
      </form></section>}

      <section className="panel table-panel"><div className="panel-heading"><div><h2>Records</h2><p>{rows.length} record{rows.length === 1 ? '' : 's'} available in this view</p></div><button className="button button-light button-small" onClick={load} disabled={loading}>↻ Refresh</button></div>
        {loading ? <div className="table-state">Loading records…</div> : rows.length === 0 ? <div className="empty-state"><span>⌂</span><b>No records yet</b><p>{emptyText}</p></div> : <div className="table-scroll"><table className="data-table"><thead><tr>{visibleColumns.map((column) => <th key={column}>{column.replaceAll('_', ' ')}</th>)}{canAct && <th>Update</th>}</tr></thead><tbody>{rows.map((row, index) => <tr key={row[idKey] ?? index}>{visibleColumns.map((column) => <td key={column}>{column.toLowerCase().includes('status') ? <span className={`data-badge ${statusClass(row[column])}`}>{displayValue(row[column]).replaceAll('_', ' ')}</span> : <span className="cell-value">{displayValue(row[column])}</span>}</td>)}{canAct && <td className="action-cell"><div className="row-action"><select value={actionValues[row[idKey]] ?? ''} onChange={(e) => setActionValues((old) => ({ ...old, [row[idKey]]: actionField.valueType === 'boolean' ? e.target.value === 'true' : e.target.value }))}><option value="">Select</option>{actionField.options.map((opt) => <option value={String(opt.value)} key={String(opt.value)}>{opt.label}</option>)}</select>{actionField.noteName && <input value={noteValues[row[idKey]] || ''} onChange={(e) => setNoteValues((old) => ({ ...old, [row[idKey]]: e.target.value }))} placeholder="Admin note (optional)"/>}<button className="mini-action" onClick={() => updateRecord(row)}>Save</button></div></td>}</tr>)}</tbody></table></div>}
      </section>
      <p className="data-note">Access is controlled by account role. Only records authorized for your account are displayed.</p>
    </div>
  );
}
