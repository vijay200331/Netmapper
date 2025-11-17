import { NativeModule } from 'expo';

export interface ExpoSignalStrengthModule extends NativeModule {
  getSignalStrengthAsync(): Promise<{
    dBm: number;
    asu: number;
    level: number;
    type: string;
    timestamp: number;
  } | null>;
  
  requestPermissionsAsync(): Promise<boolean>;
}