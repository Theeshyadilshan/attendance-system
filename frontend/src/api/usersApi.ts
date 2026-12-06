import axios from "axios";
import { BACKEND_URL } from "../conts/const";
import type { PortalRole, PortalUser } from "../types/portal";
import { extractArrayPayload, getAuthHeaders } from "./apiClient";

const USERS_ENDPOINT = `${BACKEND_URL}/api/v1/user-service/users`;

export interface FetchUsersParams {
  first?: number;
  max?: number;
}

function extractRoles(record: Record<string, unknown>): string[] {
  if (Array.isArray(record.roles)) {
    return record.roles.filter((r): r is string => typeof r === "string");
  }
  if (typeof record.role === "string" && record.role.trim()) {
    return [record.role.trim()];
  }
  return [];
}

export function normalizeUser(raw: unknown): PortalUser {
  const record = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;

  const firstName =
    typeof record.firstName === "string" ? record.firstName : undefined;
  const lastName =
    typeof record.lastName === "string" ? record.lastName : undefined;
  const fullNameFromParts = [firstName, lastName].filter(Boolean).join(" ");
  const username =
    typeof record.username === "string"
      ? record.username
      : typeof record.preferred_username === "string"
        ? record.preferred_username
        : "";
  const name =
    typeof record.name === "string" && record.name.trim()
      ? record.name
      : fullNameFromParts || username || "Unnamed User";

  const rawId = record.id ?? record.userId ?? record.sub ?? username;

  return {
    id: rawId !== undefined && rawId !== null ? String(rawId) : username,
    username,
    firstName,
    lastName,
    name,
    email: typeof record.email === "string" ? record.email : "",
    enabled: typeof record.enabled === "boolean" ? record.enabled : undefined,
    emailVerified:
      typeof record.emailVerified === "boolean"
        ? record.emailVerified
        : undefined,
    createdTimestamp:
      typeof record.createdTimestamp === "number"
        ? record.createdTimestamp
        : undefined,
    roles: extractRoles(record),
    department:
      typeof record.department === "string" ? record.department : undefined,
    studentNumber:
      typeof record.studentNumber === "string" ? record.studentNumber : undefined,
  };
}

export async function fetchUsersApi(
  signal?: AbortSignal,
  params?: FetchUsersParams
): Promise<PortalUser[]> {
  const headers = await getAuthHeaders();
  const query: Record<string, number> = {};
  if (typeof params?.first === "number" && params.first >= 0) {
    query.first = params.first;
  }
  if (typeof params?.max === "number" && params.max >= 1) {
    query.max = params.max;
  }

  const response = await axios.get<unknown>(USERS_ENDPOINT, {
    headers,
    params: query,
    signal,
  });

  return extractArrayPayload(response.data, ["data", "content", "users"]).map(
    normalizeUser
  );
}

export async function fetchStudentsBatchApi(
  studentIds: string[],
  signal?: AbortSignal
): Promise<PortalUser[]> {
  if (studentIds.length === 0) {
    return [];
  }
  const headers = await getAuthHeaders();
  const response = await axios.post<unknown>(
    `${USERS_ENDPOINT}/students/batch`,
    { studentIds },
    { headers, signal }
  );

  return extractArrayPayload(response.data, [
    "data",
    "content",
    "students",
    "users",
  ]).map(normalizeUser);
}

export async function updateUserRoleApi(
  userId: string,
  role: PortalRole
): Promise<PortalUser | null> {
  const headers = await getAuthHeaders();
  const response = await axios.put<unknown>(
    `${USERS_ENDPOINT}/${encodeURIComponent(userId)}/role`,
    { role },
    { headers }
  );

  const payload = response.data;
  if (payload && typeof payload === "object") {
    const wrapped =
      "data" in payload &&
      (payload as { data?: unknown }).data &&
      typeof (payload as { data?: unknown }).data === "object"
        ? (payload as { data: unknown }).data
        : payload;

    const record = wrapped as Record<string, unknown>;
    if (
      "id" in record ||
      "username" in record ||
      "roles" in record ||
      "role" in record
    ) {
      return normalizeUser(wrapped);
    }
  }

  return null;
}

export async function pingPublicServiceApi(
  signal?: AbortSignal
): Promise<Record<string, string>> {
  const response = await axios.get<Record<string, string>>(
    `${USERS_ENDPOINT}/public/hello`,
    { signal }
  );
  return response.data;
}

export async function pingSecuredServiceApi(
  signal?: AbortSignal
): Promise<Record<string, string>> {
  const headers = await getAuthHeaders();
  const response = await axios.get<Record<string, string>>(
    `${USERS_ENDPOINT}/hello`,
    { headers, signal }
  );
  return response.data;
}

export async function pingAdminServiceApi(
  signal?: AbortSignal
): Promise<Record<string, string>> {
  const headers = await getAuthHeaders();
  const response = await axios.get<Record<string, string>>(
    `${USERS_ENDPOINT}/admin/hello`,
    { headers, signal }
  );
  return response.data;
}
