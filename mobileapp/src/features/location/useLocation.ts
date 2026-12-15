import { useEffect } from 'react';
import { useLocationStore } from '../../stores/locationStore';
import { locationService } from './locationService';

type UseForegroundLocationOptions = {
  watch?: boolean;
};

export function useForegroundLocation({ watch = false }: UseForegroundLocationOptions = {}) {
  const status = useLocationStore((state) => state.status);
  const permission = useLocationStore((state) => state.permission);
  const servicesEnabled = useLocationStore((state) => state.servicesEnabled);
  const currentLocation = useLocationStore((state) => state.currentLocation);
  const errorCode = useLocationStore((state) => state.errorCode);
  const fetchCurrentPosition = useLocationStore((state) => state.fetchCurrentPosition);
  const startWatching = useLocationStore((state) => state.startWatching);
  const stopWatching = useLocationStore((state) => state.stopWatching);
  const refreshStatus = useLocationStore((state) => state.refreshStatus);

  useEffect(() => {
    if (!watch) return;
    void startWatching();
    return () => {
      stopWatching();
    };
  }, [watch, startWatching, stopWatching]);

  return {
    status,
    permission,
    servicesEnabled,
    currentLocation,
    errorCode,
    fetchCurrentPosition,
    refreshStatus,
    openSettings: () => locationService.openSettings(),
  };
}
