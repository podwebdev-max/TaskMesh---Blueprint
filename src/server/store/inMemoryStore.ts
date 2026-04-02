import { randomBytes } from "crypto";
import type {
  BrowserPairingRecord,
  DeviceCredentialRecord,
  DeviceRecord,
  PairingTokenRecord,
  PlatformType
} from "./types";

type Store = {
  pairingTokens: Map<string, PairingTokenRecord>;
  browserPairings: Map<string, BrowserPairingRecord>;
  devices: Map<string, DeviceRecord>;
  deviceCreds: Map<string, DeviceCredentialRecord>;
};

declare global {
  // eslint-disable-next-line no-var
  var __taskmeshStore: Store | undefined;
}

function getStore(): Store {
  if (!globalThis.__taskmeshStore) {
    globalThis.__taskmeshStore = {
      pairingTokens: new Map(),
      browserPairings: new Map(),
      devices: new Map(),
      deviceCreds: new Map()
    };
  }
  return globalThis.__taskmeshStore;
}

function nowIso() {
  return new Date().toISOString();
}

function randomCode(length: number) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

function randomSecret() {
  return randomBytes(24).toString("base64url");
}

function inferPlatform(raw?: string): PlatformType {
  const v = (raw ?? "").toLowerCase();
  if (v.includes("darwin") || v.includes("mac")) return "macos";
  if (v.includes("linux")) return "linux";
  if (v.includes("win")) return "windows";
  return "unknown";
}

export const store = {
  createPairingToken(opts?: { ttlMinutes?: number }) {
    const s = getStore();
    const ttlMinutes = opts?.ttlMinutes ?? 10;
    const code = randomCode(8);
    const createdAt = nowIso();
    const expiresAt = new Date(Date.now() + ttlMinutes * 60_000).toISOString();
    const rec: PairingTokenRecord = { code, createdAt, expiresAt };
    s.pairingTokens.set(code, rec);
    return rec;
  },

  createBrowserPairing(input: {
    ttlMinutes?: number;
    deviceName?: string;
    platform?: string;
    osVersion?: string;
    architecture?: string;
    connectorVersion?: string;
  }) {
    const s = getStore();
    const ttlMinutes = input.ttlMinutes ?? 10;
    const token = randomBytes(18).toString("base64url");
    const createdAt = nowIso();
    const expiresAt = new Date(Date.now() + ttlMinutes * 60_000).toISOString();
    const rec: BrowserPairingRecord = {
      token,
      createdAt,
      expiresAt,
      status: "pending",
      requestedDevice: {
        deviceName: input.deviceName,
        platform: input.platform,
        osVersion: input.osVersion,
        architecture: input.architecture,
        connectorVersion: input.connectorVersion
      }
    };
    s.browserPairings.set(token, rec);
    return rec;
  },

  getBrowserPairing(token: string) {
    const s = getStore();
    const rec = s.browserPairings.get(token);
    if (!rec) return null;
    if (rec.status === "pending" && Date.parse(rec.expiresAt) < Date.now()) {
      rec.status = "expired";
      rec.resolvedAt = nowIso();
    }
    return rec;
  },

  approveBrowserPairing(token: string) {
    const s = getStore();
    const rec = this.getBrowserPairing(token);
    if (!rec) return { ok: false as const, error: "not_found" };
    if (rec.status !== "pending")
      return { ok: false as const, error: "not_pending" };
    if (Date.parse(rec.expiresAt) < Date.now())
      return { ok: false as const, error: "expired" };

    const createdAt = nowIso();
    const deviceId = `dev_${randomBytes(12).toString("hex")}`;
    const device: DeviceRecord = {
      id: deviceId,
      name: rec.requestedDevice.deviceName?.trim() || "My device",
      platform: inferPlatform(rec.requestedDevice.platform),
      osVersion: rec.requestedDevice.osVersion,
      architecture: rec.requestedDevice.architecture,
      connectorVersion: rec.requestedDevice.connectorVersion,
      status: "offline",
      createdAt
    };
    const deviceSecret = randomSecret();
    const cred: DeviceCredentialRecord = { deviceId, deviceSecret, createdAt };

    rec.status = "approved";
    rec.resolvedAt = createdAt;
    rec.issuedDeviceId = deviceId;

    s.devices.set(deviceId, device);
    s.deviceCreds.set(deviceId, cred);

    return { ok: true as const, deviceId, deviceSecret };
  },

  registerDevice(input: {
    pairingCode: string;
    deviceName?: string;
    platform?: string;
    osVersion?: string;
    architecture?: string;
    connectorVersion?: string;
  }) {
    const s = getStore();
    const token = s.pairingTokens.get(input.pairingCode);
    if (!token) return { ok: false as const, error: "invalid_pairing_code" };
    if (token.redeemedAt) return { ok: false as const, error: "code_redeemed" };
    if (Date.parse(token.expiresAt) < Date.now())
      return { ok: false as const, error: "code_expired" };

    const deviceId = `dev_${randomBytes(12).toString("hex")}`;
    const createdAt = nowIso();
    const device: DeviceRecord = {
      id: deviceId,
      name: input.deviceName?.trim() || "My device",
      platform: inferPlatform(input.platform),
      osVersion: input.osVersion,
      architecture: input.architecture,
      connectorVersion: input.connectorVersion,
      status: "offline",
      createdAt
    };
    const deviceSecret = randomSecret();
    const cred: DeviceCredentialRecord = {
      deviceId,
      deviceSecret,
      createdAt
    };

    token.redeemedAt = createdAt;
    s.devices.set(deviceId, device);
    s.deviceCreds.set(deviceId, cred);

    return { ok: true as const, device, deviceSecret };
  },

  heartbeat(input: { deviceId: string; deviceSecret: string }) {
    const s = getStore();
    const cred = s.deviceCreds.get(input.deviceId);
    if (!cred) return { ok: false as const, error: "unknown_device" };
    if (cred.deviceSecret !== input.deviceSecret)
      return { ok: false as const, error: "invalid_secret" };

    const d = s.devices.get(input.deviceId);
    if (!d) return { ok: false as const, error: "unknown_device" };

    const ts = nowIso();
    d.lastSeenAt = ts;
    d.status = "online";
    cred.lastSeenAt = ts;
    return { ok: true as const, device: d };
  },

  getDeviceCredential(deviceId: string) {
    const s = getStore();
    return s.deviceCreds.get(deviceId) ?? null;
  },

  listDevices() {
    const s = getStore();
    return Array.from(s.devices.values()).sort((a, b) =>
      (b.lastSeenAt ?? b.createdAt).localeCompare(a.lastSeenAt ?? a.createdAt)
    );
  }
};

