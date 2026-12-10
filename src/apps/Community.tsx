'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import Icon from '@/components/Icon';
import { Avatar, Chip, Ribbon, Workspace } from '@/components/ui';
import { fmtStamp, nowStamp } from '@/lib/data';
import { FEEDS } from '@/lib/extras';

export default function Community() {
  const { d, me, update, can, emp, showToast } = useStore();
  const [feed, setFeed] = useState('operations');
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState('');
  const [year, setYear] = useState('');
  const folders = FEEDS.map((f) => ({ id: f.id, label: f.label, icon: f.id === 'celebrations' ? 'calendar' : f.id === 'achievements' ? 'reports' : f.id === 'duty' ? 'dutylog' : 'home', group: 'Community', count: f.id === 'celebrations' ? d.albums.length : d.posts.filter((p) => p.feed === f.id).length }));
  const cur = FEEDS.find((f) => f.id === feed);
  const posts = d.posts.filter((p) => p.feed === feed).sort((a, b) => b.at.localeCompare(a.at));
  const albums = d.albums.filter((a) => !year || a.year === year);

  const post = (e: any) => {
    e.preventDefault();
    if (!text.trim()) return;
    update((x) => { x.posts.push({ id: 'PO-' + Date.now(), feed, by: me.id, at: nowStamp(), text: text.trim(), likes: 0, photos: photo ? 1 : 0 }); }, { area: 'Community', what: `Posted in ${cur.label}` });
    setText(''); setPhoto('');
    showToast('Posted');
  };

  return (
    <div className="page">
      <Ribbon actions={[]} right={<span className="muted" style={{ fontSize: 13.5 }}>{cur.hint}</span>} />
      <Workspace
        folders={folders}
        folder={feed}
        onFolder={setFeed}
        hasSelection={true}
        onBack={() => {}}
        list={null}
        reading={
          <div className="read" style={{ maxWidth: 760 }}>
            <h2 style={{ marginBottom: 14 }}>{cur.label}</h2>
            {feed === 'celebrations' ? (
              <>
                <div className="toolrow" style={{ marginBottom: 16 }}>
                  {['', '2026–27', '2025–26'].map((y) => <button key={y} className={`btn ${year === y ? 'btn-pri' : ''}`} style={{ height: 32 }} onClick={() => setYear(y)}>{y || 'All years'}</button>)}
                </div>
                <div className="cards" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))' }}>
                  {albums.map((a) => (
                    <article key={a.id} className="rcard" style={{ padding: 0, overflow: 'hidden' }}>
                      <div style={{ height: 110, background: `linear-gradient(135deg, ${a.cover}, color-mix(in srgb, ${a.cover} 55%, #fff))`, display: 'grid', placeItems: 'center', color: '#fff' }}><Icon n="calendar" s={32} /></div>
                      <div style={{ padding: '10px 14px 14px', display: 'grid', gap: 4 }}>
                        <b>{a.title}</b>
                        <span className="muted" style={{ fontSize: 13 }}>{a.kind} · {a.year} · {a.photos} photos</span>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            ) : (
              <>
                {can('post') && (
                  <form className="panel" onSubmit={post} style={{ display: 'grid', gap: 10, marginBottom: 18 }}>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <Avatar name={me?.name} size={34} />
                      <textarea className="input" rows={2} placeholder={`Share an update in ${cur.label.toLowerCase()}`} value={text} onChange={(e) => setText(e.target.value)} aria-label="Post text" />
                    </div>
                    <div className="toolrow" style={{ justifyContent: 'space-between' }}>
                      <label className="btn" style={{ height: 34 }}><Icon n="plus" s={16} /> {photo || 'Add photo'}<input type="file" accept="image/*" hidden onChange={(e) => setPhoto(e.target.files?.[0]?.name || '')} /></label>
                      <button className="btn btn-pri" style={{ height: 34 }}>Post</button>
                    </div>
                  </form>
                )}
                {posts.length === 0 && <p className="muted">No posts yet.</p>}
                {posts.map((p) => (
                  <article key={p.id} className="panel" style={{ marginBottom: 12, display: 'grid', gap: 10 }}>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <Avatar name={emp(p.by)?.name} size={34} />
                      <span style={{ display: 'grid', lineHeight: 1.3 }}><b>{emp(p.by)?.name}</b><small className="muted">{emp(p.by)?.title} · {fmtStamp(p.at)}</small></span>
                    </div>
                    <p style={{ fontSize: 15 }}>{p.text}</p>
                    {p.photos > 0 && <div style={{ height: 120, borderRadius: 10, background: 'linear-gradient(135deg, var(--brand-soft), var(--accent-soft))', display: 'grid', placeItems: 'center', color: 'var(--ink-3)', fontSize: 13 }}>{p.photos} photo{p.photos > 1 ? 's' : ''} (sample)</div>}
                    <div className="toolrow">
                      <button className="btn" style={{ height: 32 }} onClick={() => update((x) => { x.posts.find((q) => q.id === p.id).likes++; })}>Appreciate · {p.likes}</button>
                      {feed === 'achievements' && <Chip tone="ok">Verified</Chip>}
                    </div>
                  </article>
                ))}
              </>
            )}
          </div>
        }
      />
    </div>
  );
}
