/** Where a key that somebody typed, or that came with the address, stays until the tab closes. */
const KEY = "limentin-key";

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** `limentin console` puts the key behind the `#`, where no server and no log sees it. */
export function takeKeyFromAddress(): void {
  const key = /^#key=([\w.-]+)$/.exec(window.location.hash)?.[1];
  if (key) {
    saveKey(key);
    window.history.replaceState(null, "", "#/");
  }
}

export function saveKey(key: string): void {
  sessionStorage.setItem(KEY, key);
}

export function forgetKey(): void {
  sessionStorage.removeItem(KEY);
}

export interface Options {
  method?: "GET" | "PUT" | "POST" | "PATCH" | "DELETE";
  body?: string;
  /** Only if this is still the config in use. */
  version?: number;
  /** Only if there is nothing yet. */
  isNew?: boolean;
  signal?: AbortSignal;
}

export async function ask(path: string, options: Options = {}): Promise<Response> {
  const headers = new Headers();
  const key = sessionStorage.getItem(KEY);
  if (key) headers.set("X-API-Key", key);
  if (options.version !== undefined) headers.set("If-Match", `"${options.version}"`);
  if (options.isNew) headers.set("If-None-Match", "*");
  const response = await fetch(`./api/${path}`, {
    method: options.method ?? "GET",
    body: options.body,
    headers,
    signal: options.signal,
    // A page of the identity provider is no answer.
    redirect: "error",
  });
  if (!response.ok) throw new ApiError(response.status, await reason(response));
  return response;
}

export async function askJson<T>(path: string, options?: Options): Promise<T> {
  const response = await ask(path, options);
  return (await response.json()) as T;
}

export async function askText(path: string, options?: Options): Promise<string> {
  const response = await ask(path, options);
  return response.text();
}

async function reason(response: Response): Promise<string> {
  const text = await response.text();
  try {
    const { error } = JSON.parse(text) as { error?: string };
    return error ?? text;
  } catch {
    return text || response.statusText;
  }
}
