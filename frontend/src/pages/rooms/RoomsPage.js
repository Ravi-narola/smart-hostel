import React, {
  useState,
  useEffect,
  useCallback
} from 'react';

import {
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiRefreshCw,
  FiUserPlus
} from 'react-icons/fi';

import {
  roomAPI,
  studentAPI
} from '../../api';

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
  EmptyState
} from '../../components/shared';


const ROOM_STATUSES = [
  'AVAILABLE',
  'OCCUPIED',
  'MAINTENANCE',
  'RESERVED'
];


const INITIAL = {
  roomNumber: '',
  floor: '',
  capacity: '',
  occupiedBeds: '',
  roomType: 'SINGLE',
  status: 'AVAILABLE',
  description: ''
};


export default function RoomsPage() {

  const [rooms, setRooms] = useState([]);
  const [students, setStudents] = useState([]);

  const [loading, setLoading] = useState(true);
  const [studentsLoading, setStudentsLoading] = useState(false);

  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Add/Edit Room
  const [modalOpen, setModalOpen] = useState(false);
  const [editRoom, setEditRoom] = useState(null);
  const [form, setForm] = useState(INITIAL);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Delete
  const [deleteId, setDeleteId] = useState(null);

  // Assign Room
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [assignError, setAssignError] = useState('');


  // =========================================================
  // LOAD ROOMS
  // =========================================================

  const load = useCallback(async () => {

    setLoading(true);
    setError('');

    try {

      const { data } = await roomAPI.getAll();

      setRooms(
        Array.isArray(data)
          ? data
          : []
      );

    } catch (e) {

      setError(
        e.message || 'Failed to load rooms.'
      );

    } finally {

      setLoading(false);
    }

  }, []);


  useEffect(() => {
    load();
  }, [load]);


  // =========================================================
  // LOAD STUDENTS
  // =========================================================

  const loadStudents = useCallback(async () => {

    setStudentsLoading(true);

    try {

      const { data } = await studentAPI.getAll();

      setStudents(
        Array.isArray(data)
          ? data
          : []
      );

    } catch (e) {

      setAssignError(
        e.message || 'Failed to load students.'
      );

    } finally {

      setStudentsLoading(false);
    }

  }, []);


  // =========================================================
  // ADD ROOM
  // =========================================================

  const openCreate = () => {

    setEditRoom(null);
    setForm(INITIAL);
    setFormError('');
    setModalOpen(true);

  };


  // =========================================================
  // EDIT ROOM
  // =========================================================

  const openEdit = (room) => {

    setEditRoom(room);

    setForm({
      roomNumber: room.roomNumber || '',
      floor: room.floor ?? '',
      capacity: room.capacity ?? '',
      occupiedBeds: room.occupiedBeds ?? 0,
      roomType: room.roomType || 'SINGLE',
      status: room.status || 'AVAILABLE',
      description: room.description || ''
    });

    setFormError('');
    setModalOpen(true);

  };


  // =========================================================
  // SAVE ROOM
  // =========================================================

  const handleSave = async () => {

    if (
      !form.roomNumber ||
      form.floor === '' ||
      !form.capacity ||
      !form.roomType
    ) {

      setFormError(
        'Room number, floor, capacity, and type are required.'
      );

      return;
    }


    const capacity = Number(form.capacity);

    const occupiedBeds =
      Number(form.occupiedBeds) || 0;


    if (capacity <= 0) {

      setFormError(
        'Capacity must be greater than zero.'
      );

      return;
    }


    if (occupiedBeds < 0) {

      setFormError(
        'Occupied beds cannot be negative.'
      );

      return;
    }


    if (occupiedBeds > capacity) {

      setFormError(
        'Occupied beds cannot be greater than capacity.'
      );

      return;
    }


    setSaving(true);
    setFormError('');

    try {

      const payload = {
        roomNumber: form.roomNumber.trim(),

        floor: Number(form.floor),

        capacity,

        occupiedBeds,

        roomType: form.roomType,

        status: form.status,

        description: form.description
      };


      if (editRoom) {

        await roomAPI.update(
          editRoom.id,
          payload
        );

      } else {

        await roomAPI.create(payload);

      }


      setModalOpen(false);

      await load();

    } catch (e) {

      setFormError(
        e.response?.data?.message ||
        e.message ||
        'Failed to save room.'
      );

    } finally {

      setSaving(false);
    }

  };


  // =========================================================
  // OPEN ASSIGN ROOM
  // =========================================================

  const openAssign = async () => {

    setSelectedRoom(null);
    setSelectedStudent('');
    setStudentSearch('');
    setAssignError('');

    setAssignModalOpen(true);

    await loadStudents();

  };


  // =========================================================
  // ASSIGN ROOM
  // =========================================================

  const handleAssign = async () => {

    if (!selectedStudent) {

      setAssignError(
        'Please select a student.'
      );

      return;
    }


    if (!selectedRoom) {

      setAssignError(
        'Please select an available room.'
      );

      return;
    }


    const student = students.find(
      s =>
        String(s.id) ===
        String(selectedStudent)
    );


    if (!student) {

      setAssignError(
        'Selected student not found.'
      );

      return;
    }


    const availableBeds =
      Number(selectedRoom.capacity || 0) -
      Number(selectedRoom.occupiedBeds || 0);


    if (
      selectedRoom.status !== 'AVAILABLE' ||
      availableBeds <= 0
    ) {

      setAssignError(
        `Room ${selectedRoom.roomNumber} is not available.`
      );

      return;
    }


    setAssigning(true);
    setAssignError('');


    try {

      // -------------------------------------------------------
      // STEP 1:
      // Room Service increases occupied beds.
      // -------------------------------------------------------

      await roomAPI.assign(
        selectedRoom.roomNumber
      );


      // -------------------------------------------------------
      // STEP 2:
      // Save same room number into Student Service.
      //
      // Existing student data is preserved.
      // -------------------------------------------------------

      const studentPayload = {

        studentId:
          student.studentId,

        firstName:
          student.firstName,

        lastName:
          student.lastName,

        email:
          student.email,

        mobileNumber:
          student.mobileNumber,

        gender:
          student.gender,

        dateOfBirth:
          student.dateOfBirth,

        course:
          student.course,

        semester:
          student.semester,

        enrollmentDate:
          student.enrollmentDate,

        address:
          student.address,

        city:
          student.city,

        state:
          student.state,

        status:
          student.status || 'ACTIVE',

        team:
          student.team,

        roomNumber:
          selectedRoom.roomNumber
      };


      await studentAPI.update(
        student.id,
        studentPayload
      );


      // -------------------------------------------------------
      // SUCCESS
      // -------------------------------------------------------

      setAssignModalOpen(false);

      setSelectedRoom(null);
      setSelectedStudent('');
      setStudentSearch('');

      await load();

    } catch (e) {

      setAssignError(
        e.response?.data?.message ||
        e.message ||
        'Failed to assign room.'
      );

    } finally {

      setAssigning(false);
    }

  };


  // =========================================================
  // DELETE ROOM
  // =========================================================

  const handleDelete = async () => {

    try {

      await roomAPI.delete(deleteId);

      setDeleteId(null);

      await load();

    } catch (e) {

      setError(
        e.message ||
        'Failed to delete room.'
      );

      setDeleteId(null);
    }

  };


  // =========================================================
  // FORM SETTER
  // =========================================================

  const set = (key) => (e) => {

    setForm(current => ({
      ...current,
      [key]: e.target.value
    }));

  };


  // =========================================================
  // FILTER ROOMS
  // =========================================================

  const filtered = rooms.filter(room => {

    const searchValue =
      search.toLowerCase();


    const matchSearch = [
      room.roomNumber,
      room.roomType,
      room.description
    ].some(value =>
      String(value || '')
        .toLowerCase()
        .includes(searchValue)
    );


    const matchStatus =
      !filterStatus ||
      room.status === filterStatus;


    return (
      matchSearch &&
      matchStatus
    );

  });


  // =========================================================
  // COUNTS
  // =========================================================

  const available =
    rooms.filter(room =>
      room.status === 'AVAILABLE' &&
      Number(room.occupiedBeds || 0) <
        Number(room.capacity || 0)
    ).length;


  const occupied =
    rooms.filter(
      room =>
        room.status === 'OCCUPIED'
    ).length;


  // =========================================================
  // FILTER STUDENTS
  // =========================================================

  const filteredStudents =
    students.filter(student => {

      const value =
        studentSearch.toLowerCase();


      return [
        student.studentId,
        student.firstName,
        student.lastName,
        student.email,
        student.team
      ].some(field =>
        String(field || '')
          .toLowerCase()
          .includes(value)
      );

    });


  // =========================================================
  // UI
  // =========================================================

  return (
    <div>

      {/* =====================================================
          PAGE HEADER
      ===================================================== */}

      <PageHeader
        title="Rooms"
        subtitle={
          `${rooms.length} total · ` +
          `${available} available · ` +
          `${occupied} occupied`
        }

        action={
          <div className="flex items-center gap-2">

            <button
              onClick={load}
              className="btn-secondary"
              title="Refresh"
            >
              <FiRefreshCw className="w-4 h-4" />
            </button>


            <button
              onClick={openCreate}
              className="btn-primary"
            >
              <FiPlus className="w-4 h-4" />
              Add Room
            </button>


            <button
              onClick={openAssign}
              className="btn-primary"
            >
              <FiUserPlus className="w-4 h-4" />
              Assign Room
            </button>

          </div>
        }
      />


      {/* =====================================================
          ERROR
      ===================================================== */}

      {error && (
        <div className="mb-4">
          <ErrorMsg message={error} />
        </div>
      )}


      {/* =====================================================
          ROOM TABLE
      ===================================================== */}

      <div className="card">

        <div className="flex flex-col sm:flex-row gap-3 mb-4">

          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search rooms..."
          />


          <select
            className="form-select sm:w-44"
            value={filterStatus}
            onChange={e =>
              setFilterStatus(e.target.value)
            }
          >

            <option value="">
              All Status
            </option>

            {ROOM_STATUSES.map(status => (
              <option
                key={status}
                value={status}
              >
                {status}
              </option>
            ))}

          </select>

        </div>


        {loading ? (

          <Spinner />

        ) : (

          <Table
            headers={[
              'Room No.',
              'Floor',
              'Type',
              'Capacity',
              'Occupied',
              'Available',
              'Status',
              'Description',
              'Actions'
            ]}
          >

            {filtered.map(room => {

              const availableBeds =
                Number(room.capacity || 0) -
                Number(room.occupiedBeds || 0);


              return (

                <tr
                  key={room.id}
                  className="table-row"
                >

                  <td className="table-cell font-semibold">
                    {room.roomNumber}
                  </td>


                  <td className="table-cell">
                    Floor {room.floor}
                  </td>


                  <td className="table-cell">
                    {room.roomType}
                  </td>


                  <td className="table-cell">
                    {room.capacity}
                  </td>


                  <td className="table-cell">
                    {room.occupiedBeds ?? 0}
                  </td>


                  <td className="table-cell text-green-600 font-medium">
                    {availableBeds}
                  </td>


                  <td className="table-cell">
                    <StatusBadge
                      value={room.status}
                    />
                  </td>


                  <td className="table-cell text-gray-400 text-xs max-w-xs truncate">
                    {room.description || '—'}
                  </td>


                  <td className="table-cell">

                    <div className="flex gap-1">

                      <button
                        onClick={() => {
                          if (
                            room.status === 'AVAILABLE' &&
                            availableBeds > 0
                          ) {
                            openAssign();
                          }
                        }}
                        disabled={
                          room.status !== 'AVAILABLE' ||
                          availableBeds <= 0
                        }
                        className={`p-1.5 rounded-lg ${
                          room.status === 'AVAILABLE' &&
                          availableBeds > 0
                            ? 'text-green-600 hover:bg-green-50'
                            : 'text-gray-300 cursor-not-allowed'
                        }`}
                        title={
                          room.status === 'AVAILABLE' &&
                          availableBeds > 0
                            ? 'Assign Room'
                            : 'Room not available'
                        }
                      >
                        <FiUserPlus className="w-4 h-4" />
                      </button>


                      <button
                        onClick={() =>
                          openEdit(room)
                        }
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"
                        title="Edit Room"
                      >
                        <FiEdit2 className="w-4 h-4" />
                      </button>


                      <button
                        onClick={() =>
                          setDeleteId(room.id)
                        }
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                        title="Delete Room"
                      >
                        <FiTrash2 className="w-4 h-4" />
                      </button>

                    </div>

                  </td>

                </tr>

              );

            })}


            {filtered.length === 0 && (

              <tr>

                <td colSpan={9}>

                  <EmptyState text="No rooms found" />

                </td>

              </tr>

            )}

          </Table>

        )}

      </div>


      {/* =====================================================
          ADD / EDIT ROOM MODAL
      ===================================================== */}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editRoom
            ? 'Edit Room'
            : 'Add Room'
        }
      >

        {formError && (
          <div className="mb-4">
            <ErrorMsg message={formError} />
          </div>
        )}


        <div className="grid grid-cols-2 gap-4">

          <FormRow
            label="Room Number"
            required
          >
            <input
              className="form-input"
              value={form.roomNumber}
              onChange={set('roomNumber')}
              placeholder="e.g. 101"
            />
          </FormRow>


          <FormRow
            label="Floor"
            required
          >
            <input
              className="form-input"
              type="number"
              value={form.floor}
              onChange={set('floor')}
              min={0}
            />
          </FormRow>


          <FormRow
            label="Room Type"
            required
          >
            <select
              className="form-select"
              value={form.roomType}
              onChange={set('roomType')}
            >

              {[
                'SINGLE',
                'DOUBLE',
                'TRIPLE',
                'DORMITORY'
              ].map(type => (
                <option
                  key={type}
                  value={type}
                >
                  {type}
                </option>
              ))}

            </select>
          </FormRow>


          <FormRow label="Status">

            <select
              className="form-select"
              value={form.status}
              onChange={set('status')}
            >

              {ROOM_STATUSES.map(status => (
                <option
                  key={status}
                  value={status}
                >
                  {status}
                </option>
              ))}

            </select>

          </FormRow>


          <FormRow
            label="Capacity"
            required
          >
            <input
              className="form-input"
              type="number"
              value={form.capacity}
              onChange={set('capacity')}
              min={1}
            />
          </FormRow>


          <FormRow label="Occupied Beds">

            <input
              className="form-input"
              type="number"
              value={form.occupiedBeds}
              onChange={set('occupiedBeds')}
              min={0}
            />

          </FormRow>


          <div className="col-span-2">

            <FormRow label="Description">

              <textarea
                className="form-input"
                rows={2}
                value={form.description}
                onChange={set('description')}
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
              : editRoom
                ? 'Update'
                : 'Create'}
          </button>

        </div>

      </Modal>


      {/* =====================================================
          ASSIGN ROOM MODAL
      ===================================================== */}

      <Modal
        open={assignModalOpen}
        onClose={() => {
          if (!assigning) {
            setAssignModalOpen(false);
            setSelectedRoom(null);
            setSelectedStudent('');
            setStudentSearch('');
            setAssignError('');
          }
        }}
        title="Assign Room"
      >

        {assignError && (
          <div className="mb-4">
            <ErrorMsg message={assignError} />
          </div>
        )}


        <div className="space-y-5">

          {/* -------------------------------------------------
              STUDENT
          ------------------------------------------------- */}

          <FormRow
            label="Select Student"
            required
          >

            {studentsLoading ? (

              <Spinner />

            ) : (

              <>

                <SearchInput
                  value={studentSearch}
                  onChange={setStudentSearch}
                  placeholder="Search student..."
                />


                <select
                  className="form-select mt-2"
                  value={selectedStudent}
                  onChange={e => {
                    setSelectedStudent(
                      e.target.value
                    );
                    setAssignError('');
                  }}
                >

                  <option value="">
                    Select Student
                  </option>


                  {filteredStudents.map(student => (

                    <option
                      key={student.id}
                      value={student.id}
                    >

                      {student.studentId ||
                        student.id}

                      {' — '}

                      {student.firstName || ''}

                      {' '}

                      {student.lastName || ''}

                      {student.team
                        ? ` (${student.team})`
                        : ''}

                    </option>

                  ))}

                </select>

              </>

            )}

          </FormRow>


          {/* -------------------------------------------------
              ROOM
          ------------------------------------------------- */}

          <FormRow
            label="Select Room"
            required
          >

            <div className="space-y-2 max-h-72 overflow-y-auto">

              {rooms.length === 0 ? (

                <EmptyState
                  text="No rooms found"
                />

              ) : (

                rooms.map(room => {

                  const availableBeds =
                    Number(room.capacity || 0) -
                    Number(room.occupiedBeds || 0);


                  const isAvailable =
                    room.status === 'AVAILABLE' &&
                    availableBeds > 0;


                  const isSelected =
                    selectedRoom?.id === room.id;


                  return (

                    <button
                      key={room.id}
                      type="button"
                      disabled={!isAvailable}
                      onClick={() => {

                        if (isAvailable) {

                          setSelectedRoom(room);
                          setAssignError('');

                        }

                      }}

                      className={`w-full text-left border rounded-xl p-3 transition ${
                        isSelected
                          ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-100'
                          : isAvailable
                            ? 'border-gray-200 hover:border-green-400 hover:bg-green-50'
                            : 'border-gray-200 bg-gray-50 opacity-60 cursor-not-allowed'
                      }`}
                    >

                      <div className="flex items-center justify-between">

                        <div>

                          <div className="font-semibold">
                            Room {room.roomNumber}
                          </div>


                          <div className="text-xs text-gray-500 mt-1">
                            Floor {room.floor}
                            {' · '}
                            {room.roomType}
                          </div>

                        </div>


                        <div className="text-right">

                          <div
                            className={`text-sm font-semibold ${
                              isAvailable
                                ? 'text-green-600'
                                : 'text-red-500'
                            }`}
                          >
                            {room.status}
                          </div>


                          <div className="text-xs text-gray-500">
                            {room.occupiedBeds || 0}
                            /
                            {room.capacity}
                            {' occupied'}
                          </div>


                          {isAvailable && (
                            <div className="text-xs text-green-600">
                              {availableBeds}
                              {' available'}
                            </div>
                          )}

                        </div>

                      </div>

                    </button>

                  );

                })

              )}

            </div>

          </FormRow>


          {/* -------------------------------------------------
              SELECTED ROOM
          ------------------------------------------------- */}

          {selectedRoom && (

            <div className="rounded-xl bg-green-50 border border-green-200 p-4">

              <div className="text-sm text-green-700">
                Selected Room
              </div>


              <div className="font-bold text-lg">
                Room {selectedRoom.roomNumber}
              </div>


              <div className="text-sm text-gray-600 mt-1">
                {selectedRoom.roomType}
                {' · '}
                {selectedRoom.occupiedBeds || 0}
                /
                {selectedRoom.capacity}
                {' occupied'}
              </div>

            </div>

          )}

        </div>


        {/* -------------------------------------------------
            BUTTONS
        ------------------------------------------------- */}

        <div className="flex justify-end gap-3 mt-6">

          <button
            onClick={() =>
              setAssignModalOpen(false)
            }
            disabled={assigning}
            className="btn-secondary"
          >
            Cancel
          </button>


          <button
            onClick={handleAssign}
            disabled={
              assigning ||
              !selectedStudent ||
              !selectedRoom
            }
            className="btn-primary"
          >
            {assigning
              ? 'Assigning...'
              : 'Assign Room'}
          </button>

        </div>

      </Modal>


      {/* =====================================================
          DELETE CONFIRM
      ===================================================== */}

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        message="This will permanently delete the room."
      />

    </div>
  );
}