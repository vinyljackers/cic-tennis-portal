/**
 * CSV/Excel export service.
 * Generates real CSV files and triggers browser downloads.
 */
import { saveAs } from 'file-saver'

export function exportCSV(filename: string, headers: string[], rows: string[][]): void {
  const csvContent = [
    headers.map(escapeCSV).join(';'),
    ...rows.map((row) => row.map(escapeCSV).join(';')),
  ].join('\r\n')

  // BOM for Excel UTF-8 compatibility
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8' })
  saveAs(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`)
}

function escapeCSV(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  if (safe.includes(';') || safe.includes('"') || safe.includes('\n')) {
    return `"${safe.replace(/"/g, '""')}"`
  }
  return safe
}

/**
 * Export any array of objects as CSV with automatic column detection.
 */
export function exportArrayAsCSV<T extends Record<string, unknown>>(
  filename: string,
  data: T[],
  columns?: { key: keyof T; label: string }[],
): void {
  if (data.length === 0) return

  const cols = columns || Object.keys(data[0]).map((key) => ({ key: key as keyof T, label: key as string }))
  const headers = cols.map((c) => c.label)
  const rows = data.map((item) =>
    cols.map((c) => {
      const val = item[c.key]
      return val == null ? '' : String(val)
    }),
  )

  exportCSV(filename, headers, rows)
}
