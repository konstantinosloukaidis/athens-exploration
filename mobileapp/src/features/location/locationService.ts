import * as Location from 'expo-location';
import { Linking, Platform } from 'react-native';
import {
  LocationServiceError,
  type LocationPermissionState,
  type LocationReading,
} from '../../models/location';

export type LocationSubscriptionHandle = {
  remove(): void;
};

export type LocationAdapter = {
  hasServicesEnabledAsync(): Promise<boolean>;
  getForegroundPermissionsAsync(): Promise<{ granted: boolean; status: string; canAskAgain: boolean }>;
  requestForegroundPermissionsAsync(): Promise<{ granted: boolean; status: string; canAskAgain: boolean }>;
  getCurrentPositionAsync(options?: Location.LocationOptions): Promise<Location.LocationObject>;
  watchPositionAsync(
    options: Location.LocationOptions,
    callback: (location: Location.LocationObject) => void,
    errorHandler?: (reason: string) => void,
  ): Promise<LocationSubscriptionHandle>;
  openSettings(): Promise<void>;
};

const defaultAdapter: LocationAdapter = {
  hasServicesEnabledAsync: () => Location.hasServicesEnabledAsync(),
  getForegroundPermissionsAsync: () => Location.getForegroundPermissionsAsync(),
  requestForegroundPermissionsAsync: () => Location.requestForegroundPermissionsAsync(),
  getCurrentPositionAsync: (options) => Location.getCurrentPositionAsync(options),
  watchPositionAsync: (options, callback, errorHandler) =>
    Location.watchPositionAsync(options, callback, errorHandler),
  openSettings: async () => {
    if (Platform.OS !== 'web') {
      await Linking.openSettings();
    }
  },
};

function mapPermissionState(response: {
  granted: boolean;
  status: string;
  canAskAgain: boolean;
}): LocationPermissionState {
  if (response.granted) return 'granted';
  if (response.status === 'undetermined') return 'undetermined';
  return response.canAskAgain ? 'denied' : 'blocked';
}

function toReading(location: Location.LocationObject): LocationReading {
  return {
    latitude: location.coords.latitude,
    longitude: location.coords.longitude,
    accuracy: location.coords.accuracy ?? null,
    timestamp: location.timestamp,
  };
}

export class LocationService {
  constructor(private readonly adapter: LocationAdapter = defaultAdapter) {}

  async isServicesEnabled(): Promise<boolean> {
    return this.adapter.hasServicesEnabledAsync();
  }

  async getPermissionStatus(): Promise<LocationPermissionState> {
    const response = await this.adapter.getForegroundPermissionsAsync();
    return mapPermissionState(response);
  }

  async requestPermission(): Promise<LocationPermissionState> {
    const response = await this.adapter.requestForegroundPermissionsAsync();
    return mapPermissionState(response);
  }

  /** Ensures device location services and foreground permission are ready, throwing a typed error otherwise. */
  async ensureReady(): Promise<void> {
    const enabled = await this.adapter.hasServicesEnabledAsync();
    if (!enabled) {
      throw new LocationServiceError('services_disabled');
    }

    const current = await this.getPermissionStatus();
    if (current === 'granted') return;

    const requested = await this.requestPermission();
    if (requested === 'granted') return;

    throw new LocationServiceError(
      requested === 'blocked' ? 'permission_blocked' : 'permission_denied',
    );
  }

  async getCurrentPosition(options?: Location.LocationOptions): Promise<LocationReading> {
    await this.ensureReady();
    try {
      const location = await this.adapter.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
        ...options,
      });
      return toReading(location);
    } catch {
      throw new LocationServiceError('unavailable');
    }
  }

  async watchPosition(
    onUpdate: (reading: LocationReading) => void,
    onError?: (error: LocationServiceError) => void,
    options?: Location.LocationOptions,
  ): Promise<LocationSubscriptionHandle> {
    await this.ensureReady();
    return this.adapter.watchPositionAsync(
      {
        accuracy: Location.Accuracy.Balanced,
        timeInterval: 5_000,
        distanceInterval: 5,
        ...options,
      },
      (location) => onUpdate(toReading(location)),
      (reason) => onError?.(new LocationServiceError('unavailable', reason)),
    );
  }

  async openSettings(): Promise<void> {
    await this.adapter.openSettings();
  }
}

export const locationService = new LocationService();
