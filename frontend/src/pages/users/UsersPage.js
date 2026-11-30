import React, { useState, useEffect, useCallback } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiRefreshCw } from 'react-icons/fi';
import { userAPI } from '../../api';
import {
  Spinner, ErrorMsg, StatusBadge, Modal, ConfirmDialog,
  PageHeader, Table, FormRow, SearchInput, EmptyState
} from '../../components/shared';

const INITIAL = { username: '', email: '', password: '', mobileNumber: '', role: 'STUDENT', enabled: true };

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [form, setForm] = useState(INITIAL);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [formError, setFormError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const { data } = await userAPI.getAll();
      setUsers(Array.isArray(data) ? data : []);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setEditUser(null); setForm(INITIAL); setFormError(''); setModalOpen(true); };
  const openEdit = (u) => {
    setEditUser(u);
    setForm({ username: u.username, email: u.email, password: '', mobileNumber: u.mobileNumber || '', role: u.role, enabled: u.enabled });
    setFormError(''); setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.username || !form.email || (!editUser && !form.password) || !form.role) {
      setFormError('Username, email, password (on create), and role are required.'); return;
    }
    setSaving(true); setFormError('');
    try {
      const payload = { ...form };
      if (editUser && !payload.password) delete payload.password;
      if (editUser) await userAPI.update(editUser.id, payload);
      else await userAPI.create(payload);
      setModalOpen(false); load();
    } catch (e) { setFormError(e.message); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    try { await userAPI.delete(deleteId); setDeleteId(null); load(); }
    catch (e) { setError(e.message); setDeleteId(null); }
  };

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const filtered = users.filter(u =>
    [u.username, u.email, u.role].some(v => v?.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div>
      <PageHeader
        title="User Management"
        subtitle={`${users.length} users`}
        action={
          <div className="flex gap-2">
            <button onClick={load} className="btn-secondary"><FiRefreshCw className="w-4 h-4" /></button>
            <button onClick={openCreate} className="btn-primary"><FiPlus className="w-4 h-4" />Add User</button>
          </div>
        }
      />

      {error && <div className="mb-4"><ErrorMsg message={error} /></div>}

      <div className="card">
        <div className="mb-4">
          <SearchInput value={search} onChange={setSearch} placeholder="Search by username, email, role..." />
        </div>

        {loading ? <Spinner /> : (
          <Table headers={['ID', 'Username', 'Email', 'Mobile', 'Role', 'Enabled', 'Created', 'Actions']}>
            {filtered.map(u => (
              <tr key={u.id} className="table-row">
                <td className="table-cell text-gray-400 text-xs">{u.id}</td>
                <td className="table-cell font-medium">{u.username}</td>
                <td className="table-cell text-gray-500 text-sm">{u.email}</td>
                <td className="table-cell text-gray-400 text-xs">{u.mobileNumber || '—'}</td>
                <td className="table-cell"><span className="badge-purple">{u.role}</span></td>
                <td className="table-cell"><StatusBadge value={u.enabled ? 'ACTIVE' : 'INACTIVE'} /></td>
                <td className="table-cell text-xs text-gray-400">{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}</td>
                <td className="table-cell">
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(u)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"><FiEdit2 className="w-4 h-4" /></button>
                    <button onClick={() => setDeleteId(u.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"><FiTrash2 className="w-4 h-4" /></button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && <tr><td colSpan={8}><EmptyState text="No users found" /></td></tr>}
          </Table>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editUser ? 'Edit User' : 'Create User'}>
        {formError && <div className="mb-4"><ErrorMsg message={formError} /></div>}
        <div className="grid grid-cols-2 gap-4">
          <FormRow label="Username" required><input className="form-input" value={form.username} onChange={set('username')} /></FormRow>
          <FormRow label="Role" required>
            <select className="form-select" value={form.role} onChange={set('role')}>
              {['ADMIN','WARDEN','STUDENT','STAFF'].map(v => <option key={v}>{v}</option>)}
            </select>
          </FormRow>
          <div className="col-span-2"><FormRow label="Email" required><input type="email" className="form-input" value={form.email} onChange={set('email')} /></FormRow></div>
          <FormRow label={editUser ? 'New Password (leave blank to keep)' : 'Password'} required={!editUser}>
            <input type="password" className="form-input" value={form.password} onChange={set('password')} autoComplete="new-password" />
          </FormRow>
          <FormRow label="Mobile"><input className="form-input" value={form.mobileNumber} onChange={set('mobileNumber')} /></FormRow>
          <div className="col-span-2 flex items-center gap-2">
            <input type="checkbox" id="enabled" checked={form.enabled} onChange={set('enabled')} className="w-4 h-4 text-blue-600 rounded" />
            <label htmlFor="enabled" className="text-sm text-gray-700">Account Enabled</label>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary">{saving ? 'Saving...' : editUser ? 'Update' : 'Create'}</button>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} message="Delete this user account?" />
    </div>
  );
}
