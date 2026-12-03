import { downloadFile } from '@iris-ui-kit/core/io'
import { toSpreadsheetXml, type SpreadsheetXmlOptions } from '@iris-ui-kit/core/table'
import type { IrisTableColumn } from './types'

/**
 * Serialize rows to a SpreadsheetML (Excel/LibreOffice-native) XML string —
 * the dependency-free counterpart to {@link exportCsv}. Column order sets field
 * order; values read via `dataIndex` (defaulting to `key`).
 */
export function exportExcel<Row extends Record<string, unknown>>(
  rows: readonly Row[],
  columns: readonly IrisTableColumn<Row>[],
  options?: SpreadsheetXmlOptions,
): string {
  return toSpreadsheetXml(
    rows as readonly Record<string, unknown>[],
    columns.map((c) => ({
      key: c.key,
      title: c.title,
      dataIndex: typeof c.dataIndex === 'string' ? c.dataIndex : undefined,
    })),
    options,
  )
}

/**
 * Trigger a download of the given SpreadsheetML string. A host `FileSaveHandler`
 * (set via `setFileSaveHandler`) intercepts it for native save in desktop/mobile
 * shells; otherwise falls back to the browser `<a download>`. SSR-safe.
 */
export async function downloadExcel(filename: string, xml: string): Promise<void> {
  await downloadFile({
    filename,
    content: xml,
    mimeType: 'application/vnd.ms-excel;charset=utf-8',
  })
}
