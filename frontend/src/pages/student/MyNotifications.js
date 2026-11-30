import React, { useState, useEffect, useCallback } from 'react';
import { FiRefreshCw, FiCheck, FiX } from 'react-icons/fi';
import { notificationAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { Spinner, ErrorMsg, PageHeader, Table, EmptyState } from '../../components/shared';

export default function MyNotifications() {
  const { auth } = useAuth();
  const userId = auth?.user?.id;
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const { data } = await notificationAPI.getByUser(userId);
      setItems(Array.isArray(data) ? data.sort((a,b) => (b.createdAt||'').localeCompare(a.createdAt||'')) : []);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [userId]);

  useEffect(() => { load(); }, [load]);

  const toggleRead = async (n) => {
    try {
      if (n.isRead) await notificationAPI.markUnread(n.id);
      else await notificationAPI.markRead(n.id);
      load();
    } catch (e) { setError(e.message); }
  };

  const unread = items.filter(n => !n.isRead).length;

  const typeBadge = (t) => {
    const cls = t === 'ALERT' || t === 'WARNING' ? 'badge-red' : t === 'INFO' ? 'badge-blue' : t === 'SUCCESS' ? 'badge-green' : 'badge-gray';
    return <span className={cls}>{t}</span>;
  };

  return (
    <div>
      <PageHeader
        title="My Notifications"
        subtitle={`${items.length} total · ${unread} unread`}
        action={<button onClick={load} className="btn-secondary"><FiRefreshCw className="w-4 h-4" /></button>}
      />
      {error && <div className="mb-4"><ErrorMsg message={error} /></div>}
      <div className="card">
        {loading ? <Spinner /> : (
          <Table headers={['Title', 'Message', 'Type', 'Status', 'Received', 'Action']}>
            {items.map(n => (
              <tr key={n.id} className={`table-row ${!n.isRead ? 'bg-blue-50/30' : ''}`}>
                <td className="table-cell font-medium">{n.title}</td>
                <td className="table-cell text-gray-500 text-xs max-w-xs truncate">{n.message}</td>
                <td className="table-cell">{typeBadge(n.type)}</td>
                <td className="table-cell">
                  <span className={n.isRead ? 'badge-gray' : 'badge-blue'}>{n.isRead ? 'Read' : 'Unread'}</span>
                </td>
                <td className="table-cell text-xs text-gray-400">
                  {n.createdAt ? new Date(n.createdAt).toLocaleDateString() : '—'}
                </td>
                <td className="table-cell">
                  <button
                    onClick={() => toggleRead(n)}
                    title={n.isRead ? 'Mark unread' : 'Mark as read'}
                    className={`p-1.5 rounded-lg ${n.isRead ? 'text-gray-400 hover:bg-gray-50' : 'text-green-600 hover:bg-green-50'}`}
                  >
                    {n.isRead ? <FiX className="w-4 h-4" /> : <FiCheck className="w-4 h-4" />}
                  </button>
                </td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan={6}><EmptyState text="No notifications" /></td></tr>}
          </Table>
        )}
      </div>
    </div>
  );
}
