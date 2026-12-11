'use client';
import { useEffect, useRef, useState } from 'react';
import { useStore } from '@/lib/store';
import { Page, Panel } from '@/components/kit';
import { Chip } from '@/components/ui';
import { today, nowStamp, studentLogin } from '@/lib/data';
import { PERIODS } from '@/lib/extras';
import * as cl from '@/lib/cloud';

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


/** Current period by the clock: 'P1'..'P7' with its from-to window, or a label before and after classes. */
export function periodNow(date = new Date()) {
  const m = date.getHours() * 60 + date.getMinutes();
  const t = (x: string) => +x.slice(0, 2) * 60 + +x.slice(3, 5);
  const ends = [...PERIODS.slice(1), '15:10'];
  for (let i = 0; i < PERIODS.length; i++) if (m >= t(PERIODS[i]) && m < t(ends[i])) return { key: `P${i + 1}`, label: `Period ${i + 1}`, from: PERIODS[i], to: ends[i] };
  return { key: '', label: m < t(PERIODS[0]) ? 'Before classes' : 'After classes', from: '', to: '' };
}
/** Liveness from the 68 face points: a blink (eyes close briefly) or a head turn (nose moves sideways across the face). A photo or a still screen does neither. */
const ear = (p: any[], a: number) => { const d2 = (i: number, j: number) => Math.hypot(p[a + i].x - p[a + j].x, p[a + i].y - p[a + j].y); return (d2(1, 5) + d2(2, 4)) / (2 * d2(0, 3) || 1); };
const yawOf = (p: any[]) => { const l = p[0].x, rr = p[16].x; return (p[30].x - (l + rr) / 2) / ((rr - l) || 1); };
const hhmm = () => { const n = new Date(); return `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`; };

