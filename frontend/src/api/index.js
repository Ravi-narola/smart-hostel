import axios from "axios";

const BASE_URL =
  process.env.REACT_APP_API_GATEWAY_URL || "http://localhost:8080";

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

/* =========================================================
   AUTH INTERCEPTORS
   ========================================================= */

const STORAGE_KEY = "sh_auth";

// Requests that are allowed without being logged in
const PUBLIC_AUTH_PATHS = [
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
];

// Send the JWT with every request
api.interceptors.request.use(
  (config) => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const auth = stored ? JSON.parse(stored) : null;

      if (auth?.token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${auth.token}`;
      }
    } catch (error) {
      console.error("Invalid stored authentication data");
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// 1. Turn server errors into a readable `error.message`
// 2. If the token expired (401) -> logout and go to login page
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const data = error.response?.data;
    const url = error.config?.url || "";

    if (data && typeof data === "object" && data.message) {
      error.message = data.message;
    } else if (typeof data === "string" && data.trim() && data.length < 200) {
      error.message = data;
    } else if (!error.response) {
      error.message =
        "Cannot reach the server. Please check that the backend is running.";
    }

    const isPublicAuthCall = PUBLIC_AUTH_PATHS.some((p) => url.includes(p));

    if (status === 401 && !isPublicAuthCall) {
      const hadSession = !!localStorage.getItem(STORAGE_KEY);

      if (hadSession) {
        localStorage.removeItem(STORAGE_KEY);
        window.location.replace("/login");
      }
    }

    return Promise.reject(error);
  }
);

/* =========================================================
   AUTH API
   ========================================================= */

export const authAPI = {
  // body: { username (or email), password }  ->  { token, user, ... }
  login: (username, password) =>
    api.post("/api/auth/login", { username, password }),

  // body: { username, email, password, mobileNumber }  ->  { token, user, ... }
  register: (data) => api.post("/api/auth/register", data),

  // Step 1 of forgot password: sends a 6 digit OTP to the email
  forgotPassword: (email) =>
    api.post("/api/auth/forgot-password", { email }),

  // Step 2: OTP + new password
  resetPassword: (email, otp, newPassword) =>
    api.post("/api/auth/reset-password", { email, otp, newPassword }),

  getAll: () => api.get("/api/auth/users"),

  getById: (id) => api.get(`/api/auth/users/${id}`),

  getByUsername: (username) =>
    api.get(`/api/auth/users/username/${encodeURIComponent(username)}`),

  getByEmail: (email) =>
    api.get(`/api/auth/users/email/${encodeURIComponent(email)}`),

  create: (data) => api.post("/api/auth/users", data),

  update: (id, data) => api.put(`/api/auth/users/${id}`, data),

  delete: (id) => api.delete(`/api/auth/users/${id}`),
};

/* =========================================================
   USER API
   ========================================================= */

export const userAPI = {
  getAll: () =>
    api.get("/api/auth/users"),

  getById: (id) =>
    api.get(`/api/auth/users/${id}`),

  getByUsername: (username) =>
    api.get(
      `/api/auth/users/username/${encodeURIComponent(username)}`
    ),

  getByEmail: (email) =>
    api.get(
      `/api/auth/users/email/${encodeURIComponent(email)}`
    ),

  create: (data) =>
    api.post("/api/auth/users", data),

  update: (id, data) =>
    api.put(`/api/auth/users/${id}`, data),

  delete: (id) =>
    api.delete(`/api/auth/users/${id}`),
};

/* =========================================================
   STUDENT API
   ========================================================= */

export const studentAPI = {
  getAll: () =>
    api.get("/api/students"),

  getById: (id) =>
    api.get(`/api/students/${id}`),

  getByStudentId: (studentId) =>
    api.get(
      `/api/students/student-id/${encodeURIComponent(studentId)}`
    ),

  create: (data) =>
    api.post("/api/students", data),

  update: (id, data) =>
    api.put(`/api/students/${id}`, data),

  delete: (id) =>
    api.delete(`/api/students/${id}`),

  /*
   * Bulk Student Registration
   *
   * Accepts a File OR FormData.
   */
  bulkRegister: (fileOrFormData) => {
    const formData =
      fileOrFormData instanceof FormData
        ? fileOrFormData
        : (() => {
            const data = new FormData();
            data.append("file", fileOrFormData);
            return data;
          })();

    return api.post(
      "/api/students/bulk-register",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
  },
};

/* =========================================================
   ATTENDANCE API
   ========================================================= */

export const attendanceAPI = {
  getAll: () =>
    api.get("/api/attendance"),

  getById: (id) =>
    api.get(`/api/attendance/${id}`),

  getByStudent: (studentId) =>
    api.get(
      `/api/attendance/student/${studentId}`
    ),

  getByDate: (date) =>
    api.get(`/api/attendance/date/${date}`),

  getByStudentRange: (
    studentId,
    startDate,
    endDate
  ) =>
    api.get(
      `/api/attendance/student/${studentId}/range`,
      {
        params: {
          startDate,
          endDate,
        },
      }
    ),

  create: (data) =>
    api.post("/api/attendance", data),

  update: (id, data) =>
    api.put(`/api/attendance/${id}`, data),

  delete: (id) =>
    api.delete(`/api/attendance/${id}`),
};

/* =========================================================
   LEAVE API
   ========================================================= */

export const leaveAPI = {
  getAll: () =>
    api.get("/api/leaves"),

  getById: (id) =>
    api.get(`/api/leaves/${id}`),

  getByStudent: (studentId) =>
    api.get(
      `/api/leaves/student/${studentId}`
    ),

  /*
   * Get leaves by status.
   *
   * Fetch all leaves and filter on frontend.
   */
  getByStatus: async (status) => {
    const response =
      await api.get("/api/leaves");

    const leaves = Array.isArray(response.data)
      ? response.data
      : [];

    const normalizedStatus =
      String(status || "")
        .trim()
        .toUpperCase();

    return {
      ...response,
      data: normalizedStatus
        ? leaves.filter(
            (leave) =>
              String(leave?.status || "")
                .trim()
                .toUpperCase() === normalizedStatus
          )
        : leaves,
    };
  },

  create: (data) =>
    api.post("/api/leaves", data),

  update: (id, data) =>
    api.put(`/api/leaves/${id}`, data),

  delete: (id) =>
    api.delete(`/api/leaves/${id}`),
};

/* =========================================================
   ROOM API
   ========================================================= */

export const roomAPI = {
  getAll: () =>
    api.get("/api/rooms"),

  getById: (id) =>
    api.get(`/api/rooms/${id}`),

  getByRoomNumber: (roomNumber) =>
    api.get(
      `/api/rooms/number/${encodeURIComponent(roomNumber)}`
    ),

  /*
   * Get rooms by status.
   *
   * Fetch all rooms and filter on frontend.
   */
  getByStatus: async (status) => {
    const response =
      await api.get("/api/rooms");

    const rooms = Array.isArray(response.data)
      ? response.data
      : [];

    const normalizedStatus =
      String(status || "")
        .trim()
        .toUpperCase();

    return {
      ...response,
      data: normalizedStatus
        ? rooms.filter(
            (room) =>
              String(room?.status || "")
                .trim()
                .toUpperCase() === normalizedStatus
          )
        : rooms,
    };
  },

  create: (data) =>
    api.post("/api/rooms", data),

  update: (id, data) =>
    api.put(`/api/rooms/${id}`, data),

  delete: (id) =>
    api.delete(`/api/rooms/${id}`),

  assign: (roomNumber) =>
    api.post(
      `/api/rooms/assign/${encodeURIComponent(roomNumber)}`
    ),

  release: (roomNumber) =>
    api.post(
      `/api/rooms/release/${encodeURIComponent(roomNumber)}`
    ),
};

/* =========================================================
   FEE API
   ========================================================= */

export const feeAPI = {
  getAll: () =>
    api.get("/api/fees"),

  getById: (id) =>
    api.get(`/api/fees/${id}`),

  getByStudent: (studentId) =>
    api.get(`/api/fees/student/${studentId}`),

  /*
   * Get fees by status.
   */
  getByStatus: async (status) => {
    const response =
      await api.get("/api/fees");

    const fees = Array.isArray(response.data)
      ? response.data
      : [];

    const normalizedStatus =
      String(status || "")
        .trim()
        .toUpperCase();

    return {
      ...response,
      data: normalizedStatus
        ? fees.filter(
            (fee) =>
              String(fee?.status || "")
                .trim()
                .toUpperCase() === normalizedStatus
          )
        : fees,
    };
  },

  create: (data) =>
    api.post("/api/fees", data),

  update: (id, data) =>
    api.put(`/api/fees/${id}`, data),

  delete: (id) =>
    api.delete(`/api/fees/${id}`),
};

/* =========================================================
   COMPLAINT API
   ========================================================= */

export const complaintAPI = {
  getAll: () =>
    api.get("/api/complaints"),

  getById: (id) =>
    api.get(`/api/complaints/${id}`),

  getByStudent: (studentId) =>
    api.get(
      `/api/complaints/student/${studentId}`
    ),

  /*
   * Get complaints by status.
   */
  getByStatus: async (status) => {
    const response =
      await api.get("/api/complaints");

    const complaints =
      Array.isArray(response.data)
        ? response.data
        : [];

    const normalizedStatus =
      String(status || "")
        .trim()
        .toUpperCase();

    return {
      ...response,
      data: normalizedStatus
        ? complaints.filter(
            (complaint) =>
              String(complaint?.status || "")
                .trim()
                .toUpperCase() ===
              normalizedStatus
          )
        : complaints,
    };
  },

  create: (data) =>
    api.post("/api/complaints", data),

  update: (id, data) =>
    api.put(`/api/complaints/${id}`, data),

  delete: (id) =>
    api.delete(`/api/complaints/${id}`),
};

/* =========================================================
   NOTIFICATION API
   ========================================================= */

export const notificationAPI = {
  getAll: () =>
    api.get("/api/notifications"),

  getById: (id) =>
    api.get(`/api/notifications/${id}`),

  getByUser: (userId) =>
    api.get(
      `/api/notifications/user/${userId}`
    ),

  create: (data) =>
    api.post("/api/notifications", data),

  update: (id, data) =>
    api.put(
      `/api/notifications/${id}`,
      data
    ),

  delete: (id) =>
    api.delete(
      `/api/notifications/${id}`
    ),
};

/* =========================================================
   MESS API
   ========================================================= */

export const messAPI = {
  getAll: () =>
    api.get("/api/mess"),

  getById: (id) =>
    api.get(`/api/mess/${id}`),

  /*
   * Get mess menu by date.
   */
  getByDate: async (date) => {
    const response =
      await api.get("/api/mess");

    const menus =
      Array.isArray(response.data)
        ? response.data
        : [];

    const targetDate =
      String(date || "").substring(0, 10);

    const filteredMenus =
      menus.filter((menu) => {
        const menuDate =
          menu?.menuDate ||
          menu?.date ||
          menu?.mealDate;

        if (!menuDate || !targetDate) {
          return false;
        }

        return (
          String(menuDate).substring(0, 10) ===
          targetDate
        );
      });

    return {
      ...response,
      data: filteredMenus,
    };
  },

  create: (data) =>
    api.post("/api/mess", data),

  update: (id, data) =>
    api.put(`/api/mess/${id}`, data),

  delete: (id) =>
    api.delete(`/api/mess/${id}`),
};

/* =========================================================
   EXPORT AXIOS INSTANCE
   ========================================================= */

export default api;