import axios from "axios";
import { BACKEND_URL } from "../conts/const";
import type {
  AttendanceSession,
  SessionAttendanceDetails,
  SessionAttendanceRecord,
  StudentAttendanceHistoryItem,
} from "../types/portal";
import { extractArrayPayload, getAuthHeaders } from "./apiClient";

const SESSIONS_ENDPOINT = `${BACKEND_URL}/api/v1/attendance-service/sessions`;

export interface CreateSessionInput {
  moduleId: string;
  teacherId?: string;
  title: string;
}

export interface SessionFilterParams {
  moduleId?: string;
  active?: boolean;
}

function normalizeSession(raw: unknown): AttendanceSession {
  const record = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;

  const rawId = record.id ?? record.sessionId ?? "";
  const rawModuleId = record.moduleId ?? "";
  const rawTeacherId = record.teacherId ?? "";
  const rawCode = record.code ?? "";

  return {
    id: String(rawId),
    moduleId: String(rawModuleId),
    teacherId: String(rawTeacherId),
    title:
      typeof record.title === "string" ? record.title : "Attendance Session",
    code: typeof rawCode === "string" ? rawCode : String(rawCode),
    active: typeof record.active === "boolean" ? record.active : true,
    createdAt:
      typeof record.createdAt === "string"
        ? record.createdAt
        : new Date().toISOString(),
    codeExpiresAt:
      typeof record.codeExpiresAt === "string"
        ? record.codeExpiresAt
        : undefined,
    presentStudentIds: Array.isArray(record.presentStudentIds)
      ? record.presentStudentIds.map(String)
      : [],
  };
}

export async function fetchSessionsApi(
  filters?: SessionFilterParams,
  signal?: AbortSignal
): Promise<AttendanceSession[]> {
  const headers = await getAuthHeaders();
  const params: Record<string, unknown> = {};

  if (filters?.moduleId) {
    const parsedModuleId = Number(filters.moduleId);
    if (Number.isInteger(parsedModuleId) && parsedModuleId > 0) {
      params.moduleId = parsedModuleId;
    }
  }

  if (typeof filters?.active === "boolean") {
    params.active = filters.active;
  }

  const response = await axios.get<unknown>(SESSIONS_ENDPOINT, {
    headers,
    params,
    signal,
  });

  return extractArrayPayload(response.data, [
    "data",
    "content",
    "sessions",
  ]).map(normalizeSession);
}

export async function createSessionApi(
  input: CreateSessionInput
): Promise<AttendanceSession> {
  const headers = await getAuthHeaders();
  const numericModuleId = Number(input.moduleId);
  const body: Record<string, unknown> = {
    moduleId: Number.isFinite(numericModuleId) ? numericModuleId : input.moduleId,
    title: input.title.trim(),
  };

  if (input.teacherId) {
    body.teacherId = input.teacherId;
  }

  const response = await axios.post<unknown>(SESSIONS_ENDPOINT, body, {
    headers,
  });

  const payload = response.data;
  if (payload && typeof payload === "object" && "data" in payload) {
    const wrapped = (payload as { data?: unknown }).data;
    if (wrapped && typeof wrapped === "object") {
      return normalizeSession(wrapped);
    }
  }

  return normalizeSession(payload);
}

export async function updateSessionStatusApi(
  sessionId: string,
  active: boolean
): Promise<AttendanceSession> {
  const headers = await getAuthHeaders();
  const response = await axios.patch<unknown>(
    `${SESSIONS_ENDPOINT}/${encodeURIComponent(sessionId)}/status`,
    { active },
    { headers }
  );

  const payload = response.data;
  if (payload && typeof payload === "object" && "data" in payload) {
    const wrapped = (payload as { data?: unknown }).data;
    if (wrapped && typeof wrapped === "object") {
      return normalizeSession(wrapped);
    }
  }

  return normalizeSession(payload);
}

