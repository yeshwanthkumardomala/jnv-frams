'use client';
import { useEffect, useRef, useState } from 'react';
import { useStore } from '@/lib/store';
import Icon from '@/components/Icon';
import { Avatar, Field, Workspace, readPhoto } from '@/components/ui';
import { HOUSE_COLOR, fmtDate, fmtStamp, nowStamp, today } from '@/lib/data';

const CHANNELS = [
  { id: 'announcements', label: 'Announcements', hint: 'Principal and Vice Principal post here', group: 'School' },
  { id: 'general', label: 'General', hint: 'Everyone on campus', group: 'School' },
  { id: 'duty', label: 'Duty updates', hint: 'MOD, gate, rounds and handovers', group: 'School' },
  { id: 'mess', label: 'Mess and kitchen', hint: 'Menus, stock and meal updates', group: 'School' },
  { id: 'activities', label: 'Activities and sessions', hint: 'Session reports with photos', group: 'School' },
  { id: 'house-aravali', label: 'Aravali house', hint: 'House staff and matrons', group: 'Houses', color: HOUSE_COLOR.Aravali },
  { id: 'house-nilgiri', label: 'Nilgiri house', hint: 'House staff and matrons', group: 'Houses', color: HOUSE_COLOR.Nilgiri },
  { id: 'house-shivalik', label: 'Shivalik house', hint: 'House staff and matrons', group: 'Houses', color: HOUSE_COLOR.Shivalik },
  { id: 'house-udaygiri', label: 'Udaygiri house', hint: 'House staff and matrons', group: 'Houses', color: HOUSE_COLOR.Udaygiri },
];

