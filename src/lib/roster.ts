// JNV Rangareddy staff roster: names and posts only.
// Phone numbers and email addresses are deliberately not kept in code; they belong in the secure backend.
// House master and class teacher allotments are a starting assumption and can be changed by the Principal.

import type { Role } from './data';

export type RosterRow = { name: string; title: string; area: string; role: Role; house: string | null; prefix: string };

const T = (name: string, title: string, prefix = title.startsWith('PGT') ? 'PGT' : 'TGT', house: string | null = null): RosterRow => ({
  name, title: house ? `House Master · ${title}` : title, area: 'Teaching', role: house ? 'warden' : 'teacher', house, prefix,
});

// Order matters: positions 0–1 leadership, 2–5 house masters, 6–19 class teachers, then office, health, mess and estate staff.
export const ROSTER: RosterRow[] = [
  { name: 'D. Vijaya Bhasker', title: 'Principal', area: 'Leadership', role: 'principal', house: null, prefix: 'PRN' },
  { name: 'M. S. Methri', title: 'Vice Principal', area: 'Leadership', role: 'vp', house: null, prefix: 'VP' },
  T('K. J. M. Sridhar', 'TGT Hindi', 'TGT', 'Aravali'),
  T('Madhu Rani', 'TGT English', 'TGT', 'Nilgiri'),
  T('S. Jyothi Prasad', 'TGT Mathematics', 'TGT', 'Shivalik'),
  T('M. Sandhya Rani', 'TGT Social Science', 'TGT', 'Udaygiri'),
  T('N. Madhav', 'PGT Hindi'),
  T('Goda Bharathi', 'PGT English'),
  T('T. Jayanthi', 'PGT Chemistry'),
  T('B. Ramachandru', 'PGT Physics'),
  T('Mayukh Chowdhury', 'PGT Biology'),
  T('Zulfiqar Ali', 'PGT Commerce'),
  T('B. Ganesh', 'PGT Economics'),
  T('B. Kavitha', 'PGT IT'),
  T('Pakhare Ganesh Sakharam', 'TGT English'),
  T('B. Pavan Kumar', 'TGT Telugu'),
  T('V. S. R. Murthy', 'TGT Telugu'),
  T('B. Rama Krishna Goud', 'TGT Mathematics'),
  T('D. Maruthi', 'TGT Science'),
  T('Vidya Patil', 'TGT Computer Science'),
  { name: 'B. Srinivas', title: 'Office Superintendent', area: 'Office', role: 'office', house: null, prefix: 'OS' },
  { name: 'B. S. C. Poorna', title: 'Senior Secretariat Assistant', area: 'Office', role: 'office', house: null, prefix: 'SSA' },
  { name: 'V. Geetha', title: 'Staff Nurse', area: 'Health', role: 'nurse', house: null, prefix: 'SN' },
  { name: 'V. Jayapradha', title: 'Catering Supervisor', area: 'Mess and kitchen', role: 'staff', house: null, prefix: 'CS' },
  { name: 'S. Jagadeesh', title: 'Chowkidar (Day)', area: 'Security', role: 'gate', house: null, prefix: 'CW' },
  { name: 'D. Amru', title: 'Chowkidar (Night)', area: 'Security', role: 'gate', house: null, prefix: 'CW' },
  { name: 'K. Ramulu', title: 'Cook', area: 'Mess and kitchen', role: 'staff', house: null, prefix: 'CK' },
  { name: 'K. Raju', title: 'Mess Helper', area: 'Mess and kitchen', role: 'staff', house: null, prefix: 'MH' },
  { name: 'D. Sunil Kumar', title: 'Mess Helper', area: 'Mess and kitchen', role: 'staff', house: null, prefix: 'MH' },
  { name: 'T. Dinesh Singh', title: 'Electrician cum Plumber', area: 'Maintenance', role: 'staff', house: null, prefix: 'ECP' },
  { name: 'K. Vittal', title: 'Multi Tasking Staff', area: 'Maintenance', role: 'staff', house: null, prefix: 'MTS' },
  { name: 'B. Annapurna', title: 'Junior Secretariat Assistant', area: 'Office', role: 'office', house: null, prefix: 'JSA' },
  { name: 'M. Swetha', title: 'Junior Secretariat Assistant', area: 'Office', role: 'office', house: null, prefix: 'JSA' },
  { name: 'Ganesh Ranga', title: 'Junior Secretariat Assistant', area: 'Office', role: 'office', house: null, prefix: 'JSA' },
  T('Sudharshan', 'PGT History'),
  T('Goka Ashok', 'Art Teacher', 'MT'),
  T('Sagar Singh', 'PET (Male)', 'MT'),
  T('D. Prameela Kumari', 'PET (Female)', 'MT'),
  T('Subhash H. Hallale', 'Librarian', 'MT'),
  T('Niharika', 'German Language Teacher', 'MT'),
  T('Kavya', 'Music Teacher', 'MT'),
  { name: 'Aarthi Vyas', title: 'Counsellor', area: 'Teaching', role: 'teacher', house: null, prefix: 'CN' },
  { name: 'Ch. Anjaneyulu', title: 'Counsellor', area: 'Teaching', role: 'teacher', house: null, prefix: 'CN' },
  // Super admin: manages accounts, permissions and the whole-school command centre.
  { name: 'Yeshwanth Robotics', title: 'IT Administrator', area: 'Leadership', role: 'admin', house: null, prefix: 'ADM' },
];
