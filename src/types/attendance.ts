export interface WeekdaySchedule {
  enabled: boolean;
  start: string; // HH:MM
  end: string;   // HH:MM
}

export interface WorkShift {
  id: string;
  name: string;
  start: string; // HH:MM
  end: string;   // HH:MM
}

export interface DateScheduleOverride {
  dateIso: string; // YYYY-MM-DD
  start: string;   // HH:MM
  end: string;     // HH:MM
  note?: string;
}

export type ArrivalStyle = 'early' | 'normal' | 'close';

export interface TeacherProfile {
  id: string;
  noAc: string;
  nama: string;
  departemen: string;
  jabatan: string;
  arrivalStyle: ArrivalStyle;
  customShiftId?: string; // 'weekday' | WorkShift.id
  workDays?: number[]; // optional subset of 0..6 (Sun..Sat); undefined = follow full institution schedule
}

export interface SignatureConfig {
  leftLabel: string;
  leftRole: string;
  leftName: string;
  leftNip: string;
  rightLocationDate: string;
  rightRole: string;
  rightName: string;
  rightNip: string;
}

export interface HolidayRange {
  id: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
}

export interface ReportConfig {
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  holidaysEnabled?: boolean;
  holidayRanges?: HolidayRange[];
  holidays: string[]; // YYYY-MM-DD[]
  schedules: Record<number, WeekdaySchedule>; // 0=Sun..6=Sat
  workShifts: WorkShift[];
  dateOverrides: DateScheduleOverride[];
  arrivalMinBefore: number; // e.g. 40 minutes before start
  arrivalMaxBefore: number; // e.g. 5 minutes before start
  departureMinAfter: number; // e.g. 1 minute after end
  departureMaxAfter: number; // e.g. 14 minutes after end
  showExcelGrid: boolean;
  signature: SignatureConfig;
}

export interface AttendanceRow {
  dateIso: string;
  tanggal: string; // DD/MM/YYYY
  jadwalKerja: string; // "07:00 - 14:30"
  scheduleStartSec: number;
  scheduleEndSec: number;
  masuk: string; // "HH:MM:SS" or ""
  pulang: string; // "HH:MM:SS" or ""
  tm: boolean; // Tidak Masuk
  telatCount: number;
  pcCount: number;
  otCount: number;
  wtSec: number;
  attSec: number;
  keterangan: string;
}

export interface TeacherReport {
  teacher: TeacherProfile;
  rows: AttendanceRow[];
  summary: {
    jmlHari: number;
    totalTm: number;
    totalTelat: number;
    totalPc: number;
    totalOt: number;
    totalWtSec: number;
    totalAttSec: number;
  };
}

export interface InstitutionWorkspace {
  id: string;
  name: string;
  teachers: TeacherProfile[];
  config: ReportConfig;
  reports: TeacherReport[];
  updatedAt: string;
}
