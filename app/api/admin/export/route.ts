import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { isAuthorizedAdmin } from "@/lib/adminAuth";
import {
  getAllRegistrations,
  getRegistrationCount,
  type RegistrationRecord,
} from "@/lib/storage";

export const dynamic = "force-dynamic";

/** Flat, training-ready columns (matches supabase/schema.sql + ML feature names). */
const COLUMNS: { key: string; header: string; pick: (r: RegistrationRecord) => unknown }[] = [
  { key: "id", header: "id", pick: (r) => r.id },
  { key: "full_name", header: "full_name", pick: (r) => r.fullName },
  { key: "email", header: "email", pick: (r) => r.email },
  { key: "email_domain", header: "email_domain", pick: (r) => r.emailDomain },
  { key: "is_disposable_email", header: "is_disposable_email", pick: (r) => r.isDisposableEmail },
  { key: "consent_given", header: "consent_given", pick: (r) => r.consentGiven },
  { key: "study_task", header: "study_task", pick: (r) => r.studyTask },
  { key: "label", header: "label", pick: (r) => r.label },
  { key: "registered_at", header: "registered_at", pick: (r) => r.registeredAt },
  // behavioural
  { key: "typing_speed_wpm", header: "typing_speed_wpm", pick: (r) => r.typingSpeed },
  { key: "dwell_time", header: "dwell_time", pick: (r) => r.dwellTime },
  { key: "flight_time", header: "flight_time", pick: (r) => r.flightTime },
  { key: "hesitation_time", header: "hesitation_time", pick: (r) => r.hesitationTime },
  { key: "backspace_count", header: "backspace_count", pick: (r) => r.backspaceCount },
  { key: "keypress_count", header: "keypress_count", pick: (r) => r.keypressCount },
  { key: "paste_events", header: "paste_events", pick: (r) => r.pasteEvents },
  { key: "typing_duration_ms", header: "typing_duration_ms", pick: (r) => r.typingDuration },
  { key: "correction_ratio", header: "correction_ratio", pick: (r) => r.correctionRatio },
  { key: "copy_paste_ratio", header: "copy_paste_ratio", pick: (r) => r.copyPasteRatio },
  { key: "typing_variance", header: "typing_variance", pick: (r) => r.typingVariance },
  { key: "mouse_move_count", header: "mouse_move_count", pick: (r) => r.mouseMoveCount },
  { key: "mouse_distance", header: "mouse_distance", pick: (r) => r.mouseDistance },
  { key: "click_count", header: "click_count", pick: (r) => r.clickCount },
  { key: "double_click_count", header: "double_click_count", pick: (r) => r.doubleClickCount },
  { key: "abnormal_click_rate", header: "abnormal_click_rate", pick: (r) => r.abnormalClickRate },
  { key: "scroll_count", header: "scroll_count", pick: (r) => r.scrollCount },
  { key: "scroll_distance", header: "scroll_distance", pick: (r) => r.scrollDistance },
  { key: "mouse_velocity", header: "mouse_velocity", pick: (r) => r.mouseVelocity },
  { key: "mouse_acceleration", header: "mouse_acceleration", pick: (r) => r.mouseAcceleration },
  { key: "form_completion_time_ms", header: "form_completion_time_ms", pick: (r) => r.formCompletionTime },
  { key: "idle_time_ms", header: "idle_time_ms", pick: (r) => r.idleTime },
  { key: "tab_switch_count", header: "tab_switch_count", pick: (r) => r.tabSwitchCount },
  { key: "focus_change_count", header: "focus_change_count", pick: (r) => r.focusChangeCount },
  // device
  { key: "browser", header: "browser", pick: (r) => r.browser },
  { key: "browser_version", header: "browser_version", pick: (r) => r.browserVersion },
  { key: "operating_system", header: "operating_system", pick: (r) => r.operatingSystem },
  { key: "screen_resolution", header: "screen_resolution", pick: (r) => r.screenResolution },
  { key: "timezone", header: "timezone", pick: (r) => r.timezone },
  { key: "language", header: "language", pick: (r) => r.language },
  { key: "platform", header: "platform", pick: (r) => r.platform },
  { key: "hardware_concurrency", header: "hardware_concurrency", pick: (r) => r.hardwareConcurrency },
  { key: "device_memory", header: "device_memory", pick: (r) => r.deviceMemory },
  { key: "touch_support", header: "touch_support", pick: (r) => r.touchSupport },
  { key: "user_agent", header: "user_agent", pick: (r) => r.userAgent },
  { key: "canvas_fingerprint", header: "canvas_fingerprint", pick: (r) => r.canvasFingerprint },
  { key: "webgl_fingerprint", header: "webgl_fingerprint", pick: (r) => r.webglFingerprint },
  { key: "gpu_family", header: "gpu_family", pick: (r) => r.gpuFamily },
  { key: "webdriver_detected", header: "webdriver_detected", pick: (r) => r.webdriverDetected },
  { key: "headless_browser", header: "headless_browser", pick: (r) => r.headlessBrowser },
  { key: "browser_plugins_count", header: "browser_plugins_count", pick: (r) => r.browserPluginsCount },
  { key: "cookies_enabled", header: "cookies_enabled", pick: (r) => r.cookiesEnabled },
  { key: "local_storage_enabled", header: "local_storage_enabled", pick: (r) => r.localStorageEnabled },
  { key: "session_storage_enabled", header: "session_storage_enabled", pick: (r) => r.sessionStorageEnabled },
  { key: "incognito_detected", header: "incognito_detected", pick: (r) => r.incognitoDetected },
  // network (hashed IP only)
  { key: "ip_hash", header: "ip_hash", pick: (r) => r.ipHash },
  { key: "country", header: "country", pick: (r) => r.country },
  { key: "region", header: "region", pick: (r) => r.region },
  { key: "city", header: "city", pick: (r) => r.city },
];

