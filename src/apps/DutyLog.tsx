'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import Icon from '@/components/Icon';
import { Chip, Field, Ribbon, Workspace } from '@/components/ui';
import { VoiceNote } from '@/components/kit';
import { DUTY_CHECKS, MOD_PARTS, fmtDay, hm, schoolDays, today } from '@/lib/data';

export default function DutyLog() {
  const { d, me, update, can, emp, showToast } = useStore();
  const T = today();
  const [date, setDate] = useState(T);
  const log = d.duty[date];
  const dates = [T, ...schoolDays(9).reverse()];
  const [picked, setPicked] = useState(false);
  const folders = [
    { id: 'recent', label: 'Last 10 school days', icon: 'dutylog', group: 'MOD register' },
    { id: 'wait', label: 'Waiting sign-off', icon: 'shield', count: Object.values(d.duty).filter((x: any) => x.status === 'Submitted').length, group: 'MOD register' },
  ];
  const [folder, setFolder] = useState('recent');
  const listDates = folder === 'wait' ? Object.keys(d.duty).filter((k) => d.duty[k].status === 'Submitted').sort().reverse() : dates;
  const editable = log && log.status === 'Draft' && can('duty');
  const done = log ? Object.values(log.checks).filter((c: any) => c.done).length : 0;

  const ensure = () => update((x) => { x.duty[date] = { officer: me.id, checks: {}, incidents: '', visitors: '', handover: '', status: 'Draft', signedBy: null }; }, { area: 'Duty log', what: `Opened duty log · ${date}` });
  const setCheck = (k: string, patch: any) => update((x) => { const c = (x.duty[date].checks[k] ||= { done: false, time: '', remark: '' }); Object.assign(c, patch); });
  const setField = (k: string, v: string) => update((x) => { x.duty[date][k] = v; });
  const submit = () => { update((x) => { x.duty[date].status = 'Submitted'; }, { area: 'Duty log', what: `Submitted duty log · ${date}` }); showToast('Sent to the principal for sign-off'); };
  const sign = () => { update((x) => { x.duty[date].status = 'Signed off'; x.duty[date].signedBy = me.id; }, { area: 'Duty log', what: `Signed off duty log · ${date}` }); showToast('Signed off'); };

  return (
    <div className="page">
      <Ribbon
        actions={[
          { label: 'Open today’s register', icon: 'plus', primary: true, onClick: ensure, hide: !!log || !can('duty') || date !== T },
          { label: 'Submit for sign-off', icon: 'shield', onClick: submit, disabled: !editable, hide: !log },
          { label: 'Sign off', icon: 'check', onClick: sign, disabled: !log || log.status !== 'Submitted', hide: !can('ackDuty') },
        ]}
        right={log ? <Chip tone={log.status === 'Signed off' ? 'ok' : log.status === 'Submitted' ? 'info' : 'warn'}>{log.status}</Chip> : null}
      />
      <Workspace
        folders={folders}
        folder={folder}
        onFolder={(f) => { setFolder(f); setPicked(false); }}
        hasSelection={picked}
        onBack={() => setPicked(false)}
        listTitle={<>MOD register<small>One register per day, kept by the Master on Duty</small></>}
        list={listDates.map((x) => {
          const l = d.duty[x];
          const n = l ? Object.values(l.checks).filter((c: any) => c.done).length : 0;
          return (
            <button key={x} className={`item ${date === x ? 'on' : ''}`} onClick={() => { setDate(x); setPicked(true); }}>
              <span className="avatar" style={{ width: 34, height: 34, background: l?.status === 'Signed off' ? 'var(--brand)' : l ? 'var(--accent)' : 'var(--ink-3)' }}><Icon n="dutylog" s={17} /></span>
              <span style={{ display: 'grid' }}>
                <span className="it-t">{fmtDay(x)}{x === T ? ' · Today' : ''}</span>
                <span className="it-s">{l ? `${emp(l.officer)?.name} · ${n} of ${DUTY_CHECKS.length} checkpoints` : 'No log'}</span>
              </span>
              <span className="it-m">{l ? <Chip tone={l.status === 'Signed off' ? 'ok' : l.status === 'Submitted' ? 'info' : 'warn'}>{l.status}</Chip> : null}</span>
            </button>
          );
        })}
        reading={
          !log ? (
            <div className="read"><h2>{fmtDay(date)}</h2><p className="read-sub">No duty log for this day.</p></div>
          ) : (
            <div className="read" style={{ maxWidth: 980 }}>
              <div className="read-h">
                <div style={{ flex: 1 }}>
                  <h2>MOD register · {fmtDay(date)}</h2>
                  <p className="read-sub">Master on Duty {emp(log.officer)?.name} · {done} of {DUTY_CHECKS.length} checkpoints{log.signedBy ? ` · signed off by ${emp(log.signedBy)?.name}` : ''}</p>
                </div>
              </div>
              {MOD_PARTS.map((part) => (
                <div key={part.part} className="sect" style={{ marginTop: 14 }}>
                  <h3>{part.part}</h3>
                  <div className="checks">
                    {part.items.map(([key, label]) => {
                      const k = `${key}. ${label}`;
                      const c = log.checks[k] || { done: false, time: '', remark: '' };
                      return (
                        <div key={k} className={`check ${c.done ? 'done' : ''}`}>
                          <input type="checkbox" aria-label={label} checked={!!c.done} disabled={!editable} onChange={(e) => setCheck(k, { done: e.target.checked, time: e.target.checked ? hm() : '' })} />
                          <b style={{ fontWeight: 600 }}><span style={{ color: 'var(--brand-ink)', marginRight: 6 }}>{key}</span>{label}</b>
                          <span className="ct">{c.time || '—'}</span>
                          <input className="input" placeholder="Remark" value={c.remark} disabled={!editable} onChange={(e) => setCheck(k, { remark: e.target.value })} aria-label={`${label} remark`} />
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
              <div className="form" style={{ marginTop: 22 }}>
                <Field label="Incidents" wide><textarea id="dl-inc" className="input" value={log.incidents} disabled={!editable} onChange={(e) => setField('incidents', e.target.value)} placeholder="Anything unusual, with time and action taken" /></Field>
                <Field label="Sick room (names and condition)"><textarea id="dl-sick" className="input" value={log.sick || ''} disabled={!editable} onChange={(e) => setField('sick', e.target.value)} /></Field>
                <Field label="CCTV and security log"><textarea id="dl-cctv" className="input" value={log.cctv || ''} disabled={!editable} onChange={(e) => setField('cctv', e.target.value)} placeholder="Cameras working, recordings checked, gate log seen" /></Field>
                <Field label="Visitors"><textarea id="dl-vis" className="input" value={log.visitors} disabled={!editable} onChange={(e) => setField('visitors', e.target.value)} /></Field>
                <Field label="Voice note (up to 30 seconds)" wide><VoiceNote value={log.voice} disabled={!editable} onChange={(v) => update((x: any) => { x.duty[date].voice = v; })} /></Field>
                <Field label="Handover to next officer"><textarea id="dl-hand" className="input" value={log.handover} disabled={!editable} onChange={(e) => setField('handover', e.target.value)} /></Field>
              </div>
            </div>
          )
        }
      />
    </div>
  );
}
