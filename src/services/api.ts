import type { AuthUser, Player, PlayerInput, UserAccount } from "@/types/types";

interface ApiResult<T> {
  code: number;
  msg: string;
  data?: T;
}

const TOKEN_KEY = "scout_token";

function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

function getFunctionsUrl(): string {
  const url = import.meta.env.VITE_SUPABASE_URL as string;
  return `${url}/functions/v1`;
}

async function invoke<T>(fn: string, options?: {
  body?: Record<string, unknown> | unknown[];
  method?: "GET" | "POST" | "PUT" | "DELETE";
}): Promise<T> {
  const token = getToken();
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: anonKey,
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  } else {
    headers["Authorization"] = `Bearer ${anonKey}`;
  }

  const resp = await fetch(`${getFunctionsUrl()}/${fn}`, {
    method: options?.method ?? "GET",
    headers,
    body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  let parsed: ApiResult<T> | null = null;
  const text = await resp.text();
  try {
    parsed = JSON.parse(text) as ApiResult<T>;
  } catch {
    throw new Error(text || `请求失败 (${resp.status})`);
  }

  if (!resp.ok || !parsed || parsed.code !== 0) {
    throw new Error(parsed?.msg || `请求失败 (${resp.status})`);
  }
  return parsed.data as T;
}

// ===== 鉴权 =====
export async function login(username: string, password: string): Promise<{
  token: string;
  username: string;
  role: string;
}> {
  return invoke("auth/login", {
    body: { username, password },
    method: "POST",
  });
}

export async function getCurrentUser(): Promise<AuthUser> {
  return invoke("auth/current", { method: "GET" });
}

export async function register(username: string, password: string): Promise<{
  token: string;
  username: string;
  role: string;
}> {
  return invoke("auth/register", {
    body: { username, password },
    method: "POST",
  });
}

export async function logout(): Promise<void> {
  await invoke("auth/logout", { method: "POST" });
}

// ===== 球员报告 =====
export async function fetchPlayers(params?: {
  name?: string;
  position?: string;
}): Promise<Player[]> {
  const query = new URLSearchParams();
  if (params?.name) query.set("name", params.name);
  if (params?.position) query.set("position", params.position);
  const qs = query.toString();
  const fn = qs ? `players?${qs}` : "players";
  return invoke<Player[]>(fn, { method: "GET" });
}

export async function fetchPlayer(id: number): Promise<Player> {
  return invoke<Player>(`players/${id}`, { method: "GET" });
}

export async function createPlayer(input: PlayerInput): Promise<Player> {
  return invoke<Player>("players", { body: input, method: "POST" });
}

export async function updatePlayer(id: number, input: PlayerInput): Promise<Player> {
  return invoke<Player>(`players/${id}`, { body: input, method: "PUT" });
}

export async function deletePlayer(id: number): Promise<void> {
  await invoke(`players/${id}`, { method: "DELETE" });
}

/** 操作日志（仅服主可查阅） */
export interface OperationLog {
  id: number;
  operator_id: number;
  operator_name: string;
  operator_role: string;
  action: string;
  player_id: number | null;
  player_name: string | null;
  detail: string;
  created_at: string;
}

export async function fetchLogs(): Promise<OperationLog[]> {
  return invoke<OperationLog[]>("logs", { method: "GET" });
}

// ===== 用户管理（仅服主） =====
export async function listUsers(): Promise<UserAccount[]> {
  return invoke<UserAccount[]>("users", { method: "GET" });
}

export async function setUserRole(
  id: number,
  role: "admin" | "guest",
): Promise<UserAccount> {
  return invoke<UserAccount>(`users/${id}/role`, {
    body: { role },
    method: "PUT",
  });
}

export async function deleteUser(id: number): Promise<void> {
  await invoke(`users/${id}`, { method: "DELETE" });
}