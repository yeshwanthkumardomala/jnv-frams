'use client';
// Super admin → School and lists → Campus boundary. The Super admin or the school admin walks the
// campus fence with a phone and adds each corner. Staff check-ins and duty photos are then checked against it.
import { Component, ReactNode, useMemo, useState, useSyncExternalStore } from 'react';
import { useStore } from '@/lib/store';
import { Chip, Confirm, Field } from '@/components/ui';
import { Campus, DEFAULT_BUFFER, Fix, Pt, UNCLEAR_M, classify, geoLabel, geoTone, getFix, hasCampus, isGeoTeam, mapLink } from '@/lib/geo';
import { nowStamp } from '@/lib/data';

// The draft (corners added but not saved yet) lives outside the component. The Super admin page can redraw this
// section from scratch while a location reading is still running (for example when a sync finishes), and the
// corners added so far must not be lost when that happens.
type Draft = { pts: Pt[]; buffer: number; busy: string; here: Fix | null; msg: string; school: string };
let draft: Draft | null = null;
const subs = new Set<() => void>();
const setDraft = (patch: Partial<Draft>) => { if (!draft) return; draft = { ...draft, ...patch }; subs.forEach((f) => f()); };
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

/** Shows an error inside this section instead of letting it take down the whole Super admin page. */
class Guard extends Component<{ children: ReactNode }, { err: string }> {
  state = { err: '' };
  static getDerivedStateFromError(e: any) { return { err: String(e?.message || e) }; }
  render() {
    if (!this.state.err) return this.props.children;
    return <div className="panel" style={{ padding: 16, marginTop: 20 }}><b>Campus boundary hit a problem.</b><p style={{ fontSize: 14 }}>{this.state.err}</p><button className="btn" onClick={() => this.setState({ err: '' })}>Try again</button></div>;
  }
}
export default function CampusBoundaryGuarded() { return <Guard><CampusBoundary /></Guard>; }

