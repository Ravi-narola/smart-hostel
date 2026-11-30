import React, {
  useState,
  useEffect,
  useCallback,
} from 'react';

import {
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiRefreshCw,
  FiUsers,
  FiUpload,
  FiFileText,
  FiCheckCircle,
  FiAlertCircle,
  FiX,
} from 'react-icons/fi';

import { studentAPI } from '../../api';

import {
  Spinner,
  ErrorMsg,
  StatusBadge,
  Modal,
  ConfirmDialog,
  PageHeader,
  Table,
  FormRow,
  SearchInput,
  EmptyState,
} from '../../components/shared';

const INITIAL = {
  studentId: '',
  firstName: '',
  lastName: '',
  email: '',
  mobileNumber: '',
  gender: '',
  dateOfBirth: '',
  course: '',
  semester: '',
  enrollmentDate: '',
  address: '',
  city: '',
  state: '',
  status: 'ACTIVE',
  team: '',
};

const TEAM_OPTIONS = [
  'Team A',
  'Team B',
  'Team C',
  'Team D',
];

export default function StudentsPage() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editStudent, setEditStudent] = useState(null);
  const [form, setForm] = useState(INITIAL);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [formError, setFormError] = useState('');

  /* =========================
     BULK REGISTRATION STATE
  ========================= */

  const [bulkModalOpen, setBulkModalOpen] =
    useState(false);

  const [bulkFile, setBulkFile] = useState(null);

  const [bulkUploading, setBulkUploading] =
    useState(false);

  const [bulkError, setBulkError] = useState('');

  const [bulkResult, setBulkResult] =
    useState(null);

  /* =========================
     LOAD STUDENTS
  ========================= */

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const { data } =
        await studentAPI.getAll();

      setStudents(
        Array.isArray(data) ? data : []
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  /* =========================
     CREATE STUDENT
  ========================= */

  const openCreate = () => {
    setEditStudent(null);
    setForm(INITIAL);
    setFormError('');
    setModalOpen(true);
  };

  /* =========================
     EDIT STUDENT
  ========================= */

  const openEdit = (student) => {
    setEditStudent(student);

    setForm({
      studentId: student.studentId || '',
      firstName: student.firstName || '',
      lastName: student.lastName || '',
      email: student.email || '',
      mobileNumber:
        student.mobileNumber || '',
      gender: student.gender || '',
      dateOfBirth:
        student.dateOfBirth || '',
      course: student.course || '',
      semester:
        student.semester !== null &&
        student.semester !== undefined
          ? String(student.semester)
          : '',
      enrollmentDate:
        student.enrollmentDate || '',
      address: student.address || '',
      city: student.city || '',
      state: student.state || '',
      status: student.status || 'ACTIVE',
      team: student.team || '',
    });

    setFormError('');
    setModalOpen(true);
  };

  /* =========================
     SAVE STUDENT
  ========================= */

  const handleSave = async () => {
    if (
      !form.studentId ||
      !form.firstName ||
      !form.lastName ||
      !form.email
    ) {
      setFormError(
        'Student ID, first name, last name, and email are required.'
      );
      return;
    }

    if (!form.team) {
      setFormError(
        'Please select a team.'
      );
      return;
    }

    setSaving(true);
    setFormError('');

    try {
      const payload = {
        ...form,
        semester: form.semester
          ? Number(form.semester)
          : null,
      };

      if (editStudent) {
        await studentAPI.update(
          editStudent.id,
          payload
        );
      } else {
        await studentAPI.create(payload);
      }

      setModalOpen(false);
      setEditStudent(null);
      setForm(INITIAL);

      await load();
    } catch (e) {
      setFormError(e.message);
    } finally {
      setSaving(false);
    }
  };

  /* =========================
     DELETE STUDENT
  ========================= */

  const handleDelete = async () => {
    try {
      await studentAPI.delete(deleteId);

      setDeleteId(null);

      await load();
    } catch (e) {
      setError(e.message);
      setDeleteId(null);
    }
  };

  /* =========================
     FORM SETTER
  ========================= */

  const set = (key) => (e) => {
    setForm((current) => ({
      ...current,
      [key]: e.target.value,
    }));
  };

  /* =========================
     BULK MODAL OPEN
  ========================= */

  const openBulkRegister = () => {
    setBulkFile(null);
    setBulkError('');
    setBulkResult(null);
    setBulkModalOpen(true);
  };

  /* =========================
     BULK FILE SELECT
  ========================= */

  const handleBulkFileChange = (e) => {
    const file = e.target.files?.[0];

    setBulkError('');
    setBulkResult(null);

    if (!file) {
      setBulkFile(null);
      return;
    }

    const fileName =
      file.name.toLowerCase();

    const validExtension =
      fileName.endsWith('.xlsx') ||
      fileName.endsWith('.xls');

    if (!validExtension) {
      setBulkFile(null);

      setBulkError(
        'Please select an Excel file (.xlsx or .xls).'
      );

      e.target.value = '';
      return;
    }

    setBulkFile(file);
  };

  /* =========================
     BULK REGISTER
  ========================= */

  const handleBulkRegister = async () => {
    if (!bulkFile) {
      setBulkError(
        'Please select an Excel file first.'
      );
      return;
    }

    setBulkUploading(true);
    setBulkError('');
    setBulkResult(null);

    try {
      const response =
        await studentAPI.bulkRegister(
          bulkFile
        );

      const result = response?.data;

      setBulkResult(
        result || {
          success: true,
          message:
            'Bulk registration completed successfully.',
        }
      );

      await load();
    } catch (e) {
      setBulkError(
        e.message ||
          'Bulk registration failed.'
      );
    } finally {
      setBulkUploading(false);
    }
  };

  /* =========================
     CLOSE BULK MODAL
  ========================= */

  const closeBulkModal = () => {
    if (bulkUploading) return;

    setBulkModalOpen(false);
    setBulkFile(null);
    setBulkError('');
    setBulkResult(null);
  };

  /* =========================
     FILTER STUDENTS
  ========================= */

  const filtered = students.filter(
    (student) =>
      [
        student.firstName,
        student.lastName,
        student.studentId,
        student.email,
        student.course,
        student.team,
        student.roomNumber,
      ].some((value) =>
        value
          ?.toString()
          .toLowerCase()
          .includes(
            search.toLowerCase()
          )
      )
  );

  /* =========================
     RESULT VALUES
  ========================= */

  const getResultValue = (
    result,
    keys,
    fallback = 0
  ) => {
    if (!result) return fallback;

    for (const key of keys) {
      if (
        result[key] !== undefined &&
        result[key] !== null
      ) {
        return result[key];
      }
    }

    return fallback;
  };

  const successCount = getResultValue(
    bulkResult,
    [
      'successCount',
      'successful',
      'success',
      'registeredCount',
    ]
  );

  const failedCount = getResultValue(
    bulkResult,
    [
      'failedCount',
      'failed',
      'failureCount',
    ]
  );

  const totalCount = getResultValue(
    bulkResult,
    [
      'totalRows',
      'totalCount',
      'total',
      'processedCount',
    ]
  );

  /*
   * Backend returns:
   * results: [
   *   {
   *     rowNumber,
   *     studentId,
   *     studentName,
   *     status,
   *     message
   *   }
   * ]
   *
   * Only FAILED rows are displayed.
   */

  const failedRows = Array.isArray(
    bulkResult?.results
  )
    ? bulkResult.results.filter(
        (item) =>
          String(
            item?.status || ''
          ).toUpperCase() === 'FAILED'
      )
    : [];

  return (
    <div>
      {/* =========================
          PAGE HEADER
      ========================= */}

      <PageHeader
        title="Students"
        subtitle={`${students.length} total students`}
        action={
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={load}
              className="btn-secondary"
              title="Refresh students"
              disabled={loading}
            >
              <FiRefreshCw
                className={`w-4 h-4 ${
                  loading
                    ? 'animate-spin'
                    : ''
                }`}
              />
            </button>

            <button
              onClick={openBulkRegister}
              className="btn-secondary"
            >
              <FiUpload className="w-4 h-4" />
              Bulk Register
            </button>

            <button
              onClick={openCreate}
              className="btn-primary"
            >
              <FiPlus className="w-4 h-4" />
              Add Student
            </button>
          </div>
        }
      />

      {/* =========================
          ERROR
      ========================= */}

      {error && (
        <div className="mb-4">
          <ErrorMsg message={error} />
        </div>
      )}

      {/* =========================
          STUDENT TABLE
      ========================= */}

      <div className="card">
        <div className="mb-4">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by name, ID, email, course, team..."
          />
        </div>

        {loading ? (
          <Spinner />
        ) : (
          <Table
            headers={[
              'Student ID',
              'Name',
              'Email',
              'Team',
              'Room',
              'Course',
              'Semester',
              'Mobile',
              'Status',
              'Actions',
            ]}
          >
            {filtered.map((student) => (
              <tr
                key={student.id}
                className="table-row"
              >
                <td className="table-cell font-mono text-xs">
                  {student.studentId}
                </td>

                <td className="table-cell font-medium">
                  {student.firstName}{' '}
                  {student.lastName}
                </td>

                <td className="table-cell text-gray-500">
                  {student.email}
                </td>

                <td className="table-cell">
                  {student.team ? (
                    <span className="badge-blue">
                      <FiUsers className="inline w-3 h-3 mr-1" />
                      {student.team}
                    </span>
                  ) : (
                    <span className="text-gray-400">
                      Not Assigned
                    </span>
                  )}
                </td>

                <td className="table-cell">
                  {student.roomNumber || '—'}
                </td>

                <td className="table-cell">
                  {student.course || '—'}
                </td>

                <td className="table-cell">
                  {student.semester || '—'}
                </td>

                <td className="table-cell">
                  {student.mobileNumber || '—'}
                </td>

                <td className="table-cell">
                  <StatusBadge
                    value={student.status}
                  />
                </td>

                <td className="table-cell">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() =>
                        openEdit(student)
                      }
                      className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="Edit student"
                    >
                      <FiEdit2 className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() =>
                        setDeleteId(student.id)
                      }
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete student"
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {filtered.length === 0 && (
              <tr>
                <td colSpan={10}>
                  <EmptyState text="No students found" />
                </td>
              </tr>
            )}
          </Table>
        )}
      </div>

      {/* =========================
          ADD / EDIT STUDENT MODAL
      ========================= */}

      <Modal
        open={modalOpen}
        onClose={() =>
          setModalOpen(false)
        }
        title={
          editStudent
            ? 'Edit Student'
            : 'Add Student'
        }
        size="lg"
      >
        {formError && (
          <div className="mb-4">
            <ErrorMsg message={formError} />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

          {/* Student ID */}
          <FormRow
            label="Student ID"
            required
          >
            <input
              className="form-input"
              value={form.studentId}
              onChange={set('studentId')}
              placeholder="e.g. STU001"
            />
          </FormRow>

          {/* Status */}
          <FormRow label="Status">
            <select
              className="form-select"
              value={form.status}
              onChange={set('status')}
            >
              {[
                'ACTIVE',
                'INACTIVE',
                'GRADUATED',
                'SUSPENDED',
              ].map((value) => (
                <option
                  key={value}
                  value={value}
                >
                  {value}
                </option>
              ))}
            </select>
          </FormRow>

          {/* First Name */}
          <FormRow
            label="First Name"
            required
          >
            <input
              className="form-input"
              value={form.firstName}
              onChange={set('firstName')}
              placeholder="First name"
            />
          </FormRow>

          {/* Last Name */}
          <FormRow
            label="Last Name"
            required
          >
            <input
              className="form-input"
              value={form.lastName}
              onChange={set('lastName')}
              placeholder="Last name"
            />
          </FormRow>

          {/* Email */}
          <div className="sm:col-span-2">
            <FormRow
              label="Email"
              required
            >
              <input
                type="email"
                className="form-input"
                value={form.email}
                onChange={set('email')}
                placeholder="student@example.com"
              />
            </FormRow>
          </div>

          {/* Mobile */}
          <FormRow label="Mobile Number">
            <input
              className="form-input"
              value={form.mobileNumber}
              onChange={set('mobileNumber')}
              placeholder="9876543210"
            />
          </FormRow>

          {/* Gender */}
          <FormRow label="Gender">
            <select
              className="form-select"
              value={form.gender}
              onChange={set('gender')}
            >
              <option value="">
                Select Gender
              </option>

              <option value="MALE">
                Male
              </option>

              <option value="FEMALE">
                Female
              </option>

              <option value="OTHER">
                Other
              </option>
            </select>
          </FormRow>

          {/* Team */}
          <FormRow
            label="Team"
            required
          >
            <select
              className="form-select"
              value={form.team}
              onChange={set('team')}
            >
              <option value="">
                Select Team
              </option>

              {TEAM_OPTIONS.map(
                (team) => (
                  <option
                    key={team}
                    value={team}
                  >
                    {team}
                  </option>
                )
              )}
            </select>
          </FormRow>

          {/* Date of Birth */}
          <FormRow label="Date of Birth">
            <input
              type="date"
              className="form-input"
              value={form.dateOfBirth}
              onChange={set(
                'dateOfBirth'
              )}
            />
          </FormRow>

          {/* Course */}
          <FormRow label="Course">
            <input
              className="form-input"
              value={form.course}
              onChange={set('course')}
              placeholder="BCA / MCA / B.Tech"
            />
          </FormRow>

          {/* Semester */}
          <FormRow label="Semester">
            <select
              className="form-select"
              value={form.semester}
              onChange={set('semester')}
            >
              <option value="">
                Select Semester
              </option>

              {[
                1,
                2,
                3,
                4,
                5,
                6,
                7,
                8,
              ].map(
                (semester) => (
                  <option
                    key={semester}
                    value={semester}
                  >
                    Semester {semester}
                  </option>
                )
              )}
            </select>
          </FormRow>

          {/* Enrollment Date */}
          <FormRow label="Enrollment Date">
            <input
              type="date"
              className="form-input"
              value={
                form.enrollmentDate
              }
              onChange={set(
                'enrollmentDate'
              )}
            />
          </FormRow>

          {/* City */}
          <FormRow label="City">
            <input
              className="form-input"
              value={form.city}
              onChange={set('city')}
              placeholder="Ahmedabad"
            />
          </FormRow>

          {/* State */}
          <FormRow label="State">
            <input
              className="form-input"
              value={form.state}
              onChange={set('state')}
              placeholder="Gujarat"
            />
          </FormRow>

          {/* Address */}
          <div className="sm:col-span-2">
            <FormRow label="Address">
              <textarea
                className="form-input"
                rows={3}
                value={form.address}
                onChange={set('address')}
                placeholder="Student address"
              />
            </FormRow>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={() =>
              setModalOpen(false)
            }
            className="btn-secondary"
            disabled={saving}
          >
            Cancel
          </button>

          <button
            onClick={handleSave}
            disabled={saving}
            className="btn-primary"
          >
            {saving
              ? 'Saving...'
              : editStudent
              ? 'Update Student'
              : 'Add Student'}
          </button>
        </div>
      </Modal>

      {/* =========================
          BULK REGISTER MODAL
      ========================= */}

      <Modal
        open={bulkModalOpen}
        onClose={closeBulkModal}
        title="Bulk Student Registration"
        size="lg"
      >
        <div className="space-y-5">

          {/* Description */}
          <div className="rounded-xl bg-blue-50 border border-blue-100 p-4">
            <div className="flex gap-3">
              <FiFileText className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />

              <div>
                <p className="font-semibold text-blue-900">
                  Upload Student Excel
                </p>

                <p className="text-sm text-blue-700 mt-1">
                  Upload the Excel file containing
                  student details, Team and Fees.
                </p>
              </div>
            </div>
          </div>

          {/* File Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Excel File
            </label>

            <label
              htmlFor="bulk-student-file"
              className="block cursor-pointer"
            >
              <div className="border-2 border-dashed border-gray-300 hover:border-blue-400 rounded-xl p-8 text-center transition-colors">

                <FiUpload className="w-8 h-8 mx-auto text-gray-400 mb-3" />

                <p className="text-sm font-medium text-gray-700">
                  Click to select Excel file
                </p>

                <p className="text-xs text-gray-500 mt-1">
                  Supported format: .xlsx / .xls
                </p>
              </div>

              <input
                id="bulk-student-file"
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={
                  handleBulkFileChange
                }
                disabled={bulkUploading}
              />
            </label>
          </div>

          {/* Selected File */}
          {bulkFile && (
            <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50 p-4">
              <div className="flex items-center gap-3 min-w-0">

                <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center shrink-0">
                  <FiFileText className="w-5 h-5 text-green-600" />
                </div>

                <div className="min-w-0">
                  <p className="font-medium text-gray-800 truncate">
                    {bulkFile.name}
                  </p>

                  <p className="text-xs text-gray-500">
                    {(
                      bulkFile.size /
                      1024
                    ).toFixed(1)}{' '}
                    KB
                  </p>
                </div>
              </div>

              {!bulkUploading && (
                <button
                  type="button"
                  onClick={() =>
                    setBulkFile(null)
                  }
                  className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                  title="Remove file"
                >
                  <FiX className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {/* Expected Columns */}
          <div className="rounded-xl border border-gray-200 p-4">
            <p className="text-sm font-semibold text-gray-800 mb-3">
              Excel Columns
            </p>

            <div className="flex flex-wrap gap-2">
              {[
                'Student ID',
                'First Name',
                'Last Name',
                'Email',
                'Mobile Number',
                'Gender',
                'Date of Birth',
                'Course',
                'Semester',
                'Enrollment Date',
                'Address',
                'City',
                'State',
                'Status',
                'Team',
                'Total Fees',
                'Paid Fees',
                'Pending Fees',
                'Payment Date',
                'Payment Status',
                'Due Date',
              ].map((column) => (
                <span
                  key={column}
                  className="px-2.5 py-1 bg-gray-100 text-gray-600 rounded-md text-xs"
                >
                  {column}
                </span>
              ))}
            </div>
          </div>

          {/* Error */}
          {bulkError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
              <div className="flex gap-3">
                <FiAlertCircle className="w-5 h-5 text-red-600 mt-0.5 shrink-0" />

                <div>
                  <p className="font-semibold text-red-800">
                    Upload Failed
                  </p>

                  <p className="text-sm text-red-700 mt-1">
                    {bulkError}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Success Result */}
          {bulkResult && (
            <div className="rounded-xl border border-green-200 bg-green-50 p-4">

              <div className="flex gap-3">
                <FiCheckCircle className="w-5 h-5 text-green-600 mt-0.5 shrink-0" />

                <div className="flex-1">
                  <p className="font-semibold text-green-800">
                    Bulk Registration Completed
                  </p>

                  {bulkResult.message && (
                    <p className="text-sm text-green-700 mt-1">
                      {bulkResult.message}
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">

                    <div className="bg-white rounded-lg border border-green-100 p-3">
                      <p className="text-xs text-gray-500">
                        Total
                      </p>

                      <p className="text-xl font-bold text-gray-800">
                        {totalCount}
                      </p>
                    </div>

                    <div className="bg-white rounded-lg border border-green-100 p-3">
                      <p className="text-xs text-gray-500">
                        Registered
                      </p>

                      <p className="text-xl font-bold text-green-600">
                        {successCount}
                      </p>
                    </div>

                    <div className="bg-white rounded-lg border border-green-100 p-3">
                      <p className="text-xs text-gray-500">
                        Failed
                      </p>

                      <p className="text-xl font-bold text-red-600">
                        {failedCount}
                      </p>
                    </div>

                  </div>
                </div>
              </div>

              {/* =========================
                  FAILED ROWS
              ========================= */}

              {Array.isArray(failedRows) &&
                failedRows.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-green-200">

                    <p className="text-sm font-semibold text-red-700 mb-2">
                      Failed Rows
                    </p>

                    <div className="max-h-48 overflow-y-auto space-y-2">

                      {failedRows.map(
                        (item, index) => (
                          <div
                            key={index}
                            className="bg-white rounded-lg border border-red-100 p-3 text-sm"
                          >

                            <div className="flex flex-wrap items-center gap-2">

                              <span className="font-semibold text-gray-800">
                                {item.studentName ||
                                  'Unknown Student'}
                              </span>

                              {item.studentId && (
                                <span className="font-mono text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
                                  {item.studentId}
                                </span>
                              )}

                              <span className="text-xs text-gray-500">
                                {item.rowNumber
                                  ? `Excel Row ${item.rowNumber}`
                                  : `Row ${
                                      index + 1
                                    }`}
                              </span>

                            </div>

                            {item.message && (
                              <p className="text-sm text-red-600 mt-2">
                                {item.message}
                              </p>
                            )}

                            {item.error && (
                              <p className="text-sm text-red-600 mt-1">
                                {item.error}
                              </p>
                            )}

                          </div>
                        )
                      )}

                    </div>
                  </div>
                )}

            </div>
          )}

          {/* Buttons */}
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">

            <button
              onClick={closeBulkModal}
              className="btn-secondary"
              disabled={bulkUploading}
            >
              {bulkResult
                ? 'Close'
                : 'Cancel'}
            </button>

            {!bulkResult && (
              <button
                onClick={
                  handleBulkRegister
                }
                disabled={
                  !bulkFile ||
                  bulkUploading
                }
                className="btn-primary"
              >
                {bulkUploading ? (
                  <>
                    <FiRefreshCw className="w-4 h-4 animate-spin" />
                    Registering...
                  </>
                ) : (
                  <>
                    <FiUpload className="w-4 h-4" />
                    Upload & Register
                  </>
                )}
              </button>
            )}

          </div>
        </div>
      </Modal>

      {/* =========================
          DELETE CONFIRMATION
      ========================= */}

      <ConfirmDialog
        open={!!deleteId}
        onClose={() =>
          setDeleteId(null)
        }
        onConfirm={handleDelete}
        message="Delete this student?"
      />
    </div>
  );
}