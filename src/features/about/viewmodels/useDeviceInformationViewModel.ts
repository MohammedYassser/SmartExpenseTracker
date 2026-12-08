import * as Device from 'expo-device';

function formatText(value: unknown): string {
  return typeof value === 'string' && value.trim() ? value.trim() : 'Unavailable';
}

export function formatDeviceType(value: unknown): string {
  if (value === null || value === undefined) return 'Unavailable';
  switch (value) {
    case Device.DeviceType.PHONE: return 'Phone';
    case Device.DeviceType.TABLET: return 'Tablet';
    case Device.DeviceType.DESKTOP: return 'Desktop';
    case Device.DeviceType.TV: return 'TV';
    default: return 'Unknown';
  }
}

export function formatMemory(value: unknown): string {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0) return 'Unavailable';
  const gigabytes = value / 1_000_000_000;
  return gigabytes < 0.01 ? '<0.01 GB' : `${gigabytes.toFixed(2)} GB`;
}

function readValue(read: () => string): string {
  try {
    return read();
  } catch {
    return 'Unavailable';
  }
}

export function useDeviceInformationViewModel() {
  return [
    { label: 'Manufacturer', value: readValue(() => formatText(Device.manufacturer)) },
    { label: 'Model', value: readValue(() => formatText(Device.modelName)) },
    { label: 'Operating system', value: readValue(() => formatText(Device.osName)) },
    { label: 'OS version', value: readValue(() => formatText(Device.osVersion)) },
    { label: 'Device type', value: readValue(() => formatDeviceType(Device.deviceType)) },
    { label: 'Physical device', value: readValue(() => typeof Device.isDevice === 'boolean' ? (Device.isDevice ? 'Yes' : 'No') : 'Unavailable') },
    { label: 'Total memory', value: readValue(() => formatMemory(Device.totalMemory)) },
  ];
}
