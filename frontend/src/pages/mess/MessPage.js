import React, { useState, useEffect, useCallback } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiRefreshCw, FiCoffee } from 'react-icons/fi';
import { messAPI } from '../../api';
import {
  Spinner, ErrorMsg, StatusBadge, Modal, ConfirmDialog,
  PageHeader, FormRow, EmptyState
} from '../../components/shared';

const today = new Date().toISOString().split('T')[0];
const INITIAL = { messName: 'Main Hostel Mess', mealDate: today, breakfast: '', lunch: '', dinner: '', specialMenu: '', status: 'ACTIVE' };

export default function MessPage() {
  const [menus, setMenus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(INITIAL);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [formError, setFormError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const { data } = await messAPI.getAll();
      setMenus(Array.isArray(data) ? data.sort((a, b) => b.mealDate?.localeCompare(a.mealDate)) : []);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setEditItem(null); setForm(INITIAL); setFormError(''); setModalOpen(true); };
  const openEdit = (m) => {
    setEditItem(m);
    setForm({ messName: m.messName, mealDate: m.mealDate, breakfast: m.breakfast || '', lunch: m.lunch || '', dinner: m.dinner || '', specialMenu: m.specialMenu || '', status: m.status || 'ACTIVE' });
    setFormError(''); setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.messName || !form.mealDate) { setFormError('Mess name and date are required.'); return; }
    setSaving(true); setFormError('');
    try {
      if (editItem) await messAPI.update(editItem.id, form);
      else await messAPI.create(form);
      setModalOpen(false); load();
    } catch (e) { setFormError(e.message); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    try { await messAPI.delete(deleteId); setDeleteId(null); load(); }
    catch (e) { setError(e.message); setDeleteId(null); }
  };

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div>
      <PageHeader
        title="Mess Menu"
        subtitle={`${menus.length} records`}
        action={
          <div className="flex gap-2">
            <button onClick={load} className="btn-secondary"><FiRefreshCw className="w-4 h-4" /></button>
            <button onClick={openCreate} className="btn-primary"><FiPlus className="w-4 h-4" />Add Menu</button>
          </div>
        }
      />

      {error && <div className="mb-4"><ErrorMsg message={error} /></div>}

      {loading ? <Spinner /> : menus.length === 0 ? (
        <div className="card"><EmptyState text="No mess menus found" icon={<FiCoffee className="w-10 h-10 text-gray-300" />} /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {menus.map(m => (
            <div key={m.id} className="card">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="font-semibold text-gray-900">{m.mealDate}</p>
                  <p className="text-xs text-gray-400">{m.messName}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge value={m.status} />
                  <button onClick={() => openEdit(m)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"><FiEdit2 className="w-4 h-4" /></button>
                  <button onClick={() => setDeleteId(m.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"><FiTrash2 className="w-4 h-4" /></button>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                {[['☀️ Breakfast', m.breakfast], ['🌞 Lunch', m.lunch], ['🌙 Dinner', m.dinner]].map(([label, val]) => (
                  <div key={label} className="flex gap-2">
                    <span className="text-gray-400 w-28 flex-shrink-0">{label}</span>
                    <span className="text-gray-700">{val || <em className="text-gray-300">Not set</em>}</span>
                  </div>
                ))}
                {m.specialMenu && (
                  <div className="mt-2 pt-2 border-t border-gray-100">
                    <span className="text-xs font-medium text-purple-600">✨ Special: </span>
                    <span className="text-xs text-gray-600">{m.specialMenu}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editItem ? 'Edit Mess Menu' : 'Add Mess Menu'}>
        {formError && <div className="mb-4"><ErrorMsg message={formError} /></div>}
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormRow label="Mess Name" required><input className="form-input" value={form.messName} onChange={set('messName')} /></FormRow>
            <FormRow label="Meal Date" required><input type="date" className="form-input" value={form.mealDate} onChange={set('mealDate')} /></FormRow>
          </div>
          <FormRow label="Status"><select className="form-select" value={form.status} onChange={set('status')}>
            {['ACTIVE','INACTIVE','HOLIDAY'].map(v => <option key={v}>{v}</option>)}
          </select></FormRow>
          <FormRow label="Breakfast"><input className="form-input" value={form.breakfast} onChange={set('breakfast')} placeholder="e.g. Poha, Tea, Bread" /></FormRow>
          <FormRow label="Lunch"><input className="form-input" value={form.lunch} onChange={set('lunch')} placeholder="e.g. Dal, Rice, Sabzi, Roti" /></FormRow>
          <FormRow label="Dinner"><input className="form-input" value={form.dinner} onChange={set('dinner')} placeholder="e.g. Khichdi, Curd, Pickle" /></FormRow>
          <FormRow label="Special Menu"><input className="form-input" value={form.specialMenu} onChange={set('specialMenu')} placeholder="e.g. Biryani (Sunday special)" /></FormRow>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary">{saving ? 'Saving...' : editItem ? 'Update' : 'Create'}</button>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} message="Delete this mess menu entry?" />
    </div>
  );
}
