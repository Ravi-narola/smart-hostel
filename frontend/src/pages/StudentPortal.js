import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  attendanceAPI,
  leaveAPI,
  feeAPI,
  complaintAPI,
  messAPI,
} from '../api';
import { Spinner, ErrorMsg, StatusBadge } from '../components/shared';
import {
  FiUser,
  FiCalendar,
  FiDollarSign,
  FiFileText,
  FiClock,
  FiCoffee,
  FiLogOut,
} from 'react-icons/fi';

function Section({ title, icon: Icon, children }) {
  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <Icon className="w-5 h-5 text-blue-600" />
        <h2 className="text-base font-semibold text-gray-900">{title}</h2>
      </div>
      {children}
    </div>
  );
}

export default function StudentPortal() {
  const { auth, logout } = useAuth();

  const user = auth?.user;
  const student = auth?.student;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attendance, setAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [fees, setFees] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [todayMenu, setTodayMenu] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const today = new Date().toISOString().split('T')[0];

      /*
       * AuthContext already loads the matching Student Service record
       * into auth.student after student login.
       *
       * Student Service ID must be used for:
       * - Attendance
       * - Leave
       * - Fee
       * - Complaint
       *
       * Auth Service user ID is different from Student Service student ID.
       */
      if (student?.id) {
        const [
          attRes,
          leaveRes,
          feeRes,
          compRes,
        ] = await Promise.allSettled([
          attendanceAPI.getByStudent(student.id),
          leaveAPI.getByStudent(student.id),
          feeAPI.getByStudent(student.id),
          complaintAPI.getByStudent(student.id),
        ]);

        setAttendance(
          attRes.status === 'fulfilled'
            ? attRes.value.data || []
            : []
        );

        setLeaves(
          leaveRes.status === 'fulfilled'
            ? leaveRes.value.data || []
            : []
        );

        setFees(
          feeRes.status === 'fulfilled'
            ? feeRes.value.data || []
            : []
        );

        setComplaints(
          compRes.status === 'fulfilled'
            ? compRes.value.data || []
            : []
        );
      } else {
        setAttendance([]);
        setLeaves([]);
        setFees([]);
        setComplaints([]);
      }

      // Today's mess menu
      try {
        const { data: menuData } = await messAPI.getByDate(today);

        setTodayMenu(
          Array.isArray(menuData)
            ? menuData[0]
            : menuData
        );
      } catch (_) {
        setTodayMenu(null);
      }
    } catch (e) {
      setError(
        e?.response?.data?.message ||
        e?.message ||
        'Unable to load student portal.'
      );
    } finally {
      setLoading(false);
    }
  }, [student]);

  useEffect(() => {
    load();
  }, [load]);

  const presentCount = attendance.filter(
    (a) => a.status === 'PRESENT'
  ).length;

  const attendancePct = attendance.length
    ? Math.round((presentCount / attendance.length) * 100)
    : 0;

  const pendingFees = fees.filter(
    (f) => f.status === 'PENDING' || f.status === 'OVERDUE'
  );

  const pendingLeaves = leaves.filter(
    (l) => l.status === 'PENDING'
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Spinner text="Loading your portal..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <header className="bg-blue-900 text-white px-6 py-4 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-700 rounded-xl flex items-center justify-center font-bold">
            SH
          </div>

          <div>
            <p className="font-bold text-base">
              Smart Hostel
            </p>
            <p className="text-blue-300 text-xs">
              Student Portal
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="font-medium text-sm">
              {user?.username || 'Student'}
            </p>

            <p className="text-blue-300 text-xs">
              {user?.email || ''}
            </p>
          </div>

          <button
            onClick={logout}
            className="flex items-center gap-1.5 bg-blue-800 hover:bg-blue-700 px-3 py-1.5 rounded-lg text-sm transition-colors"
          >
            <FiLogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-6 space-y-6">
        {error && <ErrorMsg message={error} />}

        {!student && !error && (
          <ErrorMsg message="Student profile is still loading or could not be found." />
        )}

        {/* Welcome */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-6 text-white">
          <p className="text-blue-200 text-sm">
            Welcome back 👋
          </p>

          <h1 className="text-2xl font-bold mt-1">
            {student
              ? `${student.firstName} ${student.lastName}`
              : user?.username || 'Student'}
          </h1>

          {student && (
            <p className="text-blue-200 text-sm mt-1">
              {student.course} · Semester {student.semester} ·{' '}
              {student.studentId}
            </p>
          )}
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            {
              label: 'Attendance',
              value: `${attendancePct}%`,
              sub: `${presentCount}/${attendance.length} days`,
              color:
                attendancePct >= 75
                  ? 'text-green-600'
                  : 'text-red-600',
            },
            {
              label: 'Pending Fees',
              value: pendingFees.length,
              sub: `₹${pendingFees
                .reduce(
                  (a, f) => a + Number(f.amount || 0),
                  0
                )
                .toFixed(0)} due`,
              color: 'text-yellow-600',
            },
            {
              label: 'Leave Requests',
              value: leaves.length,
              sub: `${pendingLeaves.length} pending`,
              color: 'text-blue-600',
            },
            {
              label: 'Complaints',
              value: complaints.length,
              sub: `${
                complaints.filter(
                  (c) => c.status === 'OPEN'
                ).length
              } open`,
              color: 'text-purple-600',
            },
          ].map(
            ({ label, value, sub, color }) => (
              <div
                key={label}
                className="card text-center"
              >
                <p
                  className={`text-2xl font-bold ${color}`}
                >
                  {value}
                </p>

                <p className="text-xs font-medium text-gray-700 mt-0.5">
                  {label}
                </p>

                <p className="text-xs text-gray-400">
                  {sub}
                </p>
              </div>
            )
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Today's Mess */}
          <Section
            title="Today's Mess Menu"
            icon={FiCoffee}
          >
            {todayMenu ? (
              <div className="space-y-2 text-sm">
                {[
                  ['☀️ Breakfast', todayMenu.breakfast],
                  ['🌞 Lunch', todayMenu.lunch],
                  ['🌙 Dinner', todayMenu.dinner],
                ].map(([label, val]) => (
                  <div
                    key={label}
                    className="flex gap-3"
                  >
                    <span className="text-gray-400 w-28 flex-shrink-0">
                      {label}
                    </span>

                    <span className="text-gray-700">
                      {val || (
                        <em className="text-gray-300">
                          Not set
                        </em>
                      )}
                    </span>
                  </div>
                ))}

                {todayMenu.specialMenu && (
                  <div className="mt-2 pt-2 border-t border-gray-100 text-xs text-purple-600">
                    ✨ Special: {todayMenu.specialMenu}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-400 italic">
                No menu added for today.
              </p>
            )}
          </Section>

          {/* Recent Attendance */}
          <Section
            title="Recent Attendance"
            icon={FiCalendar}
          >
            {attendance.length === 0 ? (
              <p className="text-sm text-gray-400 italic">
                No records found.
              </p>
            ) : (
              <div className="space-y-1.5">
                {attendance
                  .slice(-7)
                  .reverse()
                  .map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between py-1 border-b border-gray-50 last:border-0"
                    >
                      <span className="text-sm text-gray-700">
                        {a.attendanceDate}
                      </span>

                      <StatusBadge value={a.status} />
                    </div>
                  ))}

                {attendance.length > 7 && (
                  <p className="text-xs text-gray-400 pt-1">
                    Showing last 7 records of{' '}
                    {attendance.length}
                  </p>
                )}
              </div>
            )}
          </Section>

          {/* Fees */}
          <Section
            title="Fee Status"
            icon={FiDollarSign}
          >
            {fees.length === 0 ? (
              <p className="text-sm text-gray-400 italic">
                No fee records found.
              </p>
            ) : (
              <div className="space-y-2">
                {fees.slice(0, 5).map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between py-1.5 border-b border-gray-50 last:border-0"
                  >
                    <div>
                      <p className="text-sm font-medium text-gray-800">
                        {f.feeType}
                      </p>

                      <p className="text-xs text-gray-400">
                        Due: {f.dueDate}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-sm font-semibold text-gray-800">
                        ₹{Number(f.amount || 0).toFixed(0)}
                      </p>

                      <StatusBadge value={f.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Section>

          {/* Leave Requests */}
          <Section
            title="Leave Requests"
            icon={FiClock}
          >
            {leaves.length === 0 ? (
              <p className="text-sm text-gray-400 italic">
                No leave requests found.
              </p>
            ) : (
              <div className="space-y-2">
                {leaves.slice(0, 5).map((l) => (
                  <div
                    key={l.id}
                    className="flex items-center justify-between py-1.5 border-b border-gray-50 last:border-0"
                  >
                    <div>
                      <p className="text-sm font-medium text-gray-800">
                        {l.leaveType}
                      </p>

                      <p className="text-xs text-gray-400">
                        {l.fromDate} → {l.toDate}
                      </p>
                    </div>

                    <StatusBadge value={l.status} />
                  </div>
                ))}
              </div>
            )}
          </Section>

          {/* Complaints */}
          <Section
            title="My Complaints"
            icon={FiFileText}
          >
            {complaints.length === 0 ? (
              <p className="text-sm text-gray-400 italic">
                No complaints filed.
              </p>
            ) : (
              <div className="space-y-2">
                {complaints.slice(0, 5).map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between py-1.5 border-b border-gray-50 last:border-0"
                  >
                    <div>
                      <p className="text-sm font-medium text-gray-800">
                        {c.title}
                      </p>

                      <p className="text-xs text-gray-400">
                        {c.category} · {c.priority}
                      </p>
                    </div>

                    <StatusBadge value={c.status} />
                  </div>
                ))}
              </div>
            )}
          </Section>

          {/* Profile */}
          {student && (
            <Section
              title="My Profile"
              icon={FiUser}
            >
              <div className="space-y-2 text-sm">
                {[
                  ['Student ID', student.studentId],
                  ['Email', student.email],
                  ['Mobile', student.mobileNumber],
                  ['Course', student.course],
                  ['Semester', student.semester],
                  ['City', student.city],
                ].map(([label, val]) =>
                  val ? (
                    <div
                      key={label}
                      className="flex gap-3"
                    >
                      <span className="text-gray-400 w-28 flex-shrink-0">
                        {label}
                      </span>

                      <span className="text-gray-700 font-medium">
                        {val}
                      </span>
                    </div>
                  ) : null
                )}
              </div>
            </Section>
          )}
        </div>
      </main>
    </div>
  );
}