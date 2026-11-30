import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiUsers, FiGrid, FiCalendar, FiDollarSign,
  FiFileText, FiClock, FiBell, FiCoffee
} from 'react-icons/fi';
import { studentAPI, roomAPI, attendanceAPI, complaintAPI, feeAPI, leaveAPI } from '../api';
import { StatCard, Spinner } from '../components/shared';
import { useAuth } from '../context/AuthContext';

export default function AdminDashboard() {
  const { auth } = useAuth();
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    Promise.allSettled([
      studentAPI.getAll(),
      roomAPI.getAll(),
      attendanceAPI.getByDate(today),
      complaintAPI.getByStatus('OPEN'),
      feeAPI.getByStatus('PENDING'),
      leaveAPI.getByStatus('PENDING'),
      roomAPI.getByStatus('AVAILABLE'),
    ]).then(results => {
      const get = (r) => (r.status === 'fulfilled' && Array.isArray(r.value.data) ? r.value.data : []);
      setStats({
        students:       get(results[0]).length,
        rooms:          get(results[1]).length,
        presentToday:   get(results[2]).length,
        openComplaints: get(results[3]).length,
        pendingFees:    get(results[4]).length,
        pendingLeaves:  get(results[5]).length,
        availableRooms: get(results[6]).length,
      });
      setLoading(false);
    });
  }, []);

  if (loading) return <Spinner text="Loading dashboard..." />;

  const cards = [
    { label: 'Total Students',   value: stats.students,       icon: FiUsers,     color: 'blue',   to: '/students' },
    { label: 'Total Rooms',      value: stats.rooms,          icon: FiGrid,      color: 'purple', to: '/rooms',   sub: `${stats.availableRooms} available` },
    { label: 'Present Today',    value: stats.presentToday,   icon: FiCalendar,  color: 'green',  to: '/attendance' },
    { label: 'Open Complaints',  value: stats.openComplaints, icon: FiFileText,  color: 'red',    to: '/complaints' },
    { label: 'Pending Fees',     value: stats.pendingFees,    icon: FiDollarSign,color: 'yellow', to: '/fees' },
    { label: 'Pending Leaves',   value: stats.pendingLeaves,  icon: FiClock,     color: 'blue',   to: '/leaves' },
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Welcome, {auth?.user?.username} 👋</h1>
        <p className="text-sm text-gray-500 mt-0.5">Here's what's happening at your hostel today.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {cards.map(({ to, ...props }) => (
          <Link key={props.label} to={to} className="hover:scale-[1.02] transition-transform">
            <StatCard {...props} />
          </Link>
        ))}
      </div>

      <div className="card">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { to: '/students',   icon: FiUsers,     label: 'Add Student',   color: 'bg-blue-50 text-blue-700' },
            { to: '/rooms',      icon: FiGrid,      label: 'Manage Rooms',  color: 'bg-purple-50 text-purple-700' },
            { to: '/attendance', icon: FiCalendar,  label: 'Mark Attendance',color: 'bg-green-50 text-green-700' },
            { to: '/mess',       icon: FiCoffee,    label: 'Update Menu',   color: 'bg-orange-50 text-orange-700' },
          ].map(({ to, icon: Icon, label, color }) => (
            <Link key={to} to={to} className={`flex flex-col items-center gap-2 p-4 rounded-xl ${color} hover:opacity-80 transition-opacity`}>
              <Icon className="w-6 h-6" />
              <span className="text-xs font-medium text-center">{label}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
