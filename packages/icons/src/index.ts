export type { IrisIcon, IrisIconNode, IrisIconSet, IrisIconResolver } from './types'
// Base icon barrel: glyph data + node normalization. Optional runtime
// (provider, picker, render/theme, registry, whole-set presets) lives on sub-paths.
export { normalizeIconNodes } from './icon-nodes'
export * from './icons'
