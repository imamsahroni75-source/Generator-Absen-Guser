import { useEffect, useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Printer,
  RefreshCw,
  Download,
  RotateCcw,
  Clock,
  Plus,
  Building2,
  Pencil,
  Check,
  X,
} from 'lucide-react';
import { ReportSheet } from './components/ReportSheet';
import { TeachersEditor } from './components/TeachersEditor';
import { ScheduleSettings } from './components/ScheduleSettings';
import { InstitutionsManager } from './components/InstitutionsManager';
import {
  AttendanceRow,
  InstitutionWorkspace,
  ReportConfig,
  TeacherProfile,
  TeacherReport,
} from './types/attendance';
import {
  DEFAULT_CONFIG,
  DEFAULT_TEACHERS,
  DEFAULT_WORK_SHIFTS,
  compressDatesToHolidayRanges,
  expandHolidayRangesToDates,
  formatDurationDots,
  formatPeriodLabel,
  generateBatchReports,
  getInstitutionEnabledDays,
  getTeacherWorkDays,
  pad2,
  parseTimeToSeconds,
  regenerateSingleReport,
  summarizeRows,
} from './utils/attendanceGenerator';
import { exportReportsToExcel } from './utils/excelExport';
import { exportReportsToPdf } from './utils/pdfExport';

type ActiveTab = 'preview' | 'teachers' | 'settings' | 'institutions';

const PREVIEW_DAYS: { dow: number; label: string; full: string }[] = [
  { dow: 1, label: 'Sen', full: 'Senin' },
  { dow: 2, label: 'Sel', full: 'Selasa' },
  { dow: 3, label: 'Rab', full: 'Rabu' },
  { dow: 4, label: 'Kam', full: 'Kamis' },
  { dow: 5, label: 'Jum', full: 'Jumat' },
  { dow: 6, label: 'Sab', full: 'Sabtu' },
  { dow: 0, label: 'Min', full: 'Minggu' },
];

const STORAGE_KEY_INSTITUTIONS = 'rekap_hadir_institutions_v1';
const STORAGE_KEY_ACTIVE_INST = 'rekap_hadir_active_inst_v1';
const LEGACY_KEY_TEACHERS = 'rekap_hadir_teachers_v1';
const LEGACY_KEY_CONFIG = 'rekap_hadir_config_v1';

function normalizeConfig(parsed?: Partial<ReportConfig> | null): ReportConfig {
  if (!parsed) return DEFAULT_CONFIG;
  const holidayRanges = Array.isArray(parsed.holidayRanges)
    ? parsed.holidayRanges
    : compressDatesToHolidayRanges(
        Array.isArray(parsed.holidays) ? parsed.holidays : DEFAULT_CONFIG.holidays
      );
  return {
    ...DEFAULT_CONFIG,
    ...parsed,
    holidaysEnabled: parsed.holidaysEnabled !== false,
    holidayRanges,
    holidays: expandHolidayRangesToDates(holidayRanges),
    showExcelGrid: (parsed as { _cleanLayoutV2?: boolean })._cleanLayoutV2
      ? Boolean(parsed.showExcelGrid)
      : false,
    workShifts:
      Array.isArray(parsed.workShifts) && parsed.workShifts.length > 0
        ? parsed.workShifts
        : DEFAULT_WORK_SHIFTS,
    dateOverrides: Array.isArray(parsed.dateOverrides)
      ? parsed.dateOverrides
      : [],
    schedules: { ...DEFAULT_CONFIG.schedules, ...(parsed.schedules || {}) },
    signature: { ...DEFAULT_CONFIG.signature, ...(parsed.signature || {}) },
  };
}

function createInitialInstitution(): InstitutionWorkspace {
  let teachers = DEFAULT_TEACHERS;
  let config = DEFAULT_CONFIG;

  try {
    const legacyT = localStorage.getItem(LEGACY_KEY_TEACHERS);
    const legacyC = localStorage.getItem(LEGACY_KEY_CONFIG);
    if (legacyT) {
      const parsedT = JSON.parse(legacyT);
      if (Array.isArray(parsedT) && parsedT.length > 0) teachers = parsedT;
    }
    if (legacyC) {
      config = normalizeConfig(JSON.parse(legacyC));
    }
  } catch {
    // ignore migration parse errors
  }

  const instName =
    teachers[0]?.departemen?.trim() || 'MI Nurul Islam Gedangmas';

  return {
    id: 'inst-default-1',
    name: instName,
    teachers,
    config,
    reports: generateBatchReports(teachers, config),
    updatedAt: new Date().toISOString(),
  };
}

