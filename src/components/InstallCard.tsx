'use client';
import { useEffect, useState } from 'react';
import Icon from './Icon';

/** Install the app on the phone or computer. Lives in All apps; hidden once the app is already installed. */
export default function InstallCard() {
  const [ev, setEv] = useState(false);
  const [standalone, setStandalone] = useState(false);
  const [how, setHow] = useState(false);
  useEffect(() => {
    const f = () => setEv(!!(window as any).__nivasInstall);
    f(); window.addEventListener('nivas-install', f);
    try { setStandalone(matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true); } catch {}
    return () => window.removeEventListener('nivas-install', f);
  }, []);
  if (standalone) return null;
  const go = async () => { const e = (window as any).__nivasInstall; if (!e) return setHow(true); e.prompt(); await e.userChoice; (window as any).__nivasInstall = null; setEv(false); };
  return (
    <div className="install-card" id="install-card">
      <div><b>Install Nivas</b><small>Opens full screen and keeps working without a connection.</small></div>
      <button id="install-btn" type="button" className="btn btn-pri" onClick={go}>{ev ? 'Install' : 'How to install'}</button>
      {how && (
        <div className="install-how">
          <button type="button" className="icon-btn" style={{ float: 'right' }} onClick={() => setHow(false)} aria-label="Close"><Icon n="x" /></button>
          <p><b>Android.</b> Open this page in <b>Chrome</b> itself, not inside another app. Tap ⋮ then <b>Install app</b> or <b>Add to Home screen</b>.</p>
          <p><b>iPhone (Safari).</b> Tap Share, then Add to Home Screen.</p>
          <p><b>Computer (Chrome or Edge).</b> Use the install icon at the right end of the address bar.</p>
        </div>
      )}
    </div>
  );
}
