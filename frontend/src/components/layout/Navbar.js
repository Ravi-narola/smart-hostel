import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FiUser, FiMenu, FiLogOut } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';

const TITLES = {
  '/': 'Dashboard',
  '/students': 'Students',
  '/attendance': 'Attendance',
  '/leaves': 'Leave Management',
  '/rooms': 'Room Management',
  '/fees': 'Fee Management',
  '/complaints': 'Complaints',
  '/notifications': 'Notifications',
  '/mess': 'Mess Management',
  '/my-attendance': 'My Attendance',
  '/my-leaves': 'My Leaves',
  '/my-fees': 'My Fees',
  '/my-complaints': 'My Complaints',
  '/my-notifications': 'My Notifications',
};

export default function Navbar({ onMenuClick }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { auth, logout } = useAuth();

  const title = TITLES[location.pathname] || 'Smart Hostel';

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const isStudent =
    auth?.user?.role?.toUpperCase() === 'STUDENT';

  const studentName = auth?.student
    ? `${auth.student.firstName || ''} ${
        auth.student.lastName || ''
      }`.trim()
    : '';

  const displayName = isStudent
    ? studentName || auth?.user?.username || 'Student'
    : auth?.user?.username || 'User';

  const displayRole = auth?.user?.role || '';

  const handleLogout = () => {
    const confirmed = window.confirm(
      'Are you sure you want to logout?'
    );

    if (!confirmed) {
      return;
    }

    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="h-16 bg-white border-b border-gray-100 flex items-center justify-between px-6 flex-shrink-0">
      {/* Left Side */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onMenuClick}
          className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors lg:hidden"
          aria-label="Open menu"
        >
          <FiMenu className="w-5 h-5 text-gray-600" />
        </button>

        <div className="min-w-0">
          <h1 className="text-base font-semibold text-gray-900 truncate">
            {title}
          </h1>

          <p className="text-xs text-gray-400 hidden sm:block">
            {today}
          </p>
        </div>
      </div>

      {/* Right Side */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 pl-3 border-l border-gray-100">
          {/* Profile Icon */}
          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
            <FiUser className="w-4 h-4 text-blue-600" />
          </div>

          {/* User Information */}
          <div className="hidden sm:block min-w-0">
            <p className="text-sm font-medium text-gray-700 leading-none truncate max-w-[180px]">
              {displayName}
            </p>

            <p className="text-xs text-gray-400 mt-0.5">
              {displayRole}
            </p>
          </div>

          {/* Logout */}
          <button
            onClick={handleLogout}
            title="Logout"
            aria-label="Logout"
            className="ml-2 p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
          >
            <FiLogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}