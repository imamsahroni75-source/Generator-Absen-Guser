import {
  AttendanceRow,
  HolidayRange,
  ReportConfig,
  TeacherProfile,
  TeacherReport,
} from '../types/attendance';

export const DEFAULT_TEACHERS: TeacherProfile[] = [
  {
    id: 't-1',
    noAc: '001',
    nama: 'Siti Badiah, S.Pd.',
    departemen: 'MI Nurul Islam Gedangmas',
    jabatan: 'Kepala Madrasah',
    arrivalStyle: 'early',
  },
  {
    id: 't-2',
    noAc: '002',
    nama: 'Wusaturrohmah',
    departemen: 'MI Nurul Islam Gedangmas',
    jabatan: 'Guru Kelas MI',
    arrivalStyle: 'normal',
  },
  {
    id: 't-3',
    noAc: '003',
    nama: 'Ahmad Fauzi, S.Pd.I.',
    departemen: 'MI Nurul Islam Gedangmas',
    jabatan: 'Guru Kelas MI',
    arrivalStyle: 'early',
  },
  {
    id: 't-4',
    noAc: '004',
    nama: 'Nurul Hidayah, S.Pd.',
    departemen: 'MI Nurul Islam Gedangmas',
    jabatan: 'Guru Kelas MI',
    arrivalStyle: 'normal',
  },
  {
    id: 't-5',
    noAc: '005',
    nama: 'M. Sholehuddin, S.Pd.I.',
    departemen: 'MI Nurul Islam Gedangmas',
    jabatan: 'Guru Mapel PAI',
    arrivalStyle: 'close',
  },
  {
    id: 't-6',
    noAc: '006',
    nama: 'Umi Kulsum, S.Pd.',
    departemen: 'MI Nurul Islam Gedangmas',
    jabatan: 'Guru Kelas MI',
    arrivalStyle: 'normal',
  },
  {
    id: 't-7',
    noAc: '007',
    nama: 'Khoirul Anam, S.Pd.',
    departemen: 'MI Nurul Islam Gedangmas',
    jabatan: 'Guru PJOK',
    arrivalStyle: 'early',
  },
  {
    id: 't-8',
    noAc: '008',
    nama: 'Dewi Masithoh, S.Pd.',
    departemen: 'MI Nurul Islam Gedangmas',
    jabatan: 'Guru Kelas MI',
    arrivalStyle: 'close',
  },
  {
    id: 't-9',
    noAc: '009',
    nama: 'Abdul Malik, S.Pd.I.',
    departemen: 'MI Nurul Islam Gedangmas',
    jabatan: 'Guru Bahasa Arab',
    arrivalStyle: 'normal',
  },
  {
    id: 't-10',
    noAc: '010',
    nama: 'Lailatul Fitria, S.Pd.',
    departemen: 'MI Nurul Islam Gedangmas',
    jabatan: 'Guru Kelas MI',
    arrivalStyle: 'early',
  },
];

export const DEFAULT_WORK_SHIFTS = [
  { id: 'shift-reguler', name: 'Reguler (Senin–Kamis)', start: '07:00', end: '14:30' },
  { id: 'shift-jumat', name: 'Jumat Singkat', start: '07:00', end: '11:30' },
  { id: 'shift-sabtu', name: 'Sabtu Penuh', start: '07:00', end: '15:00' },
  { id: 'shift-tambahan', name: 'Jam Tambahan / Sore', start: '07:00', end: '16:00' },
];

