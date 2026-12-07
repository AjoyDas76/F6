import { ConnectedDevice, DeviceIconType } from '../types/router';

export interface DeviceAlias {
  name?: string;
  icon?: DeviceIconType;
}

export type DeviceAliasMap = Record<string, DeviceAlias>;

const ALIAS_STORAGE_KEY = 'tenda_f6_device_aliases_v1';

export function normalizeMac(mac: string): string {
  return mac.trim().replace(/-/g, ':').toUpperCase();
}

export function loadDeviceAliases(): DeviceAliasMap {
  try {
    const raw = localStorage.getItem(ALIAS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, DeviceAlias>;
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: DeviceAliasMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v && typeof v === 'object') {
        clean[normalizeMac(k)] = {
          name: typeof v.name === 'string' && v.name.trim() ? v.name.trim() : undefined,
          icon: v.icon,
        };
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveDeviceAliases(map: DeviceAliasMap): void {
  try {
    localStorage.setItem(ALIAS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function resolveDeviceDisplay(
  device: ConnectedDevice,
  aliases: DeviceAliasMap
): {
  displayName: string;
  displayIcon: DeviceIconType;
  hasLocalName: boolean;
  hasLocalIcon: boolean;
} {
  const entry = aliases[normalizeMac(device.mac)];
  const hasLocalName = Boolean(entry?.name && entry.name.trim());
  const hasLocalIcon = Boolean(entry?.icon);
  return {
    displayName: hasLocalName ? entry!.name!.trim() : device.name,
    displayIcon: entry?.icon ?? device.icon,
    hasLocalName,
    hasLocalIcon,
  };
}
