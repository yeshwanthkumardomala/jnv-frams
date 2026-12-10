// Interface labels in Telugu and Hindi. Machine-assisted drafts: a teacher should review them before real use.
export type Lang = 'en' | 'te' | 'hi';
const TE: Record<string, string> = {
  Home: 'హోమ్', Desk: 'డెస్క్', Duties: 'విధులు', 'Staff room': 'స్టాఫ్ రూమ్', 'MOD register': 'MOD రిజిస్టర్', Calendar: 'క్యాలెండర్', Tasks: 'పనులు', Timetable: 'టైమ్‌టేబుల్',
  People: 'వ్యక్తులు', Attendance: 'హాజరు', Hostel: 'హాస్టల్', Passes: 'పాస్‌లు', Health: 'ఆరోగ్యం', Mess: 'మెస్', 'ID cards': 'ఐడీ కార్డులు', Academics: 'విద్యా విభాగం',
  Careers: 'కెరీర్లు', Programmes: 'కార్యక్రమాలు', 'Staff desk': 'సిబ్బంది డెస్క్', Community: 'సమాజం', 'RFID attendance': 'RFID హాజరు', 'Super admin': 'సూపర్ అడ్మిన్',
  Reports: 'నివేదికలు', Audit: 'ఆడిట్', Upcoming: 'రాబోయేవి', Settings: 'సెట్టింగ్‌లు', 'My profile': 'నా ప్రొఫైల్', 'My child': 'నా బిడ్డ', 'Rooms and beds': 'గదులు, పడకలు',
  Welfare: 'సంక్షేమం', Emergency: 'అత్యవసరం', 'Medical records': 'వైద్య రికార్డులు', 'Mess planner': 'మెస్ ప్రణాళిక', Maintenance: 'నిర్వహణ', Visitors: 'సందర్శకులు',
  'Assets and labs': 'ఆస్తులు, ల్యాబ్‌లు', Library: 'గ్రంథాలయం', Classroom: 'తరగతి గది', Exams: 'పరీక్షలు', 'Early warning': 'ముందస్తు హెచ్చరిక', 'Leave and training': 'సెలవు, శిక్షణ', Returns: 'రిటర్న్స్',
  Daily: 'రోజువారీ', Students: 'విద్యార్థులు', Learning: 'అభ్యాసం', Staff: 'సిబ్బంది', Oversight: 'పర్యవేక్షణ', 'All apps': 'అన్ని యాప్‌లు', Notifications: 'నోటిఫికేషన్లు', 'Search people, passes, pages': 'వ్యక్తులు, పాస్‌లు, పేజీలను వెతకండి',
};
const HI: Record<string, string> = {
  Home: 'होम', Desk: 'डेस्क', Duties: 'ड्यूटी', 'Staff room': 'स्टाफ रूम', 'MOD register': 'MOD रजिस्टर', Calendar: 'कैलेंडर', Tasks: 'कार्य', Timetable: 'समय-सारणी',
  People: 'लोग', Attendance: 'उपस्थिति', Hostel: 'छात्रावास', Passes: 'पास', Health: 'स्वास्थ्य', Mess: 'मेस', 'ID cards': 'आईडी कार्ड', Academics: 'शैक्षणिक',
  Careers: 'करियर', Programmes: 'कार्यक्रम', 'Staff desk': 'स्टाफ डेस्क', Community: 'समुदाय', 'RFID attendance': 'RFID उपस्थिति', 'Super admin': 'सुपर एडमिन',
  Reports: 'रिपोर्ट', Audit: 'ऑडिट', Upcoming: 'आने वाले', Settings: 'सेटिंग्स', 'My profile': 'मेरी प्रोफ़ाइल', 'My child': 'मेरा बच्चा', 'Rooms and beds': 'कमरे और बिस्तर',
  Welfare: 'कल्याण', Emergency: 'आपातकाल', 'Medical records': 'चिकित्सा रिकॉर्ड', 'Mess planner': 'मेस योजना', Maintenance: 'रखरखाव', Visitors: 'आगंतुक',
  'Assets and labs': 'संपत्ति और प्रयोगशाला', Library: 'पुस्तकालय', Classroom: 'कक्षा', Exams: 'परीक्षाएँ', 'Early warning': 'पूर्व चेतावनी', 'Leave and training': 'अवकाश और प्रशिक्षण', Returns: 'रिटर्न',
  Daily: 'दैनिक', Students: 'विद्यार्थी', Learning: 'शिक्षण', Staff: 'स्टाफ', Oversight: 'निगरानी', 'All apps': 'सभी ऐप', Notifications: 'सूचनाएँ', 'Search people, passes, pages': 'लोग, पास, पेज खोजें',
};

