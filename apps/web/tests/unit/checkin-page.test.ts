// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CheckinScanner from '~/components/checkin/CheckinScanner.vue'

describe('página /checkin', () => {
  beforeEach(() => {
    vi.stubGlobal('definePageMeta', vi.fn())
    vi.stubGlobal('useHead', vi.fn())
    Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true })
  })

  it('lista los folios que emite el escáner, el más reciente primero', async () => {
    const { default: Page } = await import('~/pages/checkin/index.vue')
    const wrapper = mount(Page)
    await flushPromises()

    const scanner = wrapper.getComponent(CheckinScanner)
    scanner.vm.$emit('scan', 'EVP-2026-5633AF')
    scanner.vm.$emit('scan', 'EVT-SEED01')
    await flushPromises()

    const folios = wrapper.findAll('[data-testid="lectura"]').map((item) => item.text())
    expect(folios).toHaveLength(2)
    expect(folios[0]).toContain('EVT-SEED01')
    expect(folios[1]).toContain('EVP-2026-5633AF')
  })
})