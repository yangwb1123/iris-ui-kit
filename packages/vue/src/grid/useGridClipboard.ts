import { shallowRef } from 'vue'
import {
  createGridClipboardFeature,
  type GridClipboardFeatureOptions,
  type GridClipboardModel,
  type GridCore,
} from '@iris-ui-kit/core/grid'
import type {
  TableClipboardColumn,
  TableClipboardRange,
  TableCopyFormat,
} from '@iris-ui-kit/core/table'

export type UseGridClipboardOptions<Row extends Record<string, unknown>> =
  GridClipboardFeatureOptions<Row>

export interface UseGridClipboardResult<Row extends Record<string, unknown>> {
  core: GridCore<Row>
  model: GridClipboardModel
  serialize(format?: TableCopyFormat, copyWithFormat?: boolean): string | null
  paste(text: string, range?: TableClipboardRange): boolean
}

function defaultValue<Row extends Record<string, unknown>>(
  row: Row,
  column: TableClipboardColumn<Row>,
): unknown {
  return row[(column.dataIndex ?? column.key) as keyof Row]
}

function defaultSetValue<Row extends Record<string, unknown>>(
  row: Row,
  column: TableClipboardColumn<Row>,
  value: unknown,
): Row {
  return { ...row, [column.dataIndex ?? column.key]: value }
}

/** Installs clipboard pure logic while leaving system clipboard I/O in Vue. */
export function useGridClipboard<Row extends Record<string, unknown> = Record<string, unknown>>(
  core: GridCore<Row>,
  options: UseGridClipboardOptions<Row>,
): UseGridClipboardResult<Row> {
  const latest = shallowRef(options)
  if (!core.hasFeature('clipboard')) {
    core.use(
      createGridClipboardFeature<Row>({
        getRows: () => latest.value.getRows?.() ?? core.invoke<Row[]>('getRows'),
        getColumns: () => latest.value.getColumns(),
        rowKeyField: latest.value.rowKeyField,
        overflowRows: (context) => latest.value.overflowRows?.(context),
        resolveValue: (row, column) => {
          const resolve = latest.value.resolveValue
          return resolve ? resolve(row, column) : defaultValue(row, column)
        },
        parseValue: (text, row, column) => {
          const parse = latest.value.parseValue
          return parse ? parse(text, row, column) : text
        },
        setValue: (row, column, value) =>
          latest.value.setValue?.(row, column, value) ?? defaultSetValue(row, column, value),
        isCellEditable: (row, column, rowIndex, columnIndex) =>
          latest.value.isCellEditable?.(row, column, rowIndex, columnIndex) ?? true,
        reconcileRows: (sourceRows, previousRows, rows) =>
          latest.value.reconcileRows?.(sourceRows, previousRows, rows) ?? rows,
        commitOptions: () => {
          const configured = latest.value.commitOptions
          return typeof configured === 'function' ? configured() : (configured ?? {})
        },
        onCopy: (change) => latest.value.onCopy?.(change),
        onPaste: (change) => latest.value.onPaste?.(change),
      }),
    )
  }
  const model = core.invoke<GridClipboardModel>('getClipboardModel')
  return {
    core,
    model,
    serialize: (format, copyWithFormat) =>
      model.serialize(
        format ?? latest.value.copyFormat ?? 'tsv',
        copyWithFormat ?? latest.value.copyWithFormat ?? false,
      ),
    paste: (text, range) => model.paste(text, range),
  }
}
