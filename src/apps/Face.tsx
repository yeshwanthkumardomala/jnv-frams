'use client';
import { useEffect, useRef, useState } from 'react';
import { useStore } from '@/lib/store';
import { Page, Panel } from '@/components/kit';
import { Chip } from '@/components/ui';
import { today, nowStamp } from '@/lib/data';

// Face check-in for staff, TEST MODE. The camera and matching run on this phone or computer. No photos are saved or uploaded;
// only a short numeric face signature is kept, on this device only. A printed photo could fool it, so a person should still watch.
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

export default function Face() {
  const { d, me, role, update, showToast, emp } = useStore();
  const [tab, setTab] = useState('in');
  const [state, setState] = useState('Starting…');
  const [found, setFound] = useState('');
  const [who, setWho] = useState(me?.id || '');
  const [consent, setConsent] = useState(false);
  const [samples, setSamples] = useState(0);
  const vid = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const stop = useRef(false);
  const sigs: Record<string, any> = (d as any).faceSigs || {};
  const sigsRef = useRef(sigs); sigsRef.current = sigs;
  const tabRef = useRef(tab); tabRef.current = tab;
  const canPickAny = role === 'admin' || role === 'principal' || role === 'office';
  const people = canPickAny ? d.staff : d.staff.filter((s) => s.id === me?.id);
  const acc = useRef<number[][]>([]);
  const streak = useRef({ id: '', n: 0 });
  const doneAt = useRef<Record<string, number>>({});

  useEffect(() => {
    stop.current = false;
    (async () => {
      try {
        setState('Loading the face model (one time, about 6 MB)…');
        const fa = await load();
        setState('Opening the camera…');
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 }, audio: false });
        stream.current = s;
        if (vid.current) { vid.current.srcObject = s; await vid.current.play(); }
        setState('Ready. Look at the camera.');
        const opts = new fa.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 });
        const tick = async () => {
          if (stop.current || !vid.current) return;
          try {
            const r = await fa.detectSingleFace(vid.current, opts).withFaceLandmarks(true).withFaceDescriptor();
            if (!r) { setFound(''); streak.current = { id: '', n: 0 }; }
            else {
              const desc: number[] = Array.from(r.descriptor);
              if (tabRef.current === 'enroll') { setFound('Face seen'); }
              else {
                let best = '', bd = 9;
                Object.entries(sigsRef.current).forEach(([id, v]: any) => { const dd = dist(desc, v.desc); if (dd < bd) { bd = dd; best = id; } });
                if (best && bd < 0.5) {
                  setFound(`${bestName(best)} (match ${Math.round((1 - bd) * 100)}%)`);
                  streak.current = streak.current.id === best ? { id: best, n: streak.current.n + 1 } : { id: best, n: 1 };
                  if (streak.current.n >= 3 && !(doneAt.current[best] > Date.now() - 60000)) { doneAt.current[best] = Date.now(); mark(best); }
                } else { setFound('Face not recognised'); streak.current = { id: '', n: 0 }; }
              }
              (window as any).__lastDesc = desc;
            }
          } catch {}
          setTimeout(tick, 600);
        };
        tick();
      } catch (e: any) { setState(/denied|permission|NotAllowed/i.test(String(e)) ? 'Camera permission was denied. Allow the camera in the browser settings and reload.' : 'Could not start: ' + (e?.message || e)); }
    })();
    return () => { stop.current = true; stream.current?.getTracks().forEach((t) => t.stop()); };
  }, []);

  const bestName = (id: string) => emp(id)?.name || id;
  const mark = (id: string) => {
    update((x: any) => { (x.staffAtt[today()] ||= {})[id] = 'P'; (x.faceLog ||= []).unshift({ at: nowStamp(), id }); x.faceLog = x.faceLog.slice(0, 200); }, { area: 'Face check-in', what: `Face check-in marked ${bestName(id)} present` });
    showToast(`${bestName(id)} marked present`);
  };
  const capture = () => {
    const desc: number[] | undefined = (window as any).__lastDesc;
    if (!desc || !found) return showToast('No face seen. Look at the camera.');
    acc.current.push(desc); setSamples(acc.current.length);
    if (acc.current.length >= 3) {
      const avg = desc.map((_, i) => acc.current.reduce((t, v) => t + v[i], 0) / acc.current.length);
      update((x: any) => { (x.faceSigs ||= {})[who] = { desc: avg, at: nowStamp(), consent: true }; }, { area: 'Face check-in', what: `Enrolled face signature for ${bestName(who)}` });
      acc.current = []; setSamples(0); showToast('Face enrolled on this device.');
    }
  };
  const todayList = Object.keys(sigs);
  const log: any[] = (d as any).faceLog || [];
  return (
    <Page title="Face check-in" sub="Test mode for staff. Works on phones and computers. Nothing is uploaded." tabs={[{ v: 'in', label: 'Check in' }, { v: 'enroll', label: 'Enrol a face' }]} tab={tab} onTab={setTab}>
      <Panel title={tab === 'in' ? 'Look at the camera to mark yourself present' : 'Enrol a face'}>
        <div style={{ display: 'grid', gap: 10, maxWidth: 520 }}>
          <div style={{ position: 'relative', background: '#000', borderRadius: 12, overflow: 'hidden', aspectRatio: '4/3' }}>
            <video ref={vid} muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />
          </div>
          <p id="face-state" className="muted">{state}</p>
          <p id="face-found"><b>{found || 'No face seen'}</b></p>
          {tab === 'enroll' && (
            <>
              <label className="field"><span>Who</span><select id="face-who" className="input" value={who} onChange={(e) => setWho(e.target.value)}>{people.map((s) => <option key={s.id} value={s.id}>{s.name}{sigs[s.id] ? ' (enrolled)' : ''}</option>)}</select></label>
              <label style={{ display: 'flex', gap: 8, alignItems: 'start', fontSize: 14 }}><input id="face-consent" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} style={{ marginTop: 3 }} /><span>I agree that a numeric face signature (not my photo) is kept on this device for attendance. I can delete it any time.</span></label>
              <div className="toolrow"><button id="face-cap" className="btn btn-pri" disabled={!consent || !who} onClick={capture}>Capture ({samples}/3)</button>{who && sigs[who] && <button className="btn" onClick={() => update((x: any) => { delete x.faceSigs[who]; }, { area: 'Face check-in', what: `Deleted face signature for ${bestName(who)}` })}>Delete signature</button>}</div>
              <p className="muted" style={{ fontSize: 13 }}>Capture three times, turning your head slightly. Good light helps.</p>
            </>
          )}
        </div>
      </Panel>
      <Panel title="Enrolled on this device">{todayList.length ? <p>{todayList.map((id) => bestName(id)).join(', ')}</p> : <p className="muted">Nobody yet.</p>}</Panel>
      <Panel title="Recent check-ins">{log.length ? <ul className="agenda">{log.slice(0, 8).map((l, i) => <li key={i}><span className="at">{l.at}</span><span>{bestName(l.id)}</span></li>)}</ul> : <p className="muted">None yet.</p>}</Panel>
      <p className="muted" style={{ fontSize: 13 }}><Chip tone="warn">Test mode</Chip> A printed photo or a phone screen could fool this. Keep a person watching until a liveness check is added. Student face check-in stays off until school management and parents consent.</p>
    </Page>
  );
}
