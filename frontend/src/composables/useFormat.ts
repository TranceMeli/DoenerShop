import { useI18n } from 'vue-i18n'
import { formatPrice } from '../lib/pricing'

export function useFormat() {
  const { locale } = useI18n()
  return { money: (cents: number) => formatPrice(cents, locale.value) }
}