export const DEFAULT_CONFIG: ReportConfig = {
  startDate: '2026-01-01',
  endDate: '2026-01-31',
  holidaysEnabled: true,
  holidayRanges: [
    { id: 'hol-default-1', startDate: '2026-01-01', endDate: '2026-01-03' },
    { id: 'hol-default-2', startDate: '2026-01-16', endDate: '2026-01-16' },
  ],
  holidays: ['2026-01-01', '2026-01-02', '2026-01-03', '2026-01-16'],
  schedules: {
    0: { enabled: false, start: '07:00', end: '14:30' }, // Minggu
    1: { enabled: true, start: '07:00', end: '14:30' },  // Senin
    2: { enabled: true, start: '07:00', end: '14:30' },  // Selasa
    3: { enabled: true, start: '07:00', end: '14:30' },  // Rabu
    4: { enabled: true, start: '07:00', end: '14:30' },  // Kamis
    5: { enabled: true, start: '07:00', end: '11:30' },  // Jumat
    6: { enabled: true, start: '07:00', end: '15:00' },  // Sabtu
  },
  workShifts: DEFAULT_WORK_SHIFTS,
  dateOverrides: [],
  arrivalMinBefore: 40,
  arrivalMaxBefore: 5,
  departureMinAfter: 1,
  departureMaxAfter: 14,
  showExcelGrid: false,
  signature: {
    leftLabel: 'Mengetahui,',
    leftRole: 'Pengawas Madrasah Kec. Randuagung',
    leftName: 'ROKHMAD, S.Ag, MA',
    leftNip: 'NIP. 197203172005011003',
    rightLocationDate: 'Lumajang, 02 Februari 2026',
    rightRole: 'Kepala MI. Nurul Islam Gedangmas',
    rightName: 'Siti Badiah, S.Pd.',
    rightNip: 'NIP. 197205032005012005',
  },
};

export function pad2(n: number): string {
  return String(Math.floor(Math.abs(n))).padStart(2, '0');
}

export function parseTimeToSeconds(timeStr: string): number | null {
  const cleaned = timeStr.trim().replace(/\./g, ':');
  const parts = cleaned.split(':').map((p) => Number(p));
  if (parts.length < 2 || parts.some((p) => Number.isNaN(p))) return null;
  const [h, m, s = 0] = parts;
  if (h < 0 || h > 23 || m < 0 || m > 59 || s < 0 || s > 59) return null;
  return h * 3600 + m * 60 + s;
}

export function formatSecondsColon(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
}

export function formatDurationDots(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${pad2(h)}.${pad2(m)}.${pad2(s)}`;
}

export function formatDateIndo(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export function formatPeriodLabel(startIso: string, endIso: string): string {
  return `${formatDateIndo(startIso)} - ${formatDateIndo(endIso)}`;
}

// Natural bell-curved random number in [0, 1] using average of 2 uniforms (triangular/natural spread)
function naturalUnitRandom(): number {
  return (Math.random() + Math.random()) / 2;
}

interface WorkingDayEntry {
  iso: string;
  dayOfWeek: number;
  start: string;
  end: string;
  note: string;
  isOverride: boolean;
}

export function getInstitutionEnabledDays(config: ReportConfig): number[] {
  const order = [1, 2, 3, 4, 5, 6, 0];
  return order.filter((dow) => Boolean(config.schedules[dow]?.enabled));
}

export function getTeacherWorkDays(
  teacher: TeacherProfile,
  config: ReportConfig
): number[] {
  const enabled = getInstitutionEnabledDays(config);
  if (!Array.isArray(teacher.workDays) || teacher.workDays.length === 0) {
    return enabled;
  }
  const enabledSet = new Set(enabled);
  const filtered = teacher.workDays.filter((d) => enabledSet.has(d));
  return filtered.length > 0 ? filtered : enabled;
}

export function expandHolidayRangesToDates(ranges: HolidayRange[]): string[] {
  const dateSet = new Set<string>();
  for (const range of ranges) {
    if (!range.startDate) continue;
    const rawStart = range.startDate;
    const rawEnd = range.endDate || range.startDate;
    const [startIso, endIso] =
      rawStart <= rawEnd ? [rawStart, rawEnd] : [rawEnd, rawStart];

    const start = new Date(`${startIso}T00:00:00`);
    const end = new Date(`${endIso}T00:00:00`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) continue;

    const cur = new Date(start);
    let guard = 0;
    while (cur <= end && guard < 366) {
      guard++;
      dateSet.add(
        `${cur.getFullYear()}-${pad2(cur.getMonth() + 1)}-${pad2(cur.getDate())}`
      );
      cur.setDate(cur.getDate() + 1);
    }
  }
  return Array.from(dateSet).sort();
}

export function compressDatesToHolidayRanges(dates: string[]): HolidayRange[] {
  const sorted = Array.from(new Set(dates.filter(Boolean))).sort();
  if (sorted.length === 0) return [];

  const ranges: HolidayRange[] = [];
  let rangeStart = sorted[0];
  let prev = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    const curr = sorted[i];
    const prevDate = new Date(`${prev}T00:00:00`);
    prevDate.setDate(prevDate.getDate() + 1);
    const nextExpected = `${prevDate.getFullYear()}-${pad2(
      prevDate.getMonth() + 1
    )}-${pad2(prevDate.getDate())}`;

    if (curr === nextExpected) {
      prev = curr;
    } else {
      ranges.push({
        id: `hol-${rangeStart}-${prev}`,
        startDate: rangeStart,
        endDate: prev,
      });
      rangeStart = curr;
      prev = curr;
    }
  }

  ranges.push({
    id: `hol-${rangeStart}-${prev}`,
    startDate: rangeStart,
    endDate: prev,
  });

  return ranges;
}

export function countRangeDays(startIso: string, endIso: string): number {
  const s = new Date(`${startIso}T00:00:00`);
  const e = new Date(`${(endIso || startIso)}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return 1;
  const diff = Math.round(Math.abs(e.getTime() - s.getTime()) / 86400000);
  return diff + 1;
}

