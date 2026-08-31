import { NextRequest, NextResponse } from "next/server";
import { isAuthorizedAdmin } from "@/lib/adminAuth";
import { getAllRegistrations, type RegistrationRecord } from "@/lib/storage";

const COLUMNS = [
  "id",
  "full_name",
  "email",
  "consent_given",
  "registered_at",
  // behavioral
  "typing_speed",
  "dwell_time",
  "flight_time",
  "hesitation_time",
  "backspace_count",
  "keypress_count",
  "paste_events",
  "typing_duration",
  "correction_ratio",
  "copy_paste_ratio",
  "mouse_move_count",
  "mouse_distance",
  "click_count",
  "double_click_count",
  "abnormal_click_rate",
  "scroll_count",
  "scroll_distance",
  "mouse_velocity",
  "mouse_acceleration",
  "form_completion_time",
  "idle_time",
  "tab_switch_count",
  "focus_change_count",
  // device
  "browser",
  "browser_version",
  "operating_system",
  "screen_resolution",
  "timezone",
  "language",
  "platform",
  "hardware_concurrency",
  "device_memory",
  "touch_support",
  "user_agent",
  "canvas_fingerprint",
  "webgl_fingerprint",
  "webdriver_detected",
  "headless_browser",
  "browser_plugins_count",
  "cookies_enabled",
  "local_storage_enabled",
  "session_storage_enabled",
  "incognito_detected",
  // network
  "ip_address",
  "country",
  "region",
  "city",
] as const;

function csvEscape(value: unknown): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function recordToRow(r: RegistrationRecord): (string | number | boolean | null)[] {
  return [
    r.id,
    r.fullName,
    r.email,
    r.consentGiven,
    r.registeredAt,
    r.typingSpeed,
    r.dwellTime,
    r.flightTime,
    r.hesitationTime,
    r.backspaceCount,
    r.keypressCount,
    r.pasteEvents,
    r.typingDuration,
    r.correctionRatio,
    r.copyPasteRatio,
    r.mouseMoveCount,
    r.mouseDistance,
    r.clickCount,
    r.doubleClickCount,
    r.abnormalClickRate,
    r.scrollCount,
    r.scrollDistance,
    r.mouseVelocity,
    r.mouseAcceleration,
    r.formCompletionTime,
    r.idleTime,
    r.tabSwitchCount,
    r.focusChangeCount,
    r.browser,
    r.browserVersion,
    r.operatingSystem,
    r.screenResolution,
    r.timezone,
    r.language,
    r.platform,
    r.hardwareConcurrency,
    r.deviceMemory,
    r.touchSupport,
    r.userAgent,
    r.canvasFingerprint,
    r.webglFingerprint,
    r.webdriverDetected,
    r.headlessBrowser,
    r.browserPluginsCount,
    r.cookiesEnabled,
    r.localStorageEnabled,
    r.sessionStorageEnabled,
    r.incognitoDetected,
    r.ipAddress,
    r.country,
    r.region,
    r.city,
  ];
}

export async function GET(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const registrations = await getAllRegistrations();

    const lines = [
      COLUMNS.join(","),
      ...registrations.map((r) => recordToRow(r).map(csvEscape).join(",")),
    ];
    const csv = lines.join("\n");

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="registration_behavior_dataset_${new Date()
          .toISOString()
          .slice(0, 10)}.csv"`,
      },
    });
  } catch (err) {
    console.error("Export error:", err);
    return NextResponse.json(
      { message: "Failed to export dataset" },
      { status: 500 }
    );
  }
}
