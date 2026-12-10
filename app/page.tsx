'use client';
import type React from 'react';
import { StoreProvider } from '@/lib/store';
import Shell, { NavProvider, useNav } from '@/components/Shell';
import Home from '@/apps/Home';
import Desk from '@/apps/Desk';
import CalendarApp from '@/apps/Calendar';
import People from '@/apps/People';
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
};

function Router() {
  const { app } = useNav();
  const V = VIEWS[app] || Home;
  return <V key={app} />;
}

export default function Page() {
  return (
    <StoreProvider>
      <NavProvider>
        <Shell>
          <Router />
        </Shell>
      </NavProvider>
    </StoreProvider>
  );
}
