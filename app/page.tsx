"use client";

import { useState, useCallback } from "react";
import { MeasureRow, ParsedFile } from "@/lib/types";
import { parseExcelFile } from "@/lib/excel-parser";
import { exportToExcel } from "@/lib/excel-export";

export default function Home() {
  const [files, setFiles] = useState<ParsedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    setIsProcessing(true);

    const droppedFiles = Array.from(e.dataTransfer.files).filter(
      (file) =>
        file.name.endsWith(".xlsx") ||
        file.name.endsWith(".xls") ||
        file.type.includes("spreadsheet")
    );

    const results = await Promise.all(droppedFiles.map(parseExcelFile));
    setFiles((prev) => [...prev, ...results]);
    setIsProcessing(false);
  }, []);

  const handleFileInput = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!e.target.files) return;
      setIsProcessing(true);

      const selectedFiles = Array.from(e.target.files);
      const results = await Promise.all(selectedFiles.map(parseExcelFile));
      setFiles((prev) => [...prev, ...results]);
      setIsProcessing(false);
      e.target.value = "";
    },
    []
  );

  const removeFile = useCallback((fileName: string) => {
    setFiles((prev) => prev.filter((f) => f.fileName !== fileName));
  }, []);

  const clearAll = useCallback(() => {
    setFiles([]);
  }, []);

  const allRows: MeasureRow[] = files.flatMap((f) => f.rows);
  
  // Group rows by source file for display
  const rowsByFacility: Record<string, MeasureRow[]> = {};
  allRows.forEach((row) => {
    if (!rowsByFacility[row.sourceFile]) {
      rowsByFacility[row.sourceFile] = [];
    }
    rowsByFacility[row.sourceFile].push(row);
  });

  const getPerformanceColor = (percent: number | null): string => {
    if (percent === null) return "bg-gray-50";
    if (percent >= 50) return "bg-[var(--success-bg)] text-green-800";
    return "bg-[var(--danger-bg)] text-red-800";
  };

  const handleExport = () => {
    if (allRows.length > 0) {
      exportToExcel(allRows);
    }
  };

  return (
    <main className="min-h-screen p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight mb-2">
          Quality Measures Combiner
        </h1>
        <p className="text-[var(--muted)]">
          Drop Excel files to combine quality measure tables into one view
        </p>
      </div>

      {/* Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          relative border-2 border-dashed rounded-xl p-12 text-center
          transition-all duration-200 cursor-pointer mb-8
          ${
            isDragging
              ? "border-[var(--accent)] bg-blue-50"
              : "border-[var(--border)] hover:border-gray-400"
          }
        `}
      >
        <input
          type="file"
          multiple
          accept=".xlsx,.xls"
          onChange={handleFileInput}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        <div className="pointer-events-none">
          <svg
            className="w-12 h-12 mx-auto mb-4 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <p className="text-lg font-medium mb-1">
            {isProcessing
              ? "Processing..."
              : isDragging
              ? "Drop files here"
              : "Drop Excel files here"}
          </p>
          <p className="text-sm text-[var(--muted)]">
            or click to browse • .xlsx files only
          </p>
        </div>
      </div>

      {/* File List */}
      {files.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-medium text-[var(--muted)] uppercase tracking-wider">
              Uploaded Files ({files.length})
            </h2>
            <button
              onClick={clearAll}
              className="text-sm text-red-600 hover:text-red-700 transition-colors"
            >
              Clear all
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {files.map((file) => (
              <div
                key={file.fileName}
                className={`
                  inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm
                  ${file.error ? "bg-red-50 text-red-700" : "bg-gray-100"}
                `}
              >
                <span className="truncate max-w-[200px]">{file.fileName}</span>
                <span className="text-[var(--muted)]">
                  ({file.error ? "error" : `${file.rows.length} rows`})
                </span>
                <button
                  onClick={() => removeFile(file.fileName)}
                  className="ml-1 text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
          {files.some((f) => f.error) && (
            <div className="mt-3 space-y-1">
              {files
                .filter((f) => f.error)
                .map((f) => (
                  <p key={f.fileName} className="text-sm text-red-600">
                    {f.fileName}: {f.error}
                  </p>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Combined Table */}
      {allRows.length > 0 && (
        <div className="bg-white border border-[var(--border)] rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
            <h2 className="font-semibold">
              Combined Results{" "}
              <span className="font-normal text-[var(--muted)]">
                ({allRows.length} measures)
              </span>
            </h2>
            <button
              onClick={handleExport}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--accent)] text-white rounded-lg
                         hover:bg-blue-600 transition-colors text-sm font-medium"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                />
              </svg>
              Download Excel
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left">
                  <th className="px-6 py-3 font-medium text-[var(--muted)]">
                    Quality Measure
                  </th>
                  <th className="px-6 py-3 font-medium text-[var(--muted)]">
                    Interpretation
                  </th>
                  <th className="px-6 py-3 font-medium text-[var(--muted)]">
                    Result
                  </th>
                  <th className="px-6 py-3 font-medium text-[var(--muted)]">
                    Performance
                  </th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(rowsByFacility).map(([facility, rows]) => (
                  <>
                    {/* Facility Header */}
                    <tr key={`header-${facility}`} className="bg-blue-50 border-t-2 border-[var(--accent)]">
                      <td colSpan={4} className="px-6 py-3">
                        <div className="flex items-center gap-2">
                          <svg className="w-4 h-4 text-[var(--accent)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                          </svg>
                          <span className="font-semibold text-[var(--accent)]">{facility}</span>
                          <span className="text-xs text-[var(--muted)]">({rows.length} measures)</span>
                        </div>
                      </td>
                    </tr>
                    {/* Facility Rows */}
                    {rows.map((row, idx) => (
                      <tr key={`${facility}-${idx}`} className="hover:bg-gray-50 border-b border-[var(--border)]">
                        <td className="px-6 py-3 font-medium">{row.qualityMeasure}</td>
                        <td className="px-6 py-3 text-[var(--muted)] text-xs max-w-[200px]">
                          {row.interpretation}
                        </td>
                        <td className="px-6 py-3">{row.result}</td>
                        <td className={`px-6 py-3 ${getPerformanceColor(row.performancePercent)}`}>
                          <div className="flex items-center gap-2">
                            {row.performancePercent !== null && (
                              <span className="font-semibold">
                                {row.performancePercent.toFixed(1)}%
                              </span>
                            )}
                            <span className="text-xs opacity-75 truncate max-w-[250px]">
                              {row.performance}
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Empty State */}
      {files.length === 0 && (
        <div className="text-center py-16 text-[var(--muted)]">
          <p>No files uploaded yet. Drop some Excel files above to get started.</p>
        </div>
      )}
    </main>
  );
}

