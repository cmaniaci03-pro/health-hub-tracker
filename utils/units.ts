export type UnitSystem = "metric" | "imperial";

export const KM_TO_MILES = 0.621371;
export const KG_TO_LBS = 2.20462;
export const CM_PER_INCH = 2.54;

// ─── Distance ──────────────────────────────────────────────────────────────────

export function distanceUnit(sys: UnitSystem) { return sys === "imperial" ? "mi" : "km"; }

export function convertDistance(km: number, sys: UnitSystem) {
  return sys === "imperial" ? km * KM_TO_MILES : km;
}

export function fmtDistance(km: number, sys: UnitSystem, decimals = 2) {
  return `${convertDistance(km, sys).toFixed(decimals)} ${distanceUnit(sys)}`;
}

export function fmtDistanceShort(km: number, sys: UnitSystem) {
  return convertDistance(km, sys).toFixed(1);
}

// Input value user types → km for storage
export function inputToKm(val: number, sys: UnitSystem) {
  return sys === "imperial" ? val / KM_TO_MILES : val;
}

// ─── Pace ──────────────────────────────────────────────────────────────────────

export function paceUnit(sys: UnitSystem) { return sys === "imperial" ? "/mi" : "/km"; }

export function convertPace(minPerKm: number, sys: UnitSystem) {
  // pace stored as min/km → convert to min/mi if imperial
  return sys === "imperial" ? minPerKm / KM_TO_MILES : minPerKm;
}

export function fmtPace(minPerKm: number, sys: UnitSystem) {
  if (minPerKm <= 0) return "--";
  const pace = convertPace(minPerKm, sys);
  const mins = Math.floor(pace);
  const secs = Math.round((pace - mins) * 60);
  return `${mins}:${String(secs).padStart(2, "0")}${paceUnit(sys)}`;
}

// ─── Weight ────────────────────────────────────────────────────────────────────

export function weightUnit(sys: UnitSystem) { return sys === "imperial" ? "lbs" : "kg"; }

export function convertWeight(kg: number, sys: UnitSystem) {
  return sys === "imperial" ? kg * KG_TO_LBS : kg;
}

export function fmtWeight(kg: number, sys: UnitSystem, decimals = 1) {
  return `${convertWeight(kg, sys).toFixed(decimals)} ${weightUnit(sys)}`;
}

// Input value user types (in their unit) → kg for storage
export function inputToKg(val: number, sys: UnitSystem) {
  return sys === "imperial" ? val / KG_TO_LBS : val;
}

// ─── Height ───────────────────────────────────────────────────────────────────

export function fmtHeight(cm: number, sys: UnitSystem) {
  if (sys === "imperial") {
    const totalInches = cm / CM_PER_INCH;
    const feet = Math.floor(totalInches / 12);
    const inches = Math.round(totalInches % 12);
    return `${feet}′${inches}″`;
  }
  return `${cm} cm`;
}

export function heightLabel(sys: UnitSystem) { return sys === "imperial" ? "Height (in)" : "Height (cm)"; }

// cm ↔ display unit conversions for profile inputs
export function cmToDisplayHeight(cm: number, sys: UnitSystem) {
  return sys === "imperial" ? parseFloat((cm / CM_PER_INCH).toFixed(1)) : cm;
}
export function displayHeightToCm(val: number, sys: UnitSystem) {
  return sys === "imperial" ? Math.round(val * CM_PER_INCH) : val;
}
