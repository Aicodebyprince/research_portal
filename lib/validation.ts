import { z } from "zod";

export const registrationSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
    email: z.string().trim().email("Enter a valid email address").max(255),
    consentGiven: z.literal(true, {
      errorMap: () => ({ message: "Research consent is required to register" }),
    }),
    // Optional assigned task for lab studies (e.g. "genuine", "duplicate", "suspicious")
    studyTask: z.string().trim().max(60).optional(),
    // Optional, separate opt-in: show first name only on the public
    // Founding Heroes wall. Defaults to false; never required to register.
    showOnWall: z.boolean().optional(),
    behavioral: z.object({
      typingSpeed: z.number().nullable(),
      dwellTime: z.number().nullable(),
      flightTime: z.number().nullable(),
      hesitationTime: z.number().nullable(),
      backspaceCount: z.number().int().nonnegative(),
      keypressCount: z.number().int().nonnegative(),
      pasteEvents: z.number().int().nonnegative(),
      typingDuration: z.number().nonnegative(),
      correctionRatio: z.number().min(0).max(1),
      copyPasteRatio: z.number().min(0).max(1),
      typingVariance: z.number().nonnegative().nullable(),
      mouseMoveCount: z.number().int().nonnegative(),
      mouseDistance: z.number().nonnegative(),
      clickCount: z.number().int().nonnegative(),
      doubleClickCount: z.number().int().nonnegative(),
      abnormalClickRate: z.number().nonnegative(),
      scrollCount: z.number().int().nonnegative(),
      scrollDistance: z.number().nonnegative(),
      mouseVelocity: z.number().nullable(),
      mouseAcceleration: z.number().nullable(),
      formCompletionTime: z.number().nonnegative(),
      idleTime: z.number().nonnegative(),
      tabSwitchCount: z.number().int().nonnegative(),
      focusChangeCount: z.number().int().nonnegative(),
    }),
    device: z.object({
      browser: z.string().nullable(),
      browserVersion: z.string().nullable(),
      operatingSystem: z.string().nullable(),
      screenResolution: z.string().nullable(),
      timezone: z.string().nullable(),
      language: z.string().nullable(),
      platform: z.string().nullable(),
      hardwareConcurrency: z.number().int().nullable(),
      deviceMemory: z.number().nullable(),
      touchSupport: z.boolean(),
      userAgent: z.string().nullable(),
      canvasFingerprint: z.string().nullable(),
      webglFingerprint: z.string().nullable(),
      gpuFamily: z.string().nullable(),
      webdriverDetected: z.boolean(),
      headlessBrowser: z.boolean(),
      browserPluginsCount: z.number().int().nonnegative(),
      cookiesEnabled: z.boolean(),
      localStorageEnabled: z.boolean(),
      sessionStorageEnabled: z.boolean(),
      incognitoDetected: z.boolean(),
    }),
  });

export type RegistrationInput = z.infer<typeof registrationSchema>;
