/** An error that maps directly onto an HTTP response. */
export class HttpError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (message: string, details?: unknown) =>
  new HttpError(400, 'VALIDATION_ERROR', message, details);

export const notFound = (message: string) => new HttpError(404, 'NOT_FOUND', message);

/** The weather service behind us failed or is not set up. */
export const upstream = (message: string, status = 502) =>
  new HttpError(status, 'UPSTREAM_ERROR', message);
