import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { IrisTable } from '../Table'
import type { IrisTableColumn } from '../types'

const columns: IrisTableColumn<Record<string, unknown>>[] = [
  { key: 'name', title: 'Name', width: 120 },
  { key: 'age', title: 'Age', width: 80, summary: 'count' },
]
const data = [{ id: 1, name: 'Alice', age: 30 }]

const root = (wrapper: ReturnType<typeof mount>): HTMLElement =>
  wrapper.get('[data-iris-table]').element as HTMLElement

describe('IrisTable managed viewport', () => {
  let wrapper: ReturnType<typeof mount> | undefined
  beforeEach(() => {
    document.body.replaceChildren()
  })
  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
  })

  it('defaults off: the root keeps its clipped surface and no viewport marker', () => {
    wrapper = mount(IrisTable, { props: { columns, data, rowKey: 'id' } })
    const node = root(wrapper)
    expect(node.hasAttribute('data-iris-viewport')).toBe(false)
    expect(node.style.overflow).toBe('hidden')
    expect(node.style.height).toBe('')
  })

  it('hosts one bounded scroll surface from number and CSS-length sizes', () => {
    wrapper = mount(IrisTable, {
      props: {
        columns,
        data,
        rowKey: 'id',
        viewport: { height: 240, minHeight: '10rem', maxHeight: '60dvh' },
      },
    })
    const node = root(wrapper)
    expect(node.hasAttribute('data-iris-viewport')).toBe(true)
    expect(node.style.overflow).toBe('auto')
    expect(node.style.height).toBe('240px')
    expect(node.style.minHeight).toBe('10rem')
    expect(node.style.maxHeight).toBe('60dvh')
  })

  it('pins the header and summary rows on request, and leaves them in flow by default', () => {
    wrapper = mount(IrisTable, {
      props: { columns, data, rowKey: 'id', stickyHeader: true, stickyFooter: true },
    })
    const header = wrapper.get('[data-iris-table-header-row]').element as HTMLElement
    const summary = wrapper.get('[data-iris-table-row="summary"]').element as HTMLElement
    expect(header.style.position).toBe('sticky')
    expect(header.style.top).toBe('0px')
    expect(header.style.zIndex).toBe('4')
    expect(summary.style.position).toBe('sticky')
    expect(summary.style.bottom).toBe('0px')
    expect(summary.style.zIndex).toBe('3')
    wrapper.unmount()

    wrapper = mount(IrisTable, { props: { columns, data, rowKey: 'id' } })
    expect(
      (wrapper.get('[data-iris-table-header-row]').element as HTMLElement).style.position,
    ).not.toBe('sticky')
    expect(
      (wrapper.get('[data-iris-table-row="summary"]').element as HTMLElement).style.position,
    ).not.toBe('sticky')
  })

  it('does not compete with the virtual scroller that owns the surface', () => {
    wrapper = mount(IrisTable, {
      props: {
        columns,
        data,
        rowKey: 'id',
        viewport: { height: 240 },
        virtualScroll: { itemHeight: 40, height: 200 },
      },
    })
    const node = root(wrapper)
    expect(node.hasAttribute('data-iris-viewport')).toBe(false)
    expect(node.style.height).toBe('')
    expect(node.style.overflow).toBe('hidden')
  })
})
