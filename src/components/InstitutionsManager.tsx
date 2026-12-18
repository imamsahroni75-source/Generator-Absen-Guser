import React, { useRef, useState } from 'react';
import {
  Building2,
  Copy,
  Download,
  Pencil,
  Plus,
  Trash2,
  Upload,
  Check,
  X,
} from 'lucide-react';
import { InstitutionWorkspace } from '../types/attendance';
import {
  createInstitutionWorkspace,
  formatPeriodLabel,
  generateBatchReports,
} from '../utils/attendanceGenerator';

interface InstitutionsManagerProps {
  institutions: InstitutionWorkspace[];
  activeInstitutionId: string;
  onSelectInstitution: (id: string, goToPreview?: boolean) => void;
  onAddInstitution: (inst: InstitutionWorkspace) => void;
  onRenameInstitution: (id: string, nextName: string, syncDetails?: boolean) => void;
  onDeleteInstitution: (id: string) => void;
}

export const InstitutionsManager: React.FC<InstitutionsManagerProps> = ({
  institutions,
  activeInstitutionId,
  onSelectInstitution,
  onAddInstitution,
  onRenameInstitution,
  onDeleteInstitution,
}) => {
  const activeInst =
    institutions.find((i) => i.id === activeInstitutionId) || institutions[0];

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [name, setName] = useState('');
  const [city, setCity] = useState('Lumajang');
  const [defaultJabatan, setDefaultJabatan] = useState('Guru Kelas');
  const [teacherCount, setTeacherCount] = useState(10);
  const [rightRole, setRightRole] = useState('Kepala Sekolah / Madrasah');
  const [rightName, setRightName] = useState('');
  const [rightNip, setRightNip] = useState('NIP. -');
  const [leftLabel, setLeftLabel] = useState('Mengetahui,');
  const [leftRole, setLeftRole] = useState('Pengawas / Ketua Yayasan');
  const [leftName, setLeftName] = useState('');
  const [leftNip, setLeftNip] = useState('NIP. -');
  const [copyScheduleFromActive, setCopyScheduleFromActive] = useState(true);
  const [importError, setImportError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [syncOnRename, setSyncOnRename] = useState(true);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const startRename = (inst: InstitutionWorkspace) => {
    setEditingId(inst.id);
    setEditingName(inst.name);
    setSyncOnRename(true);
  };

  const cancelRename = () => {
    setEditingId(null);
    setEditingName('');
  };

  const commitRename = () => {
    if (!editingId) return;
    const trimmed = editingName.trim();
    if (!trimmed) return;
    onRenameInstitution(editingId, trimmed, syncOnRename);
    setEditingId(null);
    setEditingName('');
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const created = createInstitutionWorkspace({
      name: name.trim(),
      city,
      defaultJabatan,
      teacherCount,
      rightRole: rightRole.trim() || `Kepala ${name.trim()}`,
      rightName: rightName.trim() || 'Nama Pimpinan',
      rightNip: rightNip.trim(),
      leftLabel,
      leftRole,
      leftName: leftName.trim() || 'Nama Pengetahui',
      leftNip: leftNip.trim(),
      baseConfig: copyScheduleFromActive ? activeInst?.config : undefined,
    });

    onAddInstitution(created);
    setName('');
    setRightName('');
    setLeftName('');
    setShowCreateForm(false);
  };

  const handleDuplicate = (inst: InstitutionWorkspace) => {
    const copyName = `${inst.name} (Salinan)`;
    const clonedTeachers = inst.teachers.map((t, idx) => ({
      ...t,
      id: `t-${Date.now()}-${idx}`,
      departemen: copyName,
    }));
    const clonedConfig = {
      ...inst.config,
      schedules: { ...inst.config.schedules },
      holidaysEnabled: inst.config.holidaysEnabled ?? true,
      holidayRanges: (inst.config.holidayRanges || []).map((r) => ({ ...r })),
      holidays: [...inst.config.holidays],
      workShifts: [...(inst.config.workShifts || [])],
      dateOverrides: [...(inst.config.dateOverrides || [])],
      signature: { ...inst.config.signature },
    };

    onAddInstitution({
      id: `inst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: copyName,
      teachers: clonedTeachers,
      config: clonedConfig,
      reports: generateBatchReports(clonedTeachers, clonedConfig),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleExportJson = (inst: InstitutionWorkspace) => {
    const payload = JSON.stringify(inst, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = inst.name.replace(/[^a-zA-Z0-9]+/g, '_');
    link.href = url;
    link.download = `Profil_Lembaga_${safeName}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError('');
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (
        !parsed ||
        typeof parsed.name !== 'string' ||
        !Array.isArray(parsed.teachers) ||
        !parsed.config
      ) {
        setImportError('Format file JSON lembaga tidak valid.');
        return;
      }
      const imported: InstitutionWorkspace = {
        ...parsed,
        id: `inst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        reports:
          Array.isArray(parsed.reports) && parsed.reports.length > 0
            ? parsed.reports
            : generateBatchReports(parsed.teachers, parsed.config),
        updatedAt: new Date().toISOString(),
      };
      onAddInstitution(imported);
    } catch {
      setImportError('Gagal membaca file JSON. Pastikan file berasal dari ekspor lembaga.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Kelola Banyak Lembaga ({institutions.length} Lembaga)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Setiap lembaga memiliki daftar guru, jadwal jam kerja, hari libur, dan penandatangan masing-masing secara terpisah.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportJson}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Impor Profil (.json)
          </button>
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Lembaga Baru
          </button>
        </div>
      </div>

      {importError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs px-4 py-2.5 rounded-lg">
          {importError}
        </div>
      )}

      {/* Create New Institution Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white border border-slate-200 rounded-lg p-5 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Tambah Lembaga / Sekolah / Instansi Baru
            </h2>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Tutup
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Lembaga / Departemen
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="cth: MTs Al-Hikmah / SDN 01 Sukodono"
                className="w-full text-sm px-3 py-1.5 border border-slate-300 rounded-md focus:outline-none focus:border-teal-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kota Tanda Tangan
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="cth: Lumajang"
                className="w-full text-sm px-3 py-1.5 border border-slate-300 rounded-md focus:outline-none focus:border-teal-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jumlah Guru Awal
              </label>
              <input
                type="number"
                min={1}
                max={50}
                value={teacherCount}
                onChange={(e) =>
                  setTeacherCount(Math.max(1, Number(e.target.value) || 10))
                }
                className="w-full text-sm font-mono-tabular px-3 py-1.5 border border-slate-300 rounded-md focus:outline-none focus:border-teal-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jabatan Default Guru/Pegawai
              </label>
              <input
                type="text"
                value={defaultJabatan}
                onChange={(e) => setDefaultJabatan(e.target.value)}
                placeholder="cth: Guru Kelas MI / Guru Mapel"
                className="w-full text-sm px-3 py-1.5 border border-slate-300 rounded-md focus:outline-none focus:border-teal-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jabatan Pimpinan (Kanan)
              </label>
              <input
                type="text"
                value={rightRole}
                onChange={(e) => setRightRole(e.target.value)}
                placeholder="cth: Kepala MTs Al-Hikmah"
                className="w-full text-sm px-3 py-1.5 border border-slate-300 rounded-md focus:outline-none focus:border-teal-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Pimpinan & NIP
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={rightName}
                  onChange={(e) => setRightName(e.target.value)}
                  placeholder="Nama Kepala"
                  className="w-full text-sm px-2.5 py-1.5 border border-slate-300 rounded-md"
                />
                <input
                  type="text"
                  value={rightNip}
                  onChange={(e) => setRightNip(e.target.value)}
                  placeholder="NIP."
                  className="w-full text-sm px-2.5 py-1.5 border border-slate-300 rounded-md"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Label Mengetahui (Kiri)
              </label>
              <input
                type="text"
                value={leftLabel}
                onChange={(e) => setLeftLabel(e.target.value)}
                className="w-full text-sm px-3 py-1.5 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jabatan Mengetahui
              </label>
              <input
                type="text"
                value={leftRole}
                onChange={(e) => setLeftRole(e.target.value)}
                placeholder="cth: Pengawas Madrasah / Ketua Yayasan"
                className="w-full text-sm px-3 py-1.5 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Mengetahui & NIP
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={leftName}
                  onChange={(e) => setLeftName(e.target.value)}
                  placeholder="Nama Pengetahui"
                  className="w-full text-sm px-2.5 py-1.5 border border-slate-300 rounded-md"
                />
                <input
                  type="text"
                  value={leftNip}
                  onChange={(e) => setLeftNip(e.target.value)}
                  placeholder="NIP."
                  className="w-full text-sm px-2.5 py-1.5 border border-slate-300 rounded-md"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={copyScheduleFromActive}
                onChange={(e) => setCopyScheduleFromActive(e.target.checked)}
                className="rounded border-slate-300 text-teal-700"
              />
              <span>
                Salin jadwal kerja, hari libur & periode dari lembaga aktif ({activeInst?.name})
              </span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 cursor-pointer"
              >
                Buat Lembaga & Generate {teacherCount} Guru
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Institutions Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Nama Lembaga</th>
                <th className="py-3 px-4">Pimpinan / Kepala</th>
                <th className="py-3 px-4 w-28 text-center">Jumlah Guru</th>
                <th className="py-3 px-4 w-48">Periode Aktif</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {institutions.map((inst) => {
                const isActive = inst.id === activeInstitutionId;
                return (
                  <tr
                    key={inst.id}
                    className={isActive ? 'bg-teal-50/50' : 'hover:bg-slate-50/70'}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-start gap-2.5">
                        <Building2
                          className={`w-4 h-4 shrink-0 mt-1 ${
                            isActive ? 'text-teal-700' : 'text-slate-400'
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          {editingId === inst.id ? (
                            <div className="space-y-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <input
                                  type="text"
                                  autoFocus
                                  value={editingName}
                                  onChange={(e) => setEditingName(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      commitRename();
                                    } else if (e.key === 'Escape') {
                                      e.preventDefault();
                                      cancelRename();
                                    }
                                  }}
                                  placeholder="Masukkan nama lembaga"
                                  aria-label="Edit nama lembaga"
                                  className="flex-1 min-w-[180px] text-sm font-semibold text-slate-900 bg-white border border-teal-600 rounded-md px-2.5 py-1 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                                />
                                <button
                                  type="button"
                                  disabled={!editingName.trim()}
                                  onClick={commitRename}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-teal-700 rounded-md hover:bg-teal-800 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  Simpan
                                </button>
                                <button
                                  type="button"
                                  onClick={cancelRename}
                                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  Batal
                                </button>
                              </div>
                              <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={syncOnRename}
                                  onChange={(e) =>
                                    setSyncOnRename(e.target.checked)
                                  }
                                  className="rounded border-slate-300 text-teal-700"
                                />
                                <span>
                                  Samakan juga departemen guru & jabatan tanda tangan
                                </span>
                              </label>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="font-semibold text-slate-900 truncate">
                                  {inst.name}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => startRename(inst)}
                                  title="Edit nama lembaga"
                                  aria-label={`Edit nama ${inst.name}`}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium text-slate-500 hover:text-teal-800 hover:bg-teal-50 rounded transition-colors shrink-0 cursor-pointer"
                                >
                                  <Pencil className="w-3 h-3" />
                                  <span>Edit</span>
                                </button>
                              </div>
                              <div className="text-xs text-slate-500 mt-0.5">
                                {isActive
                                  ? 'Sedang aktif digunakan'
                                  : 'Klik Buka untuk mengelola'}
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      <div className="font-medium text-slate-900">
                        {inst.config.signature.rightName}
                      </div>
                      <div className="text-slate-500">
                        {inst.config.signature.rightRole}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center font-mono-tabular text-xs font-semibold text-slate-800">
                      {inst.teachers.length}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-xs text-slate-600">
                      {formatPeriodLabel(
                        inst.config.startDate,
                        inst.config.endDate
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectInstitution(inst.id, true)}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                            isActive
                              ? 'bg-teal-700 text-white'
                              : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {isActive && <Check className="w-3.5 h-3.5" />}
                          {isActive ? 'Buka Laporan' : 'Pilih & Buka'}
                        </button>
                        <button
                          type="button"
                          onClick={() => startRename(inst)}
                          title="Edit nama lembaga"
                          className="p-1.5 text-slate-500 hover:text-teal-800 border border-slate-200 rounded-md hover:bg-teal-50 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(inst)}
                          title="Duplikat lembaga ini"
                          className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExportJson(inst)}
                          title="Ekspor profil lembaga (.json)"
                          className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={institutions.length <= 1}
                          onClick={() => onDeleteInstitution(inst.id)}
                          title="Hapus lembaga"
                          className="p-1.5 text-slate-400 hover:text-rose-600 border border-slate-200 rounded-md hover:bg-rose-50 disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
