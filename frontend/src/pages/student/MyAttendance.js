import React, { useState, useEffect, useCallback } from 'react';
import { FiRefreshCw } from 'react-icons/fi';
import { attendanceAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import {
  Spinner,
  ErrorMsg,
  StatusBadge,
  PageHeader,
  Table,
  EmptyState
} from '../../components/shared';

export default function MyAttendance() {
  const { auth } = useAuth();

  // Student Service ID — NOT Auth Service user ID
  const studentId = auth?.student?.id;

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!studentId) {
      setLoading(false);
      setRecords([]);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { data } = await attendanceAPI.getByStudent(studentId);

      const arr = Array.isArray(data) ? data : [];

      setRecords(
        arr.sort((a, b) =>
          b.attendanceDate?.localeCompare(a.attendanceDate)
        )
      );
    } catch (e) {
      setError(
        e?.response?.data?.message ||
        e?.message ||
        'Unable to load attendance records'
      );
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    load();
  }, [load]);

  const present = records.filter(
    (r) => r.status === 'PRESENT'
  ).length;

  const pct = records.length
    ? Math.round((present / records.length) * 100)
    : 0;

  return (
    <div>
      <PageHeader
        title="My Attendance"
        subtitle={`${records.length} records · ${pct}% present`}
        action={
          <button
            onClick={load}
            className="btn-secondary"
            disabled={loading || !studentId}
          >
            <FiRefreshCw className="w-4 h-4" />
          </button>
        }
      />

      {error && (
        <div className="mb-4">
          <ErrorMsg message={error} />
        </div>
      )}

      {!studentId && !loading && !error && (
        <div className="card p-6 text-center text-gray-500">
          Student profile is still loading. Please refresh the page.
        </div>
      )}

      <div className="card">
        {loading ? (
          <Spinner />
        ) : (
          <Table headers={['Date', 'Status', 'Remarks']}>
            {records.map((r) => (
              <tr key={r.id} className="table-row">
                <td className="table-cell font-medium">
                  {r.attendanceDate}
                </td>

                <td className="table-cell">
                  <StatusBadge value={r.status} />
                </td>

                <td className="table-cell text-gray-400 text-xs">
                  {r.remarks || '—'}
                </td>
              </tr>
            ))}

            {records.length === 0 && (
              <tr>
                <td colSpan={3}>
                  <EmptyState text="No attendance records found" />
                </td>
              </tr>
            )}
          </Table>
        )}
      </div>
    </div>
  );
}