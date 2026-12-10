'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Chip, StudentPicker } from '@/components/ui';
import { Page, Panel, Stat, Stats, Tbl } from '@/components/kit';
import { addDays, fmtDay, today } from '@/lib/data';

export default function Library() {
  const { d, can, update, stu, activeStudents, showToast } = useStore();
  const [tab, setTab] = useState('desk');
  const [code, setCode] = useState('');
  const [sid, setSid] = useState('');
  const [q, setQ] = useState('');
  const [nb, setNb] = useState({ title: '', author: '', copies: 1 });
  const T = today();
  const ed = can('library');
  const books: any[] = (d as any).books;
  const loans: any[] = (d as any).loans;
  const out = (id: string) => loans.filter((l) => l.bookId === id && !l.returned).length;
  const find = (c: string) => books.find((b) => b.id.toLowerCase() === c.trim().toLowerCase() || b.title.toLowerCase() === c.trim().toLowerCase());
  const issue = (e: any) => {
    e.preventDefault();
    const b = find(code);
    if (!b) return showToast('No book with that code. Scan or type a code like BK-001.');
    if (!sid) return showToast('Choose the student first.');
    if (b.copies - out(b.id) < 1) return showToast('All copies are out.');
    if (loans.filter((l) => l.sid === sid && !l.returned).length >= 2) return showToast('This student already has two books.');
    update((x: any) => x.loans.unshift({ id: `LN-${x.loans.length + 1}`, bookId: b.id, sid, issued: T, due: addDays(T, 14), returned: null }), { area: 'Library', what: `Issued ${b.title} to ${stu(sid)?.name}` });
    setCode('');
    showToast(`Issued. Due ${fmtDay(addDays(T, 14))}.`);
  };
  const back = (id: string) => update((x: any) => { x.loans.find((l: any) => l.id === id).returned = T; }, { area: 'Library', what: `Returned ${id}` });
  const open = loans.filter((l) => !l.returned);
  const late = open.filter((l) => l.due < T);
  return (
    <Page title="Library" sub="Issue and return by book code (scan a barcode or type it). Two books per student, 14 days." tabs={[{ v: 'desk', label: 'Issue and return' }, { v: 'books', label: 'Catalogue' }]} tab={tab} onTab={setTab}>
      {tab === 'desk' && (
        <>
          <Stats><Stat label="On loan" value={open.length} /><Stat label="Overdue" value={late.length} tone={late.length ? 'bad' : undefined} /></Stats>
          {ed && <Panel title="Issue a book"><form className="toolrow" onSubmit={issue}>
            <input className="input" placeholder="Scan or type book code (BK-001)" value={code} onChange={(e) => setCode(e.target.value)} aria-label="Book code" autoFocus style={{ width: 260 }} />
            <div style={{ minWidth: 260 }}><StudentPicker students={activeStudents} value={sid} onChange={setSid} id="lib-pick" /></div>
            <button className="btn btn-pri">Issue</button></form></Panel>}
          <Panel title="Books on loan"><Tbl head={['Book', 'Student', 'Issued', 'Due', '']} rows={open.map((l) => [books.find((b) => b.id === l.bookId)?.title, stu(l.sid)?.name, fmtDay(l.issued), l.due < T ? <Chip key="d" tone="bad">{fmtDay(l.due)} · overdue</Chip> : fmtDay(l.due), ed ? <button key="r" className="btn" style={{ height: 30 }} onClick={() => back(l.id)}>Return</button> : null])} empty="Nothing on loan." /></Panel>
        </>
      )}
      {tab === 'books' && (
        <>
          <input className="input" placeholder="Search title or author" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search books" style={{ maxWidth: 360 }} />
          <Panel title="Catalogue"><Tbl head={['Code', 'Title', 'Author', 'Copies', 'Available']} rows={books.filter((b) => !q || (b.title + b.author).toLowerCase().includes(q.toLowerCase())).map((b) => [b.id, b.title, b.author, b.copies, b.copies - out(b.id)])} /></Panel>
          {ed && <Panel title="Add a book"><form className="toolrow" onSubmit={(e) => { e.preventDefault(); if (!nb.title.trim()) return; update((x: any) => x.books.push({ id: `BK-${String(x.books.length + 1).padStart(3, '0')}`, title: nb.title.trim(), author: nb.author, copies: nb.copies }), { area: 'Library', what: `Added ${nb.title}` }); setNb({ title: '', author: '', copies: 1 }); }}>
            <input className="input" placeholder="Title" value={nb.title} onChange={(e) => setNb({ ...nb, title: e.target.value })} aria-label="Title" />
            <input className="input" placeholder="Author" value={nb.author} onChange={(e) => setNb({ ...nb, author: e.target.value })} aria-label="Author" />
            <input className="input" type="number" min={1} style={{ width: 80 }} value={nb.copies} onChange={(e) => setNb({ ...nb, copies: Number(e.target.value) })} aria-label="Copies" />
            <button className="btn btn-pri">Add</button></form></Panel>}
        </>
      )}
    </Page>
  );
}
