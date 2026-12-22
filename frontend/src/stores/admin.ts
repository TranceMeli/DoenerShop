import { ref } from 'vue'
import { defineStore } from 'pinia'
import {
  AuthError,
  ConflictError,
  UploadError,
  createIngredient,
  deleteIngredient,
  fetchAdminCatalog,
  fetchAdminStats,
  patchCategory,
  patchIngredient,
  patchProduct,
  removeImage,
  uploadImage,
} from '../api/client'
import type {
  AdminCatalog,
  AdminCategory,
  AdminIngredient,
  AdminProduct,
  AdminStats,
  NewIngredient,
} from '../api/types'
import { useAuthStore } from './auth'

export const useAdminStore = defineStore('admin', () => {
  const auth = useAuthStore()
  const catalog = ref<AdminCatalog | null>(null)
  const stats = ref<AdminStats | null>(null)
  const error = ref(false)
  /** Translation key of a specific refusal such as a conflict or a rejected image, or null */
  const notice = ref<string | null>(null)

  async function guarded(action: (token: string) => Promise<void>): Promise<void> {
    if (!auth.token) return
    notice.value = null
    try {
      await action(auth.token)
      error.value = false
    } catch (e) {
      if (e instanceof AuthError) auth.logout()
      else if (e instanceof ConflictError) notice.value = `admin.conflict.${e.reason}`
      else if (e instanceof UploadError) notice.value = `admin.upload.${e.reason}`
      else error.value = true
    }
  }

  async function load(): Promise<void> {
    await guarded(async (token) => {
      catalog.value = await fetchAdminCatalog(token)
      stats.value = await fetchAdminStats(token)
    })
  }

  async function updateIngredient(
    ingredient: AdminIngredient,
    changes: Partial<Omit<AdminIngredient, 'id' | 'code' | 'imagePath'>>,
  ): Promise<void> {
    await guarded(async (token) => {
      Object.assign(ingredient, await patchIngredient(token, ingredient.id, changes))
    })
    // a failed save must not leave a value on screen that the server does not have
    if (error.value) await load()
  }

  async function updateProduct(
    product: AdminProduct,
    changes: Partial<Omit<AdminProduct, 'id' | 'code' | 'type' | 'imagePath'>>,
  ): Promise<void> {
    await guarded(async (token) => {
      Object.assign(product, await patchProduct(token, product.id, changes))
    })
    if (error.value) await load()
  }

  async function updateCategory(
    category: AdminCategory,
    changes: Partial<Pick<AdminCategory, 'name' | 'emptyCrimePoints'>>,
  ): Promise<void> {
    await guarded(async (token) => {
      Object.assign(category, await patchCategory(token, category.id, changes))
    })
    if (error.value) await load()
  }

  async function addIngredient(category: AdminCategory, data: NewIngredient): Promise<boolean> {
    let created = false
    await guarded(async (token) => {
      category.ingredients.push(await createIngredient(token, category.id, data))
      created = true
    })
    return created
  }

  async function removeIngredient(
    category: AdminCategory,
    ingredient: AdminIngredient,
  ): Promise<void> {
    await guarded(async (token) => {
      await deleteIngredient(token, ingredient.id)
      category.ingredients = category.ingredients.filter((i) => i.id !== ingredient.id)
    })
  }

  async function setImage(
    owner: 'ingredients' | 'products',
    item: AdminIngredient | AdminProduct,
    file: File,
  ): Promise<void> {
    await guarded(async (token) => {
      item.imagePath = (
        await uploadImage<AdminIngredient | AdminProduct>(token, owner, item.id, file)
      ).imagePath
    })
  }

  async function clearImage(
    owner: 'ingredients' | 'products',
    item: AdminIngredient | AdminProduct,
  ): Promise<void> {
    await guarded(async (token) => {
      item.imagePath = (
        await removeImage<AdminIngredient | AdminProduct>(token, owner, item.id)
      ).imagePath
    })
  }

  return {
    catalog,
    stats,
    error,
    notice,
    load,
    updateIngredient,
    updateProduct,
    updateCategory,
    addIngredient,
    removeIngredient,
    setImage,
    clearImage,
  }
})
