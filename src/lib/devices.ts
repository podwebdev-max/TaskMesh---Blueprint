import { createHash, randomBytes } from "crypto";
import type { Prisma } from "@/generated/prisma";
import { encryptSecret, decryptSecret } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";

function readCapabilitySnapshot(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  return value as Record<string, unknown>;
}

async function updateDeviceCapabilitySnapshot(
  deviceId: string,
  updater: (current: Record<string, unknown>) => Record<string, unknown>
) {
  const existing = await prisma.device.findUnique({
    where: { id: deviceId },
    select: {
      capabilitySnapshot: true
    }
  });

  const nextSnapshot = updater(readCapabilitySnapshot(existing?.capabilitySnapshot));

  return prisma.device.update({
    where: { id: deviceId },
    data: {
      capabilitySnapshot: nextSnapshot as Prisma.InputJsonValue
    }
  });
}

export function generatePairingCode(length = 8) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(length);
  let out = "";

  for (let index = 0; index < length; index += 1) {
    out += alphabet[bytes[index] % alphabet.length];
  }

  return out;
}

export function hashPairingCode(code: string) {
  return createHash("sha256").update(code).digest("hex");
}

export function inferPlatform(raw?: string) {
  const value = (raw ?? "").toLowerCase();
  if (value.includes("darwin") || value.includes("mac")) return "macos";
  if (value.includes("linux")) return "linux";
  if (value.includes("win")) return "windows";
  return "unknown";
}

export async function createDevicePairing(userId: string, ttlMinutes = 10) {
  const code = generatePairingCode();
  const codeHash = hashPairingCode(code);

  const pairing = await prisma.devicePairing.create({
    data: {
      userId,
      codeHash,
      status: "pending",
      expiresAt: new Date(Date.now() + ttlMinutes * 60_000)
    }
  });

  return {
    code,
    pairing
  };
}

export async function createBrowserDevicePairing(input: {
  userId?: string | null;
  ttlMinutes?: number;
  deviceName?: string;
  platform?: string;
  osVersion?: string;
  architecture?: string;
  connectorVersion?: string;
}) {
  const browserToken = randomBytes(18).toString("base64url");
  const fillerCodeHash = hashPairingCode(randomBytes(18).toString("hex"));

  const pairing = await prisma.devicePairing.create({
    data: {
      userId: input.userId ?? undefined,
      browserToken,
      codeHash: fillerCodeHash,
      requestedDeviceName: input.deviceName,
      requestedPlatform: input.platform,
      requestedOsVersion: input.osVersion,
      requestedArchitecture: input.architecture,
      requestedConnectorVersion: input.connectorVersion,
      status: "pending",
      expiresAt: new Date(Date.now() + (input.ttlMinutes ?? 10) * 60_000)
    }
  });

  return {
    token: browserToken,
    pairing
  };
}

export async function getBrowserDevicePairing(token: string) {
  const pairing = await prisma.devicePairing.findUnique({
    where: { browserToken: token }
  });

  if (!pairing) return null;

  if (pairing.status === "pending" && pairing.expiresAt.getTime() < Date.now()) {
    return prisma.devicePairing.update({
      where: { id: pairing.id },
      data: {
        status: "expired"
      }
    });
  }

  return pairing;
}

