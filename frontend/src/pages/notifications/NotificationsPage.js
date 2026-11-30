import React, { useState, useEffect, useCallback } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiRefreshCw, FiCheck, FiX } from 'react-icons/fi';
import { notificationAPI } from '../../api';
import {
  Spinner, ErrorMsg, Modal, ConfirmDialog,
  PageHeader, Table, FormRow, EmptyState
} from '../../components/shared';

const INITIAL = { userId: '', title: '', message: '', type: 'INFO', isRead: false };

export default function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterRead, setFilterRead] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(INITIAL);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [formError, setFormError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      let data;
      if (filterRead !== '') {
        ({ data } = await notificationAPI.getByReadStatus(filterRead === 'true'));
      } else if (filterType) {
        ({ data } = await notificationAPI.getByType(filterType));
      } else {
        ({ data } = await notificationAPI.getAll());
      }
      setItems(Array.isArray(data) ? data : []);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [filterType, filterRead]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setEditItem(null); setForm(INITIAL); setFormError(''); setModalOpen(true); };
  const openEdit = (n) => {
    setEditItem(n);
    setForm({ userId: n.userId, title: n.title, message: n.message, type: n.type, isRead: n.isRead });
    setFormError(''); setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.userId || !form.title || !form.message) { setFormError('User ID, title and message required.'); return; }
    setSaving(true); setFormError('');
    try {
      const payload = { ...form, userId: Number(form.userId) };
      if (editItem) await notificationAPI.update(editItem.id, payload);
      else await notificationAPI.create(payload);
      setModalOpen(false); load();
    } catch (e) { setFormError(e.message); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    try { await notificationAPI.delete(deleteId); setDeleteId(null); load(); }
    catch (e) { setError(e.message); setDeleteId(null); }
  };

  const toggleRead = async (n) => {
    try {
      if (n.isRead) await notificationAPI.markUnread(n.id);
      else await notificationAPI.markRead(n.id);
      load();
    } catch (e) { setError(e.message); }
  };

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));
  const typeBadge = (t) => {
    const cls = t === 'ALERT' || t === 'WARNING' ? 'badge-red' : t === 'INFO' ? 'badge-blue' : t === 'SUCCESS' ? 'badge-green' : 'badge-gray';
    return <span className={cls}>{t}</span>;
  };

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle={`${items.length} total · ${items.filter(n => !n.isRead).length} unread`}
        action={
          <div className="flex gap-2">
            <button onClick={load} className="btn-secondary"><FiRefreshCw className="w-4 h-4" /></button>
            <button onClick={openCreate} className="btn-primary"><FiPlus className="w-4 h-4" />Send Notification</button>
          </div>
        }
      />

      {error && <div className="mb-4"><ErrorMsg message={error} /></div>}

      <div className="card">
        <div className="flex gap-3 mb-4">
          <select className="form-select w-44" value={filterType} onChange={e => { setFilterType(e.target.value); setFilterRead(''); }}>
            <option value="">All Types</option>
            {['INFO','ALERT','WARNING','SUCCESS','REMINDER'].map(v => <option key={v}>{v}</option>)}
          </select>
          <select className="form-select w-36" value={filterRead} onChange={e => { setFilterRead(e.target.value); setFilterType(''); }}>
            <option value="">All</option>
            <option value="false">Unread</option>
            <option value="true">Read</option>
          </select>
        </div>

        {loading ? <Spinner /> : (
          <Table headers={['User ID', 'Title', 'Message', 'Type', 'Status', 'Created', 'Actions']}>
            {items.map(n => (
              <tr key={n.id} className={`table-row ${!n.isRead ? 'bg-blue-50/30' : ''}`}>
                <td className="table-cell text-gray-400 text-xs">#{n.userId}</td>
                <td className="table-cell font-medium">{n.title}</td>
                <td className="table-cell text-gray-500 text-xs max-w-xs truncate">{n.message}</td>
                <td className="table-cell">{typeBadge(n.type)}</td>
                <td className="table-cell">
                  <span className={n.isRead ? 'badge-gray' : 'badge-blue'}>{n.isRead ? 'Read' : 'Unread'}</span>
                </td>
                <td className="table-cell text-xs text-gray-400">{n.createdAt ? new Date(n.createdAt).toLocaleDateString() : '—'}</td>
                <td className="table-cell">
                  <div className="flex gap-1">
                    <button onClick={() => toggleRead(n)} title={n.isRead ? 'Mark unread' : 'Mark read'} className={`p-1.5 rounded-lg ${n.isRead ? 'text-gray-400 hover:bg-gray-50' : 'text-green-600 hover:bg-green-50'}`}>
                      {n.isRead ? <FiX className="w-4 h-4" /> : <FiCheck className="w-4 h-4" />}
                    </button>
                    <button onClick={() => openEdit(n)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"><FiEdit2 className="w-4 h-4" /></button>
                    <button onClick={() => setDeleteId(n.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"><FiTrash2 className="w-4 h-4" /></button>
                  </div>
                </td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan={7}><EmptyState text="No notifications found" /></td></tr>}
          </Table>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editItem ? 'Edit Notification' : 'Send Notification'}>
        {formError && <div className="mb-4"><ErrorMsg message={formError} /></div>}
        <div className="space-y-4">
          <FormRow label="User ID" required><input type="number" className="form-input" value={form.userId} onChange={set('userId')} /></FormRow>
          <FormRow label="Title" required><input className="form-input" value={form.title} onChange={set('title')} /></FormRow>
          <FormRow label="Message" required><textarea className="form-input" rows={3} value={form.message} onChange={set('message')} /></FormRow>
          <FormRow label="Type">
            <select className="form-select" value={form.type} onChange={set('type')}>
              {['INFO','ALERT','WARNING','SUCCESS','REMINDER'].map(v => <option key={v}>{v}</option>)}
            </select>
          </FormRow>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary">{saving ? 'Saving...' : editItem ? 'Update' : 'Send'}</button>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} message="Delete this notification?" />
    </div>
  );
}
