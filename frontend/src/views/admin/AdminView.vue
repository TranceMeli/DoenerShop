<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '../../stores/auth'
import { useAdminStore } from '../../stores/admin'
import { useFormat } from '../../composables/useFormat'
import { centsToEuros, eurosToCents } from '../../lib/money'
import ImageCell from '../../components/admin/ImageCell.vue'
import NewIngredientForm from '../../components/admin/NewIngredientForm.vue'
import AllergenPicker from '../../components/admin/AllergenPicker.vue'
import type { AdminCategory, AdminIngredient, AdminProduct } from '../../api/types'

const { t } = useI18n()
const router = useRouter()
const auth = useAuthStore()
const admin = useAdminStore()
const { money } = useFormat()

type Tab = 'ingredients' | 'products' | 'stats'
const tab = ref<Tab>('ingredients')
const tabs: Tab[] = ['ingredients', 'products', 'stats']

void admin.load().then(() => {
  if (!auth.loggedIn) void router.push('/kitchen/login')
})

function logout(): void {
  auth.logout()
  void router.push('/kitchen/login')
}

function savePrice(event: Event, save: (cents: number) => void): void {
  const input = event.target as HTMLInputElement
  const cents = eurosToCents(input.value)
  if (cents === null) {
    void admin.load()
    return
  }
  save(cents)
}

function saveNumber(event: Event, save: (value: number) => void): void {
  const input = event.target as HTMLInputElement
  const value = Number(input.value)
  if (!Number.isInteger(value) || value < 0 || value > 50) {
    void admin.load()
    return
  }
  save(value)
}

function checked(event: Event): boolean {
  return (event.target as HTMLInputElement).checked
}

// the id of the ingredient whose delete button was pressed once and waits for the second press
const confirming = ref<number | null>(null)

function askDelete(i: AdminIngredient): void {
  confirming.value = i.id
}

async function confirmDelete(category: AdminCategory, i: AdminIngredient): Promise<void> {
  confirming.value = null
  await admin.removeIngredient(category, i)
}

// the id of the ingredient whose allergen list is open for editing
const editingAllergens = ref<number | null>(null)

function toggleAllergens(i: AdminIngredient): void {
  editingAllergens.value = editingAllergens.value === i.id ? null : i.id
}

const field = 'min-h-14 w-full rounded-xl border-2 border-border-strong bg-bg px-3 text-base'
const box = 'size-7 accent-primary'

function ingredientPrice(i: AdminIngredient, e: Event): void {
  savePrice(e, (cents) => void admin.updateIngredient(i, { priceCents: cents }))
}
function ingredientPoints(i: AdminIngredient, e: Event): void {
  saveNumber(e, (v) => void admin.updateIngredient(i, { crimePoints: v }))
}
function productPrice(p: AdminProduct, e: Event): void {
  savePrice(e, (cents) => void admin.updateProduct(p, { basePriceCents: cents }))
}
function categoryPoints(c: AdminCategory, e: Event): void {
  saveNumber(e, (v) => void admin.updateCategory(c, { emptyCrimePoints: v }))
}
</script>