export async function approveBrowserDevicePairing(
  token: string,
  approvingUserId: string
) {
  const pairing = await getBrowserDevicePairing(token);

  if (!pairing) return { ok: false as const, error: "not_found" };
  if (pairing.status !== "pending")
    return { ok: false as const, error: "not_pending" };
  if (pairing.expiresAt.getTime() < Date.now())
    return { ok: false as const, error: "expired" };
  if (pairing.userId && pairing.userId !== approvingUserId) {
    return { ok: false as const, error: "wrong_user" };
  }

  const rawDeviceSecret = randomBytes(24).toString("base64url");
  const encryptedSecret = encryptSecret(rawDeviceSecret);
  const resolvedUserId = pairing.userId ?? approvingUserId;

  const device = await prisma.device.create({
    data: {
      userId: resolvedUserId,
      name: pairing.requestedDeviceName?.trim() || "My device",
      platform: inferPlatform(pairing.requestedPlatform ?? undefined),
      osVersion: pairing.requestedOsVersion ?? undefined,
      architecture: pairing.requestedArchitecture ?? undefined,
      status: "offline",
      connectorVersion: pairing.requestedConnectorVersion ?? undefined,
      capabilitySnapshot: {
        pairingMethod: "browser",
        lifecycle: "paired",
        connectorHealth: {
          heartbeatState: "waiting_for_first_heartbeat"
        }
      },
      deviceKeyReference: encryptedSecret
    }
  });

  await prisma.devicePairing.update({
    where: { id: pairing.id },
    data: {
      userId: resolvedUserId,
      status: "approved",
      deviceId: device.id,
      redeemedAt: new Date()
    }
  });

  await prisma.user.update({
    where: { id: resolvedUserId },
    data: {
      onboardingState: "device_connected",
      defaultDeviceId: device.id
    }
  });

  return {
    ok: true as const,
    deviceId: device.id,
    deviceSecret: rawDeviceSecret
  };
}

export async function claimBrowserDevicePairing(token: string) {
  const pairing = await prisma.devicePairing.findUnique({
    where: { browserToken: token },
    include: {
      device: true
    }
  });

  if (!pairing) return { ok: false as const, error: "not_found" };
  if (pairing.status !== "approved" || !pairing.device?.deviceKeyReference) {
    return { ok: false as const, error: "not_approved" };
  }

  return {
    ok: true as const,
    deviceId: pairing.device.id,
    deviceSecret: decryptSecret(pairing.device.deviceKeyReference)
  };
}

export async function registerDeviceFromPairing(input: {
  code: string;
  existingDeviceId?: string;
  deviceName?: string;
  platform?: string;
  osVersion?: string;
  architecture?: string;
  connectorVersion?: string;
}) {
  const codeHash = hashPairingCode(input.code);
  const pairing = await prisma.devicePairing.findUnique({
    where: { codeHash }
  });

  if (!pairing) return { ok: false as const, error: "invalid_pairing_code" };
  if (pairing.status !== "pending")
    return { ok: false as const, error: "code_redeemed" };
  if (pairing.expiresAt.getTime() < Date.now())
    return { ok: false as const, error: "code_expired" };
  if (!pairing.userId) return { ok: false as const, error: "invalid_pairing_code" };

  const rawDeviceSecret = randomBytes(24).toString("base64url");
  const encryptedSecret = encryptSecret(rawDeviceSecret);
  const normalizedName = input.deviceName?.trim();
  const normalizedPlatform = input.platform ? inferPlatform(input.platform) : null;
  const existingDeviceById =
    input.existingDeviceId && pairing.userId
      ? await prisma.device.findFirst({
          where: {
            id: input.existingDeviceId,
            userId: pairing.userId
          }
        })
      : null;
  const existingDeviceByFingerprint =
    !existingDeviceById && pairing.userId && normalizedName
      ? await prisma.device.findFirst({
          where: {
            userId: pairing.userId,
            name: normalizedName,
            ...(normalizedPlatform ? { platform: normalizedPlatform } : {}),
            ...(input.architecture ? { architecture: input.architecture } : {})
          },
          orderBy: [{ lastSeenAt: "desc" }, { updatedAt: "desc" }, { createdAt: "desc" }]
        })
      : null;
  const existingDevice = existingDeviceById ?? existingDeviceByFingerprint;
  const existingSnapshot = existingDevice
    ? readCapabilitySnapshot(existingDevice.capabilitySnapshot)
    : null;

  const device = existingDevice
    ? await prisma.device.update({
        where: {
          id: existingDevice.id
        },
        data: {
          name: input.deviceName?.trim() || existingDevice.name,
          platform: input.platform ? inferPlatform(input.platform) : existingDevice.platform,
          osVersion: input.osVersion ?? existingDevice.osVersion,
          architecture: input.architecture ?? existingDevice.architecture,
          status: "offline",
          connectorVersion: input.connectorVersion ?? existingDevice.connectorVersion,
          capabilitySnapshot: {
            ...existingSnapshot,
            pairingMethod: "code",
            lifecycle: "paired",
            connectorHealth: {
              ...(typeof existingSnapshot?.connectorHealth === "object" &&
              existingSnapshot.connectorHealth &&
              !Array.isArray(existingSnapshot.connectorHealth)
                ? (existingSnapshot.connectorHealth as Record<string, unknown>)
                : {}),
              heartbeatState: "waiting_for_first_heartbeat"
            }
          },
          deviceKeyReference: encryptedSecret
        }
      })
    : await prisma.device.create({
        data: {
          userId: pairing.userId,
          name: input.deviceName?.trim() || "My device",
          platform: inferPlatform(input.platform),
          osVersion: input.osVersion,
          architecture: input.architecture,
          status: "offline",
          connectorVersion: input.connectorVersion,
          capabilitySnapshot: {
            pairingMethod: "code",
            lifecycle: "paired",
            connectorHealth: {
              heartbeatState: "waiting_for_first_heartbeat"
            }
          },
          deviceKeyReference: encryptedSecret
        }
      });

  await prisma.devicePairing.update({
    where: { id: pairing.id },
    data: {
      status: "redeemed",
      redeemedAt: new Date(),
      deviceId: device.id
    }
  });

  await prisma.user.update({
    where: { id: pairing.userId },
    data: {
      onboardingState: "device_connected",
      defaultDeviceId: device.id
    }
  });

  return {
    ok: true as const,
    device,
    deviceSecret: rawDeviceSecret
  };
}

