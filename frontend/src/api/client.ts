import type {
  AdminCatalog,
  AdminCategory,
  AdminIngredient,
  AdminProduct,
  AdminStats,
  NewIngredient,
  DisplayData,
  KitchenOrder,
  Menu,
  Order,
  OrderStatus,
  PlaceOrderPayload,
} from './types'

export class OrderError extends Error {
  readonly kind: 'payment_declined' | 'invalid' | 'network'
  readonly status: number

  constructor(kind: 'payment_declined' | 'invalid' | 'network', status: number) {
    super(kind)
    this.kind = kind
    this.status = status
  }
}

export async function fetchMenu(): Promise<Menu> {
  const response = await fetch('/api/menu')
  if (!response.ok) {
    throw new Error(`Menu request failed with status ${response.status}`)
  }
  return (await response.json()) as Menu
}

export async function placeOrder(payload: PlaceOrderPayload): Promise<Order> {
  let response: Response
  try {
    response = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  } catch {
    throw new OrderError('network', 0)
  }
  if (response.status === 402) throw new OrderError('payment_declined', 402)
  if (!response.ok) throw new OrderError('invalid', response.status)
  return (await response.json()) as Order
}

export class AuthError extends Error {}

/** The server refused a change because existing data would break. The reason is a stable code. */
export class ConflictError extends Error {
  readonly reason: string

  constructor(reason: string) {
    super(reason)
    this.reason = reason
  }
}

/** The server rejected the upload. The reason is the first violation code, for example image_too_large. */
export class UploadError extends Error {
  readonly reason: string

  constructor(reason: string) {
    super(reason)
    this.reason = reason
  }
}

export async function login(
  email: string,
  password: string,
): Promise<{ token: string; roles: string[] }> {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (response.status === 401) throw new AuthError('invalid credentials')
  if (!response.ok) throw new Error(`Login failed with status ${response.status}`)
  return (await response.json()) as { token: string; roles: string[] }
}

async function authed(path: string, token: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(path, {
    ...init,
    // a form upload sets its own content type with the boundary
    headers:
      init.body instanceof FormData
        ? { Authorization: `Bearer ${token}` }
        : { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  })
  if (response.status === 401 || response.status === 403) throw new AuthError('not allowed')
  return response
}

export async function fetchKitchenOrders(token: string): Promise<KitchenOrder[]> {
  const response = await authed('/api/kitchen/orders', token)
  if (!response.ok) throw new Error(`Kitchen request failed with status ${response.status}`)
  return (await response.json()) as KitchenOrder[]
}

export async function changeOrderStatus(
  token: string,
  id: number,
  status: OrderStatus,
): Promise<KitchenOrder> {
  const response = await authed(`/api/kitchen/orders/${id}/status`, token, {
    method: 'POST',
    body: JSON.stringify({ status }),
  })
  if (!response.ok) throw new Error(`Status change failed with status ${response.status}`)
  return (await response.json()) as KitchenOrder
}

export async function fetchDisplay(): Promise<DisplayData> {
  const response = await fetch('/api/display')
  if (!response.ok) throw new Error(`Display request failed with status ${response.status}`)
  return (await response.json()) as DisplayData
}

export async function fetchAdminCatalog(token: string): Promise<AdminCatalog> {
  const response = await authed('/api/admin/catalog', token)
  if (!response.ok) throw new Error(`Catalog request failed with status ${response.status}`)
  return (await response.json()) as AdminCatalog
}

export async function fetchAdminStats(token: string): Promise<AdminStats> {
  const response = await authed('/api/admin/stats', token)
  if (!response.ok) throw new Error(`Stats request failed with status ${response.status}`)
  return (await response.json()) as AdminStats
}

async function patch<T>(path: string, token: string, changes: object): Promise<T> {
  const response = await authed(path, token, { method: 'PATCH', body: JSON.stringify(changes) })
  if (!response.ok) throw new Error(`Update failed with status ${response.status}`)
  return (await response.json()) as T
}

export function patchIngredient(
  token: string,
  id: number,
  changes: Partial<Omit<AdminIngredient, 'id' | 'code' | 'imagePath'>>,
): Promise<AdminIngredient> {
  return patch(`/api/admin/ingredients/${id}`, token, changes)
}

export function patchProduct(
  token: string,
  id: number,
  changes: Partial<Omit<AdminProduct, 'id' | 'code' | 'type' | 'imagePath'>>,
): Promise<AdminProduct> {
  return patch(`/api/admin/products/${id}`, token, changes)
}

export function patchCategory(
  token: string,
  id: number,
  changes: Partial<Pick<AdminCategory, 'name' | 'emptyCrimePoints'>>,
): Promise<Omit<AdminCategory, 'ingredients'>> {
  return patch(`/api/admin/categories/${id}`, token, changes)
}

export async function createIngredient(
  token: string,
  categoryId: number,
  data: NewIngredient,
): Promise<AdminIngredient> {
  const response = await authed(`/api/admin/categories/${categoryId}/ingredients`, token, {
    method: 'POST',
    body: JSON.stringify(data),
  })
  if (!response.ok) throw new Error(`Create failed with status ${response.status}`)
  return (await response.json()) as AdminIngredient
}

export async function deleteIngredient(token: string, id: number): Promise<void> {
  const response = await authed(`/api/admin/ingredients/${id}`, token, { method: 'DELETE' })
  if (response.status === 409) {
    const body = (await response.json()) as { reason?: string }
    throw new ConflictError(body.reason ?? 'conflict')
  }
  if (!response.ok) throw new Error(`Delete failed with status ${response.status}`)
}

export type ImageOwner = 'ingredients' | 'products'

export async function uploadImage<T extends AdminIngredient | AdminProduct>(
  token: string,
  owner: ImageOwner,
  id: number,
  file: File,
): Promise<T> {
  const form = new FormData()
  form.append('image', file)
  const response = await authed(`/api/admin/${owner}/${id}/image`, token, {
    method: 'POST',
    body: form,
  })
  if (response.status === 422) {
    const body = (await response.json()) as { violations?: { code: string }[] }
    throw new UploadError(body.violations?.[0]?.code ?? 'invalid')
  }
  if (!response.ok) throw new Error(`Upload failed with status ${response.status}`)
  return (await response.json()) as T
}

export async function removeImage<T extends AdminIngredient | AdminProduct>(
  token: string,
  owner: ImageOwner,
  id: number,
): Promise<T> {
  const response = await authed(`/api/admin/${owner}/${id}/image`, token, { method: 'DELETE' })
  if (!response.ok) throw new Error(`Image removal failed with status ${response.status}`)
  return (await response.json()) as T
}
