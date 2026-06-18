import type { SizeChart, SizeChartRow } from '@/types';

/** Fallback khi API chưa có bảng size (đồng bộ seed sc-default) */
export const FALLBACK_SIZE_CHART: SizeChart = {
  id: 'sc-default',
  slug: 'thien-nga-mac-dinh',
  name: 'Bảng size Thiên Nga',
  description: 'Đo cơ thể tại vị trí lớn nhất của ngực, eo, hông (đơn vị: cm).',
  rows: [
    { size: 'XS', bust: 80, waist: 62, hip: 86, heightMin: 155, heightMax: 162 },
    { size: 'S', bust: 84, waist: 66, hip: 90, heightMin: 158, heightMax: 165 },
    { size: 'M', bust: 88, waist: 70, hip: 94, heightMin: 162, heightMax: 168 },
    { size: 'L', bust: 92, waist: 74, hip: 98, heightMin: 165, heightMax: 172 },
    { size: 'XL', bust: 96, waist: 78, hip: 102, heightMin: 168, heightMax: 175 },
  ],
  isDefault: true,
};

export function formatHeightRange(row: SizeChartRow): string {
  if (row.heightMin === row.heightMax) return `${row.heightMin}`;
  return `${row.heightMin}–${row.heightMax}`;
}

export function sizeChartTableHeaders(): string[] {
  return ['Size', 'Ngực', 'Eo', 'Hông', 'Chiều cao'];
}

export function sizeChartToTableRows(chart: SizeChart): string[][] {
  return chart.rows.map((r) => [
    r.size,
    String(r.bust),
    String(r.waist),
    String(r.hip),
    formatHeightRange(r),
  ]);
}
