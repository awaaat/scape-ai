'use client';
import { useState } from 'react';

const field = { width: '100%', padding: '12px 14px', borderRadius: 10, border: '1px solid rgba(255,255,255,.18)', background: 'rgba(255,255,255,.04)', color: 'inherit', font: 'inherit', marginTop: 6, boxSizing: 'border-box' };
const label = { display: 'block', fontSize: 14, marginTop: 14 };

export default function SolutionLeadForm({ slug, title }) {
  const [state, setState] = useState('idle');

  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const payload = {
      name: f.get('name'), email: f.get('email'), company: f.get('company'),
      time: f.get('time'), msg: f.get('msg'),
      source: `solution:${slug}`, opts: [title],
    };
    setState('sending');
    try {
      const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!r.ok) throw new Error('request failed');
      form.reset();
      setState('done');
    } catch {
      setState('error');
    }
  }

  if (state === 'done') {
    return (
      <div style={{ padding: 28, border: '1px solid rgba(255,255,255,.18)', borderRadius: 14, flex: '1 1 340px' }}>
        <h3 style={{ marginTop: 0 }}>Thanks, we have your request.</h3>
        <p>An engineer will reply within 24 hours with a written plan.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} style={{ flex: '1 1 340px', minWidth: 0 }}>
      <label style={label}>Name<input name="name" required style={field} /></label>
      <label style={label}>Work email<input name="email" type="email" required style={field} /></label>
      <label style={label}>Company<input name="company" style={field} /></label>
      <label style={label}>Timeline
        <select name="time" defaultValue="Not sure" style={field}>
          <option>Within 1 month</option>
          <option>1 to 3 months</option>
          <option>3 months or more</option>
          <option>Not sure</option>
        </select>
      </label>
      <label style={label}>What problem should it solve?<textarea name="msg" rows={4} style={field} /></label>
      <button className="btn p" type="submit" disabled={state === 'sending'} style={{ marginTop: 18 }}>
        {state === 'sending' ? 'Sending…' : 'Request my written plan'}
      </button>
      {state === 'error' && (
        <p style={{ color: '#ff8a8a', marginTop: 12 }}>
          Something went wrong. Please email info@scapedatasolutions.com instead.
        </p>
      )}
    </form>
  );
}
