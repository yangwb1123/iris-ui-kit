// Table-surface exports, split out of the barrel to keep the base core small.
export {
  toSpreadsheetXml,
  toCsv,
  toCsvRows,
  toJson,
  toHtml,
  parseCsv,
  type TableExportColumn,
  type SpreadsheetXmlOptions,
  type TableHtmlOptions,
} from './table-export'
export { rowsFromCsv, previewColumnsFromRows } from './table-import'
export * from './table-exports'
export {
  readTableViews,
  writeTableViews,
  uniqueTableTabs,
  TABLE_VIEWS_DEFAULT_KEY,
  TABLE_VIEWS_SAVE_ITEM,
  type TableViewStorage,
  type TableViewSort,
  type TableViewSnapshot,
  type TableViewConfig,
  type TableNamedView,
  type TableTab,
} from './table-views'
export {
  applyTableMask,
  resolveTableValue,
  serializeTableRange,
  tableDisplayText,
  writeClipboardText,
  type TableClipboardColumn,
  type TableClipboardRange,
  type TableClipboardValueResolver,
  type TableCopyFormat,
} from './table-clipboard'
export {
  createTableRowEditModel,
  type TableRowEditActive,
  type TableRowEditCommit,
  type TableRowEditKey,
  type TableRowEditValidation,
  type TableRowEditModel,
  type TableRowEditOptions,
  type TableRowEditSession,
  type TableRowEditState,
} from './table-row-edit'
export { buildFormValues, mergeFormFilters, seedFormValues } from './table-form'
export {
  filterTableRows,
  mergeFilterValues,
  type TableFilterColumn,
  type TableFilterOptions,
  type TableFilterValues,
} from './table-filter'
export {
  insertRowInList,
  removeRowFromList,
  removeRowsFromList,
  reorderRowsInList,
  reorderRowsInListAt,
  resolveRowDragProjection,
  resolveTableRowKey,
  updateRowInList,
  cloneRowInList,
} from './table-rows'
export { reconcileProjectedRows, type ReconcileProjectedRowsOptions } from './table-projection'
export {
  buildTableGroupPlan,
  type TableGroupColumn,
  type TableGroupPlanEntry,
  type TableGroupPlanOptions,
} from './table-group'
export {
  createCellEdit,
  type CellEdit,
  type CellEditState,
  type CellEditTarget,
  type CreateCellEditOptions,
} from './cell-edit'
export {
  applyDetectedColumnDefaults,
  detectColumnType,
  type DetectedColumnDefaultsNode,
  type DetectedColumnType,
} from './column-type'
export {
  createColumnState,
  type ColumnDef,
  type ColumnStateManager,
  type ColumnStateSnapshot,
} from './column-state'
export {
  applyColumnPreset,
  COLUMN_PRESET_DEFAULTS,
  formatDateValue,
  formatMoney,
  formatProgress,
  formatStatus,
  type ColumnPreset,
  type ColumnPresetDescriptor,
} from './column-preset'
export * from './column-layout-exports'
export * from './grid-columns-exports'
export {
  computeSelectionFlags,
  createSelectionModel,
  type SelectionFlags,
  type SelectionFlagsOptions,
  type SelectionModel,
  type SelectionConfig,
  type SelectionMode,
  type SelectionKey,
} from './selection'
export {
  createExpansion,
  type ExpansionModel,
  type ExpansionConfig,
  type ExpansionMode,
} from './expansion'
export {
  createTreeSelection,
  flattenTreeSelectionNodes,
  type TreeSelectionModel,
  type TreeSelectionConfig,
  type TreeSelectionNode,
  type TreeSelectionRowsOptions,
} from './tree-selection'
