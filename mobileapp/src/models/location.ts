export type Coordinates = {
  latitude: number;
  longitude: number;
};

export type LocationReading = Coordinates & {
  accuracy: number | null;
  timestamp: number;
};

export type LocationPermissionState = 'undetermined' | 'granted' | 'denied' | 'blocked';

export type LocationStatus =
  | 'idle'
  | 'requesting'
  | 'watching'
  | 'ready'
  | 'services_disabled'
  | 'permission_denied'
  | 'permission_blocked'
  | 'error';

export type LocationErrorCode =
  | 'services_disabled'
  | 'permission_denied'
  | 'permission_blocked'
  | 'unavailable';

export const MAX_LOCATION_AGE_MS = 15_000;
export const MAX_LOCATION_ACCURACY_METERS = 50;

export type LocationValidationFailureReason =
  | 'missing'
  | 'stale'
  | 'missing_accuracy'
  | 'low_accuracy';

export type LocationValidationResult =
  | { valid: true }
  | { valid: false; reason: LocationValidationFailureReason };

/** Validates that a foreground reading is present, fresh, and within accuracy limits. */
export function validateLocationReading(
  reading: LocationReading | null,
  now = Date.now(),
  options?: { maxAgeMs?: number; maxAccuracyMeters?: number },
): LocationValidationResult {
  if (!reading) return { valid: false, reason: 'missing' };

  const maxAgeMs = options?.maxAgeMs ?? MAX_LOCATION_AGE_MS;
  const maxAccuracyMeters = options?.maxAccuracyMeters ?? MAX_LOCATION_ACCURACY_METERS;

  if (!Number.isFinite(reading.timestamp) || now - reading.timestamp > maxAgeMs) {
    return { valid: false, reason: 'stale' };
  }

  if (reading.accuracy === null || !Number.isFinite(reading.accuracy) || reading.accuracy < 0) {
    return { valid: false, reason: 'missing_accuracy' };
  }

  if (reading.accuracy > maxAccuracyMeters) {
    return { valid: false, reason: 'low_accuracy' };
  }

  return { valid: true };
}

export class LocationServiceError extends Error {
  constructor(
    public readonly code: LocationErrorCode,
    message?: string,
  ) {
    super(message ?? code);
    this.name = 'LocationServiceError';
  }
}
