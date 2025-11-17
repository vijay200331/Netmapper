import ExpoSignalStrength from './src/ExpoSignalStrength';

// Export types
export type SignalStrengthInfo = {
  dBm: number;
  asu: number;
  level: number;
  type: 'GSM' | 'CDMA' | 'LTE' | 'NR' | 'UNKNOWN';
  timestamp: number;
};

// Export methods
export async function getSignalStrengthAsync(): Promise<SignalStrengthInfo | null> {
  return await ExpoSignalStrength.getSignalStrengthAsync();
}

export async function requestPermissionsAsync(): Promise<boolean> {
  return await ExpoSignalStrength.requestPermissionsAsync();
}

export function addSignalStrengthListener(listener: (signalInfo: SignalStrengthInfo) => void) {
  return ExpoSignalStrength.addListener('signalStrengthChanged', listener);
}