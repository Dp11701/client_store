/** Số đo cơ thể khách nhập — đơn vị cm (Phase 0 schema) */

export interface BodyMeasurements {
  /** Chiều cao (cm) */
  height: number;
  /** Vòng ngực (cm) */
  bust: number;
  /** Vòng eo (cm) */
  waist: number;
  /** Vòng hông (cm) */
  hip: number;
}

export const MEASUREMENT_FIELDS = [
  { key: 'height' as const, label: 'Chiều cao', unit: 'cm', min: 140, max: 200 },
  { key: 'bust' as const, label: 'Vòng ngực', unit: 'cm', min: 70, max: 130 },
  { key: 'waist' as const, label: 'Vòng eo', unit: 'cm', min: 55, max: 120 },
  { key: 'hip' as const, label: 'Vòng hông', unit: 'cm', min: 75, max: 140 },
] as const;

export const EMPTY_MEASUREMENTS: BodyMeasurements = {
  height: 0,
  bust: 0,
  waist: 0,
  hip: 0,
};

export function isMeasurementsComplete(m: BodyMeasurements): boolean {
  return MEASUREMENT_FIELDS.every((f) => m[f.key] >= f.min && m[f.key] <= f.max);
}

export function parseMeasurements(input: Partial<BodyMeasurements>): BodyMeasurements {
  return {
    height: Number(input.height) || 0,
    bust: Number(input.bust) || 0,
    waist: Number(input.waist) || 0,
    hip: Number(input.hip) || 0,
  };
}
