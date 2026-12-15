import { ApiError } from './client';

type Translate = (key: string, options?: Record<string, unknown>) => string;

function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
    || (typeof error === 'object' && error !== null && 'status' in error && typeof (error as { status: unknown }).status === 'number');
}

export function formatApiError(error: unknown, t: Translate): string {
  if (isApiError(error)) {
    const detail = typeof error.detail === 'string' ? error.detail.trim() : '';
    return detail || t('api.requestFailed', { status: error.status });
  }
  return t('api.networkFailed');
}
