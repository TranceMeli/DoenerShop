import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import StartView from '../../src/views/kiosk/StartView.vue'
import { i18n } from '../../src/i18n'

describe('StartView', () => {
  it('renders the translated title', () => {
    const wrapper = mount(StartView, { global: { plugins: [i18n] } })
    expect(wrapper.find('h1').text()).toBe('DönerCrime')
  })
})