function getWorkingDates(config: ReportConfig): WorkingDayEntry[] {
  const result: WorkingDayEntry[] = [];
  const start = new Date(`${config.startDate}T00:00:00`);
  const end = new Date(`${config.endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    return result;
  }

  const holidayDates =
    config.holidaysEnabled === false
      ? []
      : Array.isArray(config.holidayRanges)
        ? expandHolidayRangesToDates(config.holidayRanges)
        : config.holidays || [];
  const holidaySet = new Set(holidayDates);
  const overrideMap = new Map(
    (config.dateOverrides || []).map((o) => [o.dateIso, o])
  );

  const cur = new Date(start);
  let guard = 0;

  while (cur <= end && guard < 366) {
    guard++;
    const y = cur.getFullYear();
    const m = pad2(cur.getMonth() + 1);
    const d = pad2(cur.getDate());
    const iso = `${y}-${m}-${d}`;
    const dow = cur.getDay();
    const override = overrideMap.get(iso);

    if (override) {
      result.push({
        iso,
        dayOfWeek: dow,
        start: override.start,
        end: override.end,
        note: override.note || '',
        isOverride: true,
      });
    } else {
      const sched = config.schedules[dow];
      if (sched && sched.enabled && !holidaySet.has(iso)) {
        result.push({
          iso,
          dayOfWeek: dow,
          start: sched.start,
          end: sched.end,
          note: '',
          isOverride: false,
        });
      }
    }
    cur.setDate(cur.getDate() + 1);
  }

  return result;
}

function pickUniqueSecond(
  minSec: number,
  maxSec: number,
  usedSet: Set<number>,
  biasCenterRatio: number
): number {
  const low = Math.min(minSec, maxSec);
  const high = Math.max(minSec, maxSec);
  const span = Math.max(1, high - low);

  for (let attempt = 0; attempt < 30; attempt++) {
    // Mix triangular natural distribution with teacher's subtle habit center
    const r = naturalUnitRandom();
    const mixed = r * 0.72 + biasCenterRatio * 0.28;
    const jitter = (Math.random() - 0.5) * 0.14;
    const clamped = Math.min(1, Math.max(0, mixed + jitter));
    const candidate = Math.round(low + clamped * span);
    if (!usedSet.has(candidate)) {
      usedSet.add(candidate);
      return candidate;
    }
  }

  // Fallback linear scan if crowded
  const fallback = Math.round(low + Math.random() * span);
  usedSet.add(fallback);
  return fallback;
}

export function parseScheduleRange(
  jadwalKerja: string
): { startSec: number; endSec: number } | null {
  const parts = jadwalKerja.split('-').map((s) => s.trim());
  if (parts.length !== 2) return null;
  const s = parseTimeToSeconds(parts[0]);
  const e = parseTimeToSeconds(parts[1]);
  if (s === null || e === null || e < s) return null;
  return { startSec: s, endSec: e };
}

export function recalcRow(row: AttendanceRow): AttendanceRow {
  const parsedRange = parseScheduleRange(row.jadwalKerja);
  const scheduleStartSec = parsedRange ? parsedRange.startSec : row.scheduleStartSec;
  const scheduleEndSec = parsedRange ? parsedRange.endSec : row.scheduleEndSec;

  if (row.tm) {
    return {
      ...row,
      scheduleStartSec,
      scheduleEndSec,
      masuk: '',
      pulang: '',
      telatCount: 0,
      pcCount: 0,
      otCount: 0,
      wtSec: 0,
      attSec: 0,
    };
  }

  const masukSec = parseTimeToSeconds(row.masuk);
  const pulangSec = parseTimeToSeconds(row.pulang);
  const wtSec = Math.max(0, scheduleEndSec - scheduleStartSec);

  if (masukSec === null || pulangSec === null) {
    return {
      ...row,
      scheduleStartSec,
      scheduleEndSec,
      wtSec,
      attSec: 0,
      telatCount: 0,
      pcCount: 0,
    };
  }

  const attSec = Math.max(0, pulangSec - masukSec);
  const telatCount = masukSec > scheduleStartSec ? 1 : 0;
  const pcCount = pulangSec < scheduleEndSec ? 1 : 0;

  return {
    ...row,
    scheduleStartSec,
    scheduleEndSec,
    masuk: formatSecondsColon(masukSec),
    pulang: formatSecondsColon(pulangSec),
    wtSec,
    attSec,
    telatCount,
    pcCount,
  };
}

export function summarizeRows(rows: AttendanceRow[]): TeacherReport['summary'] {
  let jmlHari = 0;
  let totalTm = 0;
  let totalTelat = 0;
  let totalPc = 0;
  let totalOt = 0;
  let totalWtSec = 0;
  let totalAttSec = 0;

  for (const r of rows) {
    if (r.tm) {
      totalTm += 1;
    } else {
      jmlHari += 1;
      totalTelat += r.telatCount;
      totalPc += r.pcCount;
      totalOt += r.otCount;
      totalWtSec += r.wtSec;
      totalAttSec += r.attSec;
    }
  }

  return {
    jmlHari,
    totalTm,
    totalTelat,
    totalPc,
    totalOt,
    totalWtSec,
    totalAttSec,
  };
}

export function generateBatchReports(
  teachers: TeacherProfile[],
  config: ReportConfig
): TeacherReport[] {
  const workingDates = getWorkingDates(config);

  // Track used arrival/departure seconds per date across all 10 teachers
  // so no two teachers ever share identical timestamps on the same day.
  const usedArrivalPerDate = new Map<string, Set<number>>();
  const usedDeparturePerDate = new Map<string, Set<number>>();

  for (const d of workingDates) {
    usedArrivalPerDate.set(d.iso, new Set());
    usedDeparturePerDate.set(d.iso, new Set());
  }

  return teachers.map((teacher) => {
    const arrivalBias =
      teacher.arrivalStyle === 'early'
        ? 0.25
        : teacher.arrivalStyle === 'close'
          ? 0.78
          : 0.52;

    const departureBias =
      teacher.arrivalStyle === 'early'
        ? 0.6
        : teacher.arrivalStyle === 'close'
          ? 0.35
          : 0.48;

    const customShift =
      teacher.customShiftId && teacher.customShiftId !== 'weekday'
        ? (config.workShifts || []).find((s) => s.id === teacher.customShiftId)
        : undefined;

    const teacherDaySet = new Set(getTeacherWorkDays(teacher, config));
    const teacherDates = workingDates.filter(
      (entry) => entry.isOverride || teacherDaySet.has(entry.dayOfWeek)
    );

    const rows: AttendanceRow[] = teacherDates.map((entry) => {
      const shiftStart = customShift ? customShift.start : entry.start;
      const shiftEnd = customShift ? customShift.end : entry.end;
      const startSec = parseTimeToSeconds(shiftStart) ?? 7 * 3600;
      const endSec = parseTimeToSeconds(shiftEnd) ?? 14 * 3600 + 30 * 60;

      const minArrivalSec = Math.max(0, startSec - config.arrivalMinBefore * 60);
      const maxArrivalSec = Math.max(
        minArrivalSec + 60,
        startSec - config.arrivalMaxBefore * 60
      );

      const minDepSec = endSec + config.departureMinAfter * 60;
      const maxDepSec = Math.max(
        minDepSec + 60,
        endSec + config.departureMaxAfter * 60
      );

      const usedArr = usedArrivalPerDate.get(entry.iso)!;
      const usedDep = usedDeparturePerDate.get(entry.iso)!;

      const masukSec = pickUniqueSecond(
        minArrivalSec,
        maxArrivalSec,
        usedArr,
        arrivalBias
      );
      const pulangSec = pickUniqueSecond(
        minDepSec,
        maxDepSec,
        usedDep,
        departureBias
      );

      const rawRow: AttendanceRow = {
        dateIso: entry.iso,
        tanggal: formatDateIndo(entry.iso),
        jadwalKerja: `${shiftStart} - ${shiftEnd}`,
        scheduleStartSec: startSec,
        scheduleEndSec: endSec,
        masuk: formatSecondsColon(masukSec),
        pulang: formatSecondsColon(pulangSec),
        tm: false,
        telatCount: 0,
        pcCount: 0,
        otCount: 0,
        wtSec: endSec - startSec,
        attSec: pulangSec - masukSec,
        keterangan: entry.note,
      };

      return recalcRow(rawRow);
    });

    return {
      teacher,
      rows,
      summary: summarizeRows(rows),
    };
  });
}

export function regenerateSingleReport(
  teacher: TeacherProfile,
  existingReports: TeacherReport[],
  config: ReportConfig
): TeacherReport {
  const workingDates = getWorkingDates(config);
  const arrivalBias =
    teacher.arrivalStyle === 'early'
      ? 0.25
      : teacher.arrivalStyle === 'close'
        ? 0.78
        : 0.52;

  const customShift =
    teacher.customShiftId && teacher.customShiftId !== 'weekday'
      ? (config.workShifts || []).find((s) => s.id === teacher.customShiftId)
      : undefined;

  const otherReports = existingReports.filter(
    (r) => r.teacher.id !== teacher.id
  );

  const teacherDaySet = new Set(getTeacherWorkDays(teacher, config));
  const teacherDates = workingDates.filter(
    (entry) => entry.isOverride || teacherDaySet.has(entry.dayOfWeek)
  );

  const rows: AttendanceRow[] = teacherDates.map((entry) => {
    const shiftStart = customShift ? customShift.start : entry.start;
    const shiftEnd = customShift ? customShift.end : entry.end;
    const startSec = parseTimeToSeconds(shiftStart) ?? 7 * 3600;
    const endSec = parseTimeToSeconds(shiftEnd) ?? 14 * 3600 + 30 * 60;

    const usedArr = new Set<number>();
    const usedDep = new Set<number>();
    for (const rep of otherReports) {
      const match = rep.rows.find((r) => r.dateIso === entry.iso);
      if (match) {
        const ms = parseTimeToSeconds(match.masuk);
        const ps = parseTimeToSeconds(match.pulang);
        if (ms !== null) usedArr.add(ms);
        if (ps !== null) usedDep.add(ps);
      }
    }

    const minArrivalSec = Math.max(0, startSec - config.arrivalMinBefore * 60);
    const maxArrivalSec = Math.max(
      minArrivalSec + 60,
      startSec - config.arrivalMaxBefore * 60
    );
    const minDepSec = endSec + config.departureMinAfter * 60;
    const maxDepSec = Math.max(
      minDepSec + 60,
      endSec + config.departureMaxAfter * 60
    );

    const masukSec = pickUniqueSecond(
      minArrivalSec,
      maxArrivalSec,
      usedArr,
      arrivalBias
    );
    const pulangSec = pickUniqueSecond(minDepSec, maxDepSec, usedDep, 0.5);

    return recalcRow({
      dateIso: entry.iso,
      tanggal: formatDateIndo(entry.iso),
      jadwalKerja: `${shiftStart} - ${shiftEnd}`,
      scheduleStartSec: startSec,
      scheduleEndSec: endSec,
      masuk: formatSecondsColon(masukSec),
      pulang: formatSecondsColon(pulangSec),
      tm: false,
      telatCount: 0,
      pcCount: 0,
      otCount: 0,
      wtSec: endSec - startSec,
      attSec: pulangSec - masukSec,
      keterangan: entry.note,
    });
  });

  return {
    teacher,
    rows,
    summary: summarizeRows(rows),
  };
}

export interface NewInstitutionInput {
  name: string;
  city: string;
  defaultJabatan: string;
  teacherCount: number;
  rightRole: string;
  rightName: string;
  rightNip: string;
  leftLabel: string;
  leftRole: string;
  leftName: string;
  leftNip: string;
  baseConfig?: ReportConfig;
}

export function createInstitutionWorkspace(
  input: NewInstitutionInput
): {
  id: string;
  name: string;
  teachers: TeacherProfile[];
  config: ReportConfig;
  reports: TeacherReport[];
  updatedAt: string;
} {
  const styles: TeacherProfile['arrivalStyle'][] = ['early', 'normal', 'close'];
  const count = Math.min(50, Math.max(1, input.teacherCount || 10));
  const instName = input.name.trim() || 'Lembaga Baru';
  const baseCfg = input.baseConfig || DEFAULT_CONFIG;

  const teachers: TeacherProfile[] = Array.from({ length: count }, (_, idx) => ({
    id: `t-${Date.now()}-${idx}`,
    noAc: String(idx + 1).padStart(3, '0'),
    nama: `Guru ${idx + 1}`,
    departemen: instName,
    jabatan: input.defaultJabatan.trim() || 'Guru',
    arrivalStyle: styles[idx % styles.length],
  }));

  const dateStr = baseCfg.signature.rightLocationDate.includes(',')
    ? baseCfg.signature.rightLocationDate.split(',').slice(1).join(',').trim()
    : '02 Februari 2026';

  const config: ReportConfig = {
    ...baseCfg,
    schedules: { ...baseCfg.schedules },
    holidaysEnabled: baseCfg.holidaysEnabled ?? true,
    holidayRanges: (
      baseCfg.holidayRanges ?? compressDatesToHolidayRanges(baseCfg.holidays || [])
    ).map((r) => ({ ...r })),
    holidays: [...baseCfg.holidays],
    workShifts: [...(baseCfg.workShifts || DEFAULT_WORK_SHIFTS)],
    dateOverrides: [...(baseCfg.dateOverrides || [])],
    signature: {
      leftLabel: input.leftLabel.trim() || 'Mengetahui,',
      leftRole: input.leftRole.trim(),
      leftName: input.leftName.trim(),
      leftNip: input.leftNip.trim(),
      rightLocationDate: `${input.city.trim() || 'Kota'}, ${dateStr}`,
      rightRole: input.rightRole.trim() || `Kepala ${instName}`,
      rightName: input.rightName.trim() || 'Nama Pimpinan',
      rightNip: input.rightNip.trim(),
    },
  };

  return {
    id: `inst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: instName,
    teachers,
    config,
    reports: generateBatchReports(teachers, config),
    updatedAt: new Date().toISOString(),
  };
}
