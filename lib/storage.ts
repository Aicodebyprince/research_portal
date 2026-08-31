import { Redis } from "@upstash/redis";

/**
 * Upstash Redis storage — replaces Prisma + PostgreSQL.
 *
 * Setup (2 minutes):
 *   1. Create free account at https://upstash.com
 *   2. Create a Redis database (choose your region)
 *   3. Copy the REST URL + REST Token
 *   4. Add to .env:
 *        UPSTASH_REDIS_REST_URL="https://...upstash.io"
 *        UPSTASH_REDIS_REST_TOKEN="AXxx..."
 *
 * Storage model:
 *   - Each registration is a JSON object stored in a Redis List
 *   - Key: "registrations" (a Redis List)
 *   - Each element: full registration JSON (behavioral + device + network + meta)
 *   - Stats are computed by reading the list (fast for research-scale data)
 */

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

export interface RegistrationRecord {
  id: string;
  fullName: string;
  email: string;
  consentGiven: boolean;
  registeredAt: string; // ISO string

  // Behavioral
  typingSpeed: number | null;
  dwellTime: number | null;
  flightTime: number | null;
  hesitationTime: number | null;
  backspaceCount: number;
  keypressCount: number;
  pasteEvents: number;
  typingDuration: number;
  correctionRatio: number;
  copyPasteRatio: number;
  mouseMoveCount: number;
  mouseDistance: number;
  clickCount: number;
  doubleClickCount: number;
  abnormalClickRate: number;
  scrollCount: number;
  scrollDistance: number;
  mouseVelocity: number | null;
  mouseAcceleration: number | null;
  formCompletionTime: number;
  idleTime: number;
  tabSwitchCount: number;
  focusChangeCount: number;

  // Device
  browser: string | null;
  browserVersion: string | null;
  operatingSystem: string | null;
  screenResolution: string | null;
  timezone: string | null;
  language: string | null;
  platform: string | null;
  hardwareConcurrency: number | null;
  deviceMemory: number | null;
  touchSupport: boolean;
  userAgent: string | null;
  canvasFingerprint: string | null;
  webglFingerprint: string | null;
  webdriverDetected: boolean;
  headlessBrowser: boolean;
  browserPluginsCount: number;
  cookiesEnabled: boolean;
  localStorageEnabled: boolean;
  sessionStorageEnabled: boolean;
  incognitoDetected: boolean;

  // Network
  ipAddress: string | null;
  country: string | null;
  region: string | null;
  city: string | null;
}

const REGISTRATIONS_KEY = "registrations";

/** Save a registration record to Redis */
export async function saveRegistration(record: RegistrationRecord): Promise<void> {
  await redis.lpush(REGISTRATIONS_KEY, JSON.stringify(record));
}

/** Get total registration count */
export async function getRegistrationCount(): Promise<number> {
  return await redis.llen(REGISTRATIONS_KEY);
}

/** Get all registrations (for stats + export) */
export async function getAllRegistrations(): Promise<RegistrationRecord[]> {
  const raw = await redis.lrange(REGISTRATIONS_KEY, 0, -1);
  return raw.map((item) => {
    if (typeof item === "string") return JSON.parse(item) as RegistrationRecord;
    // Upstash may return parsed objects already
    return item as unknown as RegistrationRecord;
  });
}

/** Get aggregated stats for admin dashboard */
export async function getStats() {
  const all = await getAllRegistrations();
  const total = all.length;

  // Browser distribution
  const browserCounts: Record<string, number> = {};
  const osCounts: Record<string, number> = {};
  let totalTypingSpeed = 0;
  let typingSpeedCount = 0;
  let totalCompletionTime = 0;
  let completionTimeCount = 0;

  for (const r of all) {
    const browser = r.browser ?? "Unknown";
    browserCounts[browser] = (browserCounts[browser] ?? 0) + 1;

    const os = r.operatingSystem ?? "Unknown";
    osCounts[os] = (osCounts[os] ?? 0) + 1;

    if (r.typingSpeed != null) {
      totalTypingSpeed += r.typingSpeed;
      typingSpeedCount++;
    }
    if (r.formCompletionTime > 0) {
      totalCompletionTime += r.formCompletionTime;
      completionTimeCount++;
    }
  }

  const browserDistribution = Object.entries(browserCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const osDistribution = Object.entries(osCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  return {
    totalParticipants: total,
    totalRegistrations: total,
    browserDistribution,
    osDistribution,
    averageTypingSpeed: typingSpeedCount > 0 ? totalTypingSpeed / typingSpeedCount : null,
    averageCompletionTimeMs: completionTimeCount > 0 ? totalCompletionTime / completionTimeCount : null,
  };
}
