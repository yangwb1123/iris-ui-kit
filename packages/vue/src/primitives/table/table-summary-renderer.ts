import { projectTableSummary } from '@iris-ui-kit/core/table'
import { h, type VNode } from 'vue'
import type { IrisTableColumn } from './types'

type TableRow = Record<string, unknown>

export interface TableSummaryRendererContext {
  bodyData: TableRow[]
  leafColumns: IrisTableColumn<TableRow>[]
  visibleColSet: Set<number> | null
  gridTemplate: string
  leadingCells: VNode[]
  colTrack: (index: number) => number
  columnFadeAttr: (column: IrisTableColumn<TableRow>) => 'in' | 'out' | undefined
  columnFadeStyle: (column: IrisTableColumn<TableRow>) => Record<string, string> | null
  getCellValue: (row: TableRow, column: IrisTableColumn<TableRow>) => unknown
  pinOf: (column: IrisTableColumn<TableRow>) => 'left' | 'right' | null
  pinnedStyle: (key: string) => Record<string, string>
  stickyFooter: boolean
  leadingTrackStyle: (
    track: 'rowDrag' | 'sequence' | 'detail' | 'selection',
    background?: string,
  ) => Record<string, string>
}

/** Render the global summary row after its leading placeholder cells are built. */
export function renderTableSummaryRow(ctx: TableSummaryRendererContext): VNode | null {
  const summary = projectTableSummary(ctx.bodyData, ctx.leafColumns, ctx.getCellValue)
  if (!summary.shouldRender) return null

  const summaryCells: VNode[] = [...ctx.leadingCells]
  for (let columnIndex = 0; columnIndex < ctx.leafColumns.length; columnIndex += 1) {
    const column = ctx.leafColumns[columnIndex]
    if (ctx.visibleColSet && !ctx.visibleColSet.has(columnIndex)) continue
    const align = column.align ?? 'left'
    const { operation, value } = summary.cells[columnIndex]!
    const fadeStyle = ctx.columnFadeStyle(column)
    const content: VNode | VNode[] | string =
      operation != null && value != null
        ? column.renderSummary
          ? (column.renderSummary(value, ctx.bodyData) as VNode | VNode[] | string)
          : String(value)
        : ''
    summaryCells.push(
      h(
        'div',
        {
          key: column.key,
          role: 'cell',
          'data-iris-table-cell': column.key,
          'data-iris-table-summary-cell': operation ? '' : undefined,
          'data-iris-table-pinned': ctx.pinOf(column),
          'data-iris-column-fade': ctx.columnFadeAttr(column),
          'aria-hidden': fadeStyle ? 'true' : undefined,
          inert: fadeStyle ? '' : undefined,
          style: {
            display: 'flex',
            alignItems: 'center',
            justifyContent:
              align === 'right' ? 'flex-end' : align === 'center' ? 'center' : 'flex-start',
            padding: 'var(--iris-space-xs, 8px) var(--iris-padding-md)',
            fontSize: 'var(--iris-font-size-md, 14px)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            ...(ctx.visibleColSet ? { gridColumnStart: String(ctx.colTrack(columnIndex)) } : {}),
            ...(fadeStyle ?? {}),
            ...ctx.pinnedStyle(column.key),
          },
        },
        content,
      ),
    )
  }

  return h(
    'div',
    {
      role: 'row',
      'data-iris-table-row': 'summary',
      style: {
        display: 'grid',
        gridTemplateColumns: ctx.gridTemplate,
        fontWeight: '600',
        borderTop: '2px solid var(--iris-border)',
        background: 'var(--iris-surface)',
        width: 'max-content',
        minWidth: '100%',
        ...(ctx.stickyFooter
          ? {
              position: 'sticky',
              bottom: '0',
              zIndex: '3',
              background: 'var(--iris-surface)',
            }
          : {}),
      },
    },
    summaryCells,
  )
}
