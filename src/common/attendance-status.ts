export const ATTENDANCE_STATUSES = [
  'Present',
  'Late',
  'Absent',
  'MC',
  'Off Day',
  'Half-day',
] as const;

export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export function computeDaysWorked(records: Array<{ status: string }>): number {
  return records.reduce((sum, r) => {
    if (r.status === 'Present' || r.status === 'Late') return sum + 1;
    if (r.status === 'Half-day') return sum + 0.5;
    return sum;
  }, 0);
}