<template>
  <main class="mx-auto max-w-7xl space-y-6 p-6">
    <header class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="font-heading text-4xl font-bold">{{ t('admin.title') }}</h1>
      <div class="flex gap-3">
        <router-link
          to="/kitchen"
          class="flex min-h-14 items-center rounded-xl border-2 border-border-strong bg-surface px-5 font-semibold"
        >
          {{ t('kitchen.title') }}
        </router-link>
        <button
          type="button"
          class="min-h-14 rounded-xl border-2 border-border-strong bg-surface px-5 font-semibold"
          @click="logout"
        >
          {{ t('kitchen.logout') }}
        </button>
      </div>
    </header>

    <p v-if="admin.error" role="alert" class="rounded-xl border-2 border-primary p-3 font-semibold">
      {{ t('admin.error') }}
    </p>

    <p
      v-if="admin.notice"
      role="alert"
      class="rounded-xl border-2 border-primary p-3 font-semibold"
      data-testid="admin-notice"
    >
      {{ t(admin.notice) }}
    </p>

    <div role="tablist" class="flex flex-wrap gap-2">
      <button
        v-for="name in tabs"
        :key="name"
        type="button"
        role="tab"
        :aria-selected="tab === name"
        class="min-h-14 rounded-xl border-2 px-5 font-bold"
        :class="
          tab === name
            ? 'border-pressed bg-pressed text-on-primary'
            : 'border-border-strong bg-surface'
        "
        :data-testid="`tab-${name}`"
        @click="tab = name"
      >
        {{ t(`admin.tab.${name}`) }}
      </button>
    </div>

    <section v-if="tab === 'ingredients' && admin.catalog" role="tabpanel" class="space-y-8">
      <div v-for="category in admin.catalog.categories" :key="category.id" class="space-y-3">
        <div class="flex flex-wrap items-end justify-between gap-3">
          <h2 class="font-heading text-2xl font-bold">{{ category.name }}</h2>
          <label class="flex items-center gap-2 text-sm font-semibold">
            {{ t('admin.emptyCrimePoints') }}
            <input
              type="number"
              min="0"
              max="50"
              :value="category.emptyCrimePoints"
              class="min-h-14 w-24 rounded-xl border-2 border-border-strong bg-bg px-3"
              @change="categoryPoints(category, $event)"
            />
          </label>
        </div>
        <div class="relative overflow-x-auto">
          <table class="w-full min-w-[68rem] border-collapse text-left">
            <thead>
              <tr class="border-b-2 border-divider text-sm">
                <th scope="col" class="p-2">{{ t('admin.col.name') }}</th>
                <th scope="col" class="p-2">{{ t('admin.col.image') }}</th>
                <th scope="col" class="p-2">{{ t('admin.col.price') }}</th>
                <th scope="col" class="p-2">{{ t('admin.col.points') }}</th>
                <th scope="col" class="p-2">{{ t('admin.col.classic') }}</th>
                <th scope="col" class="p-2">{{ t('admin.col.soldOut') }}</th>
                <th scope="col" class="p-2">{{ t('admin.col.active') }}</th>
                <th scope="col" class="p-2">{{ t('admin.col.actions') }}</th>
              </tr>
            </thead>
            <tbody>
              <template v-for="ingredient in category.ingredients" :key="ingredient.id">
                <tr class="border-b border-divider" :data-testid="`ingredient-${ingredient.code}`">
                  <th scope="row" class="p-2 font-semibold">{{ ingredient.name }}</th>
                  <td class="p-2">
                    <ImageCell
                      :name="ingredient.name"
                      :image-path="ingredient.imagePath"
                      @upload="admin.setImage('ingredients', ingredient, $event)"
                      @remove="admin.clearImage('ingredients', ingredient)"
                    />
                  </td>
                  <td class="p-2">
                    <input
                      type="number"
                      min="0"
                      step="0.05"
                      :value="centsToEuros(ingredient.priceCents)"
                      :class="field"
                      :aria-label="`${ingredient.name}: ${t('admin.col.price')}`"
                      data-testid="price"
                      @change="ingredientPrice(ingredient, $event)"
                    />
                  </td>
                  <td class="p-2">
                    <input
                      type="number"
                      min="0"
                      max="50"
                      :value="ingredient.crimePoints"
                      :class="field"
                      :aria-label="`${ingredient.name}: ${t('admin.col.points')}`"
                      @change="ingredientPoints(ingredient, $event)"
                    />
                  </td>
                  <td class="p-2">
                    <input
                      type="checkbox"
                      :checked="ingredient.classic"
                      :class="box"
                      :aria-label="`${ingredient.name}: ${t('admin.col.classic')}`"
                      @change="admin.updateIngredient(ingredient, { classic: checked($event) })"
                    />
                  </td>
                  <td class="p-2">
                    <input
                      type="checkbox"
                      :checked="ingredient.soldOut"
                      :class="box"
                      :aria-label="`${ingredient.name}: ${t('admin.col.soldOut')}`"
                      data-testid="sold-out"
                      @change="admin.updateIngredient(ingredient, { soldOut: checked($event) })"
                    />
                  </td>
                  <td class="p-2">
                    <input
                      type="checkbox"
                      :checked="ingredient.active"
                      :class="box"
                      :aria-label="`${ingredient.name}: ${t('admin.col.active')}`"
                      @change="admin.updateIngredient(ingredient, { active: checked($event) })"
                    />
                  </td>
                  <td class="p-2">
                    <div class="flex flex-wrap gap-2">
                      <button
                        type="button"
                        class="min-h-14 rounded-xl border-2 border-border-strong bg-surface px-4 font-semibold"
                        :aria-expanded="editingAllergens === ingredient.id"
                        data-testid="allergens-toggle"
                        @click="toggleAllergens(ingredient)"
                      >
                        {{ t('admin.allergens')
                        }}<span class="sr-only">: {{ ingredient.name }}</span>
                      </button>
                      <div
                        v-if="confirming === ingredient.id"
                        class="flex flex-wrap gap-2"
                        role="group"
                      >
                        <button
                          type="button"
                          class="min-h-14 rounded-xl bg-primary px-4 font-bold text-on-primary"
                          data-testid="delete-confirm"
                          @click="confirmDelete(category, ingredient)"
                        >
                          {{ t('admin.confirmDelete')
                          }}<span class="sr-only">: {{ ingredient.name }}</span>
                        </button>
                        <button
                          type="button"
                          class="min-h-14 rounded-xl border-2 border-border-strong bg-surface px-4 font-semibold"
                          @click="confirming = null"
                        >
                          {{ t('admin.form.cancel') }}
                        </button>
                      </div>
                      <button
                        v-else
                        type="button"
                        class="min-h-14 rounded-xl border-2 border-border-strong bg-surface px-4 font-semibold"
                        data-testid="delete"
                        @click="askDelete(ingredient)"
                      >
                        {{ t('admin.delete') }}<span class="sr-only">: {{ ingredient.name }}</span>
                      </button>
                    </div>
                  </td>
                </tr>
                <tr v-if="editingAllergens === ingredient.id" class="border-b border-divider">
                  <td colspan="8" class="p-3" :data-testid="`allergens-${ingredient.code}`">
                    <AllergenPicker
                      :model-value="ingredient.allergens"
                      :legend="`${ingredient.name}: ${t('admin.form.allergens')}`"
                      @update:model-value="
                        admin.updateIngredient(ingredient, { allergens: $event })
                      "
                    />
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
        <NewIngredientForm
          :category-name="category.name"
          :save="(data) => admin.addIngredient(category, data)"
        />
      </div>
    </section>

    <section
      v-if="tab === 'products' && admin.catalog"
      role="tabpanel"
      class="relative overflow-x-auto"
    >
      <table class="w-full min-w-[60rem] border-collapse text-left">
        <thead>
          <tr class="border-b-2 border-divider text-sm">
            <th scope="col" class="p-2">{{ t('admin.col.name') }}</th>
            <th scope="col" class="p-2">{{ t('admin.col.image') }}</th>
            <th scope="col" class="p-2">{{ t('admin.col.price') }}</th>
            <th scope="col" class="p-2">{{ t('admin.col.bestseller') }}</th>
            <th scope="col" class="p-2">{{ t('admin.col.soldOut') }}</th>
            <th scope="col" class="p-2">{{ t('admin.col.active') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="product in admin.catalog.products"
            :key="product.id"
            class="border-b border-divider"
          >
            <th scope="row" class="p-2 font-semibold">{{ product.name }}</th>
            <td class="p-2">
              <ImageCell
                :name="product.name"
                :image-path="product.imagePath"
                @upload="admin.setImage('products', product, $event)"
                @remove="admin.clearImage('products', product)"
              />
            </td>
            <td class="p-2">
              <input
                v-if="product.type === 'drink'"
                type="number"
                min="0"
                step="0.05"
                :value="centsToEuros(product.basePriceCents)"
                :class="field"
                :aria-label="`${product.name}: ${t('admin.col.price')}`"
                @change="productPrice(product, $event)"
              />
              <span v-else class="text-text-muted">{{ t('admin.priceFromIngredients') }}</span>
            </td>
            <td class="p-2">
              <input
                v-if="product.type === 'doener'"
                type="checkbox"
                :checked="product.bestseller"
                :class="box"
                :aria-label="`${product.name}: ${t('admin.col.bestseller')}`"
                @change="admin.updateProduct(product, { bestseller: checked($event) })"
              />
            </td>
            <td class="p-2">
              <input
                type="checkbox"
                :checked="product.soldOut"
                :class="box"
                :aria-label="`${product.name}: ${t('admin.col.soldOut')}`"
                @change="admin.updateProduct(product, { soldOut: checked($event) })"
              />
            </td>
            <td class="p-2">
              <input
                type="checkbox"
                :checked="product.active"
                :class="box"
                :aria-label="`${product.name}: ${t('admin.col.active')}`"
                @change="admin.updateProduct(product, { active: checked($event) })"
              />
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <section
      v-if="tab === 'stats' && admin.stats"
      role="tabpanel"
      class="grid gap-4 md:grid-cols-2"
    >
      <div class="space-y-2 rounded-2xl border-2 border-divider bg-surface p-4">
        <h2 class="font-heading text-xl font-bold">{{ t('admin.stats.orders') }}</h2>
        <ul>
          <li v-for="(count, status) in admin.stats.ordersByStatus" :key="status">
            {{ t(`kitchen.status.${status}`) }}: {{ count }}
          </li>
        </ul>
      </div>
      <div class="space-y-2 rounded-2xl border-2 border-divider bg-surface p-4">
        <h2 class="font-heading text-xl font-bold">{{ t('admin.stats.revenue') }}</h2>
        <p class="text-3xl font-bold" data-testid="revenue">
          {{ money(admin.stats.paidRevenueCents) }}
        </p>
        <p>{{ t('admin.stats.maxCrime') }}: {{ admin.stats.maxCrimeScore }}</p>
      </div>
      <div class="space-y-2 rounded-2xl border-2 border-divider bg-surface p-4 md:col-span-2">
        <h2 class="font-heading text-xl font-bold">{{ t('admin.stats.top') }}</h2>
        <ol class="list-decimal pl-6">
          <li v-for="item in admin.stats.topItems" :key="item.name">
            {{ item.name }} ({{ item.count }})
          </li>
        </ol>
      </div>
    </section>
  </main>
</template>
