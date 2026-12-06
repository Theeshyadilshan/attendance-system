import axios from "axios";
import keycloak from "../auth/keycloak";

export async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};
  if (keycloak.authenticated) {
    await keycloak.updateToken(30);
    if (keycloak.token) {
      headers.Authorization = `Bearer ${keycloak.token}`;
    }
  }
  return headers;
}

export function extractArrayPayload(
  payload: unknown,
  wrapperKeys: string[]
): unknown[] {
  if (Array.isArray(payload)) {
    return payload;
  }
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const key of wrapperKeys) {
      if (Array.isArray(obj[key])) {
        return obj[key] as unknown[];
      }
    }
  }
  return [];
}

export function formatApiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const data = error.response?.data as
      | {
          message?: unknown;
          error?: unknown;
          errors?: Array<{ defaultMessage?: unknown }>;
        }
      | string
      | undefined;

    const fieldErrors =
      data && typeof data === "object" && Array.isArray(data.errors)
        ? data.errors
            .map((e) =>
              typeof e?.defaultMessage === "string" ? e.defaultMessage : null
            )
            .filter(Boolean)
            .join(", ")
        : "";

    const serverMessage =
      typeof data === "string"
        ? data
        : fieldErrors ||
          (typeof data?.message === "string"
            ? data.message
            : typeof data?.error === "string"
              ? data.error
              : undefined);

    if (status === 401) {
      return serverMessage || "401 Unauthorized — please sign in again.";
    }
    if (status === 403) {
      return serverMessage || "403 Forbidden — insufficient permissions.";
    }
    if (status) {
      return serverMessage
        ? `HTTP ${status}: ${serverMessage}`
        : `HTTP ${status}`;
    }
    return error.message;
  }

  return error instanceof Error ? error.message : "Request failed.";
}
