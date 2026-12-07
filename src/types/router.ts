export type NavSection =
  | 'status'
  | 'internet'
  | 'wireless'
  | 'bandwidth'
  | 'repeating'
  | 'parental'
  | 'advanced'
  | 'administration';

export type HardwareRevision = 'V1' | 'V3' | 'V5' | 'V6';
export type ThemePreference = 'auto' | 'dark' | 'light';
export type LanguageCode = 'en' | 'bn';

export type WanMode = 'pppoe' | 'dhcp' | 'static';
export type RepeatingMode = 'disabled' | 'wisp' | 'repeater' | 'ap';
export type DeviceIconType = 'phone' | 'laptop' | 'tv' | 'iot' | 'desktop' | 'tablet';
export type MacFilterMode = 'blacklist' | 'whitelist';

export interface HardwareSpec {
  revision: HardwareRevision;
  soc: string;
  flashMB: number;
  ramMB: number;
  osBase: string;
  firmwareExample: string;
  webUiPath: string;
  packerNote: string;
}

export interface ConnectedDevice {
  id: string;
  name: string;
  icon: DeviceIconType;
  mac: string;
  ip: string;
  interfaceType: '2.4GHz' | 'LAN';
  signalDbm: number | null;
  downRateKbps: number;
  upRateKbps: number;
  downLimitKbps: number; // 0 = unlimited
  upLimitKbps: number;   // 0 = unlimited
  sessionDataMB: number;
  blocked: boolean;
  trusted: boolean;
  leaseRemaining: string;
}

export interface PortForwardRule {
  id: string;
  name: string;
  internalIp: string;
  internalPort: string;
  externalPort: string;
  protocol: 'TCP' | 'UDP' | 'TCP/UDP';
  enabled: boolean;
}

export interface DhcpReservation {
  id: string;
  label: string;
  mac: string;
  ip: string;
}

export interface MacFilterEntry {
  id: string;
  mac: string;
  remark: string;
  mode: MacFilterMode;
}

export interface ParentalRule {
  id: string;
  deviceName: string;
  mac: string;
  startTime: string;
  endTime: string;
  days: string[];
  enabled: boolean;
}

export interface NearbyNetwork {
  ssid: string;
  bssid: string;
  channel: number;
  signalPercent: number;
  security: 'WPA2-PSK' | 'WPA/WPA2-PSK' | 'Open';
}

export interface TrafficSample {
  timestamp: string;
  downloadMbps: number;
  uploadMbps: number;
}

export interface SystemLogEntry {
  id: string;
  time: string;
  category: 'WAN' | 'Wi-Fi' | 'Security' | 'System';
  message: string;
}

export interface SpeedTestResult {
  pingMs: number;
  downloadMbps: number;
  uploadMbps: number;
  testedAt: string;
}

export interface RouterConfig {
  hardwareRevision: HardwareRevision;
  internetPaused: boolean;
  gamerMode: {
    enabled: boolean;
    deviceId: string;
  };
  shield: {
    adBlocker: boolean;
    familyShield: boolean;
    intruderAlert: boolean;
  };
  wan: {
    mode: WanMode;
    status: 'Connected' | 'Disconnected' | 'Connecting';
    pppoeUser: string;
    pppoePass: string;
    staticIp: string;
    staticMask: string;
    staticGateway: string;
    dnsMode: 'auto' | 'manual';
    primaryDns: string;
    secondaryDns: string;
    mtu: number;
    macCloneMode: 'default' | 'pc' | 'custom';
    wanMac: string;
    wanIp: string;
    wanGateway: string;
  };
  wireless: {
    enabled: boolean;
    ssid: string;
    hideSsid: boolean;
    securityMode: 'none' | 'wpa-psk' | 'wpa2-aes' | 'wpa-mixed';
    password: string;
    channel: string;
    bandwidth: '20' | '40' | '20/40';
    transmitPowerPercent: number;
    signalStrength: 'low' | 'medium' | 'high';
    wpsEnabled: boolean;
    scheduleEnabled: boolean;
    scheduleStart: string;
    scheduleEnd: string;
    guestEnabled: boolean;
    guestSsid: string;
    guestPassword: string;
    guestIsolation: boolean;
    guestBandwidthKbps: number;
  };
  repeating: {
    mode: RepeatingMode;
    upstreamSsid: string;
    upstreamBssid: string;
    upstreamSecurity: 'WPA2-PSK' | 'WPA/WPA2-PSK' | 'Open';
    upstreamPassword: string;
    upstreamChannel: number;
  };
  parental: {
    enabled: boolean;
    urlFilterMode: 'blacklist' | 'whitelist';
    blockedKeywords: string[];
    rules: ParentalRule[];
  };
  advanced: {
    natEnabled: boolean;
    hardwareNat: boolean;
    ipv6: {
      enabled: boolean;
      mode: 'dhcpv6' | 'static' | 'pppoev6';
      wanIpv6: string;
      prefixLength: number;
      lanAssignment: 'slaac' | 'dhcpv6';
      dnsv6: string;
    };
    dmzEnabled: boolean;
    dmzIp: string;
    upnpEnabled: boolean;
    wanPingEnabled: boolean;
    ddnsEnabled: boolean;
    ddnsProvider: 'dyndns' | 'noip' | '3322';
    ddnsDomain: string;
    ddnsUser: string;
    portForwards: PortForwardRule[];
    dhcpReservations: DhcpReservation[];
    macFilter: {
      mode: MacFilterMode;
      entries: MacFilterEntry[];
    };
  };
  administration: {
    lanIp: string;
    lanMask: string;
    dhcpEnabled: boolean;
    dhcpStart: string;
    dhcpEnd: string;
    dhcpLeaseHours: number;
    wanSpeed: 'auto' | '100-full' | '100-half' | '10-full';
    remoteWebEnabled: boolean;
    remotePort: number;
    remoteIp: string;
    timezone: string;
    firmwareVersion: string;
    latestAvailableVersion: string;
    uptimeSeconds: number;
  };
  devices: ConnectedDevice[];
  logs: SystemLogEntry[];
}
