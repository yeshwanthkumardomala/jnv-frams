'use client';
import Icon from '@/components/Icon';
import { Chip } from '@/components/ui';

const ITEMS = [
  { icon: 'shield', title: 'Face verification', stage: 'Planned', points: ['One-to-one check: the card says who, the face confirms it', 'Liveness check against photos and screens', 'Opt-in with guardian consent; templates only, never photos', 'Gate exits, exams and staff attendance first'] },
  { icon: 'card', title: 'RFID and NFC cards', stage: 'Planned', points: ['Secure NFC chip in the same card as the QR', 'Tap readers at the gate, dining hall and hostel doors', 'Readers keep working offline and sync later', 'Lost cards blocked on every reader within seconds'] },
  { icon: 'home', title: 'Dining hall', stage: 'Planned', points: ['Meal counts by session', 'Special diets flagged at the counter', 'Daily count matched with hostel strength'] },
  { icon: 'people', title: 'Guardian app', stage: 'Planned', points: ['Exit and return alerts for campus passes', 'Health room and absence alerts', 'Visit booking for visiting days'] },
  { icon: 'door', title: 'Visitor desk', stage: 'Planned', points: ['Photo and ID check at the gate', 'Meeting log with time in and out', 'Pre-approved visitor lists per student'] },
  { icon: 'calendar', title: 'Timetable and cover', stage: 'Planned', points: ['Timetable builder with clash checks', 'Automatic cover suggestions when staff are on leave', 'Fair rotation of evening and night duties'] },
  { icon: 'reports', title: 'Assessments', stage: 'Planned', points: ['Marks entry by subject', 'Progress reports for guardians', 'Term-wise trends per student'] },
  { icon: 'labs', title: 'Ask Nivas', stage: 'Exploring', points: ['Questions in plain words, such as who missed night check-in twice this week', 'Drafts of daily duty summaries', 'Flags for unusual patterns, sent to staff only'] },
];

export default function Labs() {
  return (
    <div className="dash">
      <div className="dash-h">
        <div>
          <h1>Coming to Nivas</h1>
          <p>Modules in planning. Each one plugs into the same people, cards and audit trail.</p>
        </div>
      </div>
      <div className="cards">
        {ITEMS.map((x) => (
          <article key={x.title} className="rcard">
            <div className="rcard-h">
              <span className="rcard-i"><Icon n={x.icon} s={22} /></span>
              <div style={{ flex: 1 }}><h3>{x.title}</h3></div>
              <Chip tone={x.stage === 'Planned' ? 'info' : 'muted'}>{x.stage}</Chip>
            </div>
            <ul>{x.points.map((p) => <li key={p}>{p}</li>)}</ul>
          </article>
        ))}
      </div>
    </div>
  );
}
