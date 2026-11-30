import React, { useState, useEffect, useCallback } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiRefreshCw } from 'react-icons/fi';
import { leaveAPI, studentAPI } from '../../api';
import {
  Spinner, ErrorMsg, StatusBadge, Modal, ConfirmDialog,
  PageHeader, Table, FormRow, SearchInput, EmptyState
} from '../../components/shared';

const INITIAL = { studentId: '', fromDate: '', toDate: '', leaveType: 'HOME_LEAVE', reason: '', status: 'PENDING', remarks: '' };

export default function LeavesPage() {
  const [leaves, setLeaves] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editLeave, setEditLeave] = useState(null);
  const [form, setForm] = useState(INITIAL);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [formError, setFormError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [leavesRes, studRes] = await Promise.allSettled([
        filterStatus ? leaveAPI.getByStatus(filterStatus) : leaveAPI.getAll(),
        studentAPI.getAll()
      ]);
      setLeaves(leavesRes.status === 'fulfilled' && Array.isArray(leavesRes.value.data) ? leavesRes.value.data : []);
      setStudents(studRes.status === 'fulfilled' && Array.isArray(studRes.value.data) ? studRes.value.data : []);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [filterStatus]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setEditLeave(null); setForm(INITIAL); setFormError(''); setModalOpen(true); };
  const openEdit = (l) => {
    setEditLeave(l);
    setForm({ studentId: l.studentId, fromDate: l.fromDate, toDate: l.toDate, leaveType: l.leaveType, reason: l.reason || '', status: l.status, remarks: l.remarks || '' });
    setFormError(''); setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.studentId || !form.fromDate || !form.toDate || !form.leaveType) { setFormError('Required fields missing.'); return; }
    setSaving(true); setFormError('');
    try {
      const payload = { ...form, studentId: Number(form.studentId) };
      if (editLeave) await leaveAPI.update(editLeave.id, payload);
      else await leaveAPI.create(payload);
      setModalOpen(false); load();
    } catch (e) { setFormError(e.message); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    try { await leaveAPI.delete(deleteId); setDeleteId(null); load(); }
    catch (e) { setError(e.message); setDeleteId(null); }
  };

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));
  const getStudent = (sid) => {
    const s = students.find(s => String(s.id) === String(sid));
    return s ? `${s.firstName} ${s.lastName}` : `#${sid}`;
  };

  return (
    <div>
      <PageHeader
        title="Leave Requests"
        subtitle={`${leaves.length} records`}
        action={
          <div className="flex gap-2">
            <button onClick={load} className="btn-secondary"><FiRefreshCw className="w-4 h-4" /></button>
            <button onClick={openCreate} className="btn-primary"><FiPlus className="w-4 h-4" />New Leave</button>
          </div>
        }
      />

      {error && <div className="mb-4"><ErrorMsg message={error} /></div>}

      <div className="card">
        <div className="flex gap-3 mb-4">
          <select className="form-select w-44" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">All Status</option>
            {['PENDING','APPROVED','REJECTED','CANCELLED'].map(v => <option key={v}>{v}</option>)}
          </select>
        </div>

        {loading ? <Spinner /> : (
          <Table headers={['Student', 'Leave Type', 'From', 'To', 'Reason', 'Status', 'Remarks', 'Actions']}>
            {leaves.map(l => (
              <tr key={l.id} className="table-row">
                <td className="table-cell font-medium">{getStudent(l.studentId)}</td>
                <td className="table-cell text-xs">{l.leaveType}</td>
                <td className="table-cell">{l.fromDate}</td>
                <td className="table-cell">{l.toDate}</td>
                <td className="table-cell text-gray-400 text-xs max-w-xs truncate">{l.reason || '—'}</td>
                <td className="table-cell"><StatusBadge value={l.status} /></td>
                <td className="table-cell text-gray-400 text-xs">{l.remarks || '—'}</td>
                <td className="table-cell">
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(l)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"><FiEdit2 className="w-4 h-4" /></button>
                    <button onClick={() => setDeleteId(l.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"><FiTrash2 className="w-4 h-4" /></button>
                  </div>
                </td>
              </tr>
            ))}
            {leaves.length === 0 && <tr><td colSpan={8}><EmptyState text="No leave records found" /></td></tr>}
          </Table>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editLeave ? 'Edit Leave' : 'New Leave Request'}>
        {formError && <div className="mb-4"><ErrorMsg message={formError} /></div>}
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <FormRow label="Student" required>
              <select className="form-select" value={form.studentId} onChange={set('studentId')}>
                <option value="">Select student</option>
                {students.map(s => <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}
              </select>
            </FormRow>
          </div>
          <FormRow label="Leave Type" required>
            <select className="form-select" value={form.leaveType} onChange={set('leaveType')}>
              {['HOME_LEAVE','MEDICAL_LEAVE','EMERGENCY_LEAVE','ACADEMIC_LEAVE','OTHER'].map(v => <option key={v}>{v}</option>)}
            </select>
          </FormRow>
          <FormRow label="Status">
            <select className="form-select" value={form.status} onChange={set('status')}>
              {['PENDING','APPROVED','REJECTED','CANCELLED'].map(v => <option key={v}>{v}</option>)}
            </select>
          </FormRow>
          <FormRow label="From Date" required><input type="date" className="form-input" value={form.fromDate} onChange={set('fromDate')} /></FormRow>
          <FormRow label="To Date" required><input type="date" className="form-input" value={form.toDate} onChange={set('toDate')} /></FormRow>
          <div className="col-span-2"><FormRow label="Reason"><textarea className="form-input" rows={2} value={form.reason} onChange={set('reason')} /></FormRow></div>
          <div className="col-span-2"><FormRow label="Remarks"><input className="form-input" value={form.remarks} onChange={set('remarks')} /></FormRow></div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary">{saving ? 'Saving...' : editLeave ? 'Update' : 'Submit'}</button>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} message="Delete this leave request?" />
    </div>
  );
}
