'use client';
import { useEffect } from 'react';
import { useStore } from '@/lib/store';
import { trText } from '@/lib/i18n';

const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE']);

// Translates everything on screen (text, placeholders, labels) using the dictionary, in place.
// Originals are remembered so switching back to English restores the exact text.
export default function Translator() {
  const { prefs } = useStore();
  const lang = prefs.lang;
  useEffect(() => {
    document.documentElement.lang = lang;
    const orig = new WeakMap<Node, { o: string; shown: string }>();
    const aorig = new WeakMap<Element, Record<string, { o: string; shown: string }>>();
    const doText = (n: Text) => {
      const p = n.parentElement; if (!p || SKIP.has(p.tagName) || p.closest('[data-notr]')) return;
      const v = n.nodeValue || ''; const rec = orig.get(n);
      const base = rec && rec.shown === v ? rec.o : v; // React rewrote it -> new original
      const t = v.trim(); if (!t) return;
      const lead = base.match(/^\s*/)![0], trail = base.match(/\s*$/)![0];
      const out = lang === 'en' ? base : lead + trText(lang, base.trim()) + trail;
      if (out !== v) n.nodeValue = out;
      orig.set(n, { o: base, shown: out });
    };
    const doAttrs = (el: Element) => {
      if (el.closest('[data-notr]')) return;
      for (const a of ATTRS) {
        const v = el.getAttribute(a); if (v == null) continue;
        const rec = (aorig.get(el) || {})[a];
        const base = rec && rec.shown === v ? rec.o : v;
        const out = lang === 'en' ? base : trText(lang, base);
        if (out !== v) el.setAttribute(a, out);
        const r = aorig.get(el) || {}; r[a] = { o: base, shown: out }; aorig.set(el, r);
      }
    };
    const walk = (root: Node) => {
      if (root.nodeType === 3) { doText(root as Text); return; }
      if (root.nodeType !== 1) return;
      const el = root as Element; if (SKIP.has(el.tagName)) return;
      doAttrs(el);
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      let n: Node | null = w.nextNode();
      while (n) { if (n.nodeType === 3) doText(n as Text); else doAttrs(n as Element); n = w.nextNode(); }
    };
    walk(document.body);
    let busy = false;
    const mo = new MutationObserver((muts) => {
      if (busy) return; busy = true;
      for (const m of muts) {
        if (m.type === 'childList') m.addedNodes.forEach((x) => walk(x));
        else if (m.type === 'characterData') doText(m.target as Text);
        else if (m.type === 'attributes') doAttrs(m.target as Element);
      }
      busy = false;
    });
    mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    return () => { mo.disconnect(); if (lang !== 'en') { /* restore on switch */ const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n: Node | null = w.nextNode(); while (n) { const r = orig.get(n); if (r && n.nodeValue === r.shown) n.nodeValue = r.o; n = w.nextNode(); } document.body.querySelectorAll('*').forEach((el) => { const r = aorig.get(el); if (r) for (const a in r) if (el.getAttribute(a) === r[a].shown) el.setAttribute(a, r[a].o); }); } };
  }, [lang]);
  return null;
}
