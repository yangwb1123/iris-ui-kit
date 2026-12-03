import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/svelte'
import IrisTable from './IrisTable.svelte'
import type { IrisTableColumn } from './types'

afterEach(cleanup)

const columns: IrisTableColumn[] = [
  { key: 'name', title: 'Name', width: 120 },
  { key: 'age', title: 'Age', width: 80, summary: 'count' },
]
const data = [{ id: 1, name: 'Alice', age: 30 }]

const root = (container: HTMLElement): HTMLElement =>
  container.querySelector('[data-iris-table]') as HTMLElement

describe('Svelte IrisTable managed viewport', () => {
  it('defaults off: no viewport marker and the clipped surface is unchanged', () => {
    const { container } = render(IrisTable, { props: { columns, data, rowKey: 'id' } })
    const node = root(container)
    expect(node.hasAttribute('data-iris-viewport')).toBe(false)
    expect(node.style.overflow).toBe('hidden')
    expect(node.style.height).toBe('')
  })

  it('hosts one bounded scroll surface from number and CSS-length sizes', () => {
    const { container } = render(IrisTable, {
      props: {
        columns,
        data,
        rowKey: 'id',
        viewport: { height: 240, minHeight: '10rem', maxHeight: '60dvh' },
      },
    })
    const node = root(container)
    expect(node.hasAttribute('data-iris-viewport')).toBe(true)
    expect(node.style.overflow).toBe('auto')
    expect(node.style.height).toBe('240px')
    expect(node.style.minHeight).toBe('10rem')
    expect(node.style.maxHeight).toBe('60dvh')
  })

  it('pins the header and summary rows on request, and leaves them in flow by default', () => {
    const pinned = render(IrisTable, {
      props: { columns, data, rowKey: 'id', stickyHeader: true, stickyFooter: true },
    })
    const header = pinned.container.querySelector('[data-iris-table-header-row]') as HTMLElement
    const summary = pinned.container.querySelector('[data-iris-table-row="summary"]') as HTMLElement
    expect(header.style.position).toBe('sticky')
    expect(header.style.top).toBe('0px')
    expect(header.style.zIndex).toBe('4')
    expect(summary.style.position).toBe('sticky')
    expect(summary.style.bottom).toBe('0px')
    expect(summary.style.zIndex).toBe('3')
    cleanup()

    const plain = render(IrisTable, { props: { columns, data, rowKey: 'id' } })
    expect(
      (plain.container.querySelector('[data-iris-table-header-row]') as HTMLElement).style.position,
    ).not.toBe('sticky')
    expect(
      (plain.container.querySelector('[data-iris-table-row="summary"]') as HTMLElement).style
        .position,
    ).not.toBe('sticky')
  })

  it('does not compete with the virtual scroller that owns the surface', () => {
    const { container } = render(IrisTable, {
      props: {
        columns,
        data,
        rowKey: 'id',
        viewport: { height: 240 },
        virtualScroll: { itemHeight: 40, height: 200 },
      },
    })
    const node = root(container)
    expect(node.hasAttribute('data-iris-viewport')).toBe(false)
    expect(node.style.height).toBe('')
    expect(node.style.overflow).toBe('hidden')
  })
})
