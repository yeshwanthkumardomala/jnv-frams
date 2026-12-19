'use client';
import { getSchool } from '@/lib/schools';
import { useEffect, useRef, useState } from 'react';
import { useStore } from '@/lib/store';
import { Page, Panel } from '@/components/kit';
import { Chip } from '@/components/ui';
import { today, nowStamp, studentLogin } from '@/lib/data';
import { periodNow, markPresentIn } from '@/lib/mark';
import * as cl from '@/lib/cloud';
import { useNav } from '@/components/Shell';
import CampusNote, { CampusCheck } from '@/components/CampusNote';
import { checkInGeo } from '@/lib/geo';

// Face check-in for staff and students. The camera and matching run on this phone or computer. With a cloud login, the enrolment photo goes to a
// private Supabase bucket (staff only) and the numeric face signature is shared so every device can recognise the person.
// A printed photo could fool it, so a person should still watch.
let api: any = null;
const load = async () => {
  if (api) return api;
  // @ts-ignore browser build without node modules
  const fa = await import('@vladmandic/face-api/dist/face-api.esm.js');
  const base = new URL('models', document.baseURI).toString();
  await fa.nets.tinyFaceDetector.loadFromUri(base);
  await fa.nets.faceLandmark68TinyNet.loadFromUri(base);
  await fa.nets.faceRecognitionNet.loadFromUri(base);
  return (api = fa);
};
const dist = (a: number[], b: number[]) => Math.sqrt(a.reduce((t, v, i) => t + (v - b[i]) ** 2, 0));


export { periodNow } from '@/lib/mark';
/** Liveness from the 68 face points: a blink (eyes close briefly) or a head turn (nose moves sideways across the face). A photo or a still screen does neither. */
const ear = (p: any[], a: number) => { const d2 = (i: number, j: number) => Math.hypot(p[a + i].x - p[a + j].x, p[a + i].y - p[a + j].y); return (d2(1, 5) + d2(2, 4)) / (2 * d2(0, 3) || 1); };
const yawOf = (p: any[]) => { const l = p[0].x, rr = p[16].x; return (p[30].x - (l + rr) / 2) / ((rr - l) || 1); };

