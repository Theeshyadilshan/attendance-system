export type PortalRole = "admin" | "teacher" | "student";

export interface PortalUser {
  id: string;
  username: string;
  firstName?: string;
  lastName?: string;
  name: string;
  email: string;
  enabled?: boolean;
  emailVerified?: boolean;
  createdTimestamp?: number;
  roles: string[];
  department?: string;
  studentNumber?: string;
}

export interface Student {
  id: string;
  username: string;
  name: string;
  email: string;
  studentNumber: string;
  enabled?: boolean;
  emailVerified?: boolean;
}

export interface Teacher {
  id: string;
  username: string;
  name: string;
  email: string;
  department: string;
  enabled?: boolean;
  emailVerified?: boolean;
}

export interface ModuleItem {
  id: string;
  code: string;
  name: string;
  description?: string;
  teacherIds: string[];
  studentIds: string[];
}

export interface AttendanceSession {
  id: string;
  moduleId: string;
  teacherId: string;
  title: string;
  code: string;
  active: boolean;
  createdAt: string;
  codeExpiresAt?: string;
  presentStudentIds: string[];
}

export interface SessionAttendanceRecord {
  studentId: string;
  username?: string;
  name: string;
  email?: string;
  present: boolean;
  markedAt?: string;
}

export interface SessionAttendanceDetails {
  sessionId: string;
  moduleId: string;
  teacherId: string;
  title: string;
  active: boolean;
  createdAt?: string;
  codeExpiresAt?: string;
  presentCount: number;
  presentStudentIds: string[];
  students: SessionAttendanceRecord[];
}

export interface StudentCheckInRecord {
  id: string;
  sessionId?: string;
  moduleId?: string;
  title: string;
  code: string;
  alreadyMarked: boolean;
  markedAt: string;
  message: string;
}

export interface StudentAttendanceHistoryItem {
  sessionId: string;
  moduleId: string;
  moduleCode?: string;
  moduleName?: string;
  title: string;
  active: boolean;
  present: boolean;
  createdAt: string;
}