function CampusBoundary() {
  const { d, realMe, update, showToast } = useStore();
  const saved: Campus | undefined = (d as any).campus;
  const canEdit = realMe?.role === 'admin' || realMe?.role === 'schooladmin';
  const team = isGeoTeam(realMe?.role, realMe?.roles);
  const school = String((d as any).school?.short || (d as any).school?.name || '');
  if (!draft || draft.school !== school) draft = { pts: (saved?.points || []).map((p) => [p[0], p[1]] as Pt), buffer: saved?.buffer ?? DEFAULT_BUFFER, busy: '', here: null, msg: '', school };
  const cur = useSyncExternalStore(subscribe, () => draft as Draft, () => draft as Draft);
  const { pts, buffer, busy, here, msg } = cur;
  const setPts = (f: (p: Pt[]) => Pt[]) => setDraft({ pts: f(draft!.pts) });
  const setBuffer = (b: number) => setDraft({ buffer: b });
  const setBusy = (b: string) => setDraft({ busy: b });
  const setHere = (h: Fix | null) => setDraft({ here: h });
  const setMsg = (m: string) => setDraft({ msg: m });
  const [typed, setTyped] = useState('');
  const changed = JSON.stringify(pts) !== JSON.stringify(saved?.points || []) || buffer !== (saved?.buffer ?? DEFAULT_BUFFER);

  const addCorner = async () => {
    setBusy('Reading your location…'); setMsg('');
    const f = await getFix(15000, 0); setBusy('');
    if (!f) return setMsg('Could not read the location. Allow location for Nivas in the browser and try again outdoors.');
    setHere(f);
    setPts((p) => [...p, [+f.lat.toFixed(6), +f.lng.toFixed(6)]]);
    setMsg(f.acc > 30 ? `Corner added, but this reading is off by ${Math.round(f.acc)} m. For a better corner, wait a moment in the open and add it again.` : `Corner added (accurate to ${Math.round(f.acc)} m).`);
  };
  const addTyped = () => {
    const m = typed.match(/(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)/);
    if (!m) return setMsg('Type the corner as latitude, longitude, for example 17.385044, 78.486671.');
    const lat = +m[1], lng = +m[2];
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return setMsg('That is not a valid latitude and longitude.');
    setPts((p) => [...p, [lat, lng]]); setTyped(''); setMsg('Corner added.');
  };
  const test = async () => {
    setBusy('Reading your location…'); setMsg('');
    const f = await getFix(15000, 0); setBusy(''); setHere(f);
    const r = classify(f, { points: pts, buffer });
    setMsg(r.status === 'none' ? 'Add at least 3 corners first.' : `${geoLabel(r)}${r.acc ? ` (reading accurate to ${r.acc} m)` : ''}.`);
  };
  const save = () => {
    if (pts.length < 3) return showToast('Add at least 3 corners');
    update((x: any) => { x.campus = { points: pts, buffer, by: realMe?.id, at: nowStamp() }; }, { area: 'Campus', what: `Saved campus boundary (${pts.length} corners, ${buffer} m margin)` });
    setMsg('Boundary saved.');
    showToast('Campus boundary saved');
  };
  const clear = () => {
    update((x: any) => { delete x.campus; }, { area: 'Campus', what: 'Removed campus boundary' });
    setPts(() => []); showToast('Campus boundary removed');
  };

  return (
    <div className="read" style={{ maxWidth: 820, marginTop: 28 }}>
      <h2>Campus boundary</h2>
      <p className="read-sub" style={{ marginBottom: 12 }}>
        Staff check-ins and duty photos show whether they were taken inside this boundary. Walk along the campus fence with a phone and press Add this corner at each corner. Students are never checked.
      </p>
      <div className="toolrow" style={{ marginBottom: 10 }}>
        {hasCampus(saved) ? <Chip tone="ok">Boundary set · {saved!.points.length} corners · {saved!.buffer} m margin</Chip> : <Chip tone="warn">No boundary yet</Chip>}
        {saved?.at && <span className="muted" style={{ fontSize: 13 }}>Saved {saved.at.replace('T', ' ')}</span>}
      </div>
      <MapPreview pts={pts} here={here} />
      {canEdit ? (
        <>
          <div className="toolrow" style={{ marginTop: 12 }}>
            <button id="cb-add" className="btn btn-pri" disabled={!!busy} onClick={addCorner}>Add this corner</button>
            <button className="btn" disabled={!pts.length} onClick={() => setPts((p) => p.slice(0, -1))}>Undo last corner</button>
            <button className="btn" disabled={!!busy} onClick={test}>Test my location</button>
          </div>
          <div className="form" style={{ marginTop: 12 }}>
            <Field label="Type a corner (latitude, longitude)"><span className="toolrow"><input className="input" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="17.385044, 78.486671" /><button className="btn" onClick={addTyped}>Add</button></span></Field>
            <Field label="Margin around the fence (metres)"><input className="input" type="number" min={0} max={200} value={buffer} onChange={(e) => setBuffer(Math.max(0, Math.min(200, Math.round(+e.target.value || 0))))} /></Field>
          </div>
        </>
      ) : <p className="muted" style={{ fontSize: 13.5, marginTop: 10 }}>Only the Super admin and the school admin can change the boundary.</p>}
      {busy && <p className="muted" style={{ marginTop: 8 }}>{busy}</p>}
      {msg && <p style={{ marginTop: 8, fontSize: 14 }}>{msg}</p>}
      {pts.length > 0 && (
        <ol style={{ marginTop: 12, paddingLeft: 22, fontSize: 14 }}>
          {pts.map((p, i) => (
            <li key={i} style={{ marginBottom: 4 }}>
              {team ? <a href={mapLink(p[0], p[1])} target="_blank" rel="noreferrer">{p[0].toFixed(6)}, {p[1].toFixed(6)}</a> : `Corner ${i + 1}`}
              {canEdit && <button className="btn" style={{ height: 26, marginLeft: 8, fontSize: 12.5 }} onClick={() => setPts((q) => q.filter((_, j) => j !== i))}>Remove</button>}
            </li>
          ))}
        </ol>
      )}
      {canEdit && (
        <div className="toolrow" style={{ marginTop: 12 }}>
          <button id="cb-save" className="btn btn-pri" disabled={pts.length < 3 || !changed} onClick={save}>Save boundary</button>
          {hasCampus(saved) && <Confirm label="Remove boundary" onConfirm={clear} />}
        </div>
      )}
      <p className="muted" style={{ fontSize: 13, marginTop: 14 }}>
        A reading off by more than {UNCLEAR_M} m (often indoors or on a computer without GPS) is marked Location unclear instead of outside. Location is read only at the moment of a check-in or photo. A fake-location app can still fool a phone, so treat this as a helper, not proof.
      </p>
      {here && <p className="muted" style={{ fontSize: 13 }}>Last reading accurate to {Math.round(here.acc)} m · <Chip tone={geoTone(classify(here, { points: pts, buffer }).status)}>{geoLabel(classify(here, { points: pts, buffer })) || 'No boundary yet'}</Chip></p>}
    </div>
  );
}

