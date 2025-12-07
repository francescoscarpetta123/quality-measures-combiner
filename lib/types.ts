export interface MeasureRow {
  qualityMeasure: string;
  interpretation: string;
  result: string;
  performance: string;
  performancePercent: number | null;
  sourceFile: string;
}

export interface ParsedFile {
  fileName: string;
  rows: MeasureRow[];
  error?: string;
}

