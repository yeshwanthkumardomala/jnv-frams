'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import * as cl from '@/lib/cloud';

/** Super admin sets the code that unlocks "Don't know your staff ID?" on the sign-in screen. */
export default function LookupCode() {
  const { cloud, update, showToast } = useStore();
  const live = cloud.on && !cloud.guest;
  const [v, setV] = useState('');
  const [show, setShow] = useState(false);
  const save = async () => {
    const c = v.trim();
    if (c.length < 4) return showToast('Use at least 4 characters.');
    if (live) { const r: any = await cl.client().rpc('set_lookup_code', { p_code: c }); if (r.error) return showToast('Could not save the code.'); }
    else update((x: any) => { x.lookupCode = c; }, { area: 'Sign-in', what: 'Staff ID search code changed' });
    setV(''); showToast('Staff ID search code saved');
  };
  return (
    <div className="panel" id="lookup-code">
      <div className="panel-h"><h2>Staff ID search code</h2></div>
      <p className="muted" style={{ margin: '0 0 8px' }}>People who forget their staff ID need this code to search for it on the sign-in screen. Share it only with staff. It starts as 0410, so change it when you are ready.</p>
      <div className="toolrow">
        <input id="lc-new" className="input" type={show ? 'text' : 'password'} inputMode="numeric" placeholder="New code" value={v} onChange={(e) => setV(e.target.value)} style={{ maxWidth: 180 }} aria-label="New code" />
        <button type="button" className="link" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
        <button id="lc-save" className="btn btn-pri" onClick={save}>Save code</button>
      </div>
    </div>
  );
}
