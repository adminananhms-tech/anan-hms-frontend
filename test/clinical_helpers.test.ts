/**
 * File: clinical_helpers.test.ts
 *
 * Purpose:
 * Unit tests for shared pure clinical utilities (`calculateBmi`, `buildWhatsAppUrl`,
 * Indian medicine quick-pick presets, and OPD Rx templates).
 *
 * Why this file exists:
 * Verifies clinical math safety (no NaN/Infinity on bad vitals) and guarantees Indian
 * WhatsApp share/reminder links normalize 10-digit numbers cleanly.
 */

import {
  calculateBmi,
  buildWhatsAppUrl,
  INDIAN_COMMON_MEDICINES,
  RX_TEMPLATES,
} from "@/utils/clinical-helpers";

describe("clinical-helpers", () => {
  describe("calculateBmi", () => {
    it("classifies normal BMI accurately", () => {
      expect(calculateBmi("70", "175")).toEqual({
        value: "22.9",
        category: "Normal",
      });
    });

    it("classifies underweight, overweight, and obese ranges", () => {
      expect(calculateBmi(45, 170)?.category).toBe("Underweight");
      expect(calculateBmi(82, 175)?.category).toBe("Overweight");
      expect(calculateBmi(105, 170)?.category).toBe("Obese");
    });

    it("returns null for empty, zero, or out-of-range inputs", () => {
      expect(calculateBmi("", "")).toBeNull();
      expect(calculateBmi(0, 170)).toBeNull();
      expect(calculateBmi(70, 0)).toBeNull();
      expect(calculateBmi(70, 10)).toBeNull();
      expect(calculateBmi(500, 175)).toBeNull();
      expect(calculateBmi("abc", "170")).toBeNull();
    });
  });

  describe("buildWhatsAppUrl", () => {
    it("prefixes 10-digit Indian phone numbers with 91", () => {
      const url = buildWhatsAppUrl("9876543210", "Hello Patient");
      expect(url).toBe("https://wa.me/919876543210?text=Hello%20Patient");
    });

    it("strips formatting characters while preserving country code", () => {
      const url = buildWhatsAppUrl("+91 98765-43210", "Rx ready & verified");
      expect(url).toBe(
        "https://wa.me/919876543210?text=Rx%20ready%20%26%20verified",
      );
    });

    it("falls back to phone-less share link when phone is missing", () => {
      const url = buildWhatsAppUrl(undefined, "Reminder");
      expect(url).toBe("https://wa.me/?text=Reminder");
    });
  });

  describe("presets integrity", () => {
    it("contains valid Indian everyday medicine presets", () => {
      expect(INDIAN_COMMON_MEDICINES.length).toBeGreaterThanOrEqual(10);
      for (const med of INDIAN_COMMON_MEDICINES) {
        expect(med.medicineName.trim().length).toBeGreaterThan(0);
        expect(med.quantity).toBeGreaterThan(0);
      }
    });

    it("contains valid OPD Rx templates with diagnoses and medicines", () => {
      expect(RX_TEMPLATES.length).toBeGreaterThanOrEqual(4);
      for (const tpl of RX_TEMPLATES) {
        expect(tpl.primaryDiagnosis.trim().length).toBeGreaterThan(0);
        expect(tpl.medicines.length).toBeGreaterThan(0);
      }
    });
  });
});
