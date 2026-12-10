'use client';
import { ReactNode, useEffect, useState } from 'react';
import Icon from './Icon';
import { HOUSE_COLOR, initials } from '@/lib/data';

export function Chip({ tone = 'muted', children }: { tone?: string; children: ReactNode }) {
  return <span className={`chip t-${tone}`}>{children}</span>;
}

export function House({ h }: { h: string }) {
  return (
    <span className="house">
      <i style={{ background: HOUSE_COLOR[h] }} />
      {h}
    </span>
  );
}

export function Avatar({ name, color, size = 36, src }: { name: string; color?: string; size?: number; src?: string | null }) {
  if (src) return <img className="avatar" src={src} alt={name || ''} style={{ width: size, height: size, objectFit: 'cover' }} />;
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38, background: color || 'var(--brand)' }}>
      {initials(name || '?')}
    </span>
  );
}

export type RibbonAction = { label: string; icon?: string; onClick: () => void; primary?: boolean; disabled?: boolean; hide?: boolean };

export function Ribbon({ actions, right }: { actions: RibbonAction[]; right?: ReactNode }) {
  return (
    <div className="ribbon" role="toolbar">
      {actions
        .filter((a) => !a.hide)
        .map((a) => (
          <button key={a.label} className={`rb ${a.primary ? 'rb-pri' : ''}`} onClick={a.onClick} disabled={a.disabled}>
            {a.icon && <Icon n={a.icon} s={18} />}
            <span>{a.label}</span>
          </button>
        ))}
      <div className="rb-gap" />
      {right}
    </div>
  );
}

export type Folder = { id: string; label: string; count?: number; icon?: string; group?: string; color?: string };

/**
 * Mail-client style workspace: folders | list | reading pane.
 * On narrow screens the folders become a chip row and the reading pane slides over the list.
 */
export function Workspace({
  folders,
  folder,
  onFolder,
  list,
  reading,
  hasSelection,
  onBack,
  listTitle,
  listTools,
}: {
  folders: Folder[];
  folder: string;
  onFolder: (id: string) => void;
  list: ReactNode;
  reading: ReactNode;
  hasSelection: boolean;
  onBack: () => void;
  listTitle?: ReactNode;
  listTools?: ReactNode;
}) {
  const groups: Record<string, Folder[]> = {};
  folders.forEach((f) => (groups[f.group || ''] ||= []).push(f));
  return (
    <div className={`ws ${hasSelection ? 'ws-sel' : ''} ${list === null ? 'ws-nolist' : ''}`}>
      <nav className="ws-folders" aria-label="Folders">
        {Object.entries(groups).map(([g, fs]) => (
          <div key={g} className="fgroup">
            {g && <div className="fgroup-h">{g}</div>}
            {fs.map((f) => (
              <button key={f.id} className={`folder ${f.id === folder ? 'on' : ''}`} onClick={() => onFolder(f.id)}>
                {f.color ? <i className="fdot" style={{ background: f.color }} /> : <Icon n={f.icon || 'folder'} s={17} />}
                <span className="fl">{f.label}</span>
                {f.count != null && f.count > 0 && <span className="fc">{f.count}</span>}
              </button>
            ))}
          </div>
        ))}
      </nav>
      <section className="ws-list" aria-label="List">
        {(listTitle || listTools) && (
          <div className="ws-list-h">
            <div className="ws-list-t">{listTitle}</div>
            {listTools}
          </div>
        )}
        <div className="ws-list-b">{list}</div>
      </section>
      <section className="ws-read" aria-label="Details">
        <button className="ws-back" onClick={onBack}>
          <Icon n="back" s={18} /> Back
        </button>
        {reading}
      </section>
    </div>
  );
}

export function Empty({ icon = 'folder', title, text }: { icon?: string; title: string; text?: string }) {
  return (
    <div className="empty">
      <span className="empty-i">
        <Icon n={icon} s={28} />
      </span>
      <b>{title}</b>
      {text && <p>{text}</p>}
    </div>
  );
}

export function Field({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <label className={`field ${wide ? 'wide' : ''}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}

export function Seg({ value, options, onChange, size }: { value: string; options: { v: string; label: string; tone?: string }[]; onChange: (v: string) => void; size?: 'sm' }) {
  return (
    <div className={`seg ${size === 'sm' ? 'seg-sm' : ''}`} role="radiogroup">
      {options.map((o) => (
        <button key={o.v} role="radio" aria-checked={value === o.v} className={`${value === o.v ? 'on t-' + (o.tone || 'brand') : ''}`} onClick={() => onChange(o.v)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Meter({ value, tone = 'brand' }: { value: number; tone?: string }) {
  return (
    <span className="meter">
      <i className={`m-${tone}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </span>
  );
}

export function Confirm({ label, confirmLabel = 'Tap again to confirm', onConfirm, className = 'btn' }: { label: string; confirmLabel?: string; onConfirm: () => void; className?: string }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3500);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      className={`${className} ${armed ? 'btn-danger' : ''}`}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else setArmed(true);
      }}
    >
      {armed ? confirmLabel : label}
    </button>
  );
}

export function StudentPicker({ students, value, onChange, id = 'stu-pick' }: { students: any[]; value: string; onChange: (id: string) => void; id?: string }) {
  const [q, setQ] = useState('');
  const sel = students.find((s) => s.id === value);
  const res = q.length < 1 ? [] : students.filter((s) => (s.name + ' ' + s.id + ' ' + s.cls).toLowerCase().includes(q.toLowerCase())).slice(0, 6);
  if (sel)
    return (
      <div className="picked">
        <Avatar name={sel.name} color={HOUSE_COLOR[sel.house]} size={30} />
        <span>
          <b>{sel.name}</b>
          <small>
            {sel.id} · Grade {sel.cls}
          </small>
        </span>
        <button type="button" className="icon-btn" aria-label="Change student" onClick={() => onChange('')}>
          <Icon n="x" s={16} />
        </button>
      </div>
    );
  return (
    <div className="picker">
      <input id={id} className="input" placeholder="Type a name, ID or grade" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
      {res.length > 0 && (
        <div className="picker-res">
          {res.map((s) => (
            <button type="button" key={s.id} onClick={() => { onChange(s.id); setQ(''); }}>
              <Avatar name={s.name} color={HOUSE_COLOR[s.house]} size={26} />
              <span>
                {s.name} <small>· {s.id} · {s.cls}</small>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Switch({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="switch-row">
      <span>
        <b>{label}</b>
        {hint && <small>{hint}</small>}
      </span>
      <button type="button" role="switch" aria-checked={on} className={`switch ${on ? 'on' : ''}`} onClick={() => onChange(!on)}>
        <i />
      </button>
    </label>
  );
}

// Shrinks a photo in the browser before it is stored, so the sample workspace stays light.
export function readPhoto(file: File, max = 720): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.7));
    };
    img.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
    img.src = url;
  });
}
