import { getSupabase } from "@/lib/supabase";

/**
 * Supabase (Postgres) storage — replaces the old Upstash Redis list.
 * One row per registration in `public.registrations` (see supabase/schema.sql).
 * Server-only: uses the service_role key, never exposed to the browser.
 */

export type Label =
  | "GENUINE_USER"
  | "BOT_USER"
  | "DUPLICATE_USER"
  | "SUSPICIOUS_USER";

export const LABELS: Label[] = [
  "GENUINE_USER",
  "BOT_USER",
  "DUPLICATE_USER",
  "SUSPICIOUS_USER",
];

export interface RegistrationRecord {
  id: string;
  fullName: string;
  email: string;
  emailDomain: string | null;
  isDisposableEmail: boolean;
  consentGiven: boolean;
  studyTask: string | null;
  label: string | null;
  registeredAt: string;
  /** Show full name on the public Founders Wall (genuine public rows only; consent checkbox covers this). */
  showOnWall?: boolean;

  typingSpeed: number | null; // words per minute (WPM)
  dwellTime: number | null;
  flightTime: number | null;
  hesitationTime: number | null;
  backspaceCount: number;
  keypressCount: number;
  pasteEvents: number;
  typingDuration: number; // ms
  correctionRatio: number;
  copyPasteRatio: number;
  typingVariance: number | null;
  mouseMoveCount: number;
  mouseDistance: number;
  clickCount: number;
  doubleClickCount: number;
  abnormalClickRate: number;
  scrollCount: number;
  scrollDistance: number;
  mouseVelocity: number | null;
  mouseAcceleration: number | null;
  formCompletionTime: number; // ms
  idleTime: number; // ms
  tabSwitchCount: number;
  focusChangeCount: number;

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
  gpuFamily: string | null;
  webdriverDetected: boolean;
  headlessBrowser: boolean;
  browserPluginsCount: number;
  cookiesEnabled: boolean;
  localStorageEnabled: boolean;
  sessionStorageEnabled: boolean;
  incognitoDetected: boolean;

  ipHash: string | null; // hashed only — raw IP never stored
  country: string | null;
  region: string | null;
  city: string | null;
}

type Row = Record<string, unknown>;

