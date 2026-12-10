import { User } from "firebase/auth";
import { Course, StudentEnrollment } from "../types";

async function authenticatedRequest<T>(user: User, url: string, options?: RequestInit): Promise<T> {
  const token = await user.getIdToken();
  const response = await fetch(url, {
    ...options,
    headers: {
      ...options?.headers,
      Authorization: `Bearer ${token}`,
      ...(options?.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status})`);
  }
  return data as T;
}

export function getStudentEnrollments(user: User): Promise<StudentEnrollment[]> {
  return authenticatedRequest<StudentEnrollment[]>(user, "/api/student/enrollments");
}

export function enrollInFreeCourse(user: User, courseId: string): Promise<{ enrolled: boolean }> {
  return authenticatedRequest(user, "/api/student/enrollments", {
    method: "POST",
    body: JSON.stringify({ courseId }),
  });
}

export function createCourseCheckout(user: User, courseId: string): Promise<{ url: string }> {
  return authenticatedRequest(user, "/api/checkout/session", {
    method: "POST",
    body: JSON.stringify({ courseId }),
  });
}
