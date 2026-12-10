'use client';
import { useEffect, useState } from 'react';
import { Avatar } from './ui';
import { HOUSE_COLOR, cardToken } from '@/lib/data';
import { cardPayload, qrDataUrl } from '@/lib/io';

export const TEMPLATES = [
  { id: 'classic', label: 'Classic landscape' },
  { id: 'band', label: 'House band' },
  { id: 'portrait', label: 'Portrait' },
];

/** ID card with a real QR code. The code holds only a SHA-256 token, never personal details. */
export default function IdCard({ person, school, year, template = 'classic' }: { person: any; school: string; year: string; template?: string }) {
  const [qr, setQr] = useState('');
  const [token, setToken] = useState('');
  useEffect(() => {
    let live = true;
    cardToken(person.id).then(async (t) => {
      if (!live) return;
      setToken(t);
      setQr(await qrDataUrl(cardPayload(t)));
    }).catch(() => {});
    return () => { live = false; };
  }, [person.id]);
  const staff = !person.cls;
  const hc = staff ? 'var(--bar)' : HOUSE_COLOR[person.house];
  const lines = staff
    ? [person.title, `Staff ID ${person.login}`]
    : [`${person.id} · Grade ${person.cls} · Roll ${person.roll}`, `${person.house} house · ${person.blood}`];

  return (
    <div className={`idcard tpl-${template}`} style={{ ['--hc' as any]: hc }}>
      <div className="idc-l">
        <Avatar name={person.name} src={person.photo} size={template === 'portrait' ? 78 : 64} color="rgba(0,0,0,.18)" />
      </div>
      <div className="idc-r">
        <div className="idc-school">
          {school}
          <br />
          <span style={{ fontWeight: 500, color: '#4f5e57' }}>{staff ? 'Staff' : 'Student'} identity card · {year}</span>
        </div>
        <div>
          <div className="idc-name">{person.name}</div>
          <div className="idc-meta">
            {lines.map((l) => <span key={l}>{l}<br /></span>)}
            Valid to 31 Mar 2027
          </div>
        </div>
      </div>
      {qr ? <img className="idc-qr" src={qr} alt="Card QR code" /> : <span className="idc-qr" />}
      <span className="sr">{token}</span>
    </div>
  );
}
