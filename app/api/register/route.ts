import { NextRequest, NextResponse } from "next/server";
import { v4 as uuid } from "uuid";
import { registrationSchema } from "@/lib/validation";
import { extractClientIp, resolveGeo } from "@/lib/geo";
import { saveRegistration, type RegistrationRecord } from "@/lib/storage";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = registrationSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === "string" && !fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return NextResponse.json(
      { message: "Validation failed", fieldErrors },
      { status: 400 }
    );
  }

  const { fullName, email, consentGiven, behavioral, device } = parsed.data;

  // Research consent is mandatory server-side too
  if (!consentGiven) {
    return NextResponse.json(
      { message: "Research consent is required to register" },
      { status: 400 }
    );
  }

  const ip = extractClientIp(req.headers);
  const geo = await resolveGeo(ip);

  try {
    const record: RegistrationRecord = {
      id: uuid(),
      fullName,
      email,
      consentGiven,
      registeredAt: new Date().toISOString(),

      // Behavioral
      typingSpeed: behavioral.typingSpeed,
      dwellTime: behavioral.dwellTime,
      flightTime: behavioral.flightTime,
      hesitationTime: behavioral.hesitationTime,
      backspaceCount: behavioral.backspaceCount,
      keypressCount: behavioral.keypressCount,
      pasteEvents: behavioral.pasteEvents,
      typingDuration: behavioral.typingDuration,
      correctionRatio: behavioral.correctionRatio,
      copyPasteRatio: behavioral.copyPasteRatio,
      mouseMoveCount: behavioral.mouseMoveCount,
      mouseDistance: behavioral.mouseDistance,
      clickCount: behavioral.clickCount,
      doubleClickCount: behavioral.doubleClickCount,
      abnormalClickRate: behavioral.abnormalClickRate,
      scrollCount: behavioral.scrollCount,
      scrollDistance: behavioral.scrollDistance,
      mouseVelocity: behavioral.mouseVelocity,
      mouseAcceleration: behavioral.mouseAcceleration,
      formCompletionTime: behavioral.formCompletionTime,
      idleTime: behavioral.idleTime,
      tabSwitchCount: behavioral.tabSwitchCount,
      focusChangeCount: behavioral.focusChangeCount,

      // Device
      browser: device.browser,
      browserVersion: device.browserVersion,
      operatingSystem: device.operatingSystem,
      screenResolution: device.screenResolution,
      timezone: device.timezone,
      language: device.language,
      platform: device.platform,
      hardwareConcurrency: device.hardwareConcurrency,
      deviceMemory: device.deviceMemory,
      touchSupport: device.touchSupport,
      userAgent: device.userAgent,
      canvasFingerprint: device.canvasFingerprint,
      webglFingerprint: device.webglFingerprint,
      webdriverDetected: device.webdriverDetected,
      headlessBrowser: device.headlessBrowser,
      browserPluginsCount: device.browserPluginsCount,
      cookiesEnabled: device.cookiesEnabled,
      localStorageEnabled: device.localStorageEnabled,
      sessionStorageEnabled: device.sessionStorageEnabled,
      incognitoDetected: device.incognitoDetected,

      // Network
      ipAddress: geo.ipAddress,
      country: geo.country,
      region: geo.region,
      city: geo.city,
    };

    await saveRegistration(record);

    return NextResponse.json(
      { message: "Registration recorded", participantId: record.id },
      { status: 201 }
    );
  } catch (err) {
    console.error("Registration error:", err);
    return NextResponse.json(
      { message: "Internal server error. Please try again." },
      { status: 500 }
    );
  }
}