export async function GET(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    // Read straight from Postgres, then verify the fetched rows against the
    // authoritative COUNT(*). If they disagree (a stale cache anywhere),
    // retry once and refuse to emit a short file rather than silently
    // exporting an incomplete dataset.
    let registrations = await getAllRegistrations(5000);
    const dbCount = await getRegistrationCount();
    if (registrations.length !== dbCount) {
      registrations = await getAllRegistrations(Math.max(dbCount, 5000));
    }
    if (registrations.length !== dbCount) {
      console.error(
        `Export row mismatch: database=${dbCount}, fetched=${registrations.length}`
      );
      return NextResponse.json(
        {
          message:
            `Dataset read is out of sync with the database ` +
            `(database has ${dbCount} rows, query returned ${registrations.length}). ` +
            `Nothing was exported. Please press Refresh and try again.`,
        },
        { status: 409 }
      );
    }

    const aoa: unknown[][] = [
      COLUMNS.map((c) => c.header),
      ...registrations.map((r) =>
        COLUMNS.map((c) => {
          const v = c.pick(r);
          return v === null || v === undefined ? "" : v;
        })
      ),
    ];

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws["!cols"] = COLUMNS.map((c) => ({
      wch: Math.max(12, Math.min(42, c.header.length + 2)),
    }));
    ws.sheetProperties = { tabColor: { rgb: "3766FF" } };

    const wb = XLSX.utils.book_new();
    // Sheet tab shows the exact row count, so the file itself proves how many
    // rows it contains (an older file is instantly identifiable).
    XLSX.utils.book_append_sheet(wb, ws, `Registrations (${registrations.length})`);

    // Summary sheet: counts by label / browser / country
    const exportedAt = new Date().toISOString();
    const summary: unknown[][] = [
      ["Metric", "Value"],
      ["Total registrations", registrations.length],
      ["Database COUNT(*) at export", dbCount],
      ["Exported at (UTC)", exportedAt],
      ["Source", "Supabase Postgres (live query at download time)"],
      ["Labelled", registrations.filter((r) => r.label).length],
      ["Unlabelled", registrations.filter((r) => !r.label).length],
      ["Disposable emails", registrations.filter((r) => r.isDisposableEmail).length],
      ["Headless browsers", registrations.filter((r) => r.headlessBrowser).length],
      ["WebDriver detected", registrations.filter((r) => r.webdriverDetected).length],
    ];
    const sws = XLSX.utils.aoa_to_sheet(summary);
    sws["!cols"] = [{ wch: 26 }, { wch: 32 }];
    XLSX.utils.book_append_sheet(wb, sws, "Summary");

    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
    // Unique filename per download (time + exact row count) — prevents opening
    // a stale same-name file and makes the row count verifiable at a glance.
    const now = new Date();
    const stamp = now.toISOString().slice(0, 10).replaceAll("-", "")
      + "_" + now.toISOString().slice(11, 19).replaceAll(":", "")
      + `_${registrations.length}rows`;
    const bytes = new Uint8Array(buffer);

    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="regtrust_registrations_${stamp}.xlsx"`,
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "Pragma": "no-cache",
        "Expires": "0",
        "X-Export-Rows": String(registrations.length),
        "X-Export-Db-Rows": String(dbCount),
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
