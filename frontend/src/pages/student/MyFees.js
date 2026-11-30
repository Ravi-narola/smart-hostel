import React, { useState, useEffect, useCallback } from 'react';
import { FiRefreshCw } from 'react-icons/fi';
import { feeAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import {
  Spinner,
  ErrorMsg,
  StatusBadge,
  PageHeader,
  Table,
  EmptyState
} from '../../components/shared';

export default function MyFees() {
  const { auth } = useAuth();

  // Student Service ID — NOT Auth Service user ID
  const studentId = auth?.student?.id;

  const [fees, setFees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!studentId) {
      setLoading(false);
      setFees([]);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { data } = await feeAPI.getByStudent(studentId);
      setFees(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(
        e?.response?.data?.message ||
        e?.message ||
        'Unable to load fee records'
      );
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    load();
  }, [load]);

  const totalDue = fees
    .filter((f) => f.status !== 'PAID')
    .reduce(
      (acc, f) =>
        acc +
        (Number(f.pendingAmount) || Number(f.amount) || 0),
      0
    );

  return (
    <div>
      <PageHeader
        title="My Fees"
        subtitle={`${fees.length} records · ₹${totalDue.toFixed(0)} pending`}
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

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        {['PAID', 'PENDING', 'OVERDUE', 'PARTIAL'].map((status) => {
          const count = fees.filter(
            (f) => f.status === status
          ).length;

          const colorMap = {
            PAID: 'text-green-600 bg-green-50',
            PENDING: 'text-yellow-600 bg-yellow-50',
            OVERDUE: 'text-red-600 bg-red-50',
            PARTIAL: 'text-blue-600 bg-blue-50'
          };

          return (
            <div
              key={status}
              className={`rounded-xl p-4 ${colorMap[status]}`}
            >
              <p className="text-2xl font-bold">{count}</p>
              <p className="text-xs font-medium mt-0.5">
                {status}
              </p>
            </div>
          );
        })}
      </div>

      <div className="card">
        {loading ? (
          <Spinner />
        ) : (
          <Table
            headers={[
              'Type',
              'Amount',
              'Paid',
              'Pending',
              'Due Date',
              'Payment Date',
              'Status'
            ]}
          >
            {fees.map((f) => (
              <tr key={f.id} className="table-row">
                <td className="table-cell text-xs">
                  {f.feeType}
                </td>

                <td className="table-cell font-mono">
                  ₹{Number(f.amount || 0).toFixed(0)}
                </td>

                <td className="table-cell font-mono text-green-600">
                  ₹{Number(f.paidAmount || 0).toFixed(0)}
                </td>

                <td className="table-cell font-mono text-red-600">
                  ₹{Number(f.pendingAmount || 0).toFixed(0)}
                </td>

                <td className="table-cell">
                  {f.dueDate}
                </td>

                <td className="table-cell">
                  {f.paymentDate || '—'}
                </td>

                <td className="table-cell">
                  <StatusBadge value={f.status} />
                </td>
              </tr>
            ))}

            {fees.length === 0 && (
              <tr>
                <td colSpan={7}>
                  <EmptyState text="No fee records found" />
                </td>
              </tr>
            )}
          </Table>
        )}
      </div>
    </div>
  );
}