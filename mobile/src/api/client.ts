import type { ZodType } from 'zod';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function createApi(
  baseUrl: string | undefined,
  getToken: () => Promise<string | undefined>,
  transport = fetch,
) {
  return async function request<T>(
    path: `/api/${string}`,
    schema: ZodType<T>,
    options: {
      body?: unknown;
      signal?: AbortSignal;
    } = {},
  ): Promise<T> {
    if (!baseUrl) throw new ApiError('The CivicTrace API is not configured.');
    const token = await getToken();
    if (!token) throw new ApiError('Sign in to continue.', 401);
    const response = await transport(`${baseUrl.replace(/\/$/, '')}${path}`, {
      method: options.body === undefined ? 'GET' : 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options.body !== undefined && {
          'Content-Type': 'application/json',
        }),
      },
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    });
    if (!response.ok) {
      const message =
        response.status === 401
          ? 'Your session has expired. Sign in again.'
          : response.status === 429
            ? 'Too many requests. Try again shortly.'
            : 'CivicTrace could not complete this request. Try again.';
      const error = await response.json().catch(() => null);
      throw new ApiError(
        typeof error?.message === 'string' ? error.message : message,
        response.status,
      );
    }
    const result = schema.safeParse(await response.json().catch(() => null));
    if (!result.success)
      throw new ApiError('The server returned an unexpected response.');
    return result.data;
  };
}
