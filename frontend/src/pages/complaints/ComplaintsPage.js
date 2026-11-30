import React, { useState, useEffect, useCallback } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiRefreshCw } from 'react-icons/fi';
import { complaintAPI, studentAPI } from '../../api';
import {
  Spinner, ErrorMsg, StatusBadge, Modal, ConfirmDialog,
  PageHeader, Table, FormRow, SearchInput, EmptyState
} from '../../components/shared';

const INITIAL = { studentId: '', title: '', description: '', category: 'MAINTENANCE', priority: 'MEDIUM', status: 'OPEN', assignedTo: '', resolution: '' };

export default function ComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(INITIAL);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [formError, setFormError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [cRes, sRes] = await Promise.allSettled([
        filterStatus ? complaintAPI.getByStatus(filterStatus) : complaintAPI.getAll(),
        studentAPI.getAll()
      ]);
      setComplaints(cRes.status === 'fulfilled' && Array.isArray(cRes.value.data) ? cRes.value.data : []);
      setStudents(sRes.status === 'fulfilled' && Array.isArray(sRes.value.data) ? sRes.value.data : []);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [filterStatus]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setEditItem(null); setForm(INITIAL); setFormError(''); setModalOpen(true); };
  const openEdit = (c) => {
    setEditItem(c);
    setForm({ studentId: c.studentId, title: c.title, description: c.description, category: c.category, priority: c.priority, status: c.status, assignedTo: c.assignedTo || '', resolution: c.resolution || '' });
    setFormError(''); setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.studentId || !form.title || !form.description || !form.category) { setFormError('Required fields missing.'); return; }
    setSaving(true); setFormError('');
    try {
      const payload = { ...form, studentId: Number(form.studentId) };
      if (editItem) await complaintAPI.update(editItem.id, payload);
      else await complaintAPI.create(payload);
      setModalOpen(false); load();
    } catch (e) { setFormError(e.message); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    try { await complaintAPI.delete(deleteId); setDeleteId(null); load(); }
    catch (e) { setError(e.message); setDeleteId(null); }
  };

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));
  const getStudent = (sid) => {
    const s = students.find(s => String(s.id) === String(sid));
    return s ? `${s.firstName} ${s.lastName}` : `#${sid}`;
  };

  const priorityBadge = (p) => {
    const cls = p === 'HIGH' || p === 'CRITICAL' ? 'badge-red' : p === 'MEDIUM' ? 'badge-yellow' : 'badge-blue';
    return <span className={cls}>{p}</span>;
  };

  const filtered = complaints.filter(c =>
    [c.title, c.description, c.category, c.assignedTo].some(v => v?.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div>
      <PageHeader
        title="Complaints"
        subtitle={`${complaints.length} total`}
        action={
          <div className="flex gap-2">
            <button onClick={load} className="btn-secondary"><FiRefreshCw className="w-4 h-4" /></button>
            <button onClick={openCreate} className="btn-primary"><FiPlus className="w-4 h-4" />Add Complaint</button>
          </div>
        }
      />

      {error && <div className="mb-4"><ErrorMsg message={error} /></div>}

      <div className="card">
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <SearchInput value={search} onChange={setSearch} placeholder="Search complaints..." />
          <select className="form-select w-44" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">All Status</option>
            {['OPEN','IN_PROGRESS','RESOLVED','CLOSED'].map(v => <option key={v}>{v}</option>)}
          </select>
        </div>

        {loading ? <Spinner /> : (
          <Table headers={['Student', 'Title', 'Category', 'Priority', 'Status', 'Assigned To', 'Created', 'Actions']}>
            {filtered.map(c => (
              <tr key={c.id} className="table-row">
                <td className="table-cell font-medium">{getStudent(c.studentId)}</td>
                <td className="table-cell max-w-xs truncate">{c.title}</td>
                <td className="table-cell text-xs">{c.category}</td>
                <td className="table-cell">{priorityBadge(c.priority)}</td>
                <td className="table-cell"><StatusBadge value={c.status} /></td>
                <td className="table-cell text-gray-400 text-xs">{c.assignedTo || '—'}</td>
                <td className="table-cell text-xs text-gray-400">{c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '—'}</td>
                <td className="table-cell">
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(c)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"><FiEdit2 className="w-4 h-4" /></button>
                    <button onClick={() => setDeleteId(c.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"><FiTrash2 className="w-4 h-4" /></button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && <tr><td colSpan={8}><EmptyState text="No complaints found" /></td></tr>}
          </Table>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editItem ? 'Edit Complaint' : 'New Complaint'} size="lg">
        {formError && <div className="mb-4"><ErrorMsg message={formError} /></div>}
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><FormRow label="Student" required>
            <select className="form-select" value={form.studentId} onChange={set('studentId')}>
              <option value="">Select student</option>
              {students.map(s => <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}
            </select>
          </FormRow></div>
          <div className="col-span-2"><FormRow label="Title" required><input className="form-input" value={form.title} onChange={set('title')} /></FormRow></div>
          <FormRow label="Category" required>
            <select className="form-select" value={form.category} onChange={set('category')}>
              {['MAINTENANCE','CLEANLINESS','FOOD','ELECTRICAL','PLUMBING','SECURITY','OTHER'].map(v => <option key={v}>{v}</option>)}
            </select>
          </FormRow>
          <FormRow label="Priority">
            <select className="form-select" value={form.priority} onChange={set('priority')}>
              {['LOW','MEDIUM','HIGH','CRITICAL'].map(v => <option key={v}>{v}</option>)}
            </select>
          </FormRow>
          <FormRow label="Status">
            <select className="form-select" value={form.status} onChange={set('status')}>
              {['OPEN','IN_PROGRESS','RESOLVED','CLOSED'].map(v => <option key={v}>{v}</option>)}
            </select>
          </FormRow>
          <FormRow label="Assigned To"><input className="form-input" value={form.assignedTo} onChange={set('assignedTo')} /></FormRow>
          <div className="col-span-2"><FormRow label="Description" required><textarea className="form-input" rows={3} value={form.description} onChange={set('description')} /></FormRow></div>
          <div className="col-span-2"><FormRow label="Resolution"><textarea className="form-input" rows={2} value={form.resolution} onChange={set('resolution')} /></FormRow></div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary">{saving ? 'Saving...' : editItem ? 'Update' : 'Submit'}</button>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} message="Delete this complaint?" />
    </div>
  );
}
