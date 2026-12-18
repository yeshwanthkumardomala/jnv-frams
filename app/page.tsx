'use client';
import HousePoints from '@/apps/HousePoints';
import Conduct from '@/apps/Conduct';
import Certificates from '@/apps/Certificates';
import LostFound from '@/apps/LostFound';
import Completion from '@/apps/Completion';
import type React from 'react';
import { StoreProvider } from '@/lib/store';
import Shell, { NavProvider, useNav, appsFor } from '@/components/Shell';
import { useStore } from '@/lib/store';
import Home from '@/apps/Home';
import Desk from '@/apps/Desk';
import CalendarApp from '@/apps/Calendar';
import People from '@/apps/People';
import { GuestHome, LockScreen } from '@/components/Extras';
import Translator from '@/components/Translator';
import Achievements from '@/apps/Achievements';
import Requests from '@/apps/Requests';
import AttReports from '@/apps/AttReports';
import Face from '@/apps/Face';
import Board from '@/apps/Board';
import Attendance from '@/apps/Attendance';
import Hostel from '@/apps/Hostel';
import Passes from '@/apps/Passes';
import Health from '@/apps/Health';
import DutyLog from '@/apps/DutyLog';
import Reports from '@/apps/Reports';
import Audit from '@/apps/Audit';
import Labs from '@/apps/Labs';
import Settings from '@/apps/Settings';
import Admin from '@/apps/Admin';
import Rfid from '@/apps/Rfid';
import Parent from '@/apps/Parent';
import Beds from '@/apps/Beds';
import Welfare from '@/apps/Welfare';
import Emergency from '@/apps/Emergency';
import Medical from '@/apps/Medical';
import MessPlan from '@/apps/MessPlan';
import Library from '@/apps/Library';
import Classroom from '@/apps/Classroom';
import Exams from '@/apps/Exams';
import EarlyWarning from '@/apps/EarlyWarning';
import Maintenance from '@/apps/Maintenance';
import Visitors from '@/apps/Visitors';
import Assets from '@/apps/Assets';
import StaffHr from '@/apps/StaffHr';
import Returns from '@/apps/Returns';
import ShareApp from '@/apps/ShareApp';
import Tasks from '@/apps/Tasks';
import Timetable from '@/apps/Timetable';
import StaffDesk from '@/apps/StaffDesk';
import Cards from '@/apps/Cards';
import Dining from '@/apps/Dining';
import Programmes from '@/apps/Programmes';
import Community from '@/apps/Community';
import Academics from '@/apps/Academics';
import Careers from '@/apps/Careers';
import Profile from '@/apps/Profile';
import Duties from '@/apps/Duties';
import StaffRoom from '@/apps/StaffRoom';

const VIEWS: Record<string, React.ComponentType> = {
  home: Home,
  desk: Desk,
  calendar: CalendarApp,
  people: People,
  attendance: Attendance,
  board: Board,
  face: Face,
  attrep: AttReports,
  requests: Requests,
  achievements: Achievements,
  hostel: Hostel,
  passes: Passes,
  health: Health,
  dutylog: DutyLog,
  reports: Reports,
  audit: Audit,
  labs: Labs,
  settings: Settings,
  tasks: Tasks,
  timetable: Timetable,
  staffdesk: StaffDesk,
  cards: Cards,
  dining: Dining,
  programmes: Programmes,
  community: Community,
  academics: Academics,
  careers: Careers,
  profile: Profile,
  duties: Duties,
  staffroom: StaffRoom,
  admin: Admin,
  rfid: Rfid,
  parent: Parent,
  beds: Beds,
  welfare: Welfare,
  emergency: Emergency,
  medical: Medical,
  messplan: MessPlan,
  library: Library,
  classroom: Classroom,
  exams: Exams,
  earlywarning: EarlyWarning,
  maintenance: Maintenance,
  visitors: Visitors,
  assets: Assets,
  staffhr: StaffHr,
  returns: Returns,
  share: ShareApp,
  housepoints: HousePoints,
  conduct: Conduct,
  certs: Certificates,
  lostfound: LostFound,
  completion: Completion,
};

function Router() {
  const { app } = useNav();
  const { d, role, signedIn, demo } = useStore();
  if (signedIn && !appsFor(role, (d as any).appOverrides).some((a) => a.id === app)) return demo ? <Home /> : null;
  const V = VIEWS[app] || Home;
  return <V key={app} />;
}

function Gate() {
  const { cloud, signedIn, locked } = useStore();
  if (signedIn && cloud.guest) return <GuestHome />;
  if (signedIn && locked) return <LockScreen />;
  return (
    <NavProvider>
      <Shell>
        <Router />
      </Shell>
    </NavProvider>
  );
}

export default function Page() {
  return (
    <StoreProvider>
      <Translator />
      <Gate />
    </StoreProvider>
  );
}
