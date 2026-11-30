import React from 'react';
import { FiAlertCircle, FiLoader, FiX, FiAlertTriangle } from 'react-icons/fi';

// Loading spinner
export function Spinner({ text = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-gray-500">
      <FiLoader className="w-8 h-8 animate-spin text-blue-500" />
      <span className="text-sm">{text}</span>
    </div>
  );
}

// Error message
export function ErrorMsg({ message }) {
  return (
    <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
      <FiAlertCircle className="w-5 h-5 flex-shrink-0" />
      <span>{message}</span>
    </div>
  );
}

// Empty state
export function EmptyState({ text = 'No data found', icon }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-gray-400">
      {icon || <FiAlertCircle className="w-10 h-10" />}
      <span className="text-sm">{text}</span>
    </div>
  );
}

// Status Badge
export function StatusBadge({ value }) {
  if (!value) return null;
  const v = value.toLowerCase();
  const cls =
    v === 'active' || v === 'present' || v === 'paid' || v === 'approved' || v === 'resolved' || v === 'available'
      ? 'badge-green'
      : v === 'inactive' || v === 'absent' || v === 'overdue' || v === 'rejected' || v === 'maintenance'
      ? 'badge-red'
      : v === 'pending' || v === 'partial' || v === 'open'
      ? 'badge-yellow'
      : v === 'in_progress' || v === 'occupied'
      ? 'badge-blue'
      : 'badge-gray';
  return <span className={cls}>{value}</span>;
}

// Modal
export function Modal({ open, onClose, title, children, size = 'md' }) {
  if (!open) return null;
  const widths = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className={`relative bg-white rounded-xl shadow-2xl w-full ${widths[size]} max-h-[90vh] overflow-y-auto`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100 transition-colors">
            <FiX className="w-5 h-5 text-gray-500" />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

// Confirm Dialog
export function ConfirmDialog({ open, onClose, onConfirm, title = 'Confirm Delete', message = 'Are you sure?' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-2xl max-w-sm w-full p-6">
        <div className="flex flex-col items-center text-center gap-4">
          <div className="p-3 bg-red-100 rounded-full">
            <FiAlertTriangle className="w-7 h-7 text-red-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">{title}</h3>
            <p className="text-sm text-gray-500">{message}</p>
          </div>
          <div className="flex gap-3 w-full">
            <button onClick={onClose} className="flex-1 btn-secondary justify-center">Cancel</button>
            <button onClick={onConfirm} className="flex-1 btn-danger justify-center">Delete</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Page header
export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
        {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

// Stat Card
export function StatCard({ label, value, icon: Icon, color = 'blue', sub }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    red: 'bg-red-50 text-red-600',
    purple: 'bg-purple-50 text-purple-600',
  };
  return (
    <div className="card flex items-center gap-4">
      {Icon && (
        <div className={`p-3 rounded-xl ${colors[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
      )}
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

// Table wrapper
export function Table({ headers, children, empty }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="bg-gray-50">
          <tr>
            {headers.map((h, i) => (
              <th key={i} className="table-header">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {React.Children.count(children) === 0
            ? <tr><td colSpan={headers.length}>{empty || <EmptyState />}</td></tr>
            : children}
        </tbody>
      </table>
    </div>
  );
}

// Form Row
export function FormRow({ label, children, required }) {
  return (
    <div>
      <label className="form-label">
        {label}{required && <span className="text-red-500 ml-1">*</span>}
      </label>
      {children}
    </div>
  );
}

// Search input
export function SearchInput({ value, onChange, placeholder = 'Search...' }) {
  return (
    <input
      type="text"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      className="form-input max-w-xs"
    />
  );
}
