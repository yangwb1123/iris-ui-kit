// Core viz domain, split out of the barrel to keep the base small.
export { buildChartData, chartDomain, type ChartData } from './chart-data'
export { summarizeColumn } from './summary'
export { rangeStats, type RangeColumnStats, type RangeStatsRange } from './range-stats'
export {
  valueDistribution,
  countDistinctValues,
  type ValueDistributionEntry,
} from './value-distribution'
export { parseTableQuery, type ParseTableQueryOptions, type ParsedTableQuery } from './query-parser'
export { diffRows, type RowDiff, type RowDiffCellChange, type RowDiffKind } from './diff-rows'
export { generateRows, type GenerateRowColumn, type GenerateRowsKind } from './generate-rows'
export { detectAutoLink } from './auto-link'
export { splitSearchHits } from './search-highlight'
export { matchConditionalStyles, type ConditionalStyleRule } from './conditional-styles'
export {
  evaluateFormula,
  memoizedFormulaValue,
  columnLetter,
  FORMULA_MAX_LENGTH,
  FORMULA_MAX_DEPTH,
  type FormulaTables,
} from './formula'
export {
  createCalendarNav,
  type CalendarNav,
  type CalendarNavState,
  type CreateCalendarNavOptions,
} from './calendar-nav'
