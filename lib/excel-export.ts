import * as XLSX from 'xlsx';
import { MeasureRow } from './types';

/**
 * Export combined measure data to an Excel file, grouped by facility
 */
export function exportToExcel(rows: MeasureRow[], fileName: string = 'combined-measures.xlsx'): void {
  // Group rows by facility
  const rowsByFacility: Record<string, MeasureRow[]> = {};
  rows.forEach((row) => {
    if (!rowsByFacility[row.sourceFile]) {
      rowsByFacility[row.sourceFile] = [];
    }
    rowsByFacility[row.sourceFile].push(row);
  });

  // Build export data with facility headers
  const exportData: Record<string, string | number>[] = [];
  
  Object.entries(rowsByFacility).forEach(([facility, facilityRows], facilityIndex) => {
    // Add blank row between facilities (except for first one)
    if (facilityIndex > 0) {
      exportData.push({
        'Quality Measure': '',
        'Interpretation': '',
        'Result': '',
        'Performance': '',
        'Performance %': ''
      });
    }
    
    // Add facility header row
    exportData.push({
      'Quality Measure': `═══ ${facility} ═══`,
      'Interpretation': '',
      'Result': '',
      'Performance': '',
      'Performance %': ''
    });
    
    // Add data rows for this facility
    facilityRows.forEach(row => {
      exportData.push({
        'Quality Measure': row.qualityMeasure,
        'Interpretation': row.interpretation,
        'Result': row.result,
        'Performance': row.performance,
        'Performance %': row.performancePercent !== null ? row.performancePercent : 'N/A'
      });
    });
  });

  // Create worksheet
  const worksheet = XLSX.utils.json_to_sheet(exportData);

  // Set column widths
  worksheet['!cols'] = [
    { wch: 45 },  // Quality Measure
    { wch: 35 },  // Interpretation
    { wch: 20 },  // Result
    { wch: 50 },  // Performance
    { wch: 15 },  // Performance %
  ];

  // Create workbook
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Combined Measures');

  // Trigger download
  XLSX.writeFile(workbook, fileName);
}

