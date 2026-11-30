import React, { useState, useEffect, useCallback } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiRefreshCw } from 'react-icons/fi';
import { feeAPI, studentAPI } from '../../api';
import {
  Spinner, ErrorMsg, StatusBadge, Modal, ConfirmDialog,
  PageHeader, Table, FormRow, EmptyState
} from '../../components/shared';

const today = new Date().toISOString().split('T')[0];
const INITIAL = { studentId: '', amount: '', paidAmount: '', feeType: 'HOSTEL_FEE', dueDate: today, paymentDate: '', status: 'PENDING', paymentMethod: '', transactionId: '', remarks: '' };

export default function FeesPage() {
  const [fees, setFees] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editFee, setEditFee] = useState(null);
  const [form, setForm] = useState(INITIAL);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [formError, setFormError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [feesRes, studRes] = await Promise.allSettled([
        filterStatus ? feeAPI.getByStatus(filterStatus) : feeAPI.getAll(),
        studentAPI.getAll()
      ]);
      setFees(feesRes.status === 'fulfilled' && Array.isArray(feesRes.value.data) ? feesRes.value.data : []);
      setStudents(studRes.status === 'fulfilled' && Array.isArray(studRes.value.data) ? studRes.value.data : []);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [filterStatus]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setEditFee(null); setForm(INITIAL); setFormError(''); setModalOpen(true); };
  const openEdit = (f) => {
    setEditFee(f);
    setForm({ studentId: f.studentId, amount: f.amount || '', paidAmount: f.paidAmount || '', feeType: f.feeType, dueDate: f.dueDate || today, paymentDate: f.paymentDate || '', status: f.status, paymentMethod: f.paymentMethod || '', transactionId: f.transactionId || '', remarks: f.remarks || '' });
    setFormError(''); setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.studentId || !form.amount || !form.feeType || !form.dueDate) { setFormError('Required fields missing.'); return; }
    setSaving(true); setFormError('');
    try {
      const payload = { ...form, studentId: Number(form.studentId), amount: parseFloat(form.amount), paidAmount: parseFloat(form.paidAmount) || 0 };
      if (editFee) await feeAPI.update(editFee.id, payload);
      else await feeAPI.create(payload);
      setModalOpen(false); load();
    } catch (e) { setFormError(e.message); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    try { await feeAPI.delete(deleteId); setDeleteId(null); load(); }
    catch (e) { setError(e.message); setDeleteId(null); }
  };

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));
  const getStudent = (sid) => {
    const s = students.find(s => String(s.id) === String(sid));
    return s ? `${s.firstName} ${s.lastName}` : `#${sid}`;
  };

  const totalPending = fees.filter(f => f.status === 'PENDING').reduce((acc, f) => acc + (Number(f.amount) || 0), 0);

  return (
    <div>
      <PageHeader
        title="Fee Management"
        subtitle={`${fees.length} records · ₹${totalPending.toFixed(0)} pending`}
        action={
          <div className="flex gap-2">
            <button onClick={load} className="btn-secondary"><FiRefreshCw className="w-4 h-4" /></button>
            <button onClick={openCreate} className="btn-primary"><FiPlus className="w-4 h-4" />Add Fee</button>
          </div>
        }
      />

      {error && <div className="mb-4"><ErrorMsg message={error} /></div>}

      <div className="card">
        <div className="flex gap-3 mb-4">
          <select className="form-select w-44" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">All Status</option>
            {['PENDING','PAID','OVERDUE','PARTIAL'].map(v => <option key={v}>{v}</option>)}
          </select>
        </div>

        {loading ? <Spinner /> : (
          <Table headers={['Student', 'Type', 'Amount', 'Paid', 'Pending', 'Due Date', 'Payment Date', 'Method', 'Status', 'Actions']}>
            {fees.map(f => (
              <tr key={f.id} className="table-row">
                <td className="table-cell font-medium">{getStudent(f.studentId)}</td>
                <td className="table-cell text-xs">{f.feeType}</td>
                <td className="table-cell font-mono">₹{Number(f.amount || 0).toFixed(0)}</td>
                <td className="table-cell font-mono text-green-600">₹{Number(f.paidAmount || 0).toFixed(0)}</td>
                <td className="table-cell font-mono text-red-600">₹{Number(f.pendingAmount || 0).toFixed(0)}</td>
                <td className="table-cell">{f.dueDate}</td>
                <td className="table-cell">{f.paymentDate || '—'}</td>
                <td className="table-cell text-xs">{f.paymentMethod || '—'}</td>
                <td className="table-cell"><StatusBadge value={f.status} /></td>
                <td className="table-cell">
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(f)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"><FiEdit2 className="w-4 h-4" /></button>
                    <button onClick={() => setDeleteId(f.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"><FiTrash2 className="w-4 h-4" /></button>
                  </div>
                </td>
              </tr>
            ))}
            {fees.length === 0 && <tr><td colSpan={10}><EmptyState text="No fee records found" /></td></tr>}
          </Table>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editFee ? 'Edit Fee' : 'Add Fee Record'} size="lg">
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
          <FormRow label="Fee Type" required>
            <select className="form-select" value={form.feeType} onChange={set('feeType')}>
              {['HOSTEL_FEE','MESS_FEE','MAINTENANCE_FEE','SECURITY_DEPOSIT','OTHER'].map(v => <option key={v}>{v}</option>)}
            </select>
          </FormRow>
          <FormRow label="Status">
            <select className="form-select" value={form.status} onChange={set('status')}>
              {['PENDING','PAID','OVERDUE','PARTIAL'].map(v => <option key={v}>{v}</option>)}
            </select>
          </FormRow>
          <FormRow label="Amount (₹)" required><input type="number" className="form-input" value={form.amount} onChange={set('amount')} min={0} /></FormRow>
          <FormRow label="Paid Amount (₹)"><input type="number" className="form-input" value={form.paidAmount} onChange={set('paidAmount')} min={0} /></FormRow>
          <FormRow label="Due Date" required><input type="date" className="form-input" value={form.dueDate} onChange={set('dueDate')} /></FormRow>
          <FormRow label="Payment Date"><input type="date" className="form-input" value={form.paymentDate} onChange={set('paymentDate')} /></FormRow>
          <FormRow label="Payment Method">
            <select className="form-select" value={form.paymentMethod} onChange={set('paymentMethod')}>
              <option value="">Select</option>
              {['CASH','ONLINE','CHEQUE','DD','UPI'].map(v => <option key={v}>{v}</option>)}
            </select>
          </FormRow>
          <FormRow label="Transaction ID"><input className="form-input" value={form.transactionId} onChange={set('transactionId')} /></FormRow>
          <div className="col-span-2"><FormRow label="Remarks"><input className="form-input" value={form.remarks} onChange={set('remarks')} /></FormRow></div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary">{saving ? 'Saving...' : editFee ? 'Update' : 'Create'}</button>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} message="Delete this fee record?" />
    </div>
  );
}
