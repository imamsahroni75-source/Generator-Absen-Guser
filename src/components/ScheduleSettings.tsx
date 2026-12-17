import React, { useState } from 'react';
import { Calendar, Plus, Trash2, X, Clock } from 'lucide-react';
import { HolidayRange, ReportConfig, WorkShift } from '../types/attendance';
import {
  compressDatesToHolidayRanges,
  countRangeDays,
  expandHolidayRangesToDates,
  formatDateIndo,
  pad2,
  parseTimeToSeconds,
} from '../utils/attendanceGenerator';

interface ScheduleSettingsProps {
  config: ReportConfig;
  onChangeConfig: (next: ReportConfig) => void;
  onApplyAndRegenerate: () => void;
}

const DAY_NAMES = [
  { dow: 1, label: 'Senin' },
  { dow: 2, label: 'Selasa' },
  { dow: 3, label: 'Rabu' },
  { dow: 4, label: 'Kamis' },
  { dow: 5, label: 'Jumat' },
  { dow: 6, label: 'Sabtu' },
  { dow: 0, label: 'Minggu' },
];

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function addMinutesToTimeStr(hhmm: string, deltaMin: number): string {
  const sec = parseTimeToSeconds(hhmm) ?? 7 * 3600;
  const nextSec = Math.min(23 * 3600 + 59 * 60, Math.max(0, sec + deltaMin * 60));
  const h = Math.floor(nextSec / 3600);
  const m = Math.floor((nextSec % 3600) / 60);
  return `${pad2(h)}:${pad2(m)}`;
}