export default function Face() {
  const { d, me, role, update, showToast, emp, stu, cloud } = useStore();
  const [tab, setTab] = useState('in');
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
  const canPickAny = role === 'admin' || role === 'principal' || role === 'vp' || role === 'office';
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
  const [needLive, setNeedLive] = useState(true);
  const needRef = useRef(true); needRef.current = needLive;
  const [idFace, setIdFace] = useState(true);
  const idFaceRef = useRef(true); idFaceRef.current = idFace;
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
      const s = await navigator.mediaDevices.getUserMedia({ video: deviceId ? { deviceId: { exact: deviceId }, width: 640, height: 480 } : { facingMode: face, width: 640, height: 480 }, audio: false });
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
        const opts = new fa.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 });
        const tick = async () => {
          if (stop.current) return;
          if (!vid.current || !stream.current) { setTimeout(tick, 800); return; }
          try {
            const r = await fa.detectSingleFace(vid.current, opts).withFaceLandmarks(true).withFaceDescriptor();
            if (!r) { setFound(''); setLiveMsg(''); streak.current = { id: '', n: 0 }; }
            else {
              const desc: number[] = Array.from(r.descriptor);
              if (tabRef.current === 'enroll') { setFound('Face seen'); }
              else {
                let best = '', bd = 9;
                Object.entries(sigsRef.current).forEach(([id, v]: any) => { const dd = dist(desc, v.desc); if (dd < bd) { bd = dd; best = id; } });
                if (best && bd < 0.5) {
                  streak.current = streak.current.id === best ? { id: best, n: streak.current.n + 1 } : { id: best, n: 1 };
                  const L = live.current;
                  if (L.id !== best) Object.assign(L, { id: best, blink: false, turn: false, earMax: 0, yaw0: null, closed: false });
                  const pts = r.landmarks.positions; const e = (ear(pts, 36) + ear(pts, 42)) / 2; const yaw = yawOf(pts);
                  L.earMax = Math.max(L.earMax * 0.98, e);
                  if (e < L.earMax * 0.68) L.closed = true; else if (L.closed) { L.blink = true; L.closed = false; }
                  if (L.yaw0 === null) L.yaw0 = yaw; else if (Math.abs(yaw - L.yaw0) > 0.14) L.turn = true;
                  const ok = !needRef.current || L.blink || L.turn;
                  setFound(`${nameOf(best)} · ${cardOf(best)} (match ${Math.round((1 - bd) * 100)}%)`);
                  setLiveMsg(ok ? 'Live face confirmed' : 'Now blink, or turn your head a little');
                  const pd = pendRef.current && Date.now() - pendRef.current.at < 30000 ? pendRef.current : null;
                  if (idFaceRef.current && !pd) { setLiveMsg('Type the ID number, then look at the camera'); }
                  else if (idFaceRef.current && pd!.id !== best) { setLiveMsg('This face does not match that ID number. Not marked.'); }
                  else if (streak.current.n >= 2 && ok && !(doneAt.current[best] > Date.now() - 60000)) { doneAt.current[best] = Date.now(); mark(best, idFaceRef.current ? 'ID + face' : needRef.current ? 'Face + live check' : 'Face'); pendRef.current = null; setPendId(''); L.blink = false; L.turn = false; L.yaw0 = null; }
                } else { setFound('Face not recognised'); streak.current = { id: '', n: 0 }; }
              }
              (window as any).__lastDesc = desc;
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
    const pr = periodNow(); const at = hhmm(); const T = today();
    const s = d.students.find((x) => x.id === id);
    update((x: any) => {
      if (s) {
        const dayKey = `${s.cls}|${T}`;
        const rec = (x.att[dayKey] ||= { marks: {}, by: me?.id, submitted: false });
        if (!rec.marks[id] || rec.marks[id] === 'A') rec.marks[id] = 'P';
        if (pr.key) { const pk = `${dayKey}|${pr.key}`; const pr2 = (x.att[pk] ||= { marks: {}, by: me?.id, submitted: false }); pr2.marks[id] = 'P'; }
      } else (x.staffAtt[T] ||= {})[id] = 'P';
      (x.faceLog ||= []).unshift({ at: nowStamp(), time: at, id, kind: s ? 'student' : 'staff', period: pr.label, from: pr.from, to: pr.to, how });
      x.faceLog = x.faceLog.slice(0, 300);
    }, { area: 'Face check-in', what: `${how} check-in: ${nameOf(id)} at ${at} (${pr.label})` });
    showToast(`${nameOf(id)} marked present · ${pr.label}`);
  };
  const byCard = () => {
    const q = cardNo.trim().toLowerCase(); if (!q) return;
    const e = d.staff.find((x: any) => x.login.toLowerCase() === q);
    const k = d.students.find((x) => studentLogin(x).toLowerCase() === q);
    const id = e?.id || k?.id;
    if (!id) return showToast('No person with that ID number.');
    if (idFace) {
      if (!sigsRef.current[id]) return showToast(`${nameOf(id)} has no face enrolled yet. Enrol the face first, or switch to "ID number only".`);
      pendRef.current = { id, at: Date.now() }; setPendId(id); setCardNo(''); showToast(`${nameOf(id)}: now look at the camera.`); return;
    }
    mark(id, 'ID number'); setCardNo('');
  };
  const capture = async () => {
    const desc: number[] | undefined = (window as any).__lastDesc;
    if (!desc || !found) return showToast('No face seen. Look at the camera.');
    if (!acc.current.length && vid.current) { // first sample doubles as the profile photo
      const c = document.createElement('canvas'); c.width = 320; c.height = 240; c.getContext('2d')!.drawImage(vid.current, 0, 0, 320, 240); photo.current = c.toDataURL('image/jpeg', 0.8);
    }
    acc.current.push(desc); setSamples(acc.current.length);
    if (acc.current.length >= 3) {
      const avg = desc.map((_, i) => acc.current.reduce((t, v) => t + v[i], 0) / acc.current.length);
      const per = people.find((q) => q.id === who);
      update((x: any) => { (x.faceSigs ||= {})[who] = { desc: avg, at: nowStamp(), consent: true, name: per?.name }; }, { area: 'Face check-in', what: `Enrolled face for ${nameOf(who)}` });
      let saved = 'on this device';
      if (cloud.on && !cloud.guest) {
        try {
          const c = cl.client(); const isKid = !!d.students.find((x) => x.id === who);
          if (photo.current) { const blob = await (await fetch(photo.current)).blob(); const up = await c.storage.from('faces').upload(`${who}.jpg`, blob, { upsert: true, contentType: 'image/jpeg' }); if (up.error) throw up.error; }
          const { error } = await c.from('face_enrol').upsert({ person_id: who, kind: isKid ? 'student' : 'staff', name: per?.name, cls: d.students.find((x) => x.id === who)?.cls || null, card: cardOf(who), descriptor: avg, photo_path: `${who}.jpg`, consent: true });
          if (error) throw error;
          setRemote((r) => ({ ...r, [who]: { desc: avg, name: per?.name, kind: isKid ? 'student' : 'staff' } })); saved = 'on this device and in the secure cloud store';
        } catch (e: any) { saved = 'on this device only (cloud save failed: ' + (e?.message || e) + ')'; }
      }
      acc.current = []; photo.current = ''; setSamples(0); showToast('Face enrolled ' + saved + '.');
    }
  };
  const todayList = Object.keys(sigs);
  const log: any[] = (d as any).faceLog || [];
  const pn = periodNow();
  return (
    <Page title="Face check-in" sub="Staff and students. Works on phones and computers." tabs={[{ v: 'in', label: 'Check in' }, { v: 'enroll', label: 'Enrol a face' }]} tab={tab} onTab={setTab}>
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
          {tab === 'in' && <label style={{ display: 'flex', gap: 8, fontSize: 14 }}><input id="face-need-live" type="checkbox" checked={needLive} onChange={(e) => setNeedLive(e.target.checked)} />Ask for a blink or head turn (stops photos and screens)</label>}
          <p className="muted" style={{ fontSize: 13 }}>Now: {pn.label}{pn.from ? ` (${pn.from} to ${pn.to})` : ''}. A match marks the person present for the day and for this period, with the time.</p>
          {tab === 'in' && (
            <>
            <div className="toolrow"><label style={{ display: 'flex', gap: 6, fontSize: 14 }}><input id="face-idface" type="checkbox" checked={idFace} onChange={(e) => { setIdFace(e.target.checked); pendRef.current = null; setPendId(''); }} />Check the face against the ID number I type</label></div>
            {pendId && <p id="face-pend" style={{ fontWeight: 600 }}>Waiting for the face of {nameOf(pendId)} ({cardOf(pendId)})…</p>}
            <div className="toolrow"><input id="face-card" className="input" placeholder="Or type the ID number (RR-6A01)" value={cardNo} onChange={(e) => setCardNo(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && byCard()} style={{ maxWidth: 260 }} /><button id="face-card-go" className="btn" onClick={byCard}>{idFace ? 'Check face' : 'Mark present'}</button></div>
            </>
          )}
          {tab === 'enroll' && (
            <>
              <label className="field"><span>Who</span><select id="face-who" className="input" value={who} onChange={(e) => setWho(e.target.value)}>{people.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.sub}</option>)}</select></label>
              <label style={{ display: 'flex', gap: 8, alignItems: 'start', fontSize: 14 }}><input id="face-consent" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} style={{ marginTop: 3 }} /><span>This person (or the parent or guardian of a student) has agreed to the school keeping this face photo and signature for attendance.</span></label>
              <div className="toolrow"><button id="face-cap" className="btn btn-pri" disabled={!consent || !who} onClick={capture}>Capture ({samples}/3)</button>{who && sigs[who] && <button className="btn" onClick={() => update((x: any) => { delete x.faceSigs?.[who]; }, { area: 'Face check-in', what: `Removed face for ${nameOf(who)}` })}>Remove from this device</button>}</div>
              <p className="muted" style={{ fontSize: 13 }}>Capture three times, turning the head slightly. Good light helps. With a cloud login the photo is stored privately for staff only.</p>
            </>
          )}
        </div>
      </Panel>
      <Panel title="Enrolled">{todayList.length ? <p>{todayList.map((id) => nameOf(id)).join(', ')}</p> : <p className="muted">Nobody yet.</p>}</Panel>
      <Panel title="Recent check-ins">{log.length ? <ul className="agenda">{log.slice(0, 10).map((l, i) => <li key={i}><span className="at">{l.time || l.at}</span><span>{nameOf(l.id)} · {l.period || ''}{l.from ? ` (${l.from}–${l.to})` : ''} · {l.how || 'Face'}</span></li>)}</ul> : <p className="muted">No check-ins yet.</p>}</Panel>
      <p className="muted" style={{ fontSize: 13 }}>The blink or head-turn check stops a still photo, but a video of the person could still fool it, so keep a person watching. Real student faces only after school management approval.</p>
    </Page>
  );
}
