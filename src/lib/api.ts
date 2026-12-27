export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

export type Params = Record<string, string | number | boolean | string[] | null | undefined>;

export function toQuery(params?: Params): string {
  const q = new URLSearchParams();
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value === undefined || value === null || value === "" || value === false) continue;
    for (const v of Array.isArray(value) ? value : [value]) q.append(key, String(v));
  }
  const s = q.toString();
  return s ? `?${s}` : "";
}

// One refresh at a time: every request that finds an expired session waits for the same one.
let refreshing: Promise<boolean> | null = null;

function refreshSession(): Promise<boolean> {
  refreshing ??= fetch("/api/auth/refresh", { method: "POST" })
    .then((r) => r.ok)
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

let onSignedOut: () => void = () => {};
export function setSignedOutHandler(handler: () => void) {
  onSignedOut = handler;
}

async function toError(res: Response): Promise<ApiError> {
  try {
    const { error } = await res.json();
    return new ApiError(error.message, res.status, error.code, error.fields);
  } catch {
    return new ApiError("The server is not responding. Please try again shortly.", res.status, "unavailable");
  }
}

interface Options {
  params?: Params;
  idempotencyKey?: string;
  signal?: AbortSignal;
}

async function send(method: string, path: string, body?: unknown, options: Options = {}): Promise<Response> {
  const isForm = body instanceof FormData;
  const headers: Record<string, string> = {};
  if (body !== undefined && !isForm) headers["Content-Type"] = "application/json";
  if (options.idempotencyKey) headers["Idempotency-Key"] = options.idempotencyKey;
  const run = () =>
    fetch(`/api${path}${toQuery(options.params)}`, {
      method,
      headers,
      signal: options.signal,
      body: isForm ? body : body === undefined ? undefined : JSON.stringify(body),
    });

  let res: Response;
  try {
    res = await run();
    const canRefresh = !path.startsWith("/auth/") || path === "/auth/me" || path.startsWith("/auth/sessions");
    if (res.status === 401 && canRefresh) {
      if (await refreshSession()) res = await run();
      if (res.status === 401) onSignedOut();
    }
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiError("Cannot reach the server. Check your connection.", 0, "network");
  }
  if (!res.ok) throw await toError(res);
  return res;
}

const json = async <T>(res: Promise<Response>): Promise<T> => (await res).json();

export const api = {
  get: <T>(path: string, params?: Params, signal?: AbortSignal) => json<T>(send("GET", path, undefined, { params, signal })),
  post: <T>(path: string, body?: unknown, idempotencyKey?: string) => json<T>(send("POST", path, body, { idempotencyKey })),
  put: <T>(path: string, body: unknown) => json<T>(send("PUT", path, body)),
  patch: <T>(path: string, body: unknown) => json<T>(send("PATCH", path, body)),
  delete: <T>(path: string) => json<T>(send("DELETE", path)),
  async download(path: string, params?: Params) {
    const res = await send("GET", path, undefined, { params });
    const name = /filename="?([^";]+)"?/.exec(res.headers.get("content-disposition") ?? "")?.[1] ?? "download";
    const url = URL.createObjectURL(await res.blob());
    const a = Object.assign(document.createElement("a"), { href: url, download: name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  },
};