export default function Face() {
  const { d, me, role, update, showToast, emp, stu, cloud } = useStore();
  const { intent, clearIntent } = useNav();
  const [tab, setTab] = useState(() => (intent?.face === 'enroll' ? 'enroll' : 'in'));
  useEffect(() => { if (intent?.face) { if (intent.face === 'enroll') setTab('enroll'); else { setTab('in'); setTimeout(() => document.getElementById('face-card')?.focus(), 400); } clearIntent(); } }, [intent]);
  const [state, setState] = useState('Starting…');
  const [found, setFound] = useState('');
  const [who, setWho] = useState(me?.id || '');
  const [consent, setConsent] = useState(false);
  const [samples, setSamples] = useState(0);
  const [cams, setCams] = useState<{ id: string; label: string }[]>([]);
  const [cam, setCam] = useState<string>(() => { try { return localStorage.getItem('nivas-cam') || ''; } catch { return ''; } });
  const [facing, setFacing] = useState<'user' | 'environment'>('user');
  const [camOn, setCamOn] = useState(false);
  const [cardNo, setCardNo] = useState('');
  const [remote, setRemote] = useState<Record<string, any>>({});
  const vid = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const stop = useRef(false);
  const local: Record<string, any> = (d as any).faceSigs || {};
  const sigs = { ...remote, ...local };
  const sigsRef = useRef(sigs); sigsRef.current = sigs;
  const tabRef = useRef(tab); tabRef.current = tab;
  const canPickAny = role === 'admin' || role === 'schooladmin' || role === 'principal' || role === 'vp' || role === 'office';
  const kids = d.students.filter((x) => x.status === 'Active' && (canPickAny || (role === 'teacher' && me?.classOf === x.cls)));
  const people: { id: string; name: string; sub: string }[] = [
    ...(canPickAny ? d.staff : d.staff.filter((s) => s.id === me?.id)).map((s: any) => ({ id: s.id, name: s.name, sub: s.login })),
    ...kids.map((k) => ({ id: k.id, name: k.name, sub: `${studentLogin(k)} · ${k.cls}` })),
  ];
  const acc = useRef<number[][]>([]);
  const photo = useRef<string>('');
  const streak = useRef({ id: '', n: 0 });
  const live = useRef({ id: '', blink: false, turn: false, earMax: 0, yaw0: null as number | null, closed: false });
  const [liveMsg, setLiveMsg] = useState('');
      const [pendId, setPendId] = useState('');
  const pendRef = useRef<{ id: string; at: number } | null>(null);
  const doneAt = useRef<Record<string, number>>({});
  const nameOf = (id: string) => emp(id)?.name || stu(id)?.name || sigsRef.current[id]?.name || id;
  const cardOf = (id: string) => { const e = emp(id); if (e) return e.login; const s = stu(id); return s ? studentLogin(s) : ''; };

  // Faces enrolled on other devices (cloud login only).
  useEffect(() => {
    if (!cloud.on || cloud.guest) return;
    cl.client().from('face_enrol').select('person_id,name,descriptor,kind').then(({ data }: any) => {
      const m: Record<string, any> = {};
      (data || []).forEach((r: any) => (m[r.person_id] = { desc: r.descriptor, name: r.name, kind: r.kind }));
      setRemote(m);
    });
  }, [cloud.on, cloud.guest]);

  const startCam = async (deviceId = cam, face = facing) => {
    stream.current?.getTracks().forEach((t) => t.stop());
    setState('Opening the camera…');
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: deviceId ? { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } } : { facingMode: face, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      stream.current = s;
      if (vid.current) { vid.current.srcObject = s; await vid.current.play(); }
      setCamOn(true); setState('Ready. Look at the camera.');
      try { const all = (await navigator.mediaDevices.enumerateDevices()).filter((x) => x.kind === 'videoinput'); setCams(all.map((x, i) => ({ id: x.deviceId, label: x.label || `Camera ${i + 1}` }))); } catch {}
    } catch (e: any) { setCamOn(false); setState(/denied|permission|NotAllowed/i.test(String(e)) ? 'Camera permission was denied. Allow the camera in the browser settings, then tap Connect camera.' : 'Could not open that camera: ' + (e?.message || e)); }
  };
  const pickCam = (id: string) => { setCam(id); try { localStorage.setItem('nivas-cam', id); } catch {} startCam(id); };

  useEffect(() => {
    stop.current = false;
    (async () => {
      try {
        setState('Loading the face model (one time, about 6 MB)…');
        const fa = await load();
        await startCam();
        const near = new fa.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.4 });
        const far = new fa.TinyFaceDetectorOptions({ inputSize: 608, scoreThreshold: 0.35 });
        let lastWide = 0;
        // Works from about 25 cm to 1 m: a normal pass first; when nothing is found, a wider, finer search for small (far) faces.
        const look = async () => {
          let r = await fa.detectSingleFace(vid.current, near).withFaceLandmarks(true).withFaceDescriptor();
          if (!r && Date.now() - lastWide > 250) { lastWide = Date.now(); r = await fa.detectSingleFace(vid.current, far).withFaceLandmarks(true).withFaceDescriptor(); }
          return r;
        };
        const tick = async () => {
          if (stop.current) return;
          if (!vid.current || !stream.current) { setTimeout(tick, 800); return; }
          try {
            const r = await look();
            if (!r) { setFound(''); setLiveMsg('No face seen. Stay about 30 cm to 1 m from the camera, with light on your face.'); streak.current = { id: '', n: 0 }; }
            else {
              const desc: number[] = Array.from(r.descriptor);
              (window as any).__lastDesc = desc; (window as any).__lastAt = Date.now();
              const vw = vid.current?.videoWidth || 640; const fw = r.detection.box.width / vw;
              const range = fw < 0.09 ? 'far' : fw > 0.75 ? 'near' : 'ok';
              if (range !== 'ok') setLiveMsg(range === 'far' ? 'A little closer, please' : 'Move back a little'); else if (tabRef.current === 'enroll') setLiveMsg('');
              if (tabRef.current === 'enroll') { setFound(range === 'ok' ? 'Face seen' : range === 'far' ? 'Face seen, a little closer please' : 'Face seen, move back a little'); }
              else {
                let best = '', bd = 9;
                Object.entries(sigsRef.current).forEach(([id, v]: any) => { const dd = dist(desc, v.desc); if (dd < bd) { bd = dd; best = id; } });
                if (role === 'student' && me?.sid && best && bd < 0.5 && best !== me.sid) { setFound('This is not your face'); setLiveMsg('Only you can check in on your own page.'); streak.current = { id: '', n: 0 }; }
                else if (best && bd < 0.5) {
                  streak.current = streak.current.id === best ? { id: best, n: streak.current.n + 1 } : { id: best, n: 1 };
                  const L = live.current;
                  if (L.id !== best) Object.assign(L, { id: best, blink: false, turn: false, earMax: 0, yaw0: null, closed: false });
                  const pts = r.landmarks.positions; const e = (ear(pts, 36) + ear(pts, 42)) / 2; const yaw = yawOf(pts);
                  L.earMax = Math.max(L.earMax * 0.98, e);
                  if (e < L.earMax * 0.72) L.closed = true; else if (L.closed) { L.blink = true; L.closed = false; }
                  if (L.yaw0 === null) L.yaw0 = yaw; else if (Math.abs(yaw - L.yaw0) > 0.12) L.turn = true;
                  const ok = L.blink || L.turn;
                  setFound(`${nameOf(best)} · ${cardOf(best)} (match ${Math.round((1 - bd) * 100)}%)`);
                  const pd = pendRef.current && Date.now() - pendRef.current.at < 30000 ? pendRef.current : null;
                  if (pd && pd.id !== best) setLiveMsg('This face does not match that ID number. Not marked.');
                  else if (!ok) setLiveMsg('Blink once, or turn your head a little');
                  else {
                    setLiveMsg('Live face confirmed');
                    if (!(doneAt.current[best] > Date.now() - 60000)) { doneAt.current[best] = Date.now(); mark(best, pd ? 'ID + face + blink' : 'Face + blink'); pendRef.current = null; setPendId(''); L.blink = false; L.turn = false; L.yaw0 = null; }
                  }
                } else { setFound('Face not recognised'); setLiveMsg(''); streak.current = { id: '', n: 0 }; }
              }
            }
          } catch {}
          setTimeout(tick, 120);
        };
        tick();
      } catch (e: any) { setState('Could not start: ' + (e?.message || e)); }
    })();
    return () => { stop.current = true; stream.current?.getTracks().forEach((t) => t.stop()); };
  }, []);

  /** Marks one person present, with the time and the period window. Works for staff and students. */
  const mark = (id: string, how: string) => {
    if (role === 'student' && cloud.on && !cloud.guest) { // a student's own check-in is saved by a safe server step that can only mark that student, today
      const pr0 = periodNow();
      cl.client().rpc('self_checkin', { p_sid: id, p_day: today(), p_period: pr0.key || '', p_how: how }).then(({ error }: any) => showToast(error ? 'Could not save your check-in: ' + error.message : `You are marked present · ${pr0.label}`));
      return;
    }
    let pr: any;
    update((x: any) => { pr = markPresentIn(x, id, how, me?.id); }, { area: 'Face check-in', what: `${how} check-in: ${nameOf(id)}` });
    showToast(`${nameOf(id)} marked present · ${periodNow().label}`);
    // Staff only: check where this check-in happened against the campus boundary. Students are never checked.
    if (emp(id) && campusRef.current) {
      setCampus({ who: id, name: nameOf(id), res: null });
      checkInGeo(update as any, campusRef.current, id, how, me?.id).then((res) => setCampus((c) => (c && c.who === id ? { ...c, res } : c)));
    }
  };
  const byCard = () => {
    const q = cardNo.trim().toLowerCase(); if (!q) return;
    const e = d.staff.find((x: any) => x.login.toLowerCase() === q);
    const k = d.students.find((x) => studentLogin(x).toLowerCase() === q);
    const id = e?.id || k?.id;
    if (!id) return showToast('No person with that ID number.');
    if (!sigsRef.current[id]) { mark(id, 'ID number'); setCardNo(''); showToast(`${nameOf(id)} has no face enrolled yet, so this was marked by ID number only.`); return; }
    pendRef.current = { id, at: Date.now() }; setPendId(id); setCardNo(''); showToast(`${nameOf(id)}: now look at the camera.`);
  };
  const [busy, setBusy] = useState(false);
  const [campus, setCampus] = useState<CampusCheck | null>(null);
  const campusRef = useRef<any>(null);
  campusRef.current = (d as any).campus; // the camera loop keeps its first copy of mark(), so read the boundary through a ref
  const [capMsg, setCapMsg] = useState('');
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  /** One tap: takes three samples about a second apart (look straight, then turn a little), then saves. */
  const capture = async () => {
    if (busy) return;
    if (!camOn) return showToast('Connect the camera first.');
    setBusy(true); acc.current = []; photo.current = '';
    const fresh = () => Date.now() - ((window as any).__lastAt || 0) < 700;
    for (let i = 0; i < 3; i++) {
      setSamples(i); setCapMsg(i === 0 ? 'Look straight at the camera…' : i === 1 ? 'Turn your head a little to one side…' : 'Now the other side…');
      for (let t = 0; t < 40 && !fresh(); t++) await sleep(150);
      if (!fresh()) { setBusy(false); setSamples(0); setCapMsg(''); return showToast('No face seen. Make sure the face is lit and in the frame, then try again.'); }
      if (i === 0 && vid.current) { const c = document.createElement('canvas'); c.width = 320; c.height = 240; c.getContext('2d')!.drawImage(vid.current, 0, 0, 320, 240); photo.current = c.toDataURL('image/jpeg', 0.8); }
      acc.current.push([...(window as any).__lastDesc]); await sleep(1000);
    }
    setSamples(3); setCapMsg('Saving…');
    const desc = acc.current[0];
    const avg = desc.map((_, i) => acc.current.reduce((t, v) => t + v[i], 0) / acc.current.length);
    const per = people.find((q) => q.id === who);
    update((x: any) => { (x.faceSigs ||= {})[who] = { desc: avg, at: nowStamp(), consent: true, name: per?.name }; }, { area: 'Face check-in', what: `Enrolled face for ${nameOf(who)}` });
    let saved = 'on this device';
    if (cloud.on && !cloud.guest) {
      try {
        const c = cl.client(); const isKid = !!d.students.find((x) => x.id === who);
        if (photo.current) { const blob = await (await fetch(photo.current)).blob(); const up = await c.storage.from('faces').upload(`${getSchool()}/${who}.jpg`, blob, { upsert: true, contentType: 'image/jpeg' }); if (up.error) throw up.error; }
        const { error } = await c.from('face_enrol').upsert({ school_id: getSchool(), person_id: who, kind: isKid ? 'student' : 'staff', name: per?.name, cls: d.students.find((x) => x.id === who)?.cls || null, card: cardOf(who), descriptor: avg, photo_path: `${getSchool()}/${who}.jpg`, consent: true }, { onConflict: 'school_id,person_id' });
        if (error) throw error;
        setRemote((r) => ({ ...r, [who]: { desc: avg, name: per?.name, kind: isKid ? 'student' : 'staff' } })); saved = 'on this device and in the secure cloud store';
      } catch (e: any) { saved = 'on this device only (cloud save failed: ' + (e?.message || e) + ')'; }
    }
    acc.current = []; photo.current = ''; setSamples(0); setCapMsg(''); setBusy(false); showToast('Face enrolled ' + saved + '.');
  };
  const todayList = Object.keys(sigs);
  const log: any[] = (d as any).faceLog || [];
  const pn = periodNow();
  return (
    <Page title="Face check-in" sub="Staff and students. Works on phones and computers." tabs={role === 'student' ? [{ v: 'in', label: 'Check in' }] : [{ v: 'in', label: 'Check in' }, { v: 'enroll', label: 'Enrol a face' }]} tab={tab} onTab={setTab}>
      <Panel title={tab === 'in' ? 'Look at the camera to be marked present' : 'Enrol a face'}>
        <div style={{ display: 'grid', gap: 10, maxWidth: 520 }}>
          <div style={{ position: 'relative', background: '#000', borderRadius: 12, overflow: 'hidden', aspectRatio: '4/3' }}>
            <video ref={vid} muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover', transform: facing === 'user' && !cam ? 'scaleX(-1)' : 'none' }} />
          </div>
          <div className="toolrow" style={{ flexWrap: 'wrap' }}>
            <button id="face-connect" className="btn btn-pri" onClick={() => startCam()}>{camOn ? 'Reconnect camera' : 'Connect camera'}</button>
            {cams.length > 1 && <select id="face-cams" className="input" value={cam} onChange={(e) => pickCam(e.target.value)} aria-label="Camera" style={{ maxWidth: 240 }}><option value="">Default camera</option>{cams.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>}
            <button className="btn" onClick={() => { const f = facing === 'user' ? 'environment' : 'user'; setFacing(f); setCam(''); startCam('', f); }}>Flip front and back</button>
            <Chip tone={camOn ? 'ok' : 'warn'}>{camOn ? 'Camera on' : 'Camera off'}</Chip>
          </div>
          <p id="face-state" className="muted">{state}</p>
          <p id="face-found"><b>{found || 'No face seen'}</b></p>
          {tab === 'in' && <p id="face-live" style={{ fontWeight: 600, color: liveMsg.startsWith('Live') ? 'var(--ok, #1a7f37)' : 'inherit' }}>{liveMsg}</p>}
          <p className="muted" style={{ fontSize: 13 }}>Now: {pn.label}{pn.from ? ` (${pn.from} to ${pn.to})` : ''}. A match marks the person present for the day and for this period, with the time.</p>
          {tab === 'in' && (
            <>
            <CampusNote c={campus} />
            {pendId && <p id="face-pend" style={{ fontWeight: 600 }}>Waiting for the face of {nameOf(pendId)} ({cardOf(pendId)})…</p>}
            <div className="toolrow"><input id="face-card" className="input" placeholder="Or type the ID number (RR-6A01)" value={cardNo} onChange={(e) => setCardNo(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && byCard()} style={{ maxWidth: 260 }} /><button id="face-card-go" className="btn" onClick={byCard}>Check face</button></div>
            </>
          )}
          {tab === 'enroll' && (
            <>
              <label className="field"><span>Who</span><select id="face-who" className="input" value={who} onChange={(e) => setWho(e.target.value)}>{people.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.sub}</option>)}</select></label>
              <label style={{ display: 'flex', gap: 8, alignItems: 'start', fontSize: 14 }}><input id="face-consent" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} style={{ marginTop: 3 }} /><span>This person (or the parent or guardian of a student) has agreed to the school keeping this face photo and signature for attendance.</span></label>
              <div className="toolrow"><button id="face-cap" className="btn btn-pri" disabled={!consent || !who || busy} onClick={capture}>{busy ? `Capturing ${samples + 1} of 3…` : 'Capture face'}</button>{who && sigs[who] && <button className="btn" onClick={() => update((x: any) => { delete x.faceSigs?.[who]; }, { area: 'Face check-in', what: `Removed face for ${nameOf(who)}` })}>Remove from this device</button>}</div>
              {capMsg && <p id="face-capmsg" style={{ fontWeight: 600 }}>{capMsg}</p>}
              <p className="muted" style={{ fontSize: 13 }}>One tap takes three quick samples. Good light helps. With a cloud login the photo is stored privately for staff only.</p>
            </>
          )}
        </div>
      </Panel>
      <Panel title="Enrolled">{todayList.length ? <p>{todayList.map((id) => nameOf(id)).join(', ')}</p> : <p className="muted">Nobody yet.</p>}</Panel>
      <Panel title="Recent check-ins">{log.length ? <ul className="agenda">{log.slice(0, 10).map((l, i) => <li key={i}><span className="at">{l.time || l.at}</span><span>{nameOf(l.id)} · {l.period || ''}{l.from ? ` (${l.from}–${l.to})` : ''} · {l.how || 'Face'}</span></li>)}</ul> : <p className="muted">No check-ins yet.</p>}</Panel>
      <p className="muted" style={{ fontSize: 13 }}>The blink or head-turn check stops a still photo. A video could still fool it, so keep a person watching. Real student faces only after school management approval.</p>
    </Page>
  );
}
