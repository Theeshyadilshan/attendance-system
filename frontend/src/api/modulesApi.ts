import axios from "axios";
import { BACKEND_URL } from "../conts/const";
import type { ModuleItem, PortalUser } from "../types/portal";
import {
  extractArrayPayload,
  formatApiError,
  getAuthHeaders,
} from "./apiClient";
import { normalizeUser } from "./usersApi";

const MODULES_ENDPOINT = `${BACKEND_URL}/api/v1/user-service/modules`;

export interface CreateModuleInput {
  code: string;
  name: string;
}

export interface ModuleAssignmentInput {
  teacherIds?: string[];
  studentIds?: string[];
}

export { formatApiError };

function normalizeModule(
  raw: unknown,
  fallback?: CreateModuleInput
): ModuleItem {
  const record = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;

  const rawId = record.id ?? record.moduleId ?? record._id;
  const rawCode = record.code ?? record.moduleCode ?? fallback?.code ?? "";
  const rawName =
    record.name ?? record.moduleName ?? record.title ?? fallback?.name ?? "";

  const teacherIds = Array.isArray(record.teacherIds)
    ? record.teacherIds.map(String)
    : [];
  const studentIds = Array.isArray(record.studentIds)
    ? record.studentIds.map(String)
    : [];

  return {
    id: rawId !== undefined && rawId !== null ? String(rawId) : String(rawCode),
    code: typeof rawCode === "string" ? rawCode : String(rawCode),
    name: typeof rawName === "string" ? rawName : String(rawName),
    description:
      typeof record.description === "string" ? record.description : undefined,
    teacherIds,
    studentIds,
  };
}

export async function fetchModulesApi(
  signal?: AbortSignal
): Promise<ModuleItem[]> {
  const headers = await getAuthHeaders();
  const response = await axios.get<unknown>(MODULES_ENDPOINT, {
    headers,
    signal,
  });

  return extractArrayPayload(response.data, ["data", "content", "modules"]).map(
    (item) => normalizeModule(item)
  );
}

export async function fetchAssignedModulesApi(
  signal?: AbortSignal
): Promise<ModuleItem[]> {
  const headers = await getAuthHeaders();
  const response = await axios.get<unknown>(`${MODULES_ENDPOINT}/assigned`, {
    headers,
    signal,
  });

  return extractArrayPayload(response.data, ["data", "content", "modules"]).map(
    (item) => normalizeModule(item)
  );
}

export async function fetchEnrolledModulesApi(
  signal?: AbortSignal
): Promise<ModuleItem[]> {
  const headers = await getAuthHeaders();
  const response = await axios.get<unknown>(`${MODULES_ENDPOINT}/enrolled`, {
    headers,
    signal,
  });

  return extractArrayPayload(response.data, ["data", "content", "modules"]).map(
    (item) => normalizeModule(item)
  );
}

export async function fetchModuleStudentsApi(
  moduleId: string,
  signal?: AbortSignal
): Promise<PortalUser[]> {
  const headers = await getAuthHeaders();
  const response = await axios.get<unknown>(
    `${MODULES_ENDPOINT}/${encodeURIComponent(moduleId)}/students`,
    {
      headers,
      signal,
    }
  );

  return extractArrayPayload(response.data, [
    "data",
    "content",
    "students",
    "users",
  ]).map(normalizeUser);
}

export async function createModuleApi(
  input: CreateModuleInput
): Promise<ModuleItem> {
  const headers = await getAuthHeaders();
  const response = await axios.post<unknown>(
    MODULES_ENDPOINT,
    {
      moduleCode: input.code,
      moduleName: input.name,
    },
    { headers }
  );

  const payload = response.data;
  if (payload && typeof payload === "object" && "data" in payload) {
    const wrapped = (payload as { data?: unknown }).data;
    if (wrapped && typeof wrapped === "object") {
      return normalizeModule(wrapped, input);
    }
  }

  return normalizeModule(payload, input);
}

export async function updateModuleApi(
  moduleId: string,
  input: CreateModuleInput
): Promise<ModuleItem> {
  const headers = await getAuthHeaders();
  const response = await axios.put<unknown>(
    `${MODULES_ENDPOINT}/${encodeURIComponent(moduleId)}`,
    {
      moduleCode: input.code,
      moduleName: input.name,
    },
    { headers }
  );

  const payload = response.data;
  if (payload && typeof payload === "object" && "data" in payload) {
    const wrapped = (payload as { data?: unknown }).data;
    if (wrapped && typeof wrapped === "object") {
      return normalizeModule(wrapped, input);
    }
  }

  return normalizeModule(payload, input);
}

export async function deleteModuleApi(moduleId: string): Promise<void> {
  const headers = await getAuthHeaders();
  await axios.delete(`${MODULES_ENDPOINT}/${encodeURIComponent(moduleId)}`, {
    headers,
  });
}

export async function assignModuleUsersApi(
  moduleId: string,
  assignment: ModuleAssignmentInput
): Promise<ModuleItem> {
  const body: ModuleAssignmentInput = {};
  if (assignment.teacherIds !== undefined) {
    body.teacherIds = assignment.teacherIds
      .map((id) => id.trim())
      .filter(Boolean);
  }
  if (assignment.studentIds !== undefined) {
    body.studentIds = assignment.studentIds
      .map((id) => id.trim())
      .filter(Boolean);
  }

  if (body.teacherIds === undefined && body.studentIds === undefined) {
    throw new Error("At least one of teacherIds or studentIds is required.");
  }

  const headers = await getAuthHeaders();
  const response = await axios.put<unknown>(
    `${MODULES_ENDPOINT}/${encodeURIComponent(moduleId)}/assignments`,
    body,
    { headers }
  );

  const payload = response.data;
  if (payload && typeof payload === "object" && "data" in payload) {
    const wrapped = (payload as { data?: unknown }).data;
    if (wrapped && typeof wrapped === "object") {
      return normalizeModule(wrapped);
    }
  }

  return normalizeModule(payload);
}
