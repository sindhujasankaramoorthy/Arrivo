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
  place_id: string;
  structured_formatting?: {main_text?: string; secondary_text?: string};
};
