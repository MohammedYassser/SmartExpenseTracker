import * as Device from 'expo-device';

import { formatDeviceType, formatMemory, useDeviceInformationViewModel } from '../src/features/about/viewmodels/useDeviceInformationViewModel';

jest.mock('expo-device', () => ({
  DeviceType: { UNKNOWN: 0, PHONE: 1, TABLET: 2, DESKTOP: 3, TV: 4 },
  manufacturer: 'Example manufacturer',
  modelName: 'Example model',
  osName: 'Example OS',
  osVersion: '1.2.3',
  deviceType: 1,
  isDevice: true,
  totalMemory: 8_000_000_000,
}));

const defaults = { ...Device };

afterEach(() => {
  Object.defineProperty(Device, 'manufacturer', { value: defaults.manufacturer, writable: true, configurable: true });
  Object.assign(Device, defaults);
});

test.each([
  [Device.DeviceType.PHONE, 'Phone'],
  [Device.DeviceType.TABLET, 'Tablet'],
  [Device.DeviceType.DESKTOP, 'Desktop'],
  [Device.DeviceType.TV, 'TV'],
  [Device.DeviceType.UNKNOWN, 'Unknown'],
  [999, 'Unknown'],
  [null, 'Unavailable'],
  [undefined, 'Unavailable'],
])('device type %s displays %s', (value, expected) => {
  expect(formatDeviceType(value)).toBe(expected);
});

test.each([
  [8_000_000_000, '8.00 GB'],
  [4 * 1024 ** 3, '4.29 GB'],
  [1, '<0.01 GB'],
  [null, 'Unavailable'],
  [undefined, 'Unavailable'],
  [0, 'Unavailable'],
  [-1, 'Unavailable'],
  [1.5, 'Unavailable'],
  [NaN, 'Unavailable'],
  [Infinity, 'Unavailable'],
  ['8000000000', 'Unavailable'],
])('memory %s displays %s', (value, expected) => {
  expect(formatMemory(value)).toBe(expected);
});

test('the ViewModel reads and prepares the seven actual API properties', () => {
  expect(useDeviceInformationViewModel()).toEqual([
    { label: 'Manufacturer', value: 'Example manufacturer' },
    { label: 'Model', value: 'Example model' },
    { label: 'Operating system', value: 'Example OS' },
    { label: 'OS version', value: '1.2.3' },
    { label: 'Device type', value: 'Phone' },
    { label: 'Physical device', value: 'Yes' },
    { label: 'Total memory', value: '8.00 GB' },
  ]);
});

test.each([[true, 'Yes'], [false, 'No'], [null, 'Unavailable'], [undefined, 'Unavailable']])(
  'physical device status %s displays %s', (value, expected) => {
    Object.assign(Device, { isDevice: value });
    expect(useDeviceInformationViewModel().find((item) => item.label === 'Physical device')?.value).toBe(expected);
  },
);

test('missing, empty and invalid properties are unavailable', () => {
  Object.assign(Device, { manufacturer: null, modelName: undefined, osName: '', osVersion: '   ', deviceType: null, isDevice: null, totalMemory: null });
  expect(useDeviceInformationViewModel().every((item) => item.value === 'Unavailable')).toBe(true);
});

test('an unavailable native property does not prevent the other rows being displayed', () => {
  Object.defineProperty(Device, 'manufacturer', { configurable: true, get: () => { throw new Error('Unavailable'); } });
  const rows = useDeviceInformationViewModel();
  expect(rows[0].value).toBe('Unavailable');
  expect(rows[1].value).toBe('Example model');
});
