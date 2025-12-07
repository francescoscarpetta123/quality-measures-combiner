import * as XLSX from 'xlsx';
import { MeasureRow, ParsedFile } from './types';

/**
 * Extract the percentage from performance text like "equal to or better than 43.9% of SNFs nationwide"
 */
function extractPercentage(text: string): number | null {
  if (!text) return null;
  const match = text.match(/(\d+\.?\d*)%/);
  if (match) {
    return parseFloat(match[1]);
  }
  return null;
}

/**
 * Parse an Excel file and extract the quality measures table from "Overview of Measure Results" tab
 */
export async function parseExcelFile(file: File): Promise<ParsedFile> {
  const fileName = file.name;
  
  try {
    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: 'array' });
    
    // Find the "Overview of Measure Results" sheet
    const sheetName = workbook.SheetNames.find(
      name => name.toLowerCase().includes('overview') && name.toLowerCase().includes('measure')
    ) || workbook.SheetNames.find(
      name => name.toLowerCase().includes('overview of measure results')
    );
    
    if (!sheetName) {
      return {
        fileName,
        rows: [],
        error: `Could not find "Overview of Measure Results" tab. Available sheets: ${workbook.SheetNames.join(', ')}`
      };
    }
    
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json<string[]>(worksheet, { header: 1 });
    
    // Find the header row (contains "Quality Measure")
    let headerRowIndex = -1;
    for (let i = 0; i < jsonData.length; i++) {
      const row = jsonData[i];
      if (row && row.some(cell => 
        typeof cell === 'string' && cell.toLowerCase().includes('quality measure')
      )) {
        headerRowIndex = i;
        break;
      }
    }
    
    if (headerRowIndex === -1) {
      return {
        fileName,
        rows: [],
        error: 'Could not find header row with "Quality Measure" column'
      };
    }
    
    // Extract data rows (skip header)
    const rows: MeasureRow[] = [];
    for (let i = headerRowIndex + 1; i < jsonData.length; i++) {
      const row = jsonData[i];
      if (!row || row.length === 0) continue;
      
      // Column A: Quality Measure name
      const qualityMeasure = String(row[0] || '').trim();
      
      // Skip empty rows
      if (!qualityMeasure) {
        continue;
      }
      
      // Stop at notes section entirely
      if (qualityMeasure.toLowerCase().startsWith('note') || 
          qualityMeasure.toLowerCase().includes('[a]') ||
          qualityMeasure.toLowerCase().includes('[b]')) {
        break;
      }
      
      // Column B: Measure Result Interpretation
      const interpretation = String(row[1] || '').trim();
      
      // Column C: Your SNF's Baseline Period Measure Result
      const result = String(row[2] || '').trim();
      
      // Column D: Performance comparison text
      const performance = String(row[3] || '').trim();
      
      // Extract percentage for color coding
      const performancePercent = extractPercentage(performance);
      
      rows.push({
        qualityMeasure,
        interpretation,
        result,
        performance,
        performancePercent,
        sourceFile: fileName
      });
    }
    
    return { fileName, rows };
  } catch (error) {
    return {
      fileName,
      rows: [],
      error: `Error parsing file: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Parse multiple Excel files and combine all rows
 */
export async function parseMultipleFiles(files: File[]): Promise<ParsedFile[]> {
  const results = await Promise.all(files.map(parseExcelFile));
  return results;
}

