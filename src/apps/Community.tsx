'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import Icon from '@/components/Icon';
import { Avatar, Chip, Field, Ribbon, Workspace, readPhoto } from '@/components/ui';
import { fmtStamp, nowStamp } from '@/lib/data';
import { FEEDS } from '@/lib/extras';

export default function Community() {
  const { d, me, update, can, emp, showToast } = useStore();
  const [feed, setFeed] = useState('operations');
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState('');
  const [year, setYear] = useState('');
  const [pic, setPic] = useState('');
  const [newAlbum, setNewAlbum] = useState(false);
  const [openAlbum, setOpenAlbum] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState('');
  const folders = FEEDS.map((f) => ({ id: f.id, label: f.label, icon: f.id === 'celebrations' ? 'calendar' : f.id === 'achievements' ? 'reports' : f.id === 'duty' ? 'dutylog' : 'home', group: 'Community', count: f.id === 'celebrations' ? d.albums.length : d.posts.filter((p) => p.feed === f.id).length }));
  const cur = FEEDS.find((f) => f.id === feed);
  const posts = d.posts.filter((p) => p.feed === feed).sort((a, b) => b.at.localeCompare(a.at));
  const albums = d.albums.filter((a) => !year || a.year === year);

  const post = (e: any) => {
    e.preventDefault();
    if (!text.trim()) return;
    update((x) => { x.posts.push({ id: 'PO-' + Date.now(), feed, by: me.id, at: nowStamp(), text: text.trim(), likes: 0, photos: photo ? 1 : 0, pic } as any); }, { area: 'Community', what: `Posted in ${cur.label}` });
    setText(''); setPhoto(''); setPic('');
    showToast('Posted');
  };

  return (
    <div className="page">
      <Ribbon actions={[{ label: 'New album', icon: 'plus', primary: true, onClick: () => { setFeed('celebrations'); setNewAlbum(true); setOpenAlbum(null); }, hide: !can('post') }]} right={<span className="muted" style={{ fontSize: 13.5 }}>{cur.hint}</span>} />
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
              newAlbum ? <AlbumForm onDone={(id: string) => { setNewAlbum(false); setOpenAlbum(id); }} onCancel={() => setNewAlbum(false)} /> :
              openAlbum ? (() => {
                const a: any = d.albums.find((x) => x.id === openAlbum);
                if (!a) return null;
                return (
                  <>
                    <button className="link" onClick={() => setOpenAlbum(null)} style={{ marginBottom: 10 }}>← All albums</button>
                    <h3 style={{ font: '600 20px var(--display)' }}>{a.title}</h3>
                    <p className="muted" style={{ fontSize: 13.5, marginBottom: 14 }}>{a.kind} · {a.year} · {a.pics?.length || a.photos} photos{a.by ? ` · by ${emp(a.by)?.name}` : ''}</p>
                    {a.pics?.length ? (
                      <div className="photos">{a.pics.map((src: string, i: number) => <img key={i} src={src} alt={`${a.title} ${i + 1}`} onClick={() => setLightbox(src)} style={{ cursor: 'zoom-in' }} />)}</div>
                    ) : <p className="muted">This sample album has no real photos.</p>}
                    {can('post') && (
                      <label className="btn" style={{ marginTop: 12, width: 'fit-content' }}><Icon n="plus" s={16} /> Add photos<input type="file" accept="image/*" multiple hidden onChange={async (e) => { const files = Array.from(e.target.files || []).slice(0, 12); const urls = await Promise.all(files.map((f) => readPhoto(f, 900))); update((x: any) => { const al = x.albums.find((v: any) => v.id === a.id); al.pics = [...(al.pics || []), ...urls]; al.photos = al.pics.length; }, { area: 'Community', what: `Added ${urls.length} photos to ${a.title}` }); }} /></label>
                    )}
                  </>
                );
              })() : (
              <>
                <div className="toolrow" style={{ marginBottom: 16 }}>
                  {['', '2026–27', '2025–26'].map((y) => <button key={y} className={`btn ${year === y ? 'btn-pri' : ''}`} style={{ height: 32 }} onClick={() => setYear(y)}>{y || 'All years'}</button>)}
                </div>
                <div className="cards" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))' }}>
                  {albums.map((a: any) => (
                    <button key={a.id} className="rcard" style={{ padding: 0, overflow: 'hidden', textAlign: 'left', cursor: 'pointer' }} onClick={() => setOpenAlbum(a.id)}>
                      {a.pics?.length ? <img src={a.pics[0]} alt="" style={{ height: 110, width: '100%', objectFit: 'cover' }} /> : <div style={{ height: 110, background: `linear-gradient(135deg, ${a.cover}, color-mix(in srgb, ${a.cover} 55%, #fff))`, display: 'grid', placeItems: 'center', color: '#fff' }}><Icon n="calendar" s={32} /></div>}
                      <div style={{ padding: '10px 14px 14px', display: 'grid', gap: 4 }}>
                        <b>{a.title}</b>
                        <span className="muted" style={{ fontSize: 13 }}>{a.kind} · {a.year} · {a.pics?.length || a.photos} photos</span>
                      </div>
                    </button>
                  ))}
                </div>
              </>
              )
            ) : (
              <>
                {can('post') && (
                  <form className="panel" onSubmit={post} style={{ display: 'grid', gap: 10, marginBottom: 18 }}>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <Avatar name={me?.name} size={34} />
                      <textarea className="input" rows={2} placeholder={`Share an update in ${cur.label.toLowerCase()}`} value={text} onChange={(e) => setText(e.target.value)} aria-label="Post text" />
                    </div>
                    <div className="toolrow" style={{ justifyContent: 'space-between' }}>
                      <label className="btn" style={{ height: 34 }}><Icon n="plus" s={16} /> {photo || 'Add photo'}<input type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; setPhoto(f.name); setPic(await readPhoto(f, 900)); }} /></label>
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
                    {(p as any).pic ? <img src={(p as any).pic} alt="" style={{ borderRadius: 10, maxHeight: 360, objectFit: 'cover', cursor: 'zoom-in' }} onClick={() => setLightbox((p as any).pic)} /> : p.photos > 0 && <div style={{ height: 120, borderRadius: 10, background: 'linear-gradient(135deg, var(--brand-soft), var(--accent-soft))', display: 'grid', placeItems: 'center', color: 'var(--ink-3)', fontSize: 13 }}>{p.photos} photo{p.photos > 1 ? 's' : ''} (sample)</div>}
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
      {lightbox && <div className="scrim" onClick={() => setLightbox('')} style={{ placeItems: 'center' }}><img src={lightbox} alt="" style={{ maxWidth: '92vw', maxHeight: '86vh', borderRadius: 10 }} /></div>}
    </div>
  );
}

