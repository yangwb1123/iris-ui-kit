import * as React from 'react'
import { projectTableSummary } from '@iris-ui-kit/core/table'
import { justifyFor } from './cell-helpers'
import { summaryStickyAttr } from './interaction-helpers'
import type { IrisTableAlign, IrisTableColumn } from './types'

export interface FooterCellSpanState {
  skipped: boolean
  colspan: number
  spanStyle: React.CSSProperties | null
}

export interface TableSummaryRowProps<Row extends Record<string, unknown>> {
  rows: Row[]
  groupKey?: string
  extraStyle?: React.CSSProperties
  footerRowIndex?: number
  gridTemplateColumns: string
  summarySticky: boolean
  rowDrag: boolean
  showRowNumbers: boolean
  seq: boolean
  hasDetail: boolean
  selectable: 'none' | 'single' | 'multi'
  leafColumns: IrisTableColumn<Row>[]
  visibleColSet: Set<number> | null
  baseCellStyle: React.CSSProperties
  cellOverflowOverride: React.CSSProperties
  showFooterOverflow: boolean
  footerAlign?: IrisTableAlign
  aggregateAccuracy?: number
  colTrack: (index: number) => number
  pinnedStyle: (key: string) => React.CSSProperties | null
  stickyFooter: boolean
  leadingTrackStyle: (
    track: 'rowDrag' | 'sequence' | 'detail' | 'selection',
    background?: string,
  ) => React.CSSProperties | null
  footerTooltip: (column: IrisTableColumn<Row>) => string | undefined
  footerCellSpan: (rowIndex: number, columnIndex: number) => FooterCellSpanState
  /** Batch DY column fade: `'in' | 'out'` while the column is mid-fade (undefined otherwise). */
  columnFadeAttr: (col: IrisTableColumn<Row>) => 'in' | 'out' | undefined
  /** Batch DY column fade: `{ opacity: 0 }` on the fade's starting phase, null otherwise. */
  columnFadeStyle: (col: IrisTableColumn<Row>) => React.CSSProperties | null
  getCellValue: (row: Row, column: IrisTableColumn<Row>) => unknown
}

/** Render one global or group summary row, including footer span handling. */
export function TableSummaryRow<Row extends Record<string, unknown>>({
  rows,
  groupKey,
  extraStyle,
  footerRowIndex,
  gridTemplateColumns,
  summarySticky,
  rowDrag,
  showRowNumbers,
  seq,
  hasDetail,
  selectable,
  leafColumns,
  visibleColSet,
  baseCellStyle,
  cellOverflowOverride,
  showFooterOverflow,
  footerAlign,
  aggregateAccuracy,
  colTrack,
  pinnedStyle,
  stickyFooter,
  leadingTrackStyle,
  footerTooltip,
  footerCellSpan,
  columnFadeAttr,
  columnFadeStyle,
  getCellValue,
}: TableSummaryRowProps<Row>): React.ReactElement {
  const summary = projectTableSummary(rows, leafColumns, getCellValue, aggregateAccuracy)

  return (
    <div
      role="row"
      data-iris-table-row="summary"
      data-iris-group-summary={groupKey !== undefined ? groupKey : undefined}
      data-iris-summary-sticky={summaryStickyAttr(summarySticky)}
      style={{
        display: 'grid',
        gridTemplateColumns,
        fontWeight: 600,
        borderTop: '2px solid var(--iris-border)',
        background: 'var(--iris-surface)',
        width: 'max-content',
        minWidth: '100%',
        ...(stickyFooter
          ? { position: 'sticky', bottom: 0, zIndex: 3, background: 'var(--iris-surface)' }
          : null),
        ...extraStyle,
      }}
    >
      {rowDrag ? (
        <div
          role="cell"
          data-iris-summary-track="__drag"
          style={{ ...baseCellStyle, ...leadingTrackStyle('rowDrag', 'var(--iris-surface)') }}
        />
      ) : null}
      {showRowNumbers ? (
        <div
          role="cell"
          data-iris-summary-track={seq ? '__seq' : '__row-ref'}
          style={{ ...baseCellStyle, ...leadingTrackStyle('sequence', 'var(--iris-surface)') }}
        />
      ) : null}
      {hasDetail ? (
        <div
          role="cell"
          data-iris-table-cell="__expand"
          style={{ ...baseCellStyle, ...leadingTrackStyle('detail', 'var(--iris-surface)') }}
        />
      ) : null}
      {selectable !== 'none' ? (
        <div
          role="cell"
          data-iris-table-cell="__selection"
          style={{ ...baseCellStyle, ...leadingTrackStyle('selection', 'var(--iris-surface)') }}
        />
      ) : null}
      {leafColumns.map((column, columnIndex) => {
        if (visibleColSet && !visibleColSet.has(columnIndex)) return null
        const spanState =
          footerRowIndex === undefined ? null : footerCellSpan(footerRowIndex, columnIndex)
        if (spanState?.skipped) return null
        const { operation, value } = summary.cells[columnIndex]!
        return (
          <div
            key={column.key}
            role="cell"
            data-iris-table-cell={column.key}
            data-iris-table-summary-cell={operation ? '' : undefined}
            data-iris-column-fade={columnFadeAttr(column)}
            title={footerTooltip(column)}
            style={{
              ...baseCellStyle,
              ...(showFooterOverflow ? null : cellOverflowOverride),
              ...(spanState?.spanStyle ?? null),
              ...(columnFadeStyle(column) ?? null),
              justifyContent: justifyFor(footerAlign ?? column.align),
              ...(visibleColSet ? { gridColumnStart: colTrack(columnIndex) } : null),
              ...pinnedStyle(column.key),
            }}
          >
            {operation != null && value != null
              ? column.renderSummary
                ? column.renderSummary(value, rows)
                : String(value)
              : null}
          </div>
        )
      })}
    </div>
  )
}
