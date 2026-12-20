export type LocationAlarm = {
  id: string;
  title: string;
  address: string;
  latitude: number;
  longitude: number;
  radius: number;
  enabled: boolean;
  sound: string;
  vibration: boolean;
  snoozeMinutes: number;
  createdAt: number;
};
export type PermissionStatus = {
  fine: boolean;
  coarse: boolean;
  precise: boolean;
  background: boolean;
  notifications: boolean;
};
export type Place = {
  description: string;
  latitude: number;
  longitude: number;
};