function AlbumForm({ onDone, onCancel }: any) {
  const { d, me, update, showToast } = useStore();
  const [f, setF] = useState({ title: '', kind: 'Cultural' });
  const [pics, setPics] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      if (!f.title.trim()) return;
      const id = 'AL-' + Date.now();
      update((x: any) => { x.albums.unshift({ id, title: f.title.trim(), kind: f.kind, year: d.school.year, photos: pics.length, cover: '#127a57', pics, by: me.id }); }, { area: 'Community', what: `Created album ${f.title.trim()}` });
      showToast('Album created');
      onDone(id);
    }}>
      <h3 style={{ font: '600 20px var(--display)', marginBottom: 12 }}>New album</h3>
      <div className="form">
        <Field label="Title" wide><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Children's day celebrations" required /></Field>
        <Field label="Kind"><select className="input" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{['Cultural', 'Sports', 'National day', 'Academic', 'House event', 'Excursion'].map((k) => <option key={k}>{k}</option>)}</select></Field>
        <Field label="Photos" wide>
          <label className="btn" style={{ width: 'fit-content' }}><Icon n="plus" s={16} /> {busy ? 'Reading…' : 'Choose photos'}<input type="file" accept="image/*" multiple hidden onChange={async (e) => { setBusy(true); const files = Array.from(e.target.files || []).slice(0, 12); const urls = await Promise.all(files.map((x) => readPhoto(x, 900))); setPics((p) => [...p, ...urls]); setBusy(false); }} /></label>
        </Field>
        {pics.length > 0 && <div className="photos" style={{ gridColumn: '1 / -1' }}>{pics.map((src, i) => <img key={i} src={src} alt={`Photo ${i + 1}`} />)}</div>}
        <p className="muted" style={{ fontSize: 13, gridColumn: '1 / -1' }}>Up to 12 photos at a time. Photos are resized and kept on this device until the backend is connected.</p>
        <div className="form-actions"><button type="button" className="btn" onClick={onCancel}>Cancel</button><button className="btn btn-pri">Create album</button></div>
      </div>
    </form>
  );
}