/** OpenStreetMap tiles with the boundary drawn on top. Without internet the outline still shows. */
function MapPreview({ pts, here }: { pts: Pt[]; here: Fix | null }) {
  const W = 640, H = 340;
  const view = useMemo(() => {
    const all: Pt[] = [...pts, ...(here ? [[here.lat, here.lng] as Pt] : [])];
    if (!all.length) return null;
    const wx = (lng: number, z: number) => ((lng + 180) / 360) * 256 * 2 ** z;
    const wy = (lat: number, z: number) => { const s = Math.sin((lat * Math.PI) / 180); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 256 * 2 ** z; };
    let z = 19;
    for (; z > 3; z--) {
      const xs = all.map((p) => wx(p[1], z)), ys = all.map((p) => wy(p[0], z));
      if (Math.max(...xs) - Math.min(...xs) < W - 60 && Math.max(...ys) - Math.min(...ys) < H - 60) break;
    }
    const xs = all.map((p) => wx(p[1], z)), ys = all.map((p) => wy(p[0], z));
    const ox = (Math.max(...xs) + Math.min(...xs)) / 2 - W / 2, oy = (Math.max(...ys) + Math.min(...ys)) / 2 - H / 2;
    const tiles: { x: number; y: number; left: number; top: number }[] = [];
    for (let tx = Math.floor(ox / 256); tx <= Math.floor((ox + W) / 256); tx++)
      for (let ty = Math.floor(oy / 256); ty <= Math.floor((oy + H) / 256); ty++) tiles.push({ x: tx, y: ty, left: tx * 256 - ox, top: ty * 256 - oy });
    const at = (p: Pt) => [wx(p[1], z) - ox, wy(p[0], z) - oy];
    return { z, tiles, poly: pts.map(at), me: here ? at([here.lat, here.lng]) : null };
  }, [pts, here]);
  if (!view) return <div className="panel" style={{ padding: 18, color: 'var(--ink-3)', fontSize: 14 }}>The map appears once you add the first corner.</div>;
  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: W, height: H, overflow: 'hidden', borderRadius: 10, border: '1px solid var(--line, #ddd)', background: '#e8eee8' }} aria-label="Map of the campus boundary">
      {view.tiles.map((t) => <img key={`${t.x}-${t.y}`} alt="" src={`https://tile.openstreetmap.org/${view.z}/${t.x}/${t.y}.png`} style={{ position: 'absolute', left: t.left, top: t.top, width: 256, height: 256 }} />)}
      <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
        {view.poly.length >= 3 && <polygon points={view.poly.map((p) => p.join(',')).join(' ')} fill="rgba(18,122,87,0.18)" stroke="#127a57" strokeWidth={3} />}
        {view.poly.length === 2 && <polyline points={view.poly.map((p) => p.join(',')).join(' ')} fill="none" stroke="#127a57" strokeWidth={3} />}
        {view.poly.map((p, i) => <g key={i}><circle cx={p[0]} cy={p[1]} r={9} fill="#127a57" /><text x={p[0]} y={p[1] + 4} textAnchor="middle" fontSize={11} fill="#fff">{i + 1}</text></g>)}
        {view.me && <circle cx={view.me[0]} cy={view.me[1]} r={7} fill="#2b63b5" stroke="#fff" strokeWidth={2} />}
      </svg>
      <span style={{ position: 'absolute', right: 4, bottom: 2, fontSize: 11, background: 'rgba(255,255,255,0.8)', padding: '0 4px' }}>© OpenStreetMap contributors</span>
    </div>
  );
}
