import React, { useState } from 'react';
import { AttendanceRow, ReportConfig, TeacherReport } from '../types/attendance';
import {
  formatDurationDots,
  formatPeriodLabel,
  recalcRow,
} from '../utils/attendanceGenerator';

interface ReportSheetProps {
  report: TeacherReport;
  config: ReportConfig;
  interactive?: boolean;
  onUpdateRow?: (teacherId: string, dateIso: string, updated: AttendanceRow) => void;
  onDeleteRow?: (teacherId: string, dateIso: string) => void;
}

export const ReportSheet: React.FC<ReportSheetProps> = ({
  report,
  config,
  interactive = false,
  onUpdateRow,
  onDeleteRow,
}) => {
  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [draftJadwal, setDraftJadwal] = useState('');
  const [draftMasuk, setDraftMasuk] = useState('');
  const [draftPulang, setDraftPulang] = useState('');
  const [draftTm, setDraftTm] = useState(false);
  const [draftOt, setDraftOt] = useState(0);
  const [draftKet, setDraftKet] = useState('');

  const { teacher, rows, summary } = report;

  const startEdit = (row: AttendanceRow) => {
    if (!interactive || !onUpdateRow) return;
    setEditingDate(row.dateIso);
    setDraftJadwal(row.jadwalKerja);
    setDraftMasuk(row.masuk);
    setDraftPulang(row.pulang);
    setDraftTm(row.tm);
    setDraftOt(row.otCount);
    setDraftKet(row.keterangan);
  };

  const saveEdit = (row: AttendanceRow) => {
    if (!onUpdateRow) return;
    const updated = recalcRow({
      ...row,
      jadwalKerja: draftJadwal,
      masuk: draftMasuk,
      pulang: draftPulang,
      tm: draftTm,
      otCount: Math.max(0, Number(draftOt) || 0),
      keterangan: draftKet,
    });
    onUpdateRow(teacher.id, row.dateIso, updated);
    setEditingDate(null);
  };

  return (
    <div
      className={`report-sheet w-full max-w-[794px] mx-auto bg-white text-black px-5 py-4 ${
        config.showExcelGrid ? 'excel-grid-bg' : ''
      }`}
    >
      {/* Title & Period */}
      <div className="mb-3 leading-[1.35]">
        <div className="text-[14px] font-bold tracking-tight uppercase">
          LAPORAN KEHADIRAN
        </div>
        <div className="grid grid-cols-[84px_1fr] text-[11px] font-bold">
          <span>Periode</span>
          <span>: {formatPeriodLabel(config.startDate, config.endDate)}</span>
        </div>
      </div>

      {/* Teacher Metadata */}
      <div className="grid grid-cols-12 text-[11px] font-bold mb-3 leading-[1.45]">
        <div className="col-span-6 grid grid-cols-[84px_1fr]">
          <span>No. AC</span>
          <span>: {teacher.noAc}</span>
        </div>
        <div className="col-span-6 grid grid-cols-[94px_1fr]">
          <span>Departemen</span>
          <span>: {teacher.departemen}</span>
        </div>
        <div className="col-span-6 grid grid-cols-[84px_1fr]">
          <span>Nama</span>
          <span>: {teacher.nama}</span>
        </div>
        <div className="col-span-6 grid grid-cols-[94px_1fr]">
          <span>Jabatan</span>
          <span>: {teacher.jabatan}</span>
        </div>
      </div>

      {/* Attendance Grid Table */}
      <table className="w-full border-collapse text-[10.5px] leading-[1.25] bg-white">
        <thead>
          <tr className="h-[22px]">
            <th className="border border-black font-bold text-center px-1.5 w-[10.5%]">
              Tanggal
            </th>
            <th className="border border-black font-bold text-center px-1.5 w-[12.5%]">
              Jadwal Kerja
            </th>
            <th className="border border-black font-bold text-center px-1 w-[9%]">
              Masuk
            </th>
            <th className="border border-black font-bold text-center px-1 w-[9%]">
              Pulang
            </th>
            <th className="border border-black font-bold text-center px-1 w-[6%]">
              TM
            </th>
            <th className="border border-black font-bold text-center px-1 w-[6%]">
              Telat
            </th>
            <th className="border border-black font-bold text-center px-1 w-[6%]">
              PC
            </th>
            <th className="border border-black font-bold text-center px-1 w-[6%]">
              OT
            </th>
            <th className="border border-black font-bold text-center px-1 w-[9%]">
              WT
            </th>
            <th className="border border-black font-bold text-center px-1 w-[9%]">
              ATT
            </th>
            <th className="border border-black font-bold text-center px-1.5 w-[17%]">
              Keterangan
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const isEditing = interactive && editingDate === row.dateIso;

            if (isEditing) {
              return (
                <tr key={row.dateIso} className="h-[26px] bg-teal-50/70">
                  <td className="border border-black text-center px-1">
                    {row.tanggal}
                  </td>
                  <td className="border border-black px-0.5 text-center">
                    <input
                      type="text"
                      value={draftJadwal}
                      onChange={(e) => setDraftJadwal(e.target.value)}
                      placeholder="07:00 - 14:30"
                      className="w-full text-center text-[10px] border border-teal-500 bg-white px-0.5 py-0.5 rounded-xs"
                    />
                  </td>
                  <td className="border border-black px-0.5 text-center">
                    <input
                      type="text"
                      value={draftMasuk}
                      disabled={draftTm}
                      onChange={(e) => setDraftMasuk(e.target.value)}
                      placeholder="06:40:12"
                      className="w-full text-center text-[10px] border border-teal-500 bg-white px-0.5 py-0.5 rounded-xs disabled:bg-slate-100"
                    />
                  </td>
                  <td className="border border-black px-0.5 text-center">
                    <input
                      type="text"
                      value={draftPulang}
                      disabled={draftTm}
                      onChange={(e) => setDraftPulang(e.target.value)}
                      placeholder="14:35:20"
                      className="w-full text-center text-[10px] border border-teal-500 bg-white px-0.5 py-0.5 rounded-xs disabled:bg-slate-100"
                    />
                  </td>
                  <td className="border border-black text-center px-1">
                    <input
                      type="checkbox"
                      checked={draftTm}
                      onChange={(e) => setDraftTm(e.target.checked)}
                      title="Tidak Masuk"
                    />
                  </td>
                  <td className="border border-black text-center text-slate-400">
                    -
                  </td>
                  <td className="border border-black text-center text-slate-400">
                    -
                  </td>
                  <td className="border border-black px-0.5 text-center">
                    <input
                      type="number"
                      min={0}
                      max={9}
                      value={draftOt}
                      onChange={(e) => setDraftOt(Number(e.target.value) || 0)}
                      className="w-full text-center text-[10px] border border-teal-500 bg-white px-0.5 py-0.5 rounded-xs"
                    />
                  </td>
                  <td className="border border-black text-center px-1 text-slate-500">
                    auto
                  </td>
                  <td className="border border-black text-center px-1 text-slate-400">
                    auto
                  </td>
                  <td className="border border-black px-1">
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={draftKet}
                        onChange={(e) => setDraftKet(e.target.value)}
                        placeholder="Ket..."
                        className="w-full text-[10px] border border-teal-500 bg-white px-1 py-0.5 rounded-xs"
                      />
                      <button
                        type="button"
                        onClick={() => saveEdit(row)}
                        className="px-1.5 py-0.5 text-[9.5px] font-bold bg-teal-700 text-white rounded-xs shrink-0 cursor-pointer"
                      >
                        OK
                      </button>
                      {onDeleteRow && (
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteRow(teacher.id, row.dateIso);
                            setEditingDate(null);
                          }}
                          title="Hapus tanggal ini dari jadwal guru (tidak dihitung alpha/TM)"
                          className="px-1 py-0.5 text-[9.5px] font-semibold bg-slate-200 text-slate-700 hover:bg-rose-100 hover:text-rose-700 rounded-xs shrink-0 cursor-pointer"
                        >
                          Off
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            }

            return (
              <tr
                key={row.dateIso}
                onClick={() => startEdit(row)}
                title={interactive ? 'Klik baris untuk mengubah jam atau keterangan' : undefined}
                className={`h-[19px] ${
                  interactive ? 'hover:bg-teal-50/60 cursor-pointer transition-colors' : ''
                }`}
              >
                <td className="border border-black text-center px-1">
                  {row.tanggal}
                </td>
                <td className="border border-black text-center px-1">
                  {row.jadwalKerja}
                </td>
                <td className="border border-black text-center px-1">
                  {row.tm ? '' : row.masuk}
                </td>
                <td className="border border-black text-center px-1">
                  {row.tm ? '' : row.pulang}
                </td>
                <td className="border border-black text-center px-1">
                  {row.tm ? '1' : ''}
                </td>
                <td className="border border-black text-center px-1">
                  {row.telatCount > 0 ? row.telatCount : ''}
                </td>
                <td className="border border-black text-center px-1">
                  {row.pcCount > 0 ? row.pcCount : ''}
                </td>
                <td className="border border-black text-center px-1">
                  {row.otCount > 0 ? row.otCount : ''}
                </td>
                <td className="border border-black text-center px-1">
                  {row.tm ? '00.00.00' : formatDurationDots(row.wtSec)}
                </td>
                <td className="border border-black text-center px-1">
                  {row.tm ? '00.00.00' : formatDurationDots(row.attSec)}
                </td>
                <td className="border border-black text-left px-1.5">
                  {row.keterangan}
                </td>
              </tr>
            );
          })}

          {/* Summary Row */}
          <tr className="h-[22px] font-bold bg-white">
            <td colSpan={2} className="border border-black px-2">
              <div className="flex items-center justify-between pr-5">
                <span>Jml Hari :</span>
                <span>{summary.jmlHari}</span>
              </div>
            </td>
            <td colSpan={2} className="border border-black"></td>
            <td className="border border-black text-center px-1">
              {summary.totalTm}
            </td>
            <td className="border border-black text-center px-1">
              {summary.totalTelat}
            </td>
            <td className="border border-black text-center px-1">
              {summary.totalPc}
            </td>
            <td className="border border-black text-center px-1">
              {summary.totalOt}
            </td>
            <td className="border border-black text-center px-1">
              {formatDurationDots(summary.totalWtSec)}
            </td>
            <td className="border border-black text-center px-1">
              {formatDurationDots(summary.totalAttSec)}
            </td>
            <td className="border border-black"></td>
          </tr>
        </tbody>
      </table>

      {/* Legend */}
      <div className="mt-4 text-[10.5px] leading-[1.55] text-black">
        <div className="font-bold mb-0.5">Keterangan:</div>
        <div className="grid grid-cols-[40px_10px_1fr]">
          <span>TM</span>
          <span>:</span>
          <span>Tidak Masuk</span>
        </div>
        <div className="grid grid-cols-[40px_10px_1fr]">
          <span>WT</span>
          <span>:</span>
          <span>Lama Kerja</span>
        </div>
        <div className="grid grid-cols-[40px_10px_1fr]">
          <span>PC</span>
          <span>:</span>
          <span>Pulang Cepat</span>
        </div>
        <div className="grid grid-cols-[40px_10px_1fr]">
          <span>ATT</span>
          <span>:</span>
          <span>Lama Hadir</span>
        </div>
        <div className="grid grid-cols-[40px_10px_1fr]">
          <span>OT</span>
          <span>:</span>
          <span>Lembur</span>
        </div>
      </div>

      {/* Signatures */}
      <div className="mt-7 grid grid-cols-12 text-[11px] leading-[1.45] text-black">
        <div className="col-span-7 pl-12">
          <div>{config.signature.leftLabel}</div>
          <div>{config.signature.leftRole}</div>
          <div className="h-16"></div>
          <div className="font-bold underline">{config.signature.leftName}</div>
          <div>{config.signature.leftNip}</div>
        </div>
        <div className="col-span-5">
          <div>{config.signature.rightLocationDate}</div>
          <div>{config.signature.rightRole}</div>
          <div className="h-16"></div>
          <div className="font-bold underline">{config.signature.rightName}</div>
          <div>{config.signature.rightNip}</div>
        </div>
      </div>
    </div>
  );
};
