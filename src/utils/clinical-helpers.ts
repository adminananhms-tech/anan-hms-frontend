/**
 * File: clinical-helpers.ts
 *
 * Purpose:
 * Shared pure clinical utilities, Indian everyday medicine quick-pick presets,
 * one-click OPD prescription templates, and WhatsApp click-to-chat link builder.
 *
 * Why this file exists:
 * Doctors in busy Indian OPDs need 10-second prescription writing (BMI auto-calc,
 * drug presets, common Rx templates), and front-desk staff need zero-cost WhatsApp
 * reminders/receipts without pulling in external paid APIs or npm packages.
 *
 * Important:
 * - Medicine presets and templates are convenience starting points only; the doctor
 *   must always review and verify dosage/duration before saving or printing.
 * - Pure functions with zero side effects so they can be unit tested directly.
 *
 * Related features:
 * Consultations Room, Prescription Print Pad, Appointments Reminder, Billing Receipts.
 */

export interface PrescriptionMedicinePreset {
  medicineName: string;
  strength: string;
  dosage: string;
  frequency: string;
  duration: string;
  beforeAfterFood: string;
  quantity: number;
  instructions?: string;
}

export interface RxTemplatePreset {
  id: string;
  label: string;
  primaryDiagnosis: string;
  medicines: PrescriptionMedicinePreset[];
  notes?: string;
}

export interface BmiResult {
  value: string;
  category: "Underweight" | "Normal" | "Overweight" | "Obese";
}

/**
 * Everyday Indian OPD medicines for instant autocomplete & one-click fill.
 */
export const INDIAN_COMMON_MEDICINES: PrescriptionMedicinePreset[] = [
  { medicineName: "Paracetamol (Dolo)", strength: "650 mg", dosage: "1 Tab", frequency: "1-0-1", duration: "3 Days", beforeAfterFood: "After food", quantity: 6, instructions: "SOS for fever > 100°F" },
  { medicineName: "Pantoprazole (Pan)", strength: "40 mg", dosage: "1 Tab", frequency: "1-0-0", duration: "5 Days", beforeAfterFood: "Before food", quantity: 5, instructions: "Take 30 min before breakfast" },
  { medicineName: "Amoxicillin + Clavulanic Acid (Augmentin)", strength: "625 mg", dosage: "1 Tab", frequency: "1-0-1", duration: "5 Days", beforeAfterFood: "After food", quantity: 10 },
  { medicineName: "Azithromycin (Azithral)", strength: "500 mg", dosage: "1 Tab", frequency: "1-0-0", duration: "3 Days", beforeAfterFood: "After food", quantity: 3 },
  { medicineName: "Cetirizine", strength: "10 mg", dosage: "1 Tab", frequency: "0-0-1", duration: "5 Days", beforeAfterFood: "After food", quantity: 5, instructions: "May cause mild drowsiness" },
  { medicineName: "Montelukast + Levocetirizine (Montair LC)", strength: "10/5 mg", dosage: "1 Tab", frequency: "0-0-1", duration: "5 Days", beforeAfterFood: "After food", quantity: 5 },
  { medicineName: "Fexofenadine (Allegra)", strength: "120 mg", dosage: "1 Tab", frequency: "1-0-0", duration: "5 Days", beforeAfterFood: "After food", quantity: 5 },
  { medicineName: "Domperidone + Rabeprazole", strength: "30/20 mg", dosage: "1 Cap", frequency: "1-0-0", duration: "5 Days", beforeAfterFood: "Before food", quantity: 5 },
  { medicineName: "Aceclofenac + Paracetamol (Zerodol-P)", strength: "100/325 mg", dosage: "1 Tab", frequency: "1-0-1", duration: "3 Days", beforeAfterFood: "After food", quantity: 6 },
  { medicineName: "Ibuprofen + Paracetamol", strength: "400/325 mg", dosage: "1 Tab", frequency: "1-0-1", duration: "3 Days", beforeAfterFood: "After food", quantity: 6 },
  { medicineName: "ORS Sachet", strength: "21.8 g", dosage: "1 Sachet", frequency: "1-1-1", duration: "3 Days", beforeAfterFood: "No preference", quantity: 6, instructions: "Dissolve 1 sachet in 1L clean water" },
  { medicineName: "Vitamin B-Complex (Becosules)", strength: "Standard", dosage: "1 Cap", frequency: "0-1-0", duration: "10 Days", beforeAfterFood: "After food", quantity: 10 },
  { medicineName: "Vitamin D3 (Cholecalciferol)", strength: "60,000 IU", dosage: "1 Sachet", frequency: "Weekly", duration: "8 Weeks", beforeAfterFood: "After food", quantity: 8, instructions: "Take once weekly with milk" },
  { medicineName: "Metformin", strength: "500 mg", dosage: "1 Tab", frequency: "1-0-1", duration: "30 Days", beforeAfterFood: "After food", quantity: 60 },
  { medicineName: "Telmisartan (Telma)", strength: "40 mg", dosage: "1 Tab", frequency: "1-0-0", duration: "30 Days", beforeAfterFood: "No preference", quantity: 30, instructions: "Monitor BP regularly" },
  { medicineName: "Ambroxol + Guaifenesin Syrup", strength: "100 ml", dosage: "10 ml", frequency: "1-1-1", duration: "5 Days", beforeAfterFood: "After food", quantity: 1 },
];

