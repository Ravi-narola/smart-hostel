import React, { useState, useEffect, useCallback } from 'react';
import { FiPlus, FiRefreshCw } from 'react-icons/fi';
import { complaintAPI } from '../../api';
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

const INITIAL = {
  title: '',
  description: '',
  category: 'MAINTENANCE',
  priority: 'MEDIUM'
};

export default function MyComplaints() {
  const { auth } = useAuth();

  // Student Service ID — NOT Auth Service user ID
  const studentId = auth?.student?.id;

  const [complaints, setComplaints] = useState([]);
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
      setComplaints([]);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { data } = await complaintAPI.getByStudent(studentId);
      setComplaints(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(
        e?.response?.data?.message ||
        e?.message ||
        'Unable to load complaints'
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
      !form.title ||
      !form.description ||
      !form.category
    ) {
      setFormError('All fields are required.');
      return;
    }

    setSaving(true);
    setFormError('');

    try {
      await complaintAPI.create({
        ...form,
        studentId,
        status: 'OPEN'
      });

      setModalOpen(false);
      setForm(INITIAL);
      load();
    } catch (e) {
      setFormError(
        e?.response?.data?.message ||
        e?.message ||
        'Unable to submit complaint'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await complaintAPI.delete(deleteId);
      setDeleteId(null);
      load();
    } catch (e) {
      setError(
        e?.response?.data?.message ||
        e?.message ||
        'Unable to withdraw complaint'
      );
      setDeleteId(null);
    }
  };

  const set = (key) => (e) =>
    setForm((current) => ({
      ...current,
      [key]: e.target.value
    }));

  const priorityBadge = (priority) => {
    const cls =
      priority === 'HIGH' || priority === 'CRITICAL'
        ? 'badge-red'
        : priority === 'MEDIUM'
          ? 'badge-yellow'
          : 'badge-blue';

    return (
      <span className={cls}>
        {priority}
      </span>
    );
  };

  return (
    <div>
      <PageHeader
        title="My Complaints"
        subtitle={`${complaints.length} complaints`}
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
              File Complaint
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
              'Title',
              'Category',
              'Priority',
              'Status',
              'Assigned To',
              'Filed On',
              'Actions'
            ]}
          >
            {complaints.map((complaint) => (
              <tr
                key={complaint.id}
                className="table-row"
              >
                <td className="table-cell font-medium max-w-xs truncate">
                  {complaint.title}
                </td>

                <td className="table-cell text-xs">
                  {complaint.category}
                </td>

                <td className="table-cell">
                  {priorityBadge(complaint.priority)}
                </td>

                <td className="table-cell">
                  <StatusBadge value={complaint.status} />
                </td>

                <td className="table-cell text-gray-400 text-xs">
                  {complaint.assignedTo || 'Unassigned'}
                </td>

                <td className="table-cell text-xs text-gray-400">
                  {complaint.createdAt
                    ? new Date(
                        complaint.createdAt
                      ).toLocaleDateString()
                    : '—'}
                </td>

                <td className="table-cell">
                  {complaint.status === 'OPEN' && (
                    <button
                      onClick={() =>
                        setDeleteId(complaint.id)
                      }
                      className="text-xs text-red-500 hover:text-red-700"
                    >
                      Withdraw
                    </button>
                  )}
                </td>
              </tr>
            ))}

            {complaints.length === 0 && (
              <tr>
                <td colSpan={7}>
                  <EmptyState text="No complaints filed" />
                </td>
              </tr>
            )}
          </Table>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="File a Complaint"
      >
        {formError && (
          <div className="mb-4">
            <ErrorMsg message={formError} />
          </div>
        )}

        <div className="space-y-4">
          <FormRow label="Title" required>
            <input
              className="form-input"
              value={form.title}
              onChange={set('title')}
              placeholder="Brief title of the issue"
            />
          </FormRow>

          <div className="grid grid-cols-2 gap-4">
            <FormRow label="Category" required>
              <select
                className="form-select"
                value={form.category}
                onChange={set('category')}
              >
                {[
                  'MAINTENANCE',
                  'CLEANLINESS',
                  'FOOD',
                  'ELECTRICAL',
                  'PLUMBING',
                  'SECURITY',
                  'OTHER'
                ].map((value) => (
                  <option key={value}>
                    {value}
                  </option>
                ))}
              </select>
            </FormRow>

            <FormRow label="Priority">
              <select
                className="form-select"
                value={form.priority}
                onChange={set('priority')}
              >
                {[
                  'LOW',
                  'MEDIUM',
                  'HIGH',
                  'CRITICAL'
                ].map((value) => (
                  <option key={value}>
                    {value}
                  </option>
                ))}
              </select>
            </FormRow>
          </div>

          <FormRow label="Description" required>
            <textarea
              className="form-input"
              rows={4}
              value={form.description}
              onChange={set('description')}
              placeholder="Describe the issue in detail..."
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
        title="Withdraw Complaint"
        message="Are you sure you want to withdraw this complaint?"
      />
    </div>
  );
}