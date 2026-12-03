import { describe, it, expect } from 'vitest'
import { defaultMessages } from '@iris-ui-kit/core'
import { runPlugins } from '@iris-ui-kit/core/advanced'
import { localeZhPlugin, zhCNMessages } from './index'

describe('localeZhPlugin', () => {
  it('has the expected name', () => {
    expect(localeZhPlugin.name).toBe('locale-zh')
  })

  it('registers zh-CN messages through the registry', () => {
    const { messages } = runPlugins([localeZhPlugin])
    expect(messages['zh-CN']).toBeDefined()
    expect(messages['zh-CN']['pagination.next']).toBe('下一页')
    expect(messages['zh-CN']['carousel.roleDescription']).toBe('轮播图')
    expect(messages['zh-CN']['carousel.slideRoleDescription']).toBe('幻灯片')
  })

  it('covers a representative set of built-in keys', () => {
    expect(zhCNMessages['dialog.close']).toBe('关闭')
    expect(zhCNMessages['table.empty']).toBe('暂无数据可显示')
    expect(zhCNMessages['tour.finish']).toBe('完成')
  })

  it('keeps interpolation placeholders intact', () => {
    expect(zhCNMessages['pagination.page']).toContain('{page}')
    expect(zhCNMessages['tour.step']).toContain('{current}')
    expect(zhCNMessages['tour.step']).toContain('{total}')
  })

  it('translates EVERY built-in key (no English fallback) — guards future drift', () => {
    const untranslated = Object.keys(defaultMessages).filter((k) => !(k in zhCNMessages))
    expect(untranslated).toEqual([])
  })

  it('preserves every {placeholder} token from the English source', () => {
    const tokens = (s: string) => (s.match(/\{[a-zA-Z]+\}/g) ?? []).sort()
    for (const [key, en] of Object.entries(defaultMessages)) {
      expect(tokens(zhCNMessages[key]!)).toEqual(tokens(en))
    }
  })
})
