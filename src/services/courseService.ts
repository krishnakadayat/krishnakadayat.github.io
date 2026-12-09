import { Course } from "../types";

async function apiRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status})`);
  }
  return data as T;
}

export async function getCourses(): Promise<Course[]> {
  return apiRequest<Course[]>("/api/courses");
}

export async function addCourse(course: Omit<Course, "id" | "createdAt" | "updatedAt">): Promise<Course> {
  return apiRequest<Course>("/api/courses", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(course),
  });
}

export async function updateCourse(id: string, course: Partial<Course>): Promise<Course> {
  return apiRequest<Course>(`/api/courses/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(course),
  });
}

export async function deleteCourse(id: string): Promise<void> {
  await apiRequest<void>(`/api/courses/${encodeURIComponent(id)}`, { method: "DELETE" });
}