export async function openSessionApi(
  sessionId: string
): Promise<AttendanceSession> {
  const headers = await getAuthHeaders();
  const response = await axios.post<unknown>(
    `${SESSIONS_ENDPOINT}/${encodeURIComponent(sessionId)}/open`,
    {},
    { headers }
  );
  return normalizeSession(response.data);
}

export async function closeSessionApi(
  sessionId: string
): Promise<AttendanceSession> {
  const headers = await getAuthHeaders();
  const response = await axios.post<unknown>(
    `${SESSIONS_ENDPOINT}/${encodeURIComponent(sessionId)}/close`,
    {},
    { headers }
  );
  return normalizeSession(response.data);
}

export interface MarkAttendanceApiResponse {
  sessionId?: string;
  moduleId?: string;
  title?: string;
  studentId?: string;
  alreadyMarked: boolean;
  markedAt: string;
  message: string;
}

export async function markAttendanceApi(
  code: string
): Promise<MarkAttendanceApiResponse> {
  const headers = await getAuthHeaders();
  const response = await axios.post<unknown>(
    `${SESSIONS_ENDPOINT}/mark`,
    { code: code.trim() },
    { headers }
  );

  const payload = response.data;
  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;
    const wrapped =
      "data" in record && record.data && typeof record.data === "object"
        ? (record.data as Record<string, unknown>)
        : record;

    const message =
      typeof wrapped.message === "string" && wrapped.message.trim()
        ? wrapped.message
        : `Attendance marked successfully for code ${code.trim()}.`;

    return {
      sessionId:
        wrapped.sessionId !== undefined && wrapped.sessionId !== null
          ? String(wrapped.sessionId)
          : undefined,
      moduleId:
        wrapped.moduleId !== undefined && wrapped.moduleId !== null
          ? String(wrapped.moduleId)
          : undefined,
      title: typeof wrapped.title === "string" ? wrapped.title : undefined,
      studentId:
        typeof wrapped.studentId === "string" ? wrapped.studentId : undefined,
      alreadyMarked: Boolean(wrapped.alreadyMarked),
      markedAt:
        typeof wrapped.markedAt === "string"
          ? wrapped.markedAt
          : new Date().toISOString(),
      message,
    };
  }

  return {
    alreadyMarked: false,
    markedAt: new Date().toISOString(),
    message:
      typeof payload === "string" && payload.trim()
        ? payload
        : `Attendance marked successfully for code ${code.trim()}.`,
  };
}

function normalizeSessionAttendance(raw: unknown): SessionAttendanceRecord {
  if (typeof raw === "string") {
    return {
      studentId: raw,
      name: raw,
      present: true,
    };
  }

  const record = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;

  const rawId =
    record.studentId ??
    record.userId ??
    record.id ??
    record.sub ??
    record.username ??
    "";
  const username =
    typeof record.username === "string"
      ? record.username
      : typeof record.preferred_username === "string"
        ? record.preferred_username
        : undefined;
  const firstName =
    typeof record.firstName === "string" ? record.firstName : undefined;
  const lastName =
    typeof record.lastName === "string" ? record.lastName : undefined;
  const fullNameFromParts = [firstName, lastName].filter(Boolean).join(" ");
  const name =
    typeof record.studentName === "string" && record.studentName.trim()
      ? record.studentName
      : typeof record.name === "string" && record.name.trim()
        ? record.name
        : fullNameFromParts || username || String(rawId) || "Student";

  let present = true;
  if (typeof record.present === "boolean") {
    present = record.present;
  } else if (typeof record.marked === "boolean") {
    present = record.marked;
  } else if (typeof record.status === "string") {
    present = record.status.toUpperCase() === "PRESENT";
  }

  const markedAt =
    typeof record.markedAt === "string"
      ? record.markedAt
      : typeof record.timestamp === "string"
        ? record.timestamp
        : typeof record.createdAt === "string"
          ? record.createdAt
          : undefined;

  return {
    studentId: String(rawId),
    username,
    name,
    email: typeof record.email === "string" ? record.email : undefined,
    present,
    markedAt,
  };
}

