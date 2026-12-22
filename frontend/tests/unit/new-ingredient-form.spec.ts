import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import NewIngredientForm from '../../src/components/admin/NewIngredientForm.vue'
import ImageCell from '../../src/components/admin/ImageCell.vue'
import { i18n } from '../../src/i18n'

async function openForm(save = vi.fn().mockResolvedValue(true)) {
  const wrapper = mount(NewIngredientForm, {
    props: { categoryName: 'Gemüse', save },
    global: { plugins: [i18n] },
  })
  await wrapper.get('[data-testid="add-ingredient"]').trigger('click')
  return { wrapper, save }
}

describe('NewIngredientForm', () => {
  it('stays closed until the button is pressed', () => {
    const wrapper = mount(NewIngredientForm, {
      props: { categoryName: 'Gemüse', save: vi.fn() },
      global: { plugins: [i18n] },
    })
    expect(wrapper.find('form').exists()).toBe(false)
  })

  it('cannot be saved before name, price and diet are given', async () => {
    const { wrapper } = await openForm()
    const save = wrapper.get<HTMLButtonElement>('[data-testid="new-save"]')
    expect(save.element.disabled).toBe(true)

    await wrapper.get('[data-testid="new-name"]').setValue('Rotkohl')
    await wrapper.get('[data-testid="new-price"]').setValue('0.50')
    // the diet is never preselected, it is a promise to the guest
    expect(save.element.disabled).toBe(true)

    await wrapper.get('[data-testid="new-diet"]').setValue('VEGAN')
    expect(save.element.disabled).toBe(false)
  })

  it('sends cents, the chosen diet and allergens and closes after success', async () => {
    const { wrapper, save } = await openForm()
    await wrapper.get('[data-testid="new-name"]').setValue('  Rotkohl ')
    await wrapper.get('[data-testid="new-price"]').setValue('0.55')
    await wrapper.get('[data-testid="new-diet"]').setValue('VEGETARIAN')
    await wrapper.get('input[value="MILK"]').setValue(true)

    await wrapper.get('form').trigger('submit')
    await vi.waitFor(() => expect(wrapper.find('form').exists()).toBe(false))

    expect(save).toHaveBeenCalledWith({
      name: 'Rotkohl',
      priceCents: 55,
      diet: 'VEGETARIAN',
      crimePoints: 0,
      classic: false,
      allergens: ['MILK'],
    })
  })

  it('stays open and keeps the input when saving fails', async () => {
    const { wrapper } = await openForm(vi.fn().mockResolvedValue(false))
    await wrapper.get('[data-testid="new-name"]').setValue('Rotkohl')
    await wrapper.get('[data-testid="new-price"]').setValue('1')
    await wrapper.get('[data-testid="new-diet"]').setValue('VEGAN')

    await wrapper.get('form').trigger('submit')
    await vi.waitFor(() => expect(wrapper.find('form').exists()).toBe(true))

    expect((wrapper.get('[data-testid="new-name"]').element as HTMLInputElement).value).toBe(
      'Rotkohl',
    )
  })
})

describe('ImageCell', () => {
  it('offers to choose an image and emits the chosen file', async () => {
    const wrapper = mount(ImageCell, {
      props: { name: 'Tasche', imagePath: null },
      global: { plugins: [i18n] },
    })
    expect(wrapper.find('[data-testid="image-remove"]').exists()).toBe(false)

    const input = wrapper.get<HTMLInputElement>('[data-testid="image-input"]')
    const file = new File(['x'], 'a.png', { type: 'image/png' })
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
    await input.trigger('change')

    expect(wrapper.emitted('upload')?.[0]).toEqual([file])
  })

  it('shows the image with an empty alt text and offers to remove it', async () => {
    const wrapper = mount(ImageCell, {
      props: { name: 'Tasche', imagePath: '/uploads/a.png' },
      global: { plugins: [i18n] },
    })
    const img = wrapper.get('img')
    expect(img.attributes('src')).toBe('/uploads/a.png')
    expect(img.attributes('alt')).toBe('')

    await wrapper.get('[data-testid="image-remove"]').trigger('click')
    expect(wrapper.emitted('remove')).toHaveLength(1)
  })
})