export async function heartbeatDevice(input: {
  deviceId: string;
  deviceSecret: string;
  connectorVersion?: string;
  platform?: string;
  architecture?: string;
  supportedTools?: string[];
}) {
  const device = await prisma.device.findUnique({
    where: { id: input.deviceId }
  });

  if (!device?.deviceKeyReference) {
    return { ok: false as const, error: "unknown_device" };
  }

  const actualSecret = decryptSecret(device.deviceKeyReference);

  if (actualSecret !== input.deviceSecret) {
    return { ok: false as const, error: "invalid_secret" };
  }

  const updatedDevice = await prisma.device.update({
    where: { id: device.id },
    data: {
      status: "online",
      lastSeenAt: new Date(),
      connectorVersion: input.connectorVersion ?? device.connectorVersion,
      platform: input.platform ? inferPlatform(input.platform) : device.platform,
      architecture: input.architecture ?? device.architecture
    }
  });

  await updateDeviceCapabilitySnapshot(device.id, (current) => ({
    ...current,
    lifecycle: "connected",
    connectorHealth: {
      ...(typeof current.connectorHealth === "object" &&
      current.connectorHealth &&
      !Array.isArray(current.connectorHealth)
        ? (current.connectorHealth as Record<string, unknown>)
        : {}),
      heartbeatState: "healthy",
      lastHeartbeatAt: new Date().toISOString()
    },
    reportedRuntime: {
      connectorVersion: input.connectorVersion ?? device.connectorVersion ?? null,
      platform: input.platform ?? device.platform ?? null,
      architecture: input.architecture ?? device.architecture ?? null
    },
    supportedTools: Array.isArray(input.supportedTools) ? input.supportedTools : []
  }));

  return { ok: true as const, device: updatedDevice };
}

export function getDeviceConnectionState(lastSeenAt?: Date | string | null) {
  if (!lastSeenAt) {
    return {
      status: "offline" as const,
      freshness: "missing" as const,
      ageMs: Number.POSITIVE_INFINITY
    };
  }

  const seen =
    typeof lastSeenAt === "string"
      ? new Date(lastSeenAt).getTime()
      : lastSeenAt.getTime();

  if (Number.isNaN(seen)) {
    return {
      status: "offline" as const,
      freshness: "missing" as const,
      ageMs: Number.POSITIVE_INFINITY
    };
  }

  const ageMs = Date.now() - seen;

  if (ageMs <= 20_000) {
    return {
      status: "online" as const,
      freshness: "fresh" as const,
      ageMs
    };
  }

  if (ageMs <= 90_000) {
    return {
      status: "online" as const,
      freshness: "recent" as const,
      ageMs
    };
  }

  return {
    status: "offline" as const,
    freshness: "stale" as const,
    ageMs
  };
}

