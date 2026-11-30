import React, { useEffect, useState } from 'react';
import {
  FiCalendar,
  FiDollarSign,
  FiFileText,
  FiClock
} from 'react-icons/fi';
import {
  attendanceAPI,
  feeAPI,
  leaveAPI,
  complaintAPI
} from '../../api';
import { useAuth } from '../../context/AuthContext';
import { StatCard, Spinner } from '../../components/shared';

export default function StudentDashboard() {
  const { auth } = useAuth();

  // Student Service ID — NOT Auth Service user ID
  const studentId = auth?.student?.id;

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!studentId) {
      setLoading(false);
      return;
    }

    setLoading(true);

    Promise.allSettled([
      attendanceAPI.getByStudent(studentId),
      feeAPI.getByStudent(studentId),
      leaveAPI.getByStudent(studentId),
      complaintAPI.getByStudent(studentId)
    ]).then(([att, fee, lv, cmp]) => {
      const getArray = (result) =>
        result.status === 'fulfilled' &&
        Array.isArray(result.value.data)
          ? result.value.data
          : [];

      const attendance = getArray(att);
      const fees = getArray(fee);
      const leaves = getArray(lv);
      const complaints = getArray(cmp);

      const present = attendance.filter(
        (a) => a.status === 'PRESENT'
      ).length;

      const total = attendance.length;

      setStats({
        attendancePct: total
          ? Math.round((present / total) * 100)
          : 0,

        totalDays: total,

        pendingFees: fees.filter(
          (f) =>
            f.status === 'PENDING' ||
            f.status === 'OVERDUE'
        ).length,

        pendingLeaves: leaves.filter(
          (l) => l.status === 'PENDING'
        ).length,

        openComplaints: complaints.filter(
          (c) =>
            c.status === 'OPEN' ||
            c.status === 'IN_PROGRESS'
        ).length
      });

      setLoading(false);
    });
  }, [studentId]);

  if (loading) {
    return <Spinner text="Loading your dashboard..." />;
  }

  if (!studentId) {
    return (
      <div className="card p-6 text-center text-gray-500">
        Student profile is still loading. Please refresh the page.
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="card p-6 text-center text-gray-500">
        Unable to load dashboard data.
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome, {auth?.user?.username} 👋
        </h1>

        <p className="text-sm text-gray-500 mt-0.5">
          Here's a summary of your hostel status.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Attendance"
          value={`${stats.attendancePct}%`}
          icon={FiCalendar}
          color="green"
          sub={`${stats.totalDays} days recorded`}
        />

        <StatCard
          label="Pending Fees"
          value={stats.pendingFees}
          icon={FiDollarSign}
          color="red"
          sub="Unpaid / Overdue"
        />

        <StatCard
          label="Pending Leaves"
          value={stats.pendingLeaves}
          icon={FiClock}
          color="yellow"
          sub="Awaiting approval"
        />

        <StatCard
          label="Open Complaints"
          value={stats.openComplaints}
          icon={FiFileText}
          color="blue"
          sub="Active complaints"
        />
      </div>
    </div>
  );
}