export default function StaffRoom() {
  const { d, me, role, update, emp, showToast } = useStore();
  const [ch, setCh] = useState('general');
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [report, setReport] = useState(false);
  const [big, setBig] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const channel = CHANNELS.find((c) => c.id === ch)!;
  const msgs = d.chat.filter((m) => m.ch === ch).sort((a, b) => a.at.localeCompare(b.at));
  const canPost = ch !== 'announcements' || role === 'principal' || role === 'vp';
  const seen = (d as any).chatSeen?.[me?.id] || {};
  const folders = CHANNELS.map((c) => ({ id: c.id, label: c.label, group: c.group, color: (c as any).color, icon: c.id === 'activities' ? 'calendar' : c.id === 'announcements' ? 'bell' : 'desk', count: d.chat.filter((m) => m.ch === c.id && m.at > (seen[c.id] || '') && m.by !== me?.id).length }));

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
    update((x: any) => { x.chatSeen ||= {}; x.chatSeen[me.id] ||= {}; x.chatSeen[me.id][ch] = nowStamp(); });
  }, [ch, msgs.length]);

  const addPhotos = async (files: FileList | null) => {
    const list = Array.from(files || []).slice(0, 4 - photos.length);
    const urls = await Promise.all(list.map((f) => readPhoto(f, 900).catch(() => '')));
    setPhotos((p) => [...p, ...urls.filter(Boolean)]);
  };
  const send = (e: any) => {
    e.preventDefault();
    if (!text.trim() && photos.length === 0) return;
    update((x) => { x.chat.push({ id: 'M' + Date.now(), ch, by: me.id, at: nowStamp(), text: text.trim(), photos }); });
    setText('');
    setPhotos([]);
  };

  return (
    <div className="page">
      <Workspace
        folders={folders}
        folder={ch}
        onFolder={(c) => { setCh(c); setReport(false); }}
        hasSelection={true}
        onBack={() => {}}
        list={null}
        reading={
          <div className="chat">
            <div className="chat-h">
              <div>
                <b>{channel.label}</b>
                <small>{channel.hint}</small>
              </div>
              {ch === 'activities' && canPost && <button className="btn btn-pri" onClick={() => setReport(!report)}><Icon n="plus" s={16} /> Session report</button>}
            </div>
            <div className="chat-b">
              {report && <SessionReport onDone={() => setReport(false)} />}
              {msgs.length === 0 && <p className="muted pad">No messages yet. Start the conversation.</p>}
              {msgs.map((m, i) => {
                const mine = m.by === me?.id;
                const p = emp(m.by);
                const newDay = i === 0 || msgs[i - 1].at.slice(0, 10) !== m.at.slice(0, 10);
                return (
                  <div key={m.id}>
                    {newDay && <div className="chat-day"><span>{m.at.slice(0, 10) === today() ? 'Today' : fmtDate(m.at)}</span></div>}
                    <div className={`msg ${mine ? 'mine' : ''}`}>
                      {!mine && <Avatar name={p?.name} size={32} color={p?.house ? HOUSE_COLOR[p.house] : undefined} />}
                      <div className="bubble">
                        {!mine && <div className="msg-by">{p?.name} <span>· {p?.title}</span></div>}
                        {m.activity ? (
                          <div className="act">
                            <div className="act-tag"><Icon n="calendar" s={14} /> Session report</div>
                            <b>{m.activity.title}</b>
                            <div className="act-meta">{fmtDate(m.activity.date)} · {m.activity.time} · {m.activity.place} · {m.activity.participants} students</div>
                            <p>{m.activity.summary}</p>
                          </div>
                        ) : m.text && <p>{m.text}</p>}
                        {m.photos?.length > 0 && (
                          <div className="msg-photos">{m.photos.map((src: string, k: number) => <img key={k} src={src} alt="Shared photo" onClick={() => setBig(src)} />)}</div>
                        )}
                        <time>{m.at.slice(11, 16)}</time>
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>
            {canPost ? (
              <form className="composer" onSubmit={send}>
                {photos.length > 0 && (
                  <div className="comp-photos">
                    {photos.map((src, i) => (
                      <span key={i}><img src={src} alt="To send" /><button type="button" aria-label="Remove photo" onClick={() => setPhotos(photos.filter((_, k) => k !== i))}><Icon n="x" s={12} /></button></span>
                    ))}
                  </div>
                )}
                <div className="comp-row">
                  <label className="icon-btn" title="Add photos" aria-label="Add photos">
                    <Icon n="plus" s={20} />
                    <input type="file" accept="image/*" multiple hidden onChange={(e) => addPhotos(e.target.files)} />
                  </label>
                  <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder={`Message ${channel.label}`} aria-label="Message" />
                  <button className="btn btn-pri">Send</button>
                </div>
              </form>
            ) : <p className="muted pad" style={{ borderTop: '1px solid var(--line)' }}>Only the Principal and Vice Principal post announcements.</p>}
          </div>
        }
      />
      {big && <div className="scrim" onClick={() => setBig(null)} style={{ placeItems: 'center' }}><img src={big} alt="Shared photo, full size" style={{ maxWidth: '92vw', maxHeight: '86vh', borderRadius: 12 }} /></div>}
    </div>
  );

  function SessionReport({ onDone }: { onDone: () => void }) {
    const [f, setF] = useState({ title: '', date: today(), time: '', place: '', participants: '', summary: '' });
    const [ph, setPh] = useState<string[]>([]);
    return (
      <form className="panel" style={{ margin: 16 }} onSubmit={(e) => {
        e.preventDefault();
        if (!f.title.trim() || !f.summary.trim()) return showToast('Add a title and what happened');
        update((x) => { x.chat.push({ id: 'M' + Date.now(), ch: 'activities', by: me.id, at: nowStamp(), text: '', photos: ph, activity: { ...f, participants: Number(f.participants) || 0 } }); }, { area: 'Staff room', what: `Session report · ${f.title}` });
        showToast('Session report shared');
        onDone();
      }}>
        <h3 style={{ marginBottom: 12 }}>Session report</h3>
        <div className="form">
          <Field label="Activity" wide><input id="sr-title" className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="For example: Quiz on the solar system, grade 7" /></Field>
          <Field label="Date"><input id="sr-date" type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
          <Field label="Time"><input id="sr-time" className="input" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} placeholder="14:00–15:30" /></Field>
          <Field label="Place"><input id="sr-place" className="input" value={f.place} onChange={(e) => setF({ ...f, place: e.target.value })} /></Field>
          <Field label="Students taking part"><input id="sr-n" type="number" className="input" value={f.participants} onChange={(e) => setF({ ...f, participants: e.target.value })} /></Field>
          <Field label="What happened" wide><textarea id="sr-sum" className="input" rows={4} value={f.summary} onChange={(e) => setF({ ...f, summary: e.target.value })} /></Field>
          <div className="wide" style={{ gridColumn: '1/-1' }}>
            <label className="btn" style={{ width: 'fit-content' }}><Icon n="plus" s={16} /> Add photos ({ph.length}/6)<input type="file" accept="image/*" multiple hidden onChange={async (e) => { const fl = Array.from(e.target.files || []).slice(0, 6 - ph.length); const u = await Promise.all(fl.map((x) => readPhoto(x, 900).catch(() => ''))); setPh([...ph, ...u.filter(Boolean)]); }} /></label>
            {ph.length > 0 && <div className="msg-photos" style={{ marginTop: 10 }}>{ph.map((s, i) => <img key={i} src={s} alt="Session photo" />)}</div>}
          </div>
          <div className="form-actions"><button type="button" className="btn" onClick={onDone}>Cancel</button><button className="btn btn-pri">Share report</button></div>
        </div>
      </form>
    );
  }
}
