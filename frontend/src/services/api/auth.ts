import { authHeaders, safeFetch, setAuthToken } from "./client";

export async function loginUser(
  email: string,
  password: string
): Promise<{ token: string; student: any }> {
  const data = await safeFetch<{ access_token: string; student: any }>(
    "/api/auth/login",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
    },
    "Invalid email or password"
  );
  setAuthToken(data.access_token);
  return { token: data.access_token, student: data.student };
}

export async function loginAdmin(
  email: string,
  password: string
): Promise<{ token: string; student: any }> {
  const data = await safeFetch<{ access_token: string; student: any }>(
    "/api/auth/admin/login",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
    },
    "Invalid administrator credentials"
  );
  setAuthToken(data.access_token);
  return { token: data.access_token, student: data.student };
}

export async function loginStudent(
  email: string,
  password: string
): Promise<{ token: string; student: any }> {
  const data = await safeFetch<{ access_token: string; student: any }>(
    "/api/auth/student/login",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
    },
    "Invalid student credentials"
  );
  setAuthToken(data.access_token);
  return { token: data.access_token, student: data.student };
}

export async function registerUser(payload: {
  name: string;
  email: string;
  password?: string;
  topic?: string;
  goal?: string;
  dailyMinutes?: number;
  level?: string;
  role?: string;
}): Promise<{ token: string; student: any }> {
  const data = await safeFetch<{ access_token: string; student: any }>(
    "/api/auth/register",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: payload.name.trim(),
        email: payload.email.trim().toLowerCase(),
        password: payload.password || "password123",
        topic: payload.topic || "Computer Science",
        goal: payload.goal || "Practical application and technical confidence",
        dailyMinutes: payload.dailyMinutes || 30,
        level: payload.level || "Beginner",
        role: payload.role || "student",
      }),
    },
    "Registration failed"
  );
  setAuthToken(data.access_token);
  return { token: data.access_token, student: data.student };
}

export async function fetchCurrentProfile(): Promise<any> {
  return safeFetch("/api/students/me", { headers: authHeaders() }, "Failed to fetch student profile");
}

export async function updateCurrentProfile(updates: any): Promise<any> {
  return safeFetch(
    "/api/students/me",
    {
      method: "PUT",
      headers: authHeaders(),
      body: JSON.stringify(updates),
    },
    "Failed to update profile"
  );
}
