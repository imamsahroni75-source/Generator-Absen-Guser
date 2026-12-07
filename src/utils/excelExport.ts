import ExcelJS from 'exceljs';
import { ReportConfig, TeacherReport } from '../types/attendance';
import { formatDurationDots, formatPeriodLabel } from './attendanceGenerator';

function sanitizeSheetName(raw: string, usedNames: Set<string>): string {
  // Excel sheet names max 31 chars and cannot contain \ / ? * [ ] :
  const base = raw.replace(/[\\/?*[\]:]/g, '').trim().slice(0, 28) || 'Guru';
  let candidate = base;
  let idx = 2;
  while (usedNames.has(candidate)) {
    candidate = `${base.slice(0, 26)} ${idx}`;
    idx++;
  }
  usedNames.add(candidate);
  return candidate;
}

const THIN_BLACK = { style: 'thin' as const, color: { argb: 'FF000000' } };
const ALL_BORDERS = {
  top: THIN_BLACK,
  left: THIN_BLACK,
  bottom: THIN_BLACK,
  right: THIN_BLACK,
};

function appendReportWorksheet(
  workbook: ExcelJS.Workbook,
  report: TeacherReport,
  config: ReportConfig,
  sheetName: string
) {
  const ws = workbook.addWorksheet(sheetName, {
    views: [{ showGridLines: config.showExcelGrid }],
    pageSetup: {
      paperSize: 9, // A4
      orientation: 'portrait',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 1,
    },
  });

  // Column widths matching reference screenshot proportions
  ws.columns = [
    { width: 12.5 }, // A: Tanggal
    { width: 14.5 }, // B: Jadwal Kerja
    { width: 10.5 }, // C: Masuk
    { width: 10.5 }, // D: Pulang
    { width: 8 },    // E: TM
    { width: 8 },    // F: Telat
    { width: 8 },    // G: PC
    { width: 8 },    // H: OT
    { width: 10.5 }, // I: WT
    { width: 10.5 }, // J: ATT
    { width: 14 },   // K: Keterangan
  ];

  const baseFont = { name: 'Arial', size: 10, color: { argb: 'FF000000' } };
  const boldFont = { ...baseFont, bold: true };

  // Row 1: Title (merged A1:K1)
  ws.mergeCells('A1:K1');
  ws.getCell('A1').value = 'LAPORAN KEHADIRAN';
  ws.getCell('A1').font = { name: 'Arial', size: 12, bold: true };
  ws.getCell('A1').alignment = { vertical: 'middle', horizontal: 'left' };

  // Row 2: Periode (merged B2:E2)
  ws.getCell('A2').value = 'Periode';
  ws.getCell('A2').font = boldFont;
  ws.mergeCells('B2:E2');
  ws.getCell('B2').value = `: ${formatPeriodLabel(config.startDate, config.endDate)}`;
  ws.getCell('B2').font = boldFont;

  // Row 4: No. AC & Departemen (merged value cells)
  ws.getCell('A4').value = 'No. AC';
  ws.getCell('A4').font = boldFont;
  ws.mergeCells('B4:E4');
  ws.getCell('B4').value = `: ${report.teacher.noAc}`;
  ws.getCell('B4').font = boldFont;

  ws.mergeCells('F4:G4');
  ws.getCell('F4').value = 'Departemen';
  ws.getCell('F4').font = boldFont;
  ws.mergeCells('H4:K4');
  ws.getCell('H4').value = `: ${report.teacher.departemen}`;
  ws.getCell('H4').font = boldFont;

  // Row 5: Nama & Jabatan (merged value cells)
  ws.getCell('A5').value = 'Nama';
  ws.getCell('A5').font = boldFont;
  ws.mergeCells('B5:E5');
  ws.getCell('B5').value = `: ${report.teacher.nama}`;
  ws.getCell('B5').font = boldFont;

  ws.mergeCells('F5:G5');
  ws.getCell('F5').value = 'Jabatan';
  ws.getCell('F5').font = boldFont;
  ws.mergeCells('H5:K5');
  ws.getCell('H5').value = `: ${report.teacher.jabatan}`;
  ws.getCell('H5').font = boldFont;

  // Row 7: Table Headers
  const headers = [
    'Tanggal',
    'Jadwal Kerja',
    'Masuk',
    'Pulang',
    'TM',
    'Telat',
    'PC',
    'OT',
    'WT',
    'ATT',
    'Keterangan',
  ];
  const headerRow = ws.getRow(7);
  headerRow.height = 20;
  headers.forEach((label, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = label;
    cell.font = boldFont;
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = ALL_BORDERS;
  });

  // Attendance rows
  let currentRowIdx = 8;
  for (const r of report.rows) {
    const row = ws.getRow(currentRowIdx);
    row.height = 17;

    const values: (string | number)[] = [
      r.tanggal,
      r.jadwalKerja,
      r.tm ? '' : r.masuk,
      r.tm ? '' : r.pulang,
      r.tm ? 1 : '',
      r.telatCount > 0 ? r.telatCount : '',
      r.pcCount > 0 ? r.pcCount : '',
      r.otCount > 0 ? r.otCount : '',
      r.tm ? '00.00.00' : formatDurationDots(r.wtSec),
      r.tm ? '00.00.00' : formatDurationDots(r.attSec),
      r.keterangan,
    ];

    values.forEach((val, idx) => {
      const cell = row.getCell(idx + 1);
      cell.value = val;
      cell.font = baseFont;
      cell.alignment = {
        horizontal: idx === 10 ? 'left' : 'center',
        vertical: 'middle',
      };
      cell.border = ALL_BORDERS;
    });

    currentRowIdx++;
  }

  // Summary row: merge A+B ("Jml Hari :   23") and merge C+D (empty)
  const sumRow = ws.getRow(currentRowIdx);
  sumRow.height = 19;

  ws.mergeCells(currentRowIdx, 1, currentRowIdx, 2);
  const jmlCell = sumRow.getCell(1);
  jmlCell.value = `Jml Hari :        ${report.summary.jmlHari}`;
  jmlCell.font = boldFont;
  jmlCell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  sumRow.getCell(1).border = ALL_BORDERS;
  sumRow.getCell(2).border = ALL_BORDERS;

  ws.mergeCells(currentRowIdx, 3, currentRowIdx, 4);
  sumRow.getCell(3).value = '';
  sumRow.getCell(3).border = ALL_BORDERS;
  sumRow.getCell(4).border = ALL_BORDERS;

  const remainingSumValues: (string | number)[] = [
    report.summary.totalTm,
    report.summary.totalTelat,
    report.summary.totalPc,
    report.summary.totalOt,
    formatDurationDots(report.summary.totalWtSec),
    formatDurationDots(report.summary.totalAttSec),
    '',
  ];
  remainingSumValues.forEach((val, offset) => {
    const cell = sumRow.getCell(5 + offset);
    cell.value = val;
    cell.font = boldFont;
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = ALL_BORDERS;
  });

  // Legend (clean aligned columns, zero gridlines)
  const legendStart = currentRowIdx + 2;
  ws.mergeCells(legendStart, 1, legendStart, 4);
  ws.getCell(`A${legendStart}`).value = 'Keterangan:';
  ws.getCell(`A${legendStart}`).font = boldFont;
  ws.getRow(legendStart).height = 16;

  const legendItems: [string, string][] = [
    ['TM', ': Tidak Masuk'],
    ['WT', ': Lama Kerja'],
    ['PC', ': Pulang Cepat'],
    ['ATT', ': Lama Hadir'],
    ['OT', ': Lembur'],
  ];

  legendItems.forEach(([code, desc], idx) => {
    const rIdx = legendStart + 1 + idx;
    ws.getRow(rIdx).height = 16;
    ws.getCell(`A${rIdx}`).value = code;
    ws.getCell(`A${rIdx}`).font = baseFont;
    ws.getCell(`A${rIdx}`).alignment = { vertical: 'middle', horizontal: 'left' };

    ws.mergeCells(rIdx, 2, rIdx, 4);
    ws.getCell(`B${rIdx}`).value = desc;
    ws.getCell(`B${rIdx}`).font = baseFont;
    ws.getCell(`B${rIdx}`).alignment = { vertical: 'middle', horizontal: 'left' };
  });

  // Signatures (merged columns to avoid clipping)
  const sigStart = legendStart + 8;
  ws.mergeCells(sigStart, 2, sigStart, 5);
  ws.getCell(`B${sigStart}`).value = config.signature.leftLabel;
  ws.getCell(`B${sigStart}`).font = baseFont;

  ws.mergeCells(sigStart + 1, 2, sigStart + 1, 5);
  ws.getCell(`B${sigStart + 1}`).value = config.signature.leftRole;
  ws.getCell(`B${sigStart + 1}`).font = baseFont;

  ws.mergeCells(sigStart, 8, sigStart, 11);
  ws.getCell(`H${sigStart}`).value = config.signature.rightLocationDate;
  ws.getCell(`H${sigStart}`).font = baseFont;

  ws.mergeCells(sigStart + 1, 8, sigStart + 1, 11);
  ws.getCell(`H${sigStart + 1}`).value = config.signature.rightRole;
  ws.getCell(`H${sigStart + 1}`).font = baseFont;

  const nameRow = sigStart + 6;
  ws.mergeCells(nameRow, 2, nameRow, 5);
  ws.getCell(`B${nameRow}`).value = config.signature.leftName;
  ws.getCell(`B${nameRow}`).font = { ...boldFont, underline: true };

  ws.mergeCells(nameRow + 1, 2, nameRow + 1, 5);
  ws.getCell(`B${nameRow + 1}`).value = config.signature.leftNip;
  ws.getCell(`B${nameRow + 1}`).font = baseFont;

  ws.mergeCells(nameRow, 8, nameRow, 11);
  ws.getCell(`H${nameRow}`).value = config.signature.rightName;
  ws.getCell(`H${nameRow}`).font = { ...boldFont, underline: true };

  ws.mergeCells(nameRow + 1, 8, nameRow + 1, 11);
  ws.getCell(`H${nameRow + 1}`).value = config.signature.rightNip;
  ws.getCell(`H${nameRow + 1}`).font = baseFont;
}

export async function exportReportsToExcel(
  reports: TeacherReport[],
  config: ReportConfig,
  filename: string
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Rekap Hadir Madrasah';
  workbook.created = new Date();

  const usedNames = new Set<string>();
  for (const report of reports) {
    const sheetName = sanitizeSheetName(
      `${report.teacher.noAc} ${report.teacher.nama}`,
      usedNames
    );
    appendReportWorksheet(workbook, report, config, sheetName);
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
