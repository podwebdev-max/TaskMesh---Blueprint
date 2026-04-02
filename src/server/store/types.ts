export type PlatformType = "macos" | "linux" | "windows" | "unknown";

export type DeviceStatus = "online" | "offline";

export type DeviceRecord = {
  id: string;
  name: string;
  platform: PlatformType;
  osVersion?: string;
  architecture?: string;
  status: DeviceStatus;
  lastSeenAt?: string;
  connectorVersion?: string;
  createdAt: string;
};

export type PairingTokenRecord = {
  code: string;
  createdAt: string;
  expiresAt: string;
  redeemedAt?: string;
};

export type DeviceCredentialRecord = {
  deviceId: string;
  deviceSecret: string;
  createdAt: string;
  lastSeenAt?: string;
};

export type BrowserPairingStatus = "pending" | "approved" | "rejected" | "expired";

export type BrowserPairingRecord = {
  token: string;
  createdAt: string;
  expiresAt: string;
  status: BrowserPairingStatus;
  requestedDevice: {
    deviceName?: string;
    platform?: string;
    osVersion?: string;
    architecture?: string;
    connectorVersion?: string;
  };
  resolvedAt?: string;
  issuedDeviceId?: string;
};

