import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import { studentAPI } from "../api";

const AuthContext = createContext(null);

const STORAGE_KEY = "sh_auth";

/*
 * Returns true if the JWT is expired or not a valid JWT.
 * (This also clears old sessions saved by the previous
 * "username:password" Basic-auth login.)
 */
function isTokenExpired(token) {
  try {
    const payload = token.split(".")[1];
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const { exp } = JSON.parse(json);

    return !exp || exp * 1000 <= Date.now();
  } catch (error) {
    return true;
  }
}

function readStoredAuth() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) {
      return null;
    }

    const parsed = JSON.parse(stored);

    if (!parsed?.token || !parsed?.user || isTokenExpired(parsed.token)) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }

    return parsed;
  } catch (error) {
    console.error("Unable to read saved authentication", error);
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readStoredAuth);

  /*
   * =====================================================
   * LOGIN
   * =====================================================
   *
   * Called with the response of POST /api/auth/login or
   * POST /api/auth/register:  { token, user, expiresIn }
   *
   * The password is never stored - only the JWT token.
   */

  const login = (authResponse) => {
    const data = {
      user: authResponse.user,
      username: authResponse.user?.username,
      token: authResponse.token,

      // Student Service record
      // will be loaded after login.
      student: null,
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));

    setAuth(data);
  };

  /*
   * =====================================================
   * LOGOUT
   * =====================================================
   */

  const logout = () => {
    localStorage.removeItem(STORAGE_KEY);

    setAuth(null);
  };

  // Auto-logout when the token expires while the app is open
  useEffect(() => {
    if (!auth?.token) {
      return;
    }

    const timer = setInterval(() => {
      if (isTokenExpired(auth.token)) {
        logout();
      }
    }, 30000);

    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth?.token]);

  /*
   * =====================================================
   * ADMIN CHECK
   * =====================================================
   */

  const isAdmin = () => {
    const role =
      auth?.user?.role?.toUpperCase();

    return (
      role === "ADMIN" ||
      role === "WARDEN" ||
      role === "STAFF"
    );
  };

  /*
   * =====================================================
   * STUDENT CHECK
   * =====================================================
   */

  const isStudent = () => {
    return (
      auth?.user?.role?.toUpperCase() ===
      "STUDENT"
    );
  };

  /*
   * =====================================================
   * FIND STUDENT SERVICE RECORD
   * =====================================================
   *
   * Auth Service user ID and Student Service
   * student ID are different.
   *
   * Therefore, after student login we find
   * the actual student using:
   *
   * 1. Email
   * 2. Student ID / Username
   */

  useEffect(() => {
    if (!auth) {
      return;
    }

    if (
      auth.user?.role?.toUpperCase() !==
      "STUDENT"
    ) {
      return;
    }

    /*
     * Already loaded
     */
    if (auth.student?.id) {
      return;
    }

    let active = true;

    studentAPI
      .getAll()
      .then(({ data }) => {
        if (!active) {
          return;
        }

        const students =
          Array.isArray(data)
            ? data
            : [];

        const userEmail =
          auth.user?.email
            ?.toLowerCase()
            ?.trim();

        const username =
          auth.username
            ?.toLowerCase()
            ?.trim();

        const foundStudent =
          students.find((student) => {
            const studentEmail =
              student.email
                ?.toLowerCase()
                ?.trim();

            const studentId =
              student.studentId
                ?.toLowerCase()
                ?.trim();

            return (
              (
                userEmail &&
                studentEmail ===
                  userEmail
              ) ||
              (
                username &&
                studentId ===
                  username
              )
            );
          });

        if (!foundStudent) {
          console.warn(
            "Student record not found for logged-in user."
          );

          return;
        }

        /*
         * Store actual Student Service
         * record in auth.student
         */

        const nextAuth = {
          ...auth,
          student: foundStudent,
        };

        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(nextAuth)
        );

        setAuth(nextAuth);
      })
      .catch((error) => {
        console.error(
          "Unable to load student record",
          error
        );
      });

    return () => {
      active = false;
    };
  }, [auth]);

  return (
    <AuthContext.Provider
      value={{
        auth,
        login,
        logout,
        isAdmin,
        isStudent,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}