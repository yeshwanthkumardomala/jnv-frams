'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import Icon from '@/components/Icon';
import { Chip, Empty, Field, Ribbon, Workspace } from '@/components/ui';
import { fmtDate, pad, today } from '@/lib/data';
import { BUDGET_HEADS, PROGRAMMES } from '@/lib/extras';

const inr = (n: number) => '₹' + n.toLocaleString('en-IN');
const PTONE: Record<string, string> = { Draft: 'muted', 'Committee review': 'warn', Sanctioned: 'info', 'In delivery': 'info', Completed: 'ok', Declined: 'bad' };
const STEPS = ['Draft', 'Committee review', 'Sanctioned', 'In delivery', 'Completed'];

export default function Programmes() {
  const { d, update, can, showToast } = useStore();
  const [folder, setFolder] = useState('budget');
  const [sel, setSel] = useState<string | null>(null);
  const [compose, setCompose] = useState(false);
  const total = BUDGET_HEADS.reduce((s, h) => s + h.cap, 0);
  const used = (head: string) => d.proposals.filter((p) => p.status !== 'Declined' && p.status !== 'Draft').reduce((s, p) => s + p.items.filter((i: any) => i.head === head).reduce((a: number, i: any) => a + i.amount, 0), 0);
  const committed = BUDGET_HEADS.reduce((s, h) => s + used(h.id), 0);
  const folders = [
    { id: 'budget', label: 'Grant budget', icon: 'reports', group: 'Grant' },
    { id: 'proposals', label: 'Proposals', icon: 'desk', count: d.proposals.filter((p) => p.status === 'Committee review').length, group: 'Grant' },
    { id: 'delivery', label: 'Delivery and evidence', icon: 'check', count: d.deliveries.filter((x) => x.status === 'Evidence submitted').length, group: 'Grant' },
    { id: 'rules', label: 'Spending rules', icon: 'shield', group: 'Grant' },
    ...PROGRAMMES.map((p) => ({ id: 'prog:' + p.id, label: p.name, icon: p.icon, group: 'Programmes' })),
  ];
  const curP = d.proposals.find((p) => p.id === sel);
  const curD = d.deliveries.find((x) => x.id === sel);
  const prog = PROGRAMMES.find((p) => 'prog:' + p.id === folder);

  const step = (id: string, to: string) => { update((x) => { x.proposals.find((p) => p.id === id).status = to; }, { area: 'Programmes', what: `${id} → ${to}` }); showToast(`Moved to ${to.toLowerCase()}`); };
  const sign = (id: string) => { update((x) => { x.deliveries.find((v) => v.id === id).status = 'Signed'; }, { area: 'Programmes', what: `Signed delivery · ${id}` }); showToast('Delivery signed off'); };

  const listNode =
    folder === 'proposals' ? d.proposals.slice().reverse().map((p) => (
      <button key={p.id} className={`item ${sel === p.id ? 'on' : ''}`} onClick={() => { setSel(p.id); setCompose(false); }}>
        <span className="avatar" style={{ width: 34, height: 34, background: 'var(--info)' }}><Icon n="desk" s={16} /></span>
        <span style={{ display: 'grid' }}><span className="it-t">{p.title}</span><span className="it-s">{p.provider} · {inr(p.items.reduce((s: number, i: any) => s + i.amount, 0))}</span></span>
        <span className="it-m"><Chip tone={PTONE[p.status]}>{p.status}</Chip>{p.id}</span>
      </button>
    )) : folder === 'delivery' ? d.deliveries.map((x) => (
      <button key={x.id} className={`item ${sel === x.id ? 'on' : ''}`} onClick={() => setSel(x.id)}>
        <span className="avatar" style={{ width: 34, height: 34, background: x.status === 'Signed' ? 'var(--brand)' : 'var(--accent)' }}><Icon n="check" s={16} /></span>
        <span style={{ display: 'grid' }}><span className="it-t">{x.session}</span><span className="it-s">{d.proposals.find((p) => p.id === x.proposal)?.title} · {fmtDate(x.date)}</span></span>
        <span className="it-m"><Chip tone={x.status === 'Signed' ? 'ok' : x.status === 'Scheduled' ? 'muted' : 'warn'}>{x.status}</Chip></span>
      </button>
    )) : null;

  return (
    <div className="page">
      <Ribbon
        actions={[
          { label: 'Proposal cart', icon: 'plus', primary: true, onClick: () => { setFolder('proposals'); setCompose(true); setSel(null); }, hide: !can('programmes') },
          { label: 'Send to committee', icon: 'desk', disabled: !curP || curP.status !== 'Draft', onClick: () => step(curP.id, 'Committee review'), hide: !can('programmes') },
          { label: 'Record sanction', icon: 'check', disabled: !curP || curP.status !== 'Committee review', onClick: () => step(curP.id, 'Sanctioned'), hide: !can('programmes') },
          { label: 'Sign delivery', icon: 'shield', disabled: !curD || curD.status !== 'Evidence submitted', onClick: () => sign(curD.id), hide: !can('programmes') },
        ]}
      />
      <Workspace
        folders={folders}
        folder={folder}
        onFolder={(f) => { setFolder(f); setSel(null); setCompose(false); }}
        hasSelection={!!(curP || curD || compose) || !listNode}
        onBack={() => { setSel(null); setCompose(false); }}
        listTitle={listNode ? <>{folders.find((f) => f.id === folder)?.label}</> : <>Overview<small>Choose a folder</small></>}
        list={listNode || <p className="muted pad" style={{ fontSize: 14 }}>The budget, rules and programme pages open on the right.</p>}
        reading={compose ? <NewProposal /> : curP ? (
          <div className="read">
            <div className="read-h"><div style={{ flex: 1 }}><h2>{curP.title}</h2><p className="read-sub">{curP.id} · {curP.provider} · created {fmtDate(curP.created)}</p></div><Chip tone={PTONE[curP.status]}>{curP.status}</Chip></div>
            <div className="toolrow" style={{ marginBottom: 18 }}>
              {STEPS.map((s, i) => <Chip key={s} tone={STEPS.indexOf(curP.status) >= i ? 'ok' : 'muted'}>{i + 1}. {s}</Chip>)}
            </div>
            <div className="tbl"><table><thead><tr><th>Budget head</th><th>Quarter</th><th className="num">Students</th><th className="num">Amount</th></tr></thead><tbody>
              {curP.items.map((i: any, k: number) => <tr key={k}><td>{BUDGET_HEADS.find((h) => h.id === i.head)?.name}</td><td>{i.quarter}</td><td className="num">{i.beneficiaries}</td><td className="num">{inr(i.amount)}</td></tr>)}
            </tbody></table></div>
            <div className="sect"><h3>Delivery sessions</h3>{d.deliveries.filter((x) => x.proposal === curP.id).length === 0 ? <p className="muted">None scheduled yet.</p> : <ul className="timeline">{d.deliveries.filter((x) => x.proposal === curP.id).map((x) => <li key={x.id}>{x.session} · {x.status}<small>{fmtDate(x.date)} · {x.trainer}</small></li>)}</ul>}</div>
          </div>
        ) : curD ? (
          <div className="read">
            <div className="read-h"><div style={{ flex: 1 }}><h2>{curD.session}</h2><p className="read-sub">{d.proposals.find((p) => p.id === curD.proposal)?.title} · {fmtDate(curD.date)} · {curD.trainer}</p></div><Chip tone={curD.status === 'Signed' ? 'ok' : 'warn'}>{curD.status}</Chip></div>
            {curD.status === 'Evidence submitted' && can('programmes') && <div className="read-actions"><button className="btn btn-pri" onClick={() => sign(curD.id)}><Icon n="shield" s={17} /> Sign completion</button></div>}
            <dl className="kv"><div><dt>Students attended</dt><dd>{curD.attendance || '—'}</dd></div><div><dt>Evidence files</dt><dd>{curD.evidence.length}</dd></div></dl>
            <div className="sect"><h3>Evidence</h3><div className="toolrow">{curD.evidence.length ? curD.evidence.map((f: string) => <Chip key={f} tone="info">{f}</Chip>) : <span className="muted">Waiting for the provider to upload attendance and photos.</span>}</div></div>
          </div>
        ) : folder === 'budget' ? (
          <div className="read" style={{ maxWidth: 1000 }}>
            <h2>{inr(committed)} of {inr(total)} committed</h2>
            <p className="read-sub" style={{ marginBottom: 18 }}>Sample grant across {BUDGET_HEADS.length} heads. A proposal counts once it reaches committee review.</p>
            <div className="hbars">
              {BUDGET_HEADS.map((h) => {
                const u = used(h.id);
                return (
                  <div key={h.id} className="hbar" style={{ gridTemplateColumns: 'minmax(0,260px) minmax(0,1fr) 150px' }}>
                    <span className="bl" style={{ fontWeight: 500, whiteSpace: 'normal' }}>{h.name}</span>
                    <span className="bt"><i style={{ width: `${(u / h.cap) * 100}%`, background: u > h.cap ? 'var(--bad)' : undefined }} /></span>
                    <span className="num">{inr(u)} / {inr(h.cap)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : folder === 'rules' ? (
          <div className="read">
            <h2>Spending rules</h2>
            <p className="read-sub" style={{ marginBottom: 14 }}>Checks applied to every proposal before it can be sanctioned.</p>
            <ul className="todo">
              {[['No head can go over its cap', 'Proposals that would exceed a head are blocked at committee review.'], ['Any provider can be chosen', 'Proposals record the provider; the platform does not sell services.'], ['Delivery needs evidence', 'Attendance sheet and session photos before sign-off.'], ['Two people sign', 'The person who raises a proposal cannot sanction it.']].map(([t, s]) => (
                <li key={t}><span className="ti" style={{ background: 'var(--brand-soft)', color: 'var(--brand-ink)' }}><Icon n="shield" s={17} /></span><span className="tt"><b>{t}</b><small>{s}</small></span></li>
              ))}
            </ul>
          </div>
        ) : prog ? (
          <div className="read">
            <div className="read-h"><span className="rcard-i"><Icon n={prog.icon} s={22} /></span><div><h2>{prog.name}</h2><p className="read-sub">Funded from: {BUDGET_HEADS.find((h) => h.id === prog.head)?.name} · {inr(used(prog.head))} committed</p></div></div>
            <div className="cards" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
              {prog.pillars.map((p) => <div key={p} className="rcard"><b>{p}</b><Chip tone="info">Planned</Chip></div>)}
            </div>
            <div className="sect"><h3>Related proposals</h3>{d.proposals.filter((p) => p.items.some((i: any) => i.head === prog.head)).map((p) => <p key={p.id} style={{ marginBottom: 6 }}>{p.title} · <Chip tone={PTONE[p.status]}>{p.status}</Chip></p>)}</div>
          </div>
        ) : <Empty title="Select an item" />}
      />
    </div>
  );

  function NewProposal() {
    const [f, setF] = useState({ title: '', provider: '' });
    const [items, setItems] = useState([{ head: BUDGET_HEADS[0].id, amount: '', quarter: 'Q4', beneficiaries: '100', priority: 'Normal', coordinator: '' }]);
    const setItem = (k: number, key: string, v: string) => setItems(items.map((it, n) => (n === k ? { ...it, [key]: v } : it)));
    const total = items.reduce((s, it) => s + (Number(it.amount) || 0), 0);
    return (
      <form className="read" onSubmit={(e) => {
        e.preventDefault();
        if (!f.title.trim() || !total) return showToast('Add a title and at least one amount');
        for (const it of items) {
          const h = BUDGET_HEADS.find((x) => x.id === it.head);
          const left = h.cap - used(it.head) - items.filter((o) => o !== it && o.head === it.head).reduce((s, o) => s + (Number(o.amount) || 0), 0);
          if (Number(it.amount) > left) return showToast(`${h.name}: only ${inr(left)} left`);
        }
        const id = `PR-${pad(d.proposals.length + 1)}`;
        update((x) => { x.proposals.push({ id, title: f.title, provider: f.provider || 'To be chosen', items: items.filter((it) => Number(it.amount)).map((it) => ({ ...it, amount: Number(it.amount), beneficiaries: Number(it.beneficiaries) })), status: 'Draft', created: today() }); }, { area: 'Programmes', what: `Created ${id}` });
        showToast('Proposal saved as draft');
        setCompose(false);
        setSel(id);
      }}>
        <h2 style={{ marginBottom: 6 }}>Proposal cart</h2>
        <p className="read-sub" style={{ marginBottom: 16 }}>Add one line per budget head. The cart checks every head against what is left.</p>
        <div className="form">
          <Field label="Proposal title" wide><input id="pr-title" className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
          <Field label="Provider" wide><input id="pr-prov" className="input" value={f.provider} onChange={(e) => setF({ ...f, provider: e.target.value })} placeholder="Any provider" /></Field>
        </div>
        {items.map((it, k) => {
          const h = BUDGET_HEADS.find((x) => x.id === it.head);
          return (
            <div key={k} className="panel" style={{ marginTop: 12 }}>
              <div className="form">
                <Field label={`Line ${k + 1}: budget head`} wide><select className="input" value={it.head} onChange={(e) => setItem(k, 'head', e.target.value)}>{BUDGET_HEADS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
                <Field label={`Amount (₹), ${inr(h.cap - used(it.head))} left`}><input className="input" type="number" value={it.amount} onChange={(e) => setItem(k, 'amount', e.target.value)} /></Field>
                <Field label="Quarter"><select className="input" value={it.quarter} onChange={(e) => setItem(k, 'quarter', e.target.value)}>{['Q1 (Apr–Jun)', 'Q2 (Jul–Sep)', 'Q3 (Oct–Dec)', 'Q4 (Jan–Mar)'].map((q) => <option key={q} value={q.slice(0, 2)}>{q}</option>)}</select></Field>
                <Field label="Priority"><select className="input" value={it.priority} onChange={(e) => setItem(k, 'priority', e.target.value)}>{['Normal', 'High', 'Urgent'].map((q) => <option key={q}>{q}</option>)}</select></Field>
                <Field label="Students reached"><input className="input" type="number" value={it.beneficiaries} onChange={(e) => setItem(k, 'beneficiaries', e.target.value)} /></Field>
                <Field label="School coordinator" wide><select className="input" value={it.coordinator} onChange={(e) => setItem(k, 'coordinator', e.target.value)}><option value="">Choose</option>{d.staff.filter((x) => x.area === 'Teaching').map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
              </div>
              {items.length > 1 && <button type="button" className="link" style={{ marginTop: 8, color: 'var(--bad)' }} onClick={() => setItems(items.filter((_, n) => n !== k))}>Remove line</button>}
            </div>
          );
        })}
        <div className="toolrow" style={{ marginTop: 12, justifyContent: 'space-between' }}>
          <button type="button" className="btn" onClick={() => setItems([...items, { head: BUDGET_HEADS[1].id, amount: '', quarter: 'Q4', beneficiaries: '100', priority: 'Normal', coordinator: '' }])}>Add another head</button>
          <b style={{ font: '600 18px var(--display)' }}>Total {inr(total)}</b>
        </div>
        <div className="form-actions" style={{ marginTop: 14 }}><button type="button" className="btn" onClick={() => setCompose(false)}>Cancel</button><button className="btn btn-pri">Save draft</button></div>
      </form>
    );
  }
}
