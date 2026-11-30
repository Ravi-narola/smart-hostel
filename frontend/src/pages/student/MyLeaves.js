import React, { useState, useEffect, useCallback } from 'react';
import { FiPlus, FiRefreshCw } from 'react-icons/fi';
import { leaveAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import {
  Spinner,
  ErrorMsg,
  StatusBadge,
  Modal,
  ConfirmDialog,
  PageHeader,
  Table,
  FormRow,
  EmptyState
} from '../../components/shared';

const today = new Date().toISOString().split('T')[0];

const INITIAL = {
  fromDate: today,
  toDate: today,
  leaveType: 'HOME_LEAVE',
  reason: ''
};

export default function MyLeaves() {
  const { auth } = useAuth();

  // Student Service ID — NOT Auth Service user ID
  const studentId = auth?.student?.id;

  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(INITIAL);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [formError, setFormError] = useState('');

  const load = useCallback(async () => {
    if (!studentId) {
      setLoading(false);
      setLeaves([]);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { data } = await leaveAPI.getByStudent(studentId);

      setLeaves(
        Array.isArray(data)
          ? data.sort((a, b) =>
              b.fromDate?.localeCompare(a.fromDate)
            )
          : []
      );
    } catch (e) {
      setError(
        e?.response?.data?.message ||
        e?.message ||
        'Unable to load leave requests'
      );
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async () => {
    if (!studentId) {
      setFormError('Student profile is not loaded yet.');
      return;
    }

    if (
      !form.fromDate ||
      !form.toDate ||
      !form.leaveType
    ) {
      setFormError('All fields required.');
      return;
    }

    if (form.toDate < form.fromDate) {
      setFormError('To Date cannot be before From Date.');
      return;
    }

    setSaving(true);
    setFormError('');

    try {
      await leaveAPI.create({
        ...form,
        studentId,
        status: 'PENDING'
      });

      setModalOpen(false);
      setForm(INITIAL);
      load();
    } catch (e) {
      setFormError(
        e?.response?.data?.message ||
        e?.message ||
        'Unable to submit leave request'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await leaveAPI.delete(deleteId);
      setDeleteId(null);
      load();
    } catch (e) {
      setError(
        e?.response?.data?.message ||
        e?.message ||
        'Unable to cancel leave request'
      );
      setDeleteId(null);
    }
  };

  const set = (key) => (e) =>
    setForm((current) => ({
      ...current,
      [key]: e.target.value
    }));

  // Students can only delete PENDING leaves
  const canDelete = (leave) =>
    leave.status === 'PENDING';

  return (
    <div>
      <PageHeader
        title="My Leaves"
        subtitle={`${leaves.length} requests`}
        action={
          <div className="flex gap-2">
            <button
              onClick={load}
              className="btn-secondary"
              disabled={loading || !studentId}
            >
              <FiRefreshCw className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                setForm(INITIAL);
                setFormError('');
                setModalOpen(true);
              }}
              className="btn-primary"
              disabled={!studentId}
            >
              <FiPlus className="w-4 h-4" />
              Apply Leave
            </button>
          </div>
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
          <Table
            headers={[
              'Leave Type',
              'From',
              'To',
              'Reason',
              'Status',
              'Remarks',
              'Actions'
            ]}
          >
            {leaves.map((leave) => (
              <tr
                key={leave.id}
                className="table-row"
              >
                <td className="table-cell text-xs">
                  {leave.leaveType}
                </td>

                <td className="table-cell">
                  {leave.fromDate}
                </td>

                <td className="table-cell">
                  {leave.toDate}
                </td>

                <td className="table-cell text-gray-400 text-xs max-w-xs truncate">
                  {leave.reason || '—'}
                </td>

                <td className="table-cell">
                  <StatusBadge value={leave.status} />
                </td>

                <td className="table-cell text-gray-400 text-xs">
                  {leave.remarks || '—'}
                </td>

                <td className="table-cell">
                  {canDelete(leave) && (
                    <button
                      onClick={() =>
                        setDeleteId(leave.id)
                      }
                      className="text-xs text-red-500 hover:text-red-700"
                    >
                      Cancel
                    </button>
                  )}
                </td>
              </tr>
            ))}

            {leaves.length === 0 && (
              <tr>
                <td colSpan={7}>
                  <EmptyState text="No leave requests found" />
                </td>
              </tr>
            )}
          </Table>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Apply for Leave"
      >
        {formError && (
          <div className="mb-4">
            <ErrorMsg message={formError} />
          </div>
        )}

        <div className="space-y-4">
          <FormRow label="Leave Type" required>
            <select
              className="form-select"
              value={form.leaveType}
              onChange={set('leaveType')}
            >
              {[
                'HOME_LEAVE',
                'MEDICAL_LEAVE',
                'EMERGENCY_LEAVE',
                'ACADEMIC_LEAVE',
                'OTHER'
              ].map((value) => (
                <option key={value}>
                  {value}
                </option>
              ))}
            </select>
          </FormRow>

          <div className="grid grid-cols-2 gap-4">
            <FormRow label="From Date" required>
              <input
                type="date"
                className="form-input"
                value={form.fromDate}
                onChange={set('fromDate')}
              />
            </FormRow>

            <FormRow label="To Date" required>
              <input
                type="date"
                className="form-input"
                value={form.toDate}
                onChange={set('toDate')}
              />
            </FormRow>
          </div>

          <FormRow label="Reason">
            <textarea
              className="form-input"
              rows={3}
              value={form.reason}
              onChange={set('reason')}
              placeholder="Please describe your reason..."
            />
          </FormRow>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={() => setModalOpen(false)}
            className="btn-secondary"
          >
            Cancel
          </button>

          <button
            onClick={handleSave}
            disabled={saving || !studentId}
            className="btn-primary"
          >
            {saving ? 'Submitting...' : 'Submit'}
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Cancel Leave Request"
        message="Are you sure you want to cancel this leave request?"
      />
    </div>
  );
}