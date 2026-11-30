import React, { useEffect, useMemo, useState } from 'react';
import {
  FiCheck,
  FiX,
  FiRefreshCw,
  FiUsers,
  FiCalendar,
  FiSave,
} from 'react-icons/fi';

import { attendanceAPI, studentAPI } from '../../api';

import {
  Spinner,
  ErrorMsg,
  PageHeader,
  SearchInput,
} from '../../components/shared';

const TEAM_OPTIONS = [
  'Team A',
  'Team B',
  'Team C',
  'Team D',
];

const getToday = () => {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(
    date.getMonth() + 1
  ).padStart(2, '0');
  const day = String(
    date.getDate()
  ).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

export default function AttendancePage() {
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState([]);

  const [selectedDate, setSelectedDate] =
    useState(getToday());

  const [selectedTeam, setSelectedTeam] =
    useState('Team A');

  const [search, setSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [attendanceLoading, setAttendanceLoading] =
    useState(false);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  /*
   * Stores attendance status:
   *
   * {
   *   1: "PRESENT",
   *   2: "ABSENT"
   * }
   */
  const [attendanceStatus, setAttendanceStatus] =
    useState({});

  /*
   * Load all students
   */
  const loadStudents = async () => {
    try {
      setLoading(true);
      setError('');

      const response =
        await studentAPI.getAll();

      const data = Array.isArray(response.data)
        ? response.data
        : [];

      setStudents(data);
    } catch (e) {
      setError(
        e?.message ||
        'Unable to load students.'
      );
    } finally {
      setLoading(false);
    }
  };

  /*
   * Load attendance for selected date
   */
  const loadAttendance = async () => {
    try {
      setAttendanceLoading(true);
      setError('');
      setSuccess('');

      const response =
        await attendanceAPI.getByDate(
          selectedDate
        );

      const data = Array.isArray(response.data)
        ? response.data
        : [];

      setAttendance(data);

      const statusMap = {};

      data.forEach((record) => {
        statusMap[record.studentId] =
          record.status;
      });

      setAttendanceStatus(statusMap);
    } catch (e) {
      setError(
        e?.message ||
        'Unable to load attendance.'
      );
    } finally {
      setAttendanceLoading(false);
    }
  };

  /*
   * Initial student load
   */
  useEffect(() => {
    loadStudents();
  }, []);

  /*
   * Reload attendance whenever date changes
   */
  useEffect(() => {
    if (selectedDate) {
      loadAttendance();
    }
  }, [selectedDate]);

  /*
   * Teams available in student data
   */
  const availableTeams = useMemo(() => {
    const teams = students
      .map((student) => student.team)
      .filter(Boolean);

    const uniqueTeams = [
      ...new Set(teams),
    ];

    /*
     * Keep standard Team A-D options,
     * plus any other teams already stored
     * in the database.
     */
    const merged = [
      ...TEAM_OPTIONS,
      ...uniqueTeams,
    ];

    return [...new Set(merged)];
  }, [students]);

  /*
   * Students of selected team
   */
  const teamStudents = useMemo(() => {
    return students.filter(
      (student) =>
        student.team === selectedTeam
    );
  }, [students, selectedTeam]);

  /*
   * Search inside selected team
   */
  const filteredStudents = useMemo(() => {
    const query =
      search.trim().toLowerCase();

    if (!query) {
      return teamStudents;
    }

    return teamStudents.filter(
      (student) => {
        const fullName =
          `${student.firstName || ''} ${student.lastName || ''
            }`.toLowerCase();

        return (
          fullName.includes(query) ||
          student.studentId
            ?.toLowerCase()
            .includes(query) ||
          student.email
            ?.toLowerCase()
            .includes(query) ||
          student.mobileNumber
            ?.toLowerCase()
            .includes(query)
        );
      }
    );
  }, [teamStudents, search]);

  /*
   * Change one student's status
   */
  const setStudentStatus = (
    studentId,
    status
  ) => {
    setAttendanceStatus(
      (current) => ({
        ...current,
        [studentId]: status,
      })
    );

    setSuccess('');
  };

  /*
   * Select all students PRESENT
   */
  const markAllPresent = () => {
    const updated = {
      ...attendanceStatus,
    };

    teamStudents.forEach((student) => {
      updated[student.id] = 'PRESENT';
    });

    setAttendanceStatus(updated);
    setSuccess('');
  };

  /*
   * Select all students ABSENT
   */
  const markAllAbsent = () => {
    const updated = {
      ...attendanceStatus,
    };

    teamStudents.forEach((student) => {
      updated[student.id] = 'ABSENT';
    });

    setAttendanceStatus(updated);
    setSuccess('');
  };

  /*
   * Submit attendance
   */
  const handleSubmit = async () => {
    if (!teamStudents.length) {
      setError(
        `No students found in ${selectedTeam}.`
      );
      return;
    }

    const unmarkedStudents =
      teamStudents.filter(
        (student) =>
          !attendanceStatus[student.id]
      );

    if (unmarkedStudents.length > 0) {
      setError(
        `Please mark attendance for all ${selectedTeam} students before submitting.`
      );
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      /*
       * Existing attendance records for this date
       * are stored in `attendance`.
       */
      const existingRecords = new Map();

      attendance.forEach((record) => {
        existingRecords.set(
          record.studentId,
          record
        );
      });

      /*
       * Only submit selected team's students.
       */
      for (const student of teamStudents) {
        const status =
          attendanceStatus[student.id];

        const existingRecord =
          existingRecords.get(student.id);

        const payload = {
          studentId: student.id,
          attendanceDate: selectedDate,
          status,
          remarks: '',
        };

        /*
         * Existing record -> UPDATE
         *
         * New record -> CREATE
         */
        if (existingRecord) {
          await attendanceAPI.update(
            existingRecord.id,
            payload
          );
        } else {
          await attendanceAPI.create(
            payload
          );
        }
      }

      setSuccess(
        `${selectedTeam} attendance saved successfully for ${selectedDate}.`
      );

      await loadAttendance();
    } catch (e) {
      console.error(
        'Attendance save error:',
        e
      );

      setError(
        e?.message ||
        'Unable to save attendance. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  /*
   * Refresh everything
   */
  const handleRefresh = async () => {
    setSuccess('');
    setError('');

    await Promise.all([
      loadStudents(),
      loadAttendance(),
    ]);
  };

  /*
   * Statistics
   */
  const presentCount = teamStudents.filter(
    (student) =>
      attendanceStatus[student.id] ===
      'PRESENT'
  ).length;

  const absentCount = teamStudents.filter(
    (student) =>
      attendanceStatus[student.id] ===
      'ABSENT'
  ).length;

  const unmarkedCount =
    teamStudents.length -
    presentCount -
    absentCount;

  return (
    <div>
      <PageHeader
        title="Attendance"
        subtitle="Manage team-wise student attendance"
        action={
          <button
            onClick={handleRefresh}
            disabled={
              loading ||
              attendanceLoading ||
              saving
            }
            className="btn-secondary"
            title="Refresh attendance"
          >
            <FiRefreshCw
              className={`w-4 h-4 ${loading ||
                  attendanceLoading
                  ? 'animate-spin'
                  : ''
                }`}
            />
            <span className="hidden sm:inline">
              Refresh
            </span>
          </button>
        }
      />

      {error && (
        <div className="mb-4">
          <ErrorMsg message={error} />
        </div>
      )}

      {success && (
        <div className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
          {success}
        </div>
      )}

      {/* Filters */}
      <div className="card mb-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Date */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              <FiCalendar className="mr-1 inline w-4 h-4" />
              Attendance Date
            </label>

            <input
              type="date"
              value={selectedDate}
              onChange={(e) =>
                setSelectedDate(
                  e.target.value
                )
              }
              className="form-input"
              disabled={saving}
            />
          </div>

          {/* Team */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              <FiUsers className="mr-1 inline w-4 h-4" />
              Team
            </label>

            <select
              value={selectedTeam}
              onChange={(e) => {
                setSelectedTeam(
                  e.target.value
                );
                setSearch('');
                setSuccess('');
              }}
              className="form-select"
              disabled={saving}
            >
              {availableTeams.map(
                (team) => (
                  <option
                    key={team}
                    value={team}
                  >
                    {team}
                  </option>
                )
              )}
            </select>
          </div>

          {/* Search */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Search Student
            </label>

            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Name, ID, email..."
            />
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="card">
          <p className="text-xs font-medium text-gray-500">
            Total
          </p>

          <p className="mt-1 text-2xl font-bold text-gray-900">
            {teamStudents.length}
          </p>
        </div>

        <div className="card">
          <p className="text-xs font-medium text-green-600">
            Present
          </p>

          <p className="mt-1 text-2xl font-bold text-green-600">
            {presentCount}
          </p>
        </div>

        <div className="card">
          <p className="text-xs font-medium text-red-600">
            Absent
          </p>

          <p className="mt-1 text-2xl font-bold text-red-600">
            {absentCount}
          </p>
        </div>

        <div className="card">
          <p className="text-xs font-medium text-orange-600">
            Unmarked
          </p>

          <p className="mt-1 text-2xl font-bold text-orange-600">
            {unmarkedCount}
          </p>
        </div>
      </div>

      {/* Attendance */}
      <div className="card">
        {/* Header actions */}
        <div className="mb-5 flex flex-col gap-3 border-b border-gray-100 pb-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="font-semibold text-gray-900">
              {selectedTeam} Attendance
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              {selectedDate}
              {' • '}
              {teamStudents.length} students
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={markAllPresent}
              disabled={
                !teamStudents.length ||
                saving
              }
              className="btn-success"
            >
              <FiCheck className="w-4 h-4" />
              All Present
            </button>

            <button
              type="button"
              onClick={markAllAbsent}
              disabled={
                !teamStudents.length ||
                saving
              }
              className="btn-danger"
            >
              <FiX className="w-4 h-4" />
              All Absent
            </button>
          </div>
        </div>

        {loading ||
          attendanceLoading ? (
          <Spinner />
        ) : teamStudents.length === 0 ? (
          <div className="py-12 text-center">
            <FiUsers className="mx-auto mb-3 h-10 w-10 text-gray-300" />

            <h3 className="font-semibold text-gray-700">
              No students in {selectedTeam}
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              Assign students to this team from
              the Students page.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100 text-left">
                    <th className="table-header">
                      #
                    </th>

                    <th className="table-header">
                      Student
                    </th>

                    <th className="table-header">
                      Student ID
                    </th>

                    <th className="table-header">
                      Course
                    </th>

                    <th className="table-header">
                      Attendance
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredStudents.map(
                    (student, index) => {
                      const status =
                        attendanceStatus[
                        student.id
                        ];

                      return (
                        <tr
                          key={student.id}
                          className="table-row"
                        >
                          <td className="table-cell text-gray-400">
                            {index + 1}
                          </td>

                          <td className="table-cell">
                            <div className="font-medium text-gray-900">
                              {
                                student.firstName
                              }{' '}
                              {
                                student.lastName
                              }
                            </div>

                            <div className="text-xs text-gray-400">
                              {student.email}
                            </div>
                          </td>

                          <td className="table-cell font-mono text-xs">
                            {
                              student.studentId
                            }
                          </td>

                          <td className="table-cell">
                            {student.course ||
                              '—'}
                          </td>

                          <td className="table-cell">
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setStudentStatus(
                                    student.id,
                                    'PRESENT'
                                  )
                                }
                                disabled={saving}
                                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition ${status ===
                                    'PRESENT'
                                    ? 'bg-green-600 text-white shadow-sm'
                                    : 'border border-green-200 bg-green-50 text-green-700 hover:bg-green-100'
                                  }`}
                              >
                                <FiCheck className="w-4 h-4" />
                                Present
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setStudentStatus(
                                    student.id,
                                    'ABSENT'
                                  )
                                }
                                disabled={saving}
                                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition ${status ===
                                    'ABSENT'
                                    ? 'bg-red-600 text-white shadow-sm'
                                    : 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                                  }`}
                              >
                                <FiX className="w-4 h-4" />
                                Absent
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    }
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="space-y-3 md:hidden">
              {filteredStudents.map(
                (student, index) => {
                  const status =
                    attendanceStatus[
                    student.id
                    ];

                  return (
                    <div
                      key={student.id}
                      className="rounded-xl border border-gray-200 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-400">
                              #{index + 1}
                            </span>

                            <h4 className="truncate font-semibold text-gray-900">
                              {
                                student.firstName
                              }{' '}
                              {
                                student.lastName
                              }
                            </h4>
                          </div>

                          <p className="mt-1 text-xs text-gray-500">
                            {
                              student.studentId
                            }
                            {student.course &&
                              ` • ${student.course}`}
                          </p>
                        </div>

                        <span className="badge-blue shrink-0">
                          {selectedTeam}
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setStudentStatus(
                              student.id,
                              'PRESENT'
                            )
                          }
                          disabled={saving}
                          className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold ${status ===
                              'PRESENT'
                              ? 'bg-green-600 text-white'
                              : 'bg-green-50 text-green-700 border border-green-200'
                            }`}
                        >
                          <FiCheck className="w-4 h-4" />
                          Present
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setStudentStatus(
                              student.id,
                              'ABSENT'
                            )
                          }
                          disabled={saving}
                          className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold ${status ===
                              'ABSENT'
                              ? 'bg-red-600 text-white'
                              : 'bg-red-50 text-red-700 border border-red-200'
                            }`}
                        >
                          <FiX className="w-4 h-4" />
                          Absent
                        </button>
                      </div>
                    </div>
                  );
                }
              )}
            </div>

            {/* Submit */}
            <div className="mt-5 flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-gray-500">
                {unmarkedCount > 0
                  ? `${unmarkedCount} student(s) still unmarked`
                  : 'All students have been marked'}
              </p>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={
                  saving ||
                  !teamStudents.length ||
                  unmarkedCount > 0
                }
                className="btn-primary w-full sm:w-auto"
              >
                {saving ? (
                  <>
                    <FiRefreshCw className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <FiSave className="w-4 h-4" />
                    Submit Attendance
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}