function loadSavedInstitutions(): InstitutionWorkspace[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_INSTITUTIONS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((inst) => {
          const safeTeachers: TeacherProfile[] =
            Array.isArray(inst.teachers) && inst.teachers.length > 0
              ? inst.teachers
              : DEFAULT_TEACHERS;
          const safeConfig = normalizeConfig(inst.config);
          const safeReports: TeacherReport[] =
            Array.isArray(inst.reports) && inst.reports.length > 0
              ? inst.reports
              : generateBatchReports(safeTeachers, safeConfig);
          return {
            id: inst.id || `inst-${Date.now()}`,
            name: inst.name || safeTeachers[0]?.departemen || 'Lembaga',
            teachers: safeTeachers,
            config: safeConfig,
            reports: safeReports,
            updatedAt: inst.updatedAt || new Date().toISOString(),
          };
        });
      }
    }
  } catch {
    // ignore storage errors
  }
  return [createInitialInstitution()];
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('preview');
  const [institutions, setInstitutions] = useState<InstitutionWorkspace[]>(
    loadSavedInstitutions
  );
  const [activeInstitutionId, setActiveInstitutionId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ACTIVE_INST);
      if (saved) return saved;
    } catch {
      // ignore
    }
    return '';
  });

  const activeInstitution = useMemo(() => {
    return (
      institutions.find((i) => i.id === activeInstitutionId) ||
      institutions[0]
    );
  }, [institutions, activeInstitutionId]);

  const teachers = activeInstitution.teachers;
  const config = activeInstitution.config;
  const reports = activeInstitution.reports;

  // Default selected teacher per institution
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(() => {
    const initial = activeInstitution.teachers;
    return initial.find((t) => t.noAc === '002')?.id || initial[0]?.id || '';
  });

  const [isExporting, setIsExporting] = useState(false);
  const [showQuickHours, setShowQuickHours] = useState(false);
  const [quickAddDate, setQuickAddDate] = useState('');
  const [quickAddStart, setQuickAddStart] = useState('07:00');
  const [quickAddEnd, setQuickAddEnd] = useState('15:30');
  const [quickAddNote, setQuickAddNote] = useState('');
  const [isRenamingSidebar, setIsRenamingSidebar] = useState(false);
  const [sidebarRenameDraft, setSidebarRenameDraft] = useState('');

  useEffect(() => {
    try {
      const serializable = institutions.map((inst) => ({
        ...inst,
        config: { ...inst.config, _cleanLayoutV2: true },
      }));
      localStorage.setItem(
        STORAGE_KEY_INSTITUTIONS,
        JSON.stringify(serializable)
      );
    } catch {
      // ignore storage quota errors
    }
  }, [institutions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ACTIVE_INST, activeInstitution.id);
    } catch {
      // ignore
    }
  }, [activeInstitution.id]);

  const updateActiveInstitution = (
    updater: (inst: InstitutionWorkspace) => InstitutionWorkspace
  ) => {
    setInstitutions((prev) =>
      prev.map((inst) =>
        inst.id === activeInstitution.id
          ? { ...updater(inst), updatedAt: new Date().toISOString() }
          : inst
      )
    );
  };

  // Keep teacher profile metadata synced in existing reports when user edits names/positions
  const syncedReports = useMemo(() => {
    const teacherMap = new Map(teachers.map((t) => [t.id, t]));
    const existingMap = new Map(reports.map((r) => [r.teacher.id, r]));

    return teachers.map((t) => {
      const existing = existingMap.get(t.id);
      if (existing) {
        return {
          ...existing,
          teacher: teacherMap.get(t.id)!,
        };
      }
      return regenerateSingleReport(t, reports, config);
    });
  }, [teachers, reports, config]);

  const activeReport = useMemo(() => {
    return (
      syncedReports.find((r) => r.teacher.id === selectedTeacherId) ||
      syncedReports[0]
    );
  }, [syncedReports, selectedTeacherId]);

  const handleSelectInstitution = (id: string, goToPreview = false) => {
    const target = institutions.find((i) => i.id === id);
    if (!target) return;
    setActiveInstitutionId(id);
    const preferred =
      target.teachers.find((t) => t.noAc === '002')?.id ||
      target.teachers[0]?.id ||
      '';
    setSelectedTeacherId(preferred);
    if (goToPreview) setActiveTab('preview');
  };

  const handleAddInstitution = (inst: InstitutionWorkspace) => {
    setInstitutions((prev) => [...prev, inst]);
    setActiveInstitutionId(inst.id);
    setSelectedTeacherId(inst.teachers[0]?.id || '');
    setActiveTab('teachers');
  };

  const handleRenameInstitution = (
    id: string,
    nextName: string,
    syncDetails = true
  ) => {
    const trimmed = nextName.trim();
    if (!trimmed) return;

    setInstitutions((prev) =>
      prev.map((inst) => {
        if (inst.id !== id) return inst;
        const oldName = inst.name;
        const nextTeachers = syncDetails
          ? inst.teachers.map((t) =>
              t.departemen === oldName ? { ...t, departemen: trimmed } : t
            )
          : inst.teachers;
        const nextReports = syncDetails
          ? inst.reports.map((rep) =>
              rep.teacher.departemen === oldName
                ? {
                    ...rep,
                    teacher: { ...rep.teacher, departemen: trimmed },
                  }
                : rep
            )
          : inst.reports;
        const oldRole = inst.config.signature.rightRole;
        const nextRole =
          syncDetails && oldName && oldRole.includes(oldName)
            ? oldRole.replace(oldName, trimmed)
            : oldRole;

        return {
          ...inst,
          name: trimmed,
          teachers: nextTeachers,
          reports: nextReports,
          config: {
            ...inst.config,
            signature: {
              ...inst.config.signature,
              rightRole: nextRole,
            },
          },
          updatedAt: new Date().toISOString(),
        };
      })
    );
  };

  const commitSidebarRename = () => {
    const trimmed = sidebarRenameDraft.trim();
    if (!trimmed) return;
    handleRenameInstitution(activeInstitution.id, trimmed, true);
    setIsRenamingSidebar(false);
    setSidebarRenameDraft('');
  };

  const handleDeleteInstitution = (id: string) => {
    if (institutions.length <= 1) return;
    setInstitutions((prev) => {
      const filtered = prev.filter((i) => i.id !== id);
      if (activeInstitution.id === id && filtered[0]) {
        setActiveInstitutionId(filtered[0].id);
        setSelectedTeacherId(filtered[0].teachers[0]?.id || '');
      }
      return filtered;
    });
  };

  const handleChangeTeachers = (nextTeachers: TeacherProfile[]) => {
    updateActiveInstitution((inst) => {
      const prevMap = new Map(inst.teachers.map((t) => [t.id, t]));
      const nextReports = nextTeachers.map((t) => {
        const prevT = prevMap.get(t.id);
        const existingRep = inst.reports.find((r) => r.teacher.id === t.id);
        const workDaysChanged =
          JSON.stringify(prevT?.workDays || null) !==
          JSON.stringify(t.workDays || null);
        const shiftChanged =
          (prevT?.customShiftId || 'weekday') !== (t.customShiftId || 'weekday');

        if (!existingRep || workDaysChanged || shiftChanged) {
          return regenerateSingleReport(t, inst.reports, inst.config);
        }
        return { ...existingRep, teacher: t };
      });
      return {
        ...inst,
        teachers: nextTeachers,
        reports: nextReports,
      };
    });
  };

  const handleToggleTeacherWorkDay = (teacher: TeacherProfile, dow: number) => {
    const enabled = getInstitutionEnabledDays(config);
    const current = getTeacherWorkDays(teacher, config);
    const has = current.includes(dow);
    if (has && current.length <= 1) return;

    const nextDays = has
      ? current.filter((d) => d !== dow)
      : [...current, dow];
    const isFull =
      nextDays.length === enabled.length &&
      enabled.every((d) => nextDays.includes(d));

    const nextTeachers = teachers.map((t) =>
      t.id === teacher.id
        ? { ...t, workDays: isFull ? undefined : nextDays }
        : t
    );
    handleChangeTeachers(nextTeachers);
  };

  const handleChangeConfig = (nextConfig: ReportConfig) => {
    updateActiveInstitution((inst) => ({
      ...inst,
      config: nextConfig,
    }));
  };

  const handleRegenerateAll = () => {
    updateActiveInstitution((inst) => ({
      ...inst,
      reports: generateBatchReports(inst.teachers, inst.config),
    }));
  };

  const handleRegenerateOne = (teacherId: string) => {
    const target = teachers.find((t) => t.id === teacherId);
    if (!target) return;
    const updated = regenerateSingleReport(target, syncedReports, config);
    updateActiveInstitution((inst) => {
      const has = inst.reports.some((r) => r.teacher.id === teacherId);
      const nextReports = has
        ? inst.reports.map((r) => (r.teacher.id === teacherId ? updated : r))
        : [...inst.reports, updated];
      return { ...inst, reports: nextReports };
    });
  };

  const handleUpdateRow = (
    teacherId: string,
    dateIso: string,
    updatedRow: AttendanceRow
  ) => {
    updateActiveInstitution((inst) => ({
      ...inst,
      reports: inst.reports.map((rep) => {
        if (rep.teacher.id !== teacherId) return rep;
        const nextRows = rep.rows.map((row) =>
          row.dateIso === dateIso ? updatedRow : row
        );
        return {
          ...rep,
          rows: nextRows,
          summary: summarizeRows(nextRows),
        };
      }),
    }));
  };

  const handleDeleteRow = (teacherId: string, dateIso: string) => {
    updateActiveInstitution((inst) => ({
      ...inst,
      reports: inst.reports.map((rep) => {
        if (rep.teacher.id !== teacherId) return rep;
        const nextRows = rep.rows.filter((row) => row.dateIso !== dateIso);
        return {
          ...rep,
          rows: nextRows,
          summary: summarizeRows(nextRows),
        };
      }),
    }));
  };

  const instSlug = activeInstitution.name.replace(/[^a-zA-Z0-9]+/g, '_');

  const handleExportAllExcel = async () => {
    setIsExporting(true);
    try {
      const periodSafe = formatPeriodLabel(
        config.startDate,
        config.endDate
      ).replace(/\//g, '-');
      await exportReportsToExcel(
        syncedReports,
        config,
        `Laporan_${instSlug}_${syncedReports.length}_Guru_${periodSafe}.xlsx`
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportSingleExcel = async () => {
    if (!activeReport) return;
    setIsExporting(true);
    try {
      const safeName = activeReport.teacher.nama.replace(/[^a-zA-Z0-9]+/g, '_');
      await exportReportsToExcel(
        [activeReport],
        config,
        `Laporan_${instSlug}_${activeReport.teacher.noAc}_${safeName}.xlsx`
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadAllPdf = () => {
    const periodSafe = formatPeriodLabel(
      config.startDate,
      config.endDate
    ).replace(/\//g, '-');
    exportReportsToPdf(
      syncedReports,
      config,
      `Laporan_${instSlug}_${syncedReports.length}_Guru_${periodSafe}.pdf`
    );
  };

  const handleDownloadSinglePdf = () => {
    if (!activeReport) return;
    const safeName = activeReport.teacher.nama.replace(/[^a-zA-Z0-9]+/g, '_');
    exportReportsToPdf(
      [activeReport],
      config,
      `Laporan_${instSlug}_${activeReport.teacher.noAc}_${safeName}.pdf`
    );
  };

  const handleResetCurrentInstitution = () => {
    updateActiveInstitution((inst) => ({
      ...inst,
      teachers: DEFAULT_TEACHERS,
      config: DEFAULT_CONFIG,
      reports: generateBatchReports(DEFAULT_TEACHERS, DEFAULT_CONFIG),
    }));
    setSelectedTeacherId(DEFAULT_TEACHERS[1].id);
  };

  const handleQuickExtendHours = (deltaMin: number) => {
    const nextSchedules = { ...config.schedules };
    for (const key of Object.keys(nextSchedules)) {
      const dow = Number(key);
      if (nextSchedules[dow]?.enabled) {
        const endSec =
          parseTimeToSeconds(nextSchedules[dow].end) ?? 14 * 3600 + 1800;
        const nextSec = Math.min(
          23 * 3600 + 59 * 60,
          Math.max(0, endSec + deltaMin * 60)
        );
        const h = Math.floor(nextSec / 3600);
        const m = Math.floor((nextSec % 3600) / 60);
        nextSchedules[dow] = {
          ...nextSchedules[dow],
          end: `${pad2(h)}:${pad2(m)}`,
        };
      }
    }
    const nextConfig: ReportConfig = { ...config, schedules: nextSchedules };
    updateActiveInstitution((inst) => ({
      ...inst,
      config: nextConfig,
      reports: generateBatchReports(inst.teachers, nextConfig),
    }));
  };

  const handleQuickAddDateHours = () => {
    if (!quickAddDate) return;
    const filtered = (config.dateOverrides || []).filter(
      (o) => o.dateIso !== quickAddDate
    );
    const nextOverrides = [
      ...filtered,
      {
        dateIso: quickAddDate,
        start: quickAddStart,
        end: quickAddEnd,
        note: quickAddNote.trim(),
      },
    ].sort((a, b) => a.dateIso.localeCompare(b.dateIso));
    const nextConfig: ReportConfig = { ...config, dateOverrides: nextOverrides };
    updateActiveInstitution((inst) => ({
      ...inst,
      config: nextConfig,
      reports: generateBatchReports(inst.teachers, nextConfig),
    }));
    setQuickAddDate('');
    setQuickAddNote('');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => setActiveTab('preview')}
          className="text-base font-display font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Rekap Kehadiran
        </button>

        <nav className="flex items-center gap-6 text-sm font-medium overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'preview'
                ? 'border-teal-700 text-slate-900 font-semibold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Pratinjau
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('teachers')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'teachers'
                ? 'border-teal-700 text-slate-900 font-semibold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Daftar Guru ({teachers.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'settings'
                ? 'border-teal-700 text-slate-900 font-semibold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Jadwal & TTD
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('institutions')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'institutions'
                ? 'border-teal-700 text-slate-900 font-semibold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Lembaga ({institutions.length})
          </button>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={handleDownloadAllPdf}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Unduh PDF ({syncedReports.length} Guru)
          </button>
        </div>
      </header>

      {/* Main App Views */}
      <main className="no-print">
        {activeTab === 'preview' && (
          <div className="max-w-[1440px] mx-auto flex flex-col lg:flex-row">
            {/* Sidebar: Institution Switcher + Batch Teacher List */}
            <aside className="w-full lg:w-[300px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col">
              {/* Active Institution Switcher */}
              <div className="p-4 border-b border-slate-200 bg-slate-50/70 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Building2 className="w-3.5 h-3.5 text-teal-700" />
                    Lembaga Aktif
                  </label>
                  <button
                    type="button"
                    onClick={() => setActiveTab('institutions')}
                    className="text-xs font-medium text-teal-800 hover:underline cursor-pointer"
                  >
                    + Kelola ({institutions.length})
                  </button>
                </div>
                {isRenamingSidebar ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      autoFocus
                      value={sidebarRenameDraft}
                      onChange={(e) => setSidebarRenameDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          commitSidebarRename();
                        } else if (e.key === 'Escape') {
                          e.preventDefault();
                          setIsRenamingSidebar(false);
                          setSidebarRenameDraft('');
                        }
                      }}
                      placeholder="Nama lembaga baru"
                      aria-label="Edit nama lembaga aktif"
                      className="flex-1 min-w-0 text-xs font-medium text-slate-900 px-2.5 py-1.5 border border-teal-600 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                    />
                    <button
                      type="button"
                      disabled={!sidebarRenameDraft.trim()}
                      onClick={commitSidebarRename}
                      title="Simpan nama lembaga"
                      className="p-1.5 text-white bg-teal-700 hover:bg-teal-800 rounded-md disabled:opacity-40 cursor-pointer shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsRenamingSidebar(false);
                        setSidebarRenameDraft('');
                      }}
                      title="Batal"
                      className="p-1.5 text-slate-600 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <select
                      value={activeInstitution.id}
                      onChange={(e) => handleSelectInstitution(e.target.value)}
                      className="flex-1 min-w-0 text-xs font-medium text-slate-900 px-2.5 py-2 border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-700"
                    >
                      {institutions.map((inst) => (
                        <option key={inst.id} value={inst.id}>
                          {inst.name} ({inst.teachers.length} Guru)
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        setSidebarRenameDraft(activeInstitution.name);
                        setIsRenamingSidebar(true);
                      }}
                      title="Edit nama lembaga aktif"
                      aria-label="Edit nama lembaga aktif"
                      className="p-2 text-slate-500 hover:text-teal-800 bg-white border border-slate-300 hover:border-teal-400 hover:bg-teal-50 rounded-md transition-colors cursor-pointer shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Batch {syncedReports.length} Guru
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pilih guru untuk melihat lembar
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRegenerateAll}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-md hover:bg-teal-100 transition-colors whitespace-nowrap cursor-pointer"
                  title="Acak ulang jam masuk & pulang semua guru"
                >
                  <RefreshCw className="w-3 h-3" />
                  Acak Semua
                </button>
              </div>

              <div className="divide-y divide-slate-100 max-h-[340px] lg:max-h-[calc(100vh-280px)] overflow-y-auto">
                {syncedReports.map((rep) => {
                  const isActive = rep.teacher.id === activeReport?.teacher.id;
                  return (
                    <div
                      key={rep.teacher.id}
                      className={`flex items-center justify-between gap-2 px-4 py-2.5 transition-colors ${
                        isActive ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedTeacherId(rep.teacher.id)}
                        className="flex-1 text-left min-w-0 cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono-tabular font-semibold text-slate-500">
                            {rep.teacher.noAc}
                          </span>
                          <span
                            className={`text-sm truncate ${
                              isActive
                                ? 'font-semibold text-teal-950'
                                : 'font-medium text-slate-800'
                            }`}
                          >
                            {rep.teacher.nama}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 truncate font-mono-tabular">
                          {rep.summary.jmlHari} hr · ATT{' '}
                          {formatDurationDots(rep.summary.totalAttSec)}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRegenerateOne(rep.teacher.id)}
                        title={`Acak ulang jam untuk ${rep.teacher.nama}`}
                        className="p-1.5 text-slate-400 hover:text-teal-700 rounded transition-colors shrink-0 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="p-4 border-t border-slate-200 mt-auto space-y-2">
                <button
                  type="button"
                  onClick={handleExportAllExcel}
                  disabled={isExporting}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  {isExporting
                    ? 'Menyiapkan Excel...'
                    : `Unduh Excel (${syncedReports.length} Sheet)`}
                </button>
                <button
                  type="button"
                  onClick={handleResetCurrentInstitution}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Lembaga Ini ke Contoh
                </button>
              </div>
            </aside>

            {/* Main Report Preview Canvas */}
            <section className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-auto">
              {/* Workspace Toolbar */}
              <div className="max-w-[794px] mx-auto mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-600">
                  <span className="font-semibold text-slate-900">
                    {activeReport?.teacher.noAc} · {activeReport?.teacher.nama}
                  </span>
                  <span className="mx-2 text-slate-300">/</span>
                  <span>
                    {activeInstitution.name} ·{' '}
                    {formatPeriodLabel(config.startDate, config.endDate)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowQuickHours((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      showQuickHours
                        ? 'text-teal-900 bg-teal-50 border-teal-400'
                        : 'text-slate-700 bg-white border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    Tambah Jam Kerja
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      activeReport && handleRegenerateOne(activeReport.teacher.id)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Acak Guru Ini
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadSinglePdf}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    PDF Guru Ini
                  </button>
                  <button
                    type="button"
                    onClick={handleExportSingleExcel}
                    disabled={isExporting}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Excel Guru Ini
                  </button>
                  <button
                    type="button"
                    onClick={handleExportAllExcel}
                    disabled={isExporting}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-900 bg-teal-50 border border-teal-300 rounded-md hover:bg-teal-100 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    Unduh Semua ({syncedReports.length} Sheet .xlsx)
                  </button>
                </div>
              </div>

              {/* Quick Add Working Hours Drawer */}
              {showQuickHours && (
                <div className="max-w-[794px] mx-auto mb-4 bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-slate-900">
                        Tambah Jam Kerja Cepat ({activeInstitution.name} ·{' '}
                        {syncedReports.length} Guru)
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Perpanjang jam pulang harian atau tambahkan jam kerja pada tanggal khusus.
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleQuickExtendHours(30)}
                        className="px-2.5 py-1 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded hover:bg-teal-100 cursor-pointer"
                      >
                        +30 Menit / Hari
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickExtendHours(60)}
                        className="px-2.5 py-1 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded hover:bg-teal-100 cursor-pointer"
                      >
                        +1 Jam / Hari
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('settings')}
                        className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 rounded hover:bg-slate-200 cursor-pointer"
                      >
                        Atur Lengkap
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-slate-600">
                      Atau tambah tanggal khusus:
                    </span>
                    <input
                      type="date"
                      value={quickAddDate}
                      onChange={(e) => setQuickAddDate(e.target.value)}
                      className="text-xs font-mono-tabular px-2 py-1 border border-slate-300 rounded"
                    />
                    <input
                      type="time"
                      value={quickAddStart}
                      onChange={(e) => setQuickAddStart(e.target.value)}
                      className="text-xs font-mono-tabular px-2 py-1 border border-slate-300 rounded"
                    />
                    <span className="text-xs text-slate-400">-</span>
                    <input
                      type="time"
                      value={quickAddEnd}
                      onChange={(e) => setQuickAddEnd(e.target.value)}
                      className="text-xs font-mono-tabular px-2 py-1 border border-slate-300 rounded"
                    />
                    <input
                      type="text"
                      value={quickAddNote}
                      onChange={(e) => setQuickAddNote(e.target.value)}
                      placeholder="Keterangan (opsional)"
                      className="flex-1 min-w-[140px] text-xs px-2 py-1 border border-slate-300 rounded"
                    />
                    <button
                      type="button"
                      onClick={handleQuickAddDateHours}
                      className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-white bg-teal-700 rounded hover:bg-teal-800 cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambahkan
                    </button>
                  </div>
                </div>
              )}

              {/* Per-Teacher Active Weekdays Bar (for non-full-week teachers without Alpha/TM) */}
              {activeReport && (
                <div className="max-w-[794px] mx-auto mb-3 bg-white border border-slate-200 rounded-md px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-medium text-slate-700">
                      Hari Masuk Guru Ini:
                    </span>
                    <div className="flex items-center gap-1">
                      {PREVIEW_DAYS.filter((d) =>
                        getInstitutionEnabledDays(config).includes(d.dow)
                      ).map((day) => {
                        const activeDays = getTeacherWorkDays(
                          activeReport.teacher,
                          config
                        );
                        const checked = activeDays.includes(day.dow);
                        return (
                          <button
                            key={day.dow}
                            type="button"
                            onClick={() =>
                              handleToggleTeacherWorkDay(
                                activeReport.teacher,
                                day.dow
                              )
                            }
                            title={`${day.full} — ${
                              checked
                                ? 'Masuk (klik untuk nonaktifkan)'
                                : 'Bukan jadwal guru (tidak dihitung alpha)'
                            }`}
                            className={`px-2 py-0.5 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                              checked
                                ? 'bg-teal-700 text-white border-teal-700'
                                : 'bg-white text-slate-400 border-slate-200 hover:border-slate-400'
                            }`}
                          >
                            {day.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    Hari nonaktif tidak dihitung alpha (TM = 0)
                  </span>
                </div>
              )}

              {/* Helper notice */}
              <div className="max-w-[794px] mx-auto mb-3 text-xs text-slate-500">
                Klik baris tanggal mana saja pada tabel untuk ubah jam, keterangan, atau klik <span className="font-medium text-slate-700">Off</span> untuk menghapus tanggal di luar jadwal tanpa dihitung alpha.
              </div>

              {/* Exact Report Sheet Preview */}
              {activeReport && (
                <div className="max-w-[794px] mx-auto bg-white border border-slate-300 shadow-sm overflow-x-auto">
                  <ReportSheet
                    report={activeReport}
                    config={config}
                    interactive={true}
                    onUpdateRow={handleUpdateRow}
                    onDeleteRow={handleDeleteRow}
                  />
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'teachers' && (
          <TeachersEditor
            key={activeInstitution.id}
            teachers={teachers}
            workShifts={config.workShifts || []}
            config={config}
            onChangeTeachers={handleChangeTeachers}
            onRegenerateAll={() => {
              handleRegenerateAll();
              setActiveTab('preview');
            }}
          />
        )}

        {activeTab === 'settings' && (
          <ScheduleSettings
            key={activeInstitution.id}
            config={config}
            onChangeConfig={handleChangeConfig}
            onApplyAndRegenerate={() => {
              handleRegenerateAll();
              setActiveTab('preview');
            }}
          />
        )}

        {activeTab === 'institutions' && (
          <InstitutionsManager
            institutions={institutions}
            activeInstitutionId={activeInstitution.id}
            onSelectInstitution={handleSelectInstitution}
            onAddInstitution={handleAddInstitution}
            onRenameInstitution={handleRenameInstitution}
            onDeleteInstitution={handleDeleteInstitution}
          />
        )}
      </main>
    </div>
  );
}
