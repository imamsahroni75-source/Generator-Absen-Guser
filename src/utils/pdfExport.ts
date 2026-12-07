import { jsPDF } from 'jspdf';
import { ReportConfig, TeacherReport } from '../types/attendance';
import { formatDurationDots, formatPeriodLabel } from './attendanceGenerator';

const PAGE_W = 210; // A4 width mm
const MARGIN_X = 12;
const CONTENT_W = PAGE_W - MARGIN_X * 2; // 186mm

const COL_WIDTHS = [20, 24, 17, 17, 10, 10, 10, 10, 18, 18, 32]; // sum = 186mm
const HEADERS = [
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

function drawCenteredText(
  doc: jsPDF,
  text: string,
  cellX: number,
  cellY: number,
  cellW: number,
  cellH: number
) {
  if (!text) return;
  const centerX = cellX + cellW / 2;
  const baselineY = cellY + cellH / 2 + 1.1;
  doc.text(text, centerX, baselineY, { align: 'center' });
}

function drawLeftText(
  doc: jsPDF,
  text: string,
  cellX: number,
  cellY: number,
  cellH: number,
  padLeft = 1.6
) {
  if (!text) return;
  const baselineY = cellY + cellH / 2 + 1.1;
  doc.text(text, cellX + padLeft, baselineY, { align: 'left' });
}

function drawReportPage(
  doc: jsPDF,
  report: TeacherReport,
  config: ReportConfig
) {
  doc.setDrawColor(0, 0, 0);
  doc.setTextColor(0, 0, 0);
  doc.setLineWidth(0.22);

  let y = 14;

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text('LAPORAN KEHADIRAN', MARGIN_X, y);
  y += 5;

  // Periode
  doc.setFontSize(9);
  doc.text('Periode', MARGIN_X, y);
  doc.text(`: ${formatPeriodLabel(config.startDate, config.endDate)}`, MARGIN_X + 22, y);
  y += 6.5;

  // Teacher metadata (2 columns)
  const rightMetaX = MARGIN_X + 94;
  doc.text('No. AC', MARGIN_X, y);
  doc.text(`: ${report.teacher.noAc}`, MARGIN_X + 22, y);
  doc.text('Departemen', rightMetaX, y);
  doc.text(`: ${report.teacher.departemen}`, rightMetaX + 23, y);
  y += 4.6;

  doc.text('Nama', MARGIN_X, y);
  doc.text(`: ${report.teacher.nama}`, MARGIN_X + 22, y);
  doc.text('Jabatan', rightMetaX, y);
  doc.text(`: ${report.teacher.jabatan}`, rightMetaX + 23, y);
  y += 5.5;

  // Auto-fit row height so even 31-day months fit comfortably on 1 A4 page
  const rowCount = report.rows.length;
  const rowH = rowCount > 26 ? 4.65 : 5.15;
  const headerH = 5.8;
  const sumH = 5.6;

  // Header Row
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  let cx = MARGIN_X;
  for (let i = 0; i < HEADERS.length; i++) {
    const w = COL_WIDTHS[i];
    doc.rect(cx, y, w, headerH);
    drawCenteredText(doc, HEADERS[i], cx, y, w, headerH);
    cx += w;
  }
  y += headerH;

  // Attendance Rows
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);

  for (const r of report.rows) {
    const vals = [
      r.tanggal,
      r.jadwalKerja,
      r.tm ? '' : r.masuk,
      r.tm ? '' : r.pulang,
      r.tm ? '1' : '',
      r.telatCount > 0 ? String(r.telatCount) : '',
      r.pcCount > 0 ? String(r.pcCount) : '',
      r.otCount > 0 ? String(r.otCount) : '',
      r.tm ? '00.00.00' : formatDurationDots(r.wtSec),
      r.tm ? '00.00.00' : formatDurationDots(r.attSec),
      r.keterangan,
    ];

    cx = MARGIN_X;
    for (let i = 0; i < vals.length; i++) {
      const w = COL_WIDTHS[i];
      doc.rect(cx, y, w, rowH);
      if (i === 10) {
        drawLeftText(doc, vals[i], cx, y, rowH);
      } else {
        drawCenteredText(doc, vals[i], cx, y, w, rowH);
      }
      cx += w;
    }
    y += rowH;
  }

  // Summary Row (merged Col 1+2 and merged Col 3+4)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  cx = MARGIN_X;

  const mergedJmlW = COL_WIDTHS[0] + COL_WIDTHS[1];
  doc.rect(cx, y, mergedJmlW, sumH);
  drawLeftText(doc, 'Jml Hari :', cx, y, sumH, 2);
  doc.text(
    String(report.summary.jmlHari),
    cx + mergedJmlW - 7,
    y + sumH / 2 + 1.1,
    { align: 'right' }
  );
  cx += mergedJmlW;

  const mergedEmptyW = COL_WIDTHS[2] + COL_WIDTHS[3];
  doc.rect(cx, y, mergedEmptyW, sumH);
  cx += mergedEmptyW;

  const sumRest = [
    String(report.summary.totalTm),
    String(report.summary.totalTelat),
    String(report.summary.totalPc),
    String(report.summary.totalOt),
    formatDurationDots(report.summary.totalWtSec),
    formatDurationDots(report.summary.totalAttSec),
    '',
  ];
  for (let i = 0; i < sumRest.length; i++) {
    const w = COL_WIDTHS[4 + i];
    doc.rect(cx, y, w, sumH);
    drawCenteredText(doc, sumRest[i], cx, y, w, sumH);
    cx += w;
  }
  y += sumH + 7;

  // Legend (clean, aligned colons, no borders)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Keterangan:', MARGIN_X, y);
  y += 4.3;

  doc.setFont('helvetica', 'normal');
  const legendItems: [string, string][] = [
    ['TM', 'Tidak Masuk'],
    ['WT', 'Lama Kerja'],
    ['PC', 'Pulang Cepat'],
    ['ATT', 'Lama Hadir'],
    ['OT', 'Lembur'],
  ];
  for (const [code, desc] of legendItems) {
    doc.text(code, MARGIN_X, y);
    doc.text(':', MARGIN_X + 11, y);
    doc.text(desc, MARGIN_X + 14, y);
    y += 4.1;
  }

  // Signatures
  y += 7;
  const leftSigX = MARGIN_X + 16;
  const rightSigX = MARGIN_X + 112;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(config.signature.leftLabel, leftSigX, y);
  doc.text(config.signature.rightLocationDate, rightSigX, y);
  y += 4.4;

  doc.text(config.signature.leftRole, leftSigX, y);
  doc.text(config.signature.rightRole, rightSigX, y);
  y += 17;

  doc.setFont('helvetica', 'bold');
  doc.text(config.signature.leftName, leftSigX, y);
  const leftNameW = doc.getTextWidth(config.signature.leftName);
  doc.setLineWidth(0.25);
  doc.line(leftSigX, y + 0.8, leftSigX + leftNameW, y + 0.8);

  doc.text(config.signature.rightName, rightSigX, y);
  const rightNameW = doc.getTextWidth(config.signature.rightName);
  doc.line(rightSigX, y + 0.8, rightSigX + rightNameW, y + 0.8);
  y += 4.4;

  doc.setFont('helvetica', 'normal');
  doc.text(config.signature.leftNip, leftSigX, y);
  doc.text(config.signature.rightNip, rightSigX, y);
}

export function exportReportsToPdf(
  reports: TeacherReport[],
  config: ReportConfig,
  filename: string
): void {
  if (reports.length === 0) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  reports.forEach((report, idx) => {
    if (idx > 0) doc.addPage('a4', 'portrait');
    drawReportPage(doc, report, config);
  });

  // Trigger direct browser file download (works reliably inside iframes)
  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
