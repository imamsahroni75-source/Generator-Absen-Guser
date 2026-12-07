import React, { useState } from 'react';
import { Plus, Trash2, ClipboardPaste, Check } from 'lucide-react';
import { ArrivalStyle, TeacherProfile, WorkShift } from '../types/attendance';

interface TeachersEditorProps {
  teachers: TeacherProfile[];
  workShifts: WorkShift[];
  onChangeTeachers: (next: TeacherProfile[]) => void;
  onRegenerateAll: () => void;
}

export const TeachersEditor: React.FC<TeachersEditorProps> = ({
  teachers,
  workShifts,
  onChangeTeachers,
  onRegenerateAll,
}) => {
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [bulkDepartment, setBulkDepartment] = useState(
    teachers[0]?.departemen || 'MI Nurul Islam Gedangmas'
  );
  const [appliedBanner, setAppliedBanner] = useState(false);

  const updateTeacher = (
    id: string,
    field: keyof TeacherProfile,
    value: string
  ) => {
    onChangeTeachers(
      teachers.map((t) => (t.id === id ? { ...t, [field]: value } : t))
    );
  };

  const addTeacher = () => {
    const nextNum = teachers.length + 1;
    const noAc = String(nextNum).padStart(3, '0');
    const next: TeacherProfile = {
      id: `t-${Date.now()}`,
      noAc,
      nama: `Guru ${nextNum}`,
      departemen: bulkDepartment,
      jabatan: 'Guru Kelas MI',
      arrivalStyle: 'normal',
    };
    onChangeTeachers([...teachers, next]);
  };

  const removeTeacher = (id: string) => {
    if (teachers.length <= 1) return;
    onChangeTeachers(teachers.filter((t) => t.id !== id));
  };

  const applyBulkDepartment = () => {
    onChangeTeachers(
      teachers.map((t) => ({ ...t, departemen: bulkDepartment }))
    );
    setAppliedBanner(true);
    setTimeout(() => setAppliedBanner(false), 1800);
  };

  const handleBulkPaste = () => {
    const lines = pasteText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const styles: ArrivalStyle[] = ['early', 'normal', 'close'];
    const parsed: TeacherProfile[] = lines.map((line, idx) => {
      // Support "001 | Nama | Jabatan" or tab-separated or plain name per line
      const parts = line.includes('\t')
        ? line.split('\t').map((s) => s.trim())
        : line.includes('|')
          ? line.split('|').map((s) => s.trim())
          : [line];

      if (parts.length >= 2 && /^\d+$/.test(parts[0])) {
        return {
          id: `t-${Date.now()}-${idx}`,
          noAc: parts[0].padStart(3, '0'),
          nama: parts[1] || `Guru ${idx + 1}`,
          departemen: bulkDepartment,
          jabatan: parts[2] || 'Guru Kelas MI',
          arrivalStyle: styles[idx % styles.length],
        };
      }

      return {
        id: `t-${Date.now()}-${idx}`,
        noAc: String(idx + 1).padStart(3, '0'),
        nama: parts[0],
        departemen: bulkDepartment,
        jabatan: parts[1] || 'Guru Kelas MI',
        arrivalStyle: styles[idx % styles.length],
      };
    });

    onChangeTeachers(parsed);
    setPasteText('');
    setShowPasteBox(false);
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Daftar Guru ({teachers.length} Orang)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Ubah nama, No. AC, jabatan, atau pola kedatangan tiap guru. Setiap entri tanggal akan dibuatkan menit dan detik yang berbeda secara alami.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowPasteBox((v) => !v)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            Tempel Daftar Nama
          </button>
          <button
            type="button"
            onClick={addTeacher}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Guru
          </button>
          <button
            type="button"
            onClick={onRegenerateAll}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Terapkan & Acak Ulang Semua
          </button>
        </div>
      </div>

      {/* Bulk Department Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-lg px-4 py-3">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <label className="text-xs font-medium text-slate-600 whitespace-nowrap">
            Departemen / Lembaga Massal:
          </label>
          <input
            type="text"
            value={bulkDepartment}
            onChange={(e) => setBulkDepartment(e.target.value)}
            className="flex-1 min-w-[220px] max-w-sm text-sm px-3 py-1.5 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
          />
          <button
            type="button"
            onClick={applyBulkDepartment}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-md hover:bg-teal-100 transition-colors whitespace-nowrap cursor-pointer"
          >
            {appliedBanner ? (
              <>
                <Check className="w-3.5 h-3.5" />
                Diterapkan ke Semua
              </>
            ) : (
              'Samakan Semua Departemen'
            )}
          </button>
        </div>
        <div className="text-xs text-slate-500">
          Total: {teachers.length} laporan akan digenerate sekaligus
        </div>
      </div>

      {/* Optional Paste Drawer */}
      {showPasteBox && (
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="text-sm font-medium text-slate-900">
            Tempel daftar nama guru (1 nama per baris, bisa salin langsung dari Excel)
          </div>
          <p className="text-xs text-slate-500">
            Format bebas: cukup tulis nama per baris, atau pisahkan dengan tanda <code className="bg-slate-100 px-1 rounded">|</code> seperti <code className="bg-slate-100 px-1 rounded">001 | Siti Badiah, S.Pd. | Kepala Madrasah</code>
          </p>
          <textarea
            rows={5}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder={`Wusaturrohmah\nAhmad Fauzi, S.Pd.I.\nNurul Hidayah, S.Pd.`}
            className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowPasteBox(false)}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleBulkPaste}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-teal-700 rounded-md hover:bg-teal-800 cursor-pointer"
            >
              Ganti Daftar Guru
            </button>
          </div>
        </div>
      )}

      {/* Teachers Spreadsheet Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-3 w-12 text-center">No</th>
                <th className="py-2.5 px-3 w-24">No. AC</th>
                <th className="py-2.5 px-3 min-w-[210px]">Nama Guru</th>
                <th className="py-2.5 px-3 min-w-[200px]">Departemen</th>
                <th className="py-2.5 px-3 min-w-[160px]">Jabatan</th>
                <th className="py-2.5 px-3 w-44">Jam Kerja</th>
                <th className="py-2.5 px-3 w-48">Kebiasaan Jam Masuk</th>
                <th className="py-2.5 px-3 w-14 text-center">Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {teachers.map((t, index) => (
                <tr key={t.id} className="hover:bg-slate-50/70">
                  <td className="py-2 px-3 text-center text-xs text-slate-500 font-mono-tabular">
                    {index + 1}
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="text"
                      value={t.noAc}
                      onChange={(e) => updateTeacher(t.id, 'noAc', e.target.value)}
                      className="w-full text-sm font-mono-tabular px-2 py-1 border border-slate-200 rounded focus:outline-none focus:border-teal-700"
                    />
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="text"
                      value={t.nama}
                      onChange={(e) => updateTeacher(t.id, 'nama', e.target.value)}
                      className="w-full text-sm px-2 py-1 border border-slate-200 rounded focus:outline-none focus:border-teal-700"
                    />
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="text"
                      value={t.departemen}
                      onChange={(e) =>
                        updateTeacher(t.id, 'departemen', e.target.value)
                      }
                      className="w-full text-sm px-2 py-1 border border-slate-200 rounded focus:outline-none focus:border-teal-700"
                    />
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="text"
                      value={t.jabatan}
                      onChange={(e) =>
                        updateTeacher(t.id, 'jabatan', e.target.value)
                      }
                      className="w-full text-sm px-2 py-1 border border-slate-200 rounded focus:outline-none focus:border-teal-700"
                    />
                  </td>
                  <td className="py-2 px-3">
                    <select
                      value={t.customShiftId || 'weekday'}
                      onChange={(e) =>
                        updateTeacher(t.id, 'customShiftId', e.target.value)
                      }
                      className="w-full text-xs px-2 py-1.5 border border-slate-200 rounded bg-white focus:outline-none focus:border-teal-700"
                    >
                      <option value="weekday">Ikuti Jadwal Harian</option>
                      {workShifts.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.start} - {s.end})
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2 px-3">
                    <select
                      value={t.arrivalStyle}
                      onChange={(e) =>
                        updateTeacher(
                          t.id,
                          'arrivalStyle',
                          e.target.value as ArrivalStyle
                        )
                      }
                      className="w-full text-xs px-2 py-1.5 border border-slate-200 rounded bg-white focus:outline-none focus:border-teal-700"
                    >
                      <option value="early">Lebih Awal (~25-38m)</option>
                      <option value="normal">Normal (~12-28m)</option>
                      <option value="close">Mendekati Masuk (~5-16m)</option>
                    </select>
                  </td>
                  <td className="py-2 px-3 text-center">
                    <button
                      type="button"
                      disabled={teachers.length <= 1}
                      onClick={() => removeTeacher(t.id)}
                      title="Hapus guru"
                      className="p-1.5 text-slate-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