function toNumber(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
function toInt(v: unknown): number {
  const n = toNumber(v);
  return n === null ? 0 : Math.trunc(n);
}

function rowToRecord(r: Row): RegistrationRecord {
  return {
    id: String(r.id),
    fullName: String(r.full_name ?? ""),
    email: String(r.email ?? ""),
    emailDomain: (r.email_domain as string | null) ?? null,
    isDisposableEmail: Boolean(r.is_disposable_email),
    consentGiven: Boolean(r.consent_given),
    studyTask: (r.study_task as string | null) ?? null,
    label: (r.label as string | null) ?? null,
    registeredAt: String(r.registered_at),
    showOnWall: Boolean(r.show_on_wall),

    typingSpeed: toNumber(r.typing_speed_wpm),
    dwellTime: toNumber(r.dwell_time),
    flightTime: toNumber(r.flight_time),
    hesitationTime: toNumber(r.hesitation_time),
    backspaceCount: toInt(r.backspace_count),
    keypressCount: toInt(r.keypress_count),
    pasteEvents: toInt(r.paste_events),
    typingDuration: toNumber(r.typing_duration_ms) ?? 0,
    correctionRatio: toNumber(r.correction_ratio) ?? 0,
    copyPasteRatio: toNumber(r.copy_paste_ratio) ?? 0,
    typingVariance: toNumber(r.typing_variance),
    mouseMoveCount: toInt(r.mouse_move_count),
    mouseDistance: toNumber(r.mouse_distance) ?? 0,
    clickCount: toInt(r.click_count),
    doubleClickCount: toInt(r.double_click_count),
    abnormalClickRate: toNumber(r.abnormal_click_rate) ?? 0,
    scrollCount: toInt(r.scroll_count),
    scrollDistance: toNumber(r.scroll_distance) ?? 0,
    mouseVelocity: toNumber(r.mouse_velocity),
    mouseAcceleration: toNumber(r.mouse_acceleration),
    formCompletionTime: toNumber(r.form_completion_time_ms) ?? 0,
    idleTime: toNumber(r.idle_time_ms) ?? 0,
    tabSwitchCount: toInt(r.tab_switch_count),
    focusChangeCount: toInt(r.focus_change_count),

    browser: (r.browser as string | null) ?? null,
    browserVersion: (r.browser_version as string | null) ?? null,
    operatingSystem: (r.operating_system as string | null) ?? null,
    screenResolution: (r.screen_resolution as string | null) ?? null,
    timezone: (r.timezone as string | null) ?? null,
    language: (r.language as string | null) ?? null,
    platform: (r.platform as string | null) ?? null,
    hardwareConcurrency: toNumber(r.hardware_concurrency),
    deviceMemory: toNumber(r.device_memory),
    touchSupport: Boolean(r.touch_support),
    userAgent: (r.user_agent as string | null) ?? null,
    canvasFingerprint: (r.canvas_fingerprint as string | null) ?? null,
    webglFingerprint: (r.webgl_fingerprint as string | null) ?? null,
    gpuFamily: (r.gpu_family as string | null) ?? null,
    webdriverDetected: Boolean(r.webdriver_detected),
    headlessBrowser: Boolean(r.headless_browser),
    browserPluginsCount: toInt(r.browser_plugins_count),
    cookiesEnabled: Boolean(r.cookies_enabled),
    localStorageEnabled: Boolean(r.local_storage_enabled),
    sessionStorageEnabled: Boolean(r.session_storage_enabled),
    incognitoDetected: Boolean(r.incognito_detected),

    ipHash: (r.ip_hash as string | null) ?? null,
    country: (r.country as string | null) ?? null,
    region: (r.region as string | null) ?? null,
    city: (r.city as string | null) ?? null,
  };
}

/** Insert a registration; returns the stored row (with generated id). */
export async function saveRegistration(
  rec: RegistrationRecord
): Promise<RegistrationRecord> {
  const sb = getSupabase();
  const payload: Record<string, unknown> = {
      full_name: rec.fullName,
      email: rec.email,
      email_domain: rec.emailDomain,
      is_disposable_email: rec.isDisposableEmail,
      consent_given: rec.consentGiven,
      study_task: rec.studyTask,
      label: rec.label,
      registered_at: rec.registeredAt,
      typing_speed_wpm: rec.typingSpeed,
      dwell_time: rec.dwellTime,
      flight_time: rec.flightTime,
      hesitation_time: rec.hesitationTime,
      backspace_count: rec.backspaceCount,
      keypress_count: rec.keypressCount,
      paste_events: rec.pasteEvents,
      typing_duration_ms: rec.typingDuration,
      correction_ratio: rec.correctionRatio,
      copy_paste_ratio: rec.copyPasteRatio,
      typing_variance: rec.typingVariance,
      mouse_move_count: rec.mouseMoveCount,
      mouse_distance: rec.mouseDistance,
      click_count: rec.clickCount,
      double_click_count: rec.doubleClickCount,
      abnormal_click_rate: rec.abnormalClickRate,
      scroll_count: rec.scrollCount,
      scroll_distance: rec.scrollDistance,
      mouse_velocity: rec.mouseVelocity,
      mouse_acceleration: rec.mouseAcceleration,
      form_completion_time_ms: rec.formCompletionTime,
      idle_time_ms: rec.idleTime,
      tab_switch_count: rec.tabSwitchCount,
      focus_change_count: rec.focusChangeCount,
      browser: rec.browser,
      browser_version: rec.browserVersion,
      operating_system: rec.operatingSystem,
      screen_resolution: rec.screenResolution,
      timezone: rec.timezone,
      language: rec.language,
      platform: rec.platform,
      hardware_concurrency: rec.hardwareConcurrency,
      device_memory: rec.deviceMemory,
      touch_support: rec.touchSupport,
      user_agent: rec.userAgent,
      canvas_fingerprint: rec.canvasFingerprint,
      webgl_fingerprint: rec.webglFingerprint,
      gpu_family: rec.gpuFamily,
      webdriver_detected: rec.webdriverDetected,
      headless_browser: rec.headlessBrowser,
      browser_plugins_count: rec.browserPluginsCount,
      cookies_enabled: rec.cookiesEnabled,
      local_storage_enabled: rec.localStorageEnabled,
      session_storage_enabled: rec.sessionStorageEnabled,
      incognito_detected: rec.incognitoDetected,
      ip_hash: rec.ipHash,
      country: rec.country,
      region: rec.region,
      city: rec.city,
      show_on_wall: rec.showOnWall ?? false,
  };
  let { data, error } = await sb
    .from("registrations")
    .insert(payload)
    .select()
    .single();
  if (error && /show_on_wall/.test(error.message ?? "")) {
    // Founders Wall migration not run yet — registration must never
    // break for the wall. Retry without the optional column.
    const { show_on_wall: _omitted, ...withoutWall } = payload;
    ({ data, error } = await sb
      .from("registrations")
      .insert(withoutWall)
      .select()
      .single());
  }
  if (error) throw error;
  return rowToRecord(data as Row);
}

export async function getRegistrationCount(): Promise<number> {
  const sb = getSupabase();
  const { count, error } = await sb
    .from("registrations")
    .select("id", { count: "exact", head: true });
  if (error) throw error;
  return count ?? 0;
}

export async function getAllRegistrations(
  limit = 5000
): Promise<RegistrationRecord[]> {
  const sb = getSupabase();
  // Paginated fetch (1000 rows/page) so a server-side per-request row cap can
  // never silently truncate the dataset. Stable order: newest first.
  const PAGE = 1000;
  const rows: RegistrationRecord[] = [];
  for (let from = 0; from < limit; from += PAGE) {
    const to = Math.min(from + PAGE - 1, limit - 1);
    const { data, error } = await sb
      .from("registrations")
      .select("*")
      .order("registered_at", { ascending: false })
      .order("id", { ascending: true })
      .range(from, to);
    if (error) throw error;
    const page = (data ?? []).map((r) => rowToRecord(r as Row));
    rows.push(...page);
    if (page.length < to - from + 1) break; // last page
  }
  return rows;
}

/** Get the most recent registrations (admin table). */
export async function getRecentRegistrations(
  limit = 50
): Promise<RegistrationRecord[]> {
  return getAllRegistrations(limit);
}

/** Set (or clear) the research label for one registration. */
export async function setLabel(
  id: string,
  label: Label | null
): Promise<void> {
  const sb = getSupabase();
  const { error } = await sb
    .from("registrations")
    .update({ label })
    .eq("id", id);
  if (error) throw error;
}

/** Delete one registration. Returns true if a row was actually deleted. */
export async function deleteRegistration(id: string): Promise<boolean> {
  const sb = getSupabase();
  const { error, count } = await sb
    .from("registrations")
    .delete({ count: "exact" })
    .eq("id", id);
  if (error) throw error;
  return (count ?? 0) > 0;
}

function distribution(
  all: RegistrationRecord[],
  pick: (r: RegistrationRecord) => string | null
) {
  const counts: Record<string, number> = {};
  for (const r of all) {
    const name = pick(r) ?? "Unknown";
    counts[name] = (counts[name] ?? 0) + 1;
  }
  return Object.entries(counts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

/** Aggregated stats for the superadmin dashboard. */
export async function getStats() {
  const all = await getAllRegistrations(5000);
  const total = all.length;

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const today = all.filter(
    (r) => new Date(r.registeredAt) >= startOfToday
  ).length;

  const byLabel: Record<string, number> = {
    GENUINE_USER: 0,
    BOT_USER: 0,
    DUPLICATE_USER: 0,
    SUSPICIOUS_USER: 0,
    Unlabelled: 0,
  };
  for (const r of all) {
    if (r.label && r.label in byLabel) byLabel[r.label]++;
    else byLabel.Unlabelled++;
  }

  const avg = (pick: (r: RegistrationRecord) => number | null) => {
    const vals = all
      .map(pick)
      .filter((v): v is number => v !== null && Number.isFinite(v));
    return vals.length
      ? vals.reduce((a, b) => a + b, 0) / vals.length
      : null;
  };

  return {
    totalParticipants: total,
    totalRegistrations: total,
    todayCount: today,
    labelledCount: total - byLabel.Unlabelled,
    unlabelledCount: byLabel.Unlabelled,
    byLabel,
    browserDistribution: distribution(all, (r) => r.browser),
    osDistribution: distribution(all, (r) => r.operatingSystem),
    countryDistribution: distribution(all, (r) => r.country),
    emailDomainDistribution: distribution(all, (r) => r.emailDomain),
    averageTypingSpeedWpm: avg((r) => r.typingSpeed),
    averageCompletionTimeMs: avg((r) => r.formCompletionTime),
    disposableEmailCount: all.filter((r) => r.isDisposableEmail).length,
    headlessCount: all.filter((r) => r.headlessBrowser).length,
    webdriverCount: all.filter((r) => r.webdriverDetected).length,
  };
}
