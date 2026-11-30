import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  FiHome, FiUsers, FiGrid, FiCalendar, FiFileText,
  FiDollarSign, FiClock, FiCoffee, FiBell, FiUserCheck,
  FiChevronLeft, FiChevronRight
} from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';

// Admin sees everything; students see only their own pages
const ADMIN_NAV = [
  { to: '/',              icon: FiHome,      label: 'Dashboard' },
  { to: '/students',      icon: FiUsers,     label: 'Students' },
  { to: '/rooms',         icon: FiGrid,      label: 'Rooms' },
  { to: '/attendance',    icon: FiCalendar,  label: 'Attendance' },
  { to: '/leaves',        icon: FiClock,     label: 'Leaves' },
  { to: '/fees',          icon: FiDollarSign,label: 'Fees' },
  { to: '/complaints',    icon: FiFileText,  label: 'Complaints' },
  { to: '/mess',          icon: FiCoffee,    label: 'Mess Menu' },
  { to: '/notifications', icon: FiBell,      label: 'Notifications' },
  { to: '/users',         icon: FiUserCheck, label: 'Users' },
];

const STUDENT_NAV = [
  { to: '/',              icon: FiHome,      label: 'My Dashboard' },
  { to: '/my-attendance', icon: FiCalendar,  label: 'My Attendance' },
  { to: '/my-leaves',     icon: FiClock,     label: 'My Leaves' },
  { to: '/my-fees',       icon: FiDollarSign,label: 'My Fees' },
  { to: '/my-complaints', icon: FiFileText,  label: 'My Complaints' },
  { to: '/mess',          icon: FiCoffee,    label: 'Mess Menu' },
  { to: '/my-notifications', icon: FiBell,   label: 'Notifications' },
];

export default function Sidebar({ collapsed, setCollapsed }) {
  const { isAdmin } = useAuth();
  const NAV = isAdmin() ? ADMIN_NAV : STUDENT_NAV;

  return (
    <aside
      className={`bg-blue-900 text-white flex flex-col transition-all duration-200 ${
        collapsed ? 'w-16' : 'w-60'
      } min-h-screen flex-shrink-0`}
    >
      {/* Logo */}
      <div className={`flex items-center gap-3 px-4 py-5 border-b border-blue-800 ${collapsed ? 'justify-center' : ''}`}>
        <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center font-bold text-sm flex-shrink-0">
          SH
        </div>
        {!collapsed && <span className="font-bold text-lg tracking-tight">Smart Hostel</span>}
      </div>

      {/* Role chip */}
      {!collapsed && (
        <div className="px-4 pt-3">
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${isAdmin() ? 'bg-blue-700 text-blue-100' : 'bg-green-700 text-green-100'}`}>
            {isAdmin() ? '⚙ Admin' : '🎓 Student'}
          </span>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 py-3 px-2 space-y-0.5">
        {NAV.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'active' : 'inactive'} ${collapsed ? 'justify-center px-2' : ''}`
            }
            title={collapsed ? label : undefined}
          >
            <Icon className="w-5 h-5 flex-shrink-0" />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Collapse toggle */}
      <div className="p-2 border-t border-blue-800">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-blue-200 hover:bg-blue-800 transition-colors text-sm ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          {collapsed
            ? <FiChevronRight className="w-5 h-5" />
            : <><FiChevronLeft className="w-5 h-5" /><span>Collapse</span></>}
        </button>
      </div>
    </aside>
  );
}