/**
 * One-click Indian OPD starter prescription templates.
 */
export const RX_TEMPLATES: RxTemplatePreset[] = [
  {
    id: "viral-fever",
    label: "Viral Fever",
    primaryDiagnosis: "Acute Viral Fever",
    medicines: [
      { medicineName: "Paracetamol (Dolo)", strength: "650 mg", dosage: "1 Tab", frequency: "1-0-1", duration: "3 Days", beforeAfterFood: "After food", quantity: 6, instructions: "SOS for fever > 100°F" },
      { medicineName: "Pantoprazole (Pan)", strength: "40 mg", dosage: "1 Tab", frequency: "1-0-0", duration: "3 Days", beforeAfterFood: "Before food", quantity: 3 },
      { medicineName: "ORS Sachet", strength: "21.8 g", dosage: "1 Sachet", frequency: "1-0-1", duration: "3 Days", beforeAfterFood: "No preference", quantity: 4, instructions: "Maintain adequate oral hydration" },
    ],
    notes: "Adequate rest and warm fluids. Review immediately if fever persists > 3 days or rash/breathlessness develops.",
  },
  {
    id: "urti",
    label: "Cold & Cough",
    primaryDiagnosis: "Upper Respiratory Tract Infection (URTI)",
    medicines: [
      { medicineName: "Montelukast + Levocetirizine (Montair LC)", strength: "10/5 mg", dosage: "1 Tab", frequency: "0-0-1", duration: "5 Days", beforeAfterFood: "After food", quantity: 5 },
      { medicineName: "Paracetamol (Dolo)", strength: "650 mg", dosage: "1 Tab", frequency: "1-0-1", duration: "3 Days", beforeAfterFood: "After food", quantity: 6, instructions: "SOS for body ache or fever" },
      { medicineName: "Ambroxol + Guaifenesin Syrup", strength: "100 ml", dosage: "10 ml", frequency: "1-1-1", duration: "5 Days", beforeAfterFood: "After food", quantity: 1 },
    ],
    notes: "Steam inhalation twice daily and warm saline gargles. Avoid cold drinks.",
  },
  {
    id: "acidity",
    label: "Acidity / Gastritis",
    primaryDiagnosis: "Acute Gastritis / GERD",
    medicines: [
      { medicineName: "Domperidone + Rabeprazole", strength: "30/20 mg", dosage: "1 Cap", frequency: "1-0-0", duration: "7 Days", beforeAfterFood: "Before food", quantity: 7, instructions: "Take 30 min before breakfast" },
    ],
    notes: "Avoid spicy/oily food, tea/coffee on an empty stomach, and late-night meals.",
  },
  {
    id: "htn-fup",
    label: "BP Follow-up",
    primaryDiagnosis: "Essential Hypertension (Follow-up)",
    medicines: [
      { medicineName: "Telmisartan (Telma)", strength: "40 mg", dosage: "1 Tab", frequency: "1-0-0", duration: "30 Days", beforeAfterFood: "No preference", quantity: 30, instructions: "Do not skip daily dose" },
    ],
    notes: "Low-salt diet (<5g/day), 30 min brisk walk daily. Review in 1 month with home BP log.",
  },
];

/**
 * Function: calculateBmi
 *
 * Why:
 * Computes live BMI and standard WHO classification while entering vitals.
 *
 * Business rule:
 * Requires positive numeric weight (kg) and height (cm). Returns null for incomplete/invalid inputs.
 *
 * Important / Constraints:
 * Guards against extreme or zero values to avoid Infinity/NaN in clinical UI.
 */
export function calculateBmi(weightKg: string | number, heightCm: string | number): BmiResult | null {
  const w = typeof weightKg === "number" ? weightKg : parseFloat(weightKg);
  const hCm = typeof heightCm === "number" ? heightCm : parseFloat(heightCm);
  if (!Number.isFinite(w) || !Number.isFinite(hCm) || w <= 0 || hCm < 30 || hCm > 260 || w > 400) {
    return null;
  }
  const hM = hCm / 100;
  const bmi = w / (hM * hM);
  const category: BmiResult["category"] =
    bmi < 18.5 ? "Underweight" : bmi < 25 ? "Normal" : bmi < 30 ? "Overweight" : "Obese";
  return {
    value: bmi.toFixed(1),
    category,
  };
}

/**
 * Function: buildWhatsAppUrl
 *
 * Why:
 * Builds a zero-cost `wa.me` click-to-chat URL for sharing prescriptions, invoices,
 * and appointment reminders without requiring paid Meta API credentials.
 *
 * Business rule:
 * 10-digit Indian mobile numbers are automatically prefixed with country code `91`.
 * Falls back to `https://wa.me/?text=...` if the patient has no stored phone number.
 */
export function buildWhatsAppUrl(phone: string | null | undefined, message: string): string {
  const digits = (phone || "").replace(/\D/g, "");
  const normalizedPhone = digits.length === 10 ? `91${digits}` : digits;
  const encoded = encodeURIComponent(message);
  return normalizedPhone ? `https://wa.me/${normalizedPhone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}