import { D1 } from './dict1';
import { D2, D3, D4, D5, D6, D7 } from './dict2';
import { D8 } from './dict3';
// Full-site dictionary: English phrase -> [Telugu, Hindi]
const FULL: Record<string, [string, string]> = {};
for (const blk of [D1, D2, D3, D4, D5, D6, D7, D8]) for (const line of blk.split('\n')) {
  const p = line.split(' ¦ ');
  if (p.length === 3) FULL[p[0].trim()] = [p[1].trim(), p[2].trim()];
}
const get = (lang: Lang, s: string): string | undefined => {
  if (lang === 'en') return undefined;
  const m = lang === 'te' ? TE : HI;
  return m[s] ?? FULL[s]?.[lang === 'te' ? 0 : 1];
};
const PAT: { re: RegExp; te: string; hi: string }[] = [];
const PRE: { k: string; te: string; hi: string }[] = [];
for (const [k, v] of Object.entries(FULL)) {
  if (k.includes('{n}')) {
    const re = new RegExp('^' + k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{n\}/g, '(\\d[\\d,.]*)') + '$');
    PAT.push({ re, te: v[0], hi: v[1] });
  } else if (k.endsWith(' *')) PRE.push({ k: k.slice(0, -1), te: v[0], hi: v[1] });
}
const fill = (tpl: string, nums: string[], rest?: string) => { let i = 0; return tpl.replace(/\{n\}/g, () => nums[i++] ?? '').replace('*', rest ?? ''); };
const NUM = /^([\d][\d,.:%/₹]*)\s+(.+)$/;
const NUM_END = /^(.+?)\s+([\d][\d,.:%/₹]*)$/;
const COLON = /^([^:]{2,40}):\s+(.+)$/;
/** Translate one phrase: exact, then "n word", "word n", "Label: value", and " · " parts. */
export const trText = (lang: Lang, s: string): string => {
  if (lang === 'en' || !s) return s;
  const hit = get(lang, s);
  if (hit) return hit;
  if (s.includes(' · ')) { const parts = s.split(' · '); const out = parts.map((x) => trText(lang, x)); return out.join(' · '); }
  for (const p of PAT) { const mm = s.match(p.re); if (mm) return fill(lang === 'te' ? p.te : p.hi, mm.slice(1)); }
  for (const p of PRE) if (s.startsWith(p.k)) { const rest = s.slice(p.k.length); return fill(lang === 'te' ? p.te : p.hi, [], trText(lang, rest)); }
  let m = s.match(NUM); if (m) { const r = get(lang, m[2]); if (r) return `${m[1]} ${r}`; }
  m = s.match(NUM_END); if (m) { const r = get(lang, m[1]); if (r) return `${r} ${m[2]}`; }
  m = s.match(COLON); if (m) { const a = get(lang, m[1]), b = trText(lang, m[2]); if (a) return `${a}: ${b}`; }
  const m2 = s.match(/^(\d+) of (\d+) (.+) left$/); if (m2) { const w = get(lang, m2[3]); if (w) return lang === 'te' ? `${m2[2]} లో ${m2[1]} ${w} మిగిలారు` : `${m2[2]} में से ${m2[1]} ${w} शेष`; }
  // last resort: translate day and month words inside dates
  if (/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/.test(s)) return s.replace(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g, (w) => get(lang, w) || w);
  return s;
};
export const tr = (lang: Lang, s: string) => trText(lang, s);
export const LANGS: { id: Lang; label: string }[] = [{ id: 'en', label: 'English' }, { id: 'te', label: 'తెలుగు' }, { id: 'hi', label: 'हिन्दी' }];
