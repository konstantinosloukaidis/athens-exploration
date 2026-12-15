import { create } from 'zustand';
import {
  LocationServiceError,
  type LocationErrorCode,
  type LocationPermissionState,
  type LocationReading,
  type LocationStatus,
} from '../models/location';
import {
  locationService,
  type LocationSubscriptionHandle,
} from '../features/location/locationService';

type LocationStoreState = {
  status: LocationStatus;
  permission: LocationPermissionState;
  servicesEnabled: boolean | null;
  currentLocation: LocationReading | null;
  errorCode: LocationErrorCode | null;
  refreshStatus(): Promise<void>;
  fetchCurrentPosition(): Promise<LocationReading | null>;
  startWatching(): Promise<void>;
  stopWatching(): void;
  reset(): void;
};

let activeSubscription: LocationSubscriptionHandle | null = null;
let watchGeneration = 0;

function mapErrorToStatus(code: LocationErrorCode): LocationStatus {
  switch (code) {
    case 'services_disabled':
      return 'services_disabled';
    case 'permission_denied':
      return 'permission_denied';
    case 'permission_blocked':
      return 'permission_blocked';
    case 'unavailable':
      return 'error';
  }
}

function toErrorCode(error: unknown): LocationErrorCode {
  return error instanceof LocationServiceError ? error.code : 'unavailable';
}

export const useLocationStore = create<LocationStoreState>((set) => ({
  status: 'idle',
  permission: 'undetermined',
  servicesEnabled: null,
  currentLocation: null,
  errorCode: null,

  refreshStatus: async () => {
    try {
      const [servicesEnabled, permission] = await Promise.all([
        locationService.isServicesEnabled(),
        locationService.getPermissionStatus(),
      ]);
      set((state) => ({
        servicesEnabled,
        permission,
        status: !servicesEnabled
          ? 'services_disabled'
          : permission === 'blocked'
            ? 'permission_blocked'
            : permission === 'denied'
              ? 'permission_denied'
              : state.status,
      }));
    } catch {
      set({ status: 'error', errorCode: 'unavailable' });
    }
  },

  fetchCurrentPosition: async () => {
    set({ status: 'requesting', errorCode: null });
    try {
      const reading = await locationService.getCurrentPosition();
      set({
        status: 'ready',
        permission: 'granted',
        servicesEnabled: true,
        currentLocation: reading,
        errorCode: null,
      });
      return reading;
    } catch (error) {
      const errorCode = toErrorCode(error);
      set({
        status: mapErrorToStatus(errorCode),
        permission: errorCode === 'permission_blocked'
          ? 'blocked'
          : errorCode === 'permission_denied'
            ? 'denied'
            : 'undetermined',
        servicesEnabled: errorCode === 'services_disabled' ? false : true,
        errorCode,
      });
      return null;
    }
  },

  startWatching: async () => {
    activeSubscription?.remove();
    activeSubscription = null;
    const generation = ++watchGeneration;
    set({ status: 'requesting', errorCode: null });

    try {
      const subscription = await locationService.watchPosition(
        (reading) => {
          if (generation !== watchGeneration) return;
          set({
            status: 'watching',
            permission: 'granted',
            servicesEnabled: true,
            currentLocation: reading,
            errorCode: null,
          });
        },
        (error) => {
          if (generation !== watchGeneration) return;
          set({
            status: mapErrorToStatus(error.code),
            errorCode: error.code,
          });
        },
      );

      if (generation !== watchGeneration) {
        subscription.remove();
        return;
      }

      activeSubscription = subscription;
      set((state) => ({
        status: state.currentLocation ? 'watching' : 'ready',
        permission: 'granted',
        servicesEnabled: true,
        errorCode: null,
      }));
    } catch (error) {
      if (generation !== watchGeneration) return;
      const errorCode = toErrorCode(error);
      set({
        status: mapErrorToStatus(errorCode),
        permission: errorCode === 'permission_blocked'
          ? 'blocked'
          : errorCode === 'permission_denied'
            ? 'denied'
            : 'undetermined',
        servicesEnabled: errorCode === 'services_disabled' ? false : true,
        errorCode,
      });
    }
  },

  stopWatching: () => {
    watchGeneration++;
    activeSubscription?.remove();
    activeSubscription = null;
    set((state) => ({
      status: state.currentLocation ? 'ready' : 'idle',
    }));
  },

  reset: () => {
    watchGeneration++;
    activeSubscription?.remove();
    activeSubscription = null;
    set({
      status: 'idle',
      permission: 'undetermined',
      servicesEnabled: null,
      currentLocation: null,
      errorCode: null,
    });
  },
}));