export async function fetchSessionAttendanceDetailsApi(
  sessionId: string,
  signal?: AbortSignal
): Promise<SessionAttendanceDetails> {
  const headers = await getAuthHeaders();
  const response = await axios.get<unknown>(
    `${SESSIONS_ENDPOINT}/${encodeURIComponent(sessionId)}/attendance`,
    { headers, signal }
  );

  const payload = response.data;
  const record = (payload && typeof payload === "object" && !Array.isArray(payload)
    ? payload
    : {}) as Record<string, unknown>;

  const students = extractArrayPayload(payload, [
    "students",
    "data",
    "attendance",
    "users",
    "presentStudents",
    "content",
  ]).map(normalizeSessionAttendance);

  const presentStudentIds = Array.isArray(record.presentStudentIds)
    ? record.presentStudentIds.map(String)
    : students.filter((s) => s.present).map((s) => s.studentId);

  return {
    sessionId:
      record.sessionId !== undefined && record.sessionId !== null
        ? String(record.sessionId)
        : sessionId,
    moduleId:
      record.moduleId !== undefined && record.moduleId !== null
        ? String(record.moduleId)
        : "",
    teacherId:
      typeof record.teacherId === "string" ? record.teacherId : "",
    title:
      typeof record.title === "string" ? record.title : `Session #${sessionId}`,
    active: typeof record.active === "boolean" ? record.active : true,
    createdAt:
      typeof record.createdAt === "string" ? record.createdAt : undefined,
    codeExpiresAt:
      typeof record.codeExpiresAt === "string"
        ? record.codeExpiresAt
        : undefined,
    presentCount:
      typeof record.presentCount === "number"
        ? record.presentCount
        : presentStudentIds.length,
    presentStudentIds,
    students,
  };
}

export async function fetchSessionAttendanceApi(
  sessionId: string,
  signal?: AbortSignal
): Promise<SessionAttendanceRecord[]> {
  const details = await fetchSessionAttendanceDetailsApi(sessionId, signal);
  return details.students;
}

export interface StudentAttendanceFilterParams {
  moduleId?: string;
  present?: boolean;
}

function normalizeStudentAttendanceItem(
  raw: unknown
): StudentAttendanceHistoryItem {
  const record = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;

  return {
    sessionId: String(record.sessionId ?? record.id ?? ""),
    moduleId: String(record.moduleId ?? ""),
    moduleCode:
      typeof record.moduleCode === "string" ? record.moduleCode : undefined,
    moduleName:
      typeof record.moduleName === "string" ? record.moduleName : undefined,
    title:
      typeof record.title === "string" ? record.title : "Attendance Session",
    active: typeof record.active === "boolean" ? record.active : false,
    present: Boolean(record.present),
    createdAt:
      typeof record.createdAt === "string"
        ? record.createdAt
        : new Date().toISOString(),
  };
}

export async function fetchStudentAttendanceApi(
  filters?: StudentAttendanceFilterParams,
  signal?: AbortSignal
): Promise<StudentAttendanceHistoryItem[]> {
  const headers = await getAuthHeaders();
  const params: Record<string, unknown> = {};

  if (filters?.moduleId) {
    const parsedModuleId = Number(filters.moduleId);
    if (Number.isInteger(parsedModuleId) && parsedModuleId > 0) {
      params.moduleId = parsedModuleId;
    }
  }

  if (typeof filters?.present === "boolean") {
    params.present = filters.present;
  }

  const response = await axios.get<unknown>(
    `${SESSIONS_ENDPOINT}/my-attendance`,
    {
      headers,
      params,
      signal,
    }
  );

  return extractArrayPayload(response.data, [
    "data",
    "content",
    "attendance",
    "sessions",
  ]).map(normalizeStudentAttendanceItem);
}