export const ScheduleSettings: React.FC<ScheduleSettingsProps> = ({
  config,
  onChangeConfig,
  onApplyAndRegenerate,
}) => {
  const [holidayStart, setHolidayStart] = useState('');
  const [holidayEnd, setHolidayEnd] = useState('');
  const [quickYear, setQuickYear] = useState(
    Number(config.startDate.slice(0, 4)) || 2026
  );

  // Add new WorkShift form
  const [newShiftName, setNewShiftName] = useState('');
  const [newShiftStart, setNewShiftStart] = useState('07:00');
  const [newShiftEnd, setNewShiftEnd] = useState('15:30');

  // Add date-specific override/extra working day
  const [overrideDate, setOverrideDate] = useState('');
  const [overrideStart, setOverrideStart] = useState('07:00');
  const [overrideEnd, setOverrideEnd] = useState('16:00');
  const [overrideNote, setOverrideNote] = useState('');

  const holidaysEnabled = config.holidaysEnabled !== false;
  const holidayRanges: HolidayRange[] = Array.isArray(config.holidayRanges)
    ? config.holidayRanges
    : compressDatesToHolidayRanges(config.holidays || []);
  const expandedHolidayDates = expandHolidayRangesToDates(holidayRanges);

  const selectMonthPreset = (monthIdx: number) => {
    const start = `${quickYear}-${pad2(monthIdx + 1)}-01`;
    const lastDay = new Date(quickYear, monthIdx + 1, 0).getDate();
    const end = `${quickYear}-${pad2(monthIdx + 1)}-${pad2(lastDay)}`;

    const nextMonthDate = new Date(quickYear, monthIdx + 1, 2);
    const sigMonth = MONTHS_ID[nextMonthDate.getMonth()];
    const sigYear = nextMonthDate.getFullYear();
    const currentCity =
      config.signature.rightLocationDate.split(',')[0]?.trim() || 'Lumajang';

    onChangeConfig({
      ...config,
      startDate: start,
      endDate: end,
      signature: {
        ...config.signature,
        rightLocationDate: `${currentCity}, 02 ${sigMonth} ${sigYear}`,
      },
    });
  };

  const toggleHolidaysEnabled = (enabled: boolean) => {
    onChangeConfig({
      ...config,
      holidaysEnabled: enabled,
      holidayRanges,
      holidays: expandedHolidayDates,
    });
  };

  const addHolidayRange = () => {
    if (!holidayStart) return;
    const rawEnd = holidayEnd || holidayStart;
    const [startDate, endDate] =
      holidayStart <= rawEnd
        ? [holidayStart, rawEnd]
        : [rawEnd, holidayStart];

    const duplicate = holidayRanges.some(
      (r) => r.startDate === startDate && r.endDate === endDate
    );
    if (duplicate) {
      setHolidayStart('');
      setHolidayEnd('');
      return;
    }

    const nextRanges: HolidayRange[] = [
      ...holidayRanges,
      {
        id: `hol-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        startDate,
        endDate,
      },
    ].sort((a, b) => a.startDate.localeCompare(b.startDate));

    onChangeConfig({
      ...config,
      holidaysEnabled: true,
      holidayRanges: nextRanges,
      holidays: expandHolidayRangesToDates(nextRanges),
    });
    setHolidayStart('');
    setHolidayEnd('');
  };

  const removeHolidayRange = (id: string) => {
    const nextRanges = holidayRanges.filter((r) => r.id !== id);
    onChangeConfig({
      ...config,
      holidayRanges: nextRanges,
      holidays: expandHolidayRangesToDates(nextRanges),
    });
  };

  const clearAllHolidays = () => {
    onChangeConfig({
      ...config,
      holidayRanges: [],
      holidays: [],
    });
  };

  const updateDaySchedule = (
    dow: number,
    patch: Partial<{ enabled: boolean; start: string; end: string }>
  ) => {
    onChangeConfig({
      ...config,
      schedules: {
        ...config.schedules,
        [dow]: { ...config.schedules[dow], ...patch },
      },
    });
  };

  const extendAllActiveDays = (deltaMin: number) => {
    const nextSchedules = { ...config.schedules };
    for (const { dow } of DAY_NAMES) {
      if (nextSchedules[dow]?.enabled) {
        nextSchedules[dow] = {
          ...nextSchedules[dow],
          end: addMinutesToTimeStr(nextSchedules[dow].end, deltaMin),
        };
      }
    }
    onChangeConfig({ ...config, schedules: nextSchedules });
  };

  const addWorkShift = () => {
    const name = newShiftName.trim() || `Jam Kerja ${newShiftStart} - ${newShiftEnd}`;
    const nextShift: WorkShift = {
      id: `shift-${Date.now()}`,
      name,
      start: newShiftStart,
      end: newShiftEnd,
    };
    onChangeConfig({
      ...config,
      workShifts: [...(config.workShifts || []), nextShift],
    });
    setNewShiftName('');
  };

  const removeWorkShift = (id: string) => {
    onChangeConfig({
      ...config,
      workShifts: (config.workShifts || []).filter((s) => s.id !== id),
    });
  };

  const applyShiftToWeekdays = (shift: WorkShift) => {
    const nextSchedules = { ...config.schedules };
    for (const { dow } of DAY_NAMES) {
      if (nextSchedules[dow]?.enabled) {
        nextSchedules[dow] = {
          ...nextSchedules[dow],
          start: shift.start,
          end: shift.end,
        };
      }
    }
    onChangeConfig({ ...config, schedules: nextSchedules });
  };

  const addDateOverride = () => {
    if (!overrideDate) return;
    const filtered = (config.dateOverrides || []).filter(
      (o) => o.dateIso !== overrideDate
    );
    const next = [
      ...filtered,
      {
        dateIso: overrideDate,
        start: overrideStart,
        end: overrideEnd,
        note: overrideNote.trim(),
      },
    ].sort((a, b) => a.dateIso.localeCompare(b.dateIso));

    onChangeConfig({
      ...config,
      dateOverrides: next,
    });
    setOverrideDate('');
    setOverrideNote('');
  };

  const removeDateOverride = (dateIso: string) => {
    onChangeConfig({
      ...config,
      dateOverrides: (config.dateOverrides || []).filter(
        (o) => o.dateIso !== dateIso
      ),
    });
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Pengaturan Periode, Jam Kerja & Tanda Tangan
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tambah atau ubah jam kerja harian, buat pilihan shift jam kerja baru, tambahkan jam kerja di tanggal tertentu, dan atur penandatangan laporan.
          </p>
        </div>
        <button
          type="button"
          onClick={onApplyAndRegenerate}
          className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Simpan & Acak Ulang Laporan
        </button>
      </div>

      {/* Period & Holidays */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Periode Laporan
            </h2>
            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-500">Tahun:</label>
              <input
                type="number"
                value={quickYear}
                onChange={(e) => setQuickYear(Number(e.target.value) || 2026)}
                className="w-20 text-xs font-mono-tabular px-2 py-1 border border-slate-300 rounded"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Tanggal Mulai
              </label>
              <input
                type="date"
                value={config.startDate}
                onChange={(e) =>
                  onChangeConfig({ ...config, startDate: e.target.value })
                }
                className="w-full text-sm font-mono-tabular px-3 py-1.5 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Tanggal Selesai
              </label>
              <input
                type="date"
                value={config.endDate}
                onChange={(e) =>
                  onChangeConfig({ ...config, endDate: e.target.value })
                }
                className="w-full text-sm font-mono-tabular px-3 py-1.5 border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-600 mb-2">
              Pilih Cepat Satu Bulan Penuh ({quickYear})
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {MONTHS_ID.map((mName, idx) => (
                <button
                  key={mName}
                  type="button"
                  onClick={() => selectMonthPreset(idx)}
                  className="px-2 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded hover:bg-teal-50 hover:border-teal-300 hover:text-teal-900 transition-colors cursor-pointer"
                >
                  {mName.slice(0, 3)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Holidays (Optional Date Range) */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Hari Libur / Tanggal Merah (Opsional)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {holidaysEnabled
                  ? expandedHolidayDates.length > 0
                    ? `${expandedHolidayDates.length} tanggal dikecualikan dari jadwal kerja`
                    : 'Opsional — biarkan kosong jika tidak ada hari libur tambahan'
                  : 'Nonaktif — semua hari kerja aktif dihitung masuk'}
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={holidaysEnabled}
                onChange={(e) => toggleHolidaysEnabled(e.target.checked)}
                className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
              <span>Aktifkan</span>
            </label>
          </div>

          {holidaysEnabled ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Dari Tanggal
                  </label>
                  <input
                    type="date"
                    value={holidayStart}
                    onChange={(e) => {
                      const val = e.target.value;
                      setHolidayStart(val);
                      if (holidayEnd && val && holidayEnd < val) {
                        setHolidayEnd(val);
                      }
                    }}
                    className="w-full text-xs font-mono-tabular px-2.5 py-1.5 border border-slate-300 rounded-md"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Sampai Tanggal (opsional)
                  </label>
                  <input
                    type="date"
                    value={holidayEnd}
                    min={holidayStart || undefined}
                    onChange={(e) => setHolidayEnd(e.target.value)}
                    className="w-full text-xs font-mono-tabular px-2.5 py-1.5 border border-slate-300 rounded-md"
                  />
                </div>
                <div className="sm:col-span-4">
                  <button
                    type="button"
                    disabled={!holidayStart}
                    onClick={addHolidayRange}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-800 rounded-md hover:bg-slate-900 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah Libur
                  </button>
                </div>
              </div>

              <div className="border border-slate-200 rounded-md divide-y divide-slate-100 max-h-40 overflow-y-auto">
                {holidayRanges.length === 0 ? (
                  <div className="p-3 text-xs text-slate-500 text-center">
                    Tidak ada hari libur tambahan (hanya hari nonaktif seperti Minggu yang libur).
                  </div>
                ) : (
                  holidayRanges.map((range) => {
                    const isSingle =
                      !range.endDate || range.startDate === range.endDate;
                    const daysCount = countRangeDays(
                      range.startDate,
                      range.endDate
                    );
                    return (
                      <div
                        key={range.id}
                        className="flex items-center justify-between px-3 py-1.5 text-xs"
                      >
                        <div className="flex items-center gap-2 font-mono-tabular text-slate-700 min-w-0">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">
                            {isSingle
                              ? formatDateIndo(range.startDate)
                              : `${formatDateIndo(range.startDate)} s/d ${formatDateIndo(
                                  range.endDate
                                )}`}
                          </span>
                          <span className="text-[11px] text-slate-400 font-sans shrink-0">
                            · {daysCount} hari
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeHolidayRange(range.id)}
                          className="text-slate-400 hover:text-rose-600 p-0.5 cursor-pointer shrink-0"
                          title="Hapus rentang hari libur"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              {holidayRanges.length > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={clearAllHolidays}
                    className="text-xs text-slate-500 hover:text-rose-600 cursor-pointer"
                  >
                    Kosongkan semua libur
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="border border-dashed border-slate-200 rounded-md p-4 text-xs text-slate-500 text-center">
              Pengaturan hari libur tambahan sedang dinonaktifkan. Centang{' '}
              <span className="font-medium text-slate-700">Aktifkan</span> di atas jika ingin mengecualikan tanggal libur tertentu.
            </div>
          )}
        </div>
      </div>

      {/* Weekday Schedules & Custom Date Overrides */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Jadwal Jam Kerja Mingguan
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => extendAllActiveDays(30)}
                className="px-2 py-1 text-[11px] font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded hover:bg-teal-100 cursor-pointer"
                title="Tambah 30 menit jam pulang di semua hari aktif"
              >
                +30 Menit Semua
              </button>
              <button
                type="button"
                onClick={() => extendAllActiveDays(60)}
                className="px-2 py-1 text-[11px] font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded hover:bg-teal-100 cursor-pointer"
                title="Tambah 1 jam pulang di semua hari aktif"
              >
                +1 Jam Semua
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {DAY_NAMES.map(({ dow, label }) => {
              const sched = config.schedules[dow];
              return (
                <div
                  key={dow}
                  className="py-2 flex items-center justify-between gap-2"
                >
                  <label className="flex items-center gap-2 text-sm text-slate-800 w-24 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sched.enabled}
                      onChange={(e) =>
                        updateDaySchedule(dow, { enabled: e.target.checked })
                      }
                      className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                    />
                    <span className={sched.enabled ? 'font-medium' : 'text-slate-400'}>
                      {label}
                    </span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="time"
                      disabled={!sched.enabled}
                      value={sched.start}
                      onChange={(e) =>
                        updateDaySchedule(dow, { start: e.target.value })
                      }
                      className="text-xs font-mono-tabular px-2 py-1 border border-slate-300 rounded disabled:bg-slate-100 disabled:text-slate-400"
                    />
                    <span className="text-xs text-slate-400">-</span>
                    <input
                      type="time"
                      disabled={!sched.enabled}
                      value={sched.end}
                      onChange={(e) =>
                        updateDaySchedule(dow, { end: e.target.value })
                      }
                      className="text-xs font-mono-tabular px-2 py-1 border border-slate-300 rounded disabled:bg-slate-100 disabled:text-slate-400"
                    />
                    <button
                      type="button"
                      disabled={!sched.enabled}
                      onClick={() =>
                        updateDaySchedule(dow, {
                          end: addMinutesToTimeStr(sched.end, 30),
                        })
                      }
                      className="px-1.5 py-1 text-[11px] font-medium text-slate-600 bg-slate-100 rounded hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
                      title="Tambah 30 menit jam pulang"
                    >
                      +30m
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Add Shift / Work Hours Preset */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Tambah Daftar Jam Kerja (Shift)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Buat jam kerja baru lalu terapkan ke semua hari kerja atau pilih per guru di menu Daftar Guru.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={newShiftName}
              onChange={(e) => setNewShiftName(e.target.value)}
              placeholder="Nama jam kerja (cth: Ekstrakurikuler)"
              className="sm:col-span-5 text-xs px-2.5 py-1.5 border border-slate-300 rounded-md"
            />
            <input
              type="time"
              value={newShiftStart}
              onChange={(e) => setNewShiftStart(e.target.value)}
              className="sm:col-span-2 text-xs font-mono-tabular px-2 py-1.5 border border-slate-300 rounded-md"
            />
            <input
              type="time"
              value={newShiftEnd}
              onChange={(e) => setNewShiftEnd(e.target.value)}
              className="sm:col-span-2 text-xs font-mono-tabular px-2 py-1.5 border border-slate-300 rounded-md"
            />
            <button
              type="button"
              onClick={addWorkShift}
              className="sm:col-span-3 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-teal-700 rounded-md hover:bg-teal-800 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah
            </button>
          </div>

          <div className="border border-slate-200 rounded-md divide-y divide-slate-100 max-h-56 overflow-y-auto">
            {(config.workShifts || []).map((shift) => (
              <div
                key={shift.id}
                className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-medium text-slate-800 truncate">
                    {shift.name}
                  </div>
                  <div className="text-[11px] font-mono-tabular text-slate-500">
                    {shift.start} - {shift.end}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => applyShiftToWeekdays(shift)}
                    className="px-2 py-1 text-[11px] font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded hover:bg-teal-100 cursor-pointer"
                  >
                    Terapkan ke Jadwal
                  </button>
                  <button
                    type="button"
                    onClick={() => removeWorkShift(shift.id)}
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    title="Hapus jam kerja"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Date-specific extra working day / custom hours + Randomization Window */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Tambah Jam Kerja Tanggal Khusus / Hari Tambahan
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tambahkan tanggal masuk baru (termasuk hari Minggu/libur) atau ubah jam kerja khusus pada tanggal tertentu.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <input
              type="date"
              value={overrideDate}
              onChange={(e) => setOverrideDate(e.target.value)}
              className="col-span-2 text-xs font-mono-tabular px-2.5 py-1.5 border border-slate-300 rounded-md"
            />
            <input
              type="time"
              value={overrideStart}
              onChange={(e) => setOverrideStart(e.target.value)}
              className="text-xs font-mono-tabular px-2 py-1.5 border border-slate-300 rounded-md"
            />
            <input
              type="time"
              value={overrideEnd}
              onChange={(e) => setOverrideEnd(e.target.value)}
              className="text-xs font-mono-tabular px-2 py-1.5 border border-slate-300 rounded-md"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={overrideNote}
              onChange={(e) => setOverrideNote(e.target.value)}
              placeholder="Keterangan opsional (cth: Rapat / Kegiatan)"
              className="flex-1 text-xs px-2.5 py-1.5 border border-slate-300 rounded-md"
            />
            <button
              type="button"
              onClick={addDateOverride}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-800 rounded-md hover:bg-slate-900 cursor-pointer whitespace-nowrap"
            >
              <Clock className="w-3.5 h-3.5" />
              Tambah Tanggal
            </button>
          </div>

          <div className="border border-slate-200 rounded-md divide-y divide-slate-100 max-h-36 overflow-y-auto">
            {(config.dateOverrides || []).length === 0 ? (
              <div className="p-3 text-xs text-slate-500 text-center">
                Belum ada jam kerja tanggal khusus.
              </div>
            ) : (
              (config.dateOverrides || []).map((ov) => (
                <div
                  key={ov.dateIso}
                  className="flex items-center justify-between px-3 py-1.5 text-xs"
                >
                  <div className="font-mono-tabular text-slate-700">
                    <span className="font-semibold">
                      {formatDateIndo(ov.dateIso)}
                    </span>
                    <span className="mx-2 text-slate-300">·</span>
                    <span>
                      {ov.start} - {ov.end}
                    </span>
                    {ov.note && (
                      <span className="ml-2 text-slate-500 font-sans">
                        ({ov.note})
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeDateOverride(ov.dateIso)}
                    className="text-slate-400 hover:text-rose-600 p-0.5 cursor-pointer"
                    title="Hapus tanggal khusus"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Rentang Variasi Menit & Detik Alami
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Menentukan batas menit kedatangan sebelum jam masuk dan kepulangan sesudah jam pulang. Detik (00–59) diacak otomatis dan dijamin berbeda antar guru.
            </p>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Masuk Paling Awal (menit sblm)
                </label>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={config.arrivalMinBefore}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      arrivalMinBefore: Math.max(1, Number(e.target.value) || 40),
                    })
                  }
                  className="w-full text-sm font-mono-tabular px-3 py-1.5 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Masuk Paling Akhir (menit sblm)
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={config.arrivalMaxBefore}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      arrivalMaxBefore: Math.max(0, Number(e.target.value) || 5),
                    })
                  }
                  className="w-full text-sm font-mono-tabular px-3 py-1.5 border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Pulang Paling Cepat (menit ssdh)
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={config.departureMinAfter}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      departureMinAfter: Math.max(0, Number(e.target.value) || 1),
                    })
                  }
                  className="w-full text-sm font-mono-tabular px-3 py-1.5 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Pulang Paling Lambat (menit ssdh)
                </label>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={config.departureMaxAfter}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      departureMaxAfter: Math.max(1, Number(e.target.value) || 14),
                    })
                  }
                  className="w-full text-sm font-mono-tabular px-3 py-1.5 border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 pt-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.showExcelGrid}
                onChange={(e) =>
                  onChangeConfig({ ...config, showExcelGrid: e.target.checked })
                }
                className="rounded border-slate-300 text-teal-700"
              />
              <span>Tampilkan garis kotak tipis latar belakang (gaya lembar Excel)</span>
            </label>
          </div>
        </div>
      </div>

      {/* Signatures */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">
          Blok Tanda Tangan Laporan
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div className="text-xs font-semibold text-slate-500">
              Kolom Kiri (Pengawas / Mengetahui)
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Baris Atas</label>
              <input
                type="text"
                value={config.signature.leftLabel}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    signature: { ...config.signature, leftLabel: e.target.value },
                  })
                }
                className="w-full text-sm px-3 py-1.5 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Jabatan</label>
              <input
                type="text"
                value={config.signature.leftRole}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    signature: { ...config.signature, leftRole: e.target.value },
                  })
                }
                className="w-full text-sm px-3 py-1.5 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Nama Lengkap</label>
              <input
                type="text"
                value={config.signature.leftName}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    signature: { ...config.signature, leftName: e.target.value },
                  })
                }
                className="w-full text-sm px-3 py-1.5 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">NIP</label>
              <input
                type="text"
                value={config.signature.leftNip}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    signature: { ...config.signature, leftNip: e.target.value },
                  })
                }
                className="w-full text-sm px-3 py-1.5 border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="text-xs font-semibold text-slate-500">
              Kolom Kanan (Kepala Madrasah)
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">
                Kota & Tanggal TTD
              </label>
              <input
                type="text"
                value={config.signature.rightLocationDate}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    signature: {
                      ...config.signature,
                      rightLocationDate: e.target.value,
                    },
                  })
                }
                className="w-full text-sm px-3 py-1.5 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Jabatan</label>
              <input
                type="text"
                value={config.signature.rightRole}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    signature: { ...config.signature, rightRole: e.target.value },
                  })
                }
                className="w-full text-sm px-3 py-1.5 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Nama Lengkap</label>
              <input
                type="text"
                value={config.signature.rightName}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    signature: { ...config.signature, rightName: e.target.value },
                  })
                }
                className="w-full text-sm px-3 py-1.5 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">NIP</label>
              <input
                type="text"
                value={config.signature.rightNip}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    signature: { ...config.signature, rightNip: e.target.value },
                  })
                }
                className="w-full text-sm px-3 py-1.5 border border-slate-300 rounded-md"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
