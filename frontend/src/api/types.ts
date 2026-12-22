export type Diet = 'MEAT' | 'VEGETARIAN' | 'VEGAN'
export interface Offense {
  type: 'omitted' | 'added' | 'empty'
  name: string
  points: number
}

export type CrimeLevel = 'INNOCENT' | 'SUSPICIOUS' | 'PETTY_CRIMINAL' | 'FELON' | 'GODFATHER'

export interface MenuIngredient {
  id: number
  code: string
  name: string
  priceCents: number
  soldOut: boolean
  allergens: string[]
  imagePath: string | null
  diet: Diet
  classic: boolean
  crimePoints: number
}

export interface MenuCategory {
  id: number
  code: string
  name: string
  type: string
  selection: 'single' | 'multi'
  required: boolean
  sortOrder: number
  emptyCrimePoints: number
  ingredients: MenuIngredient[]
}

export interface MenuProduct {
  id: number
  code: string
  name: string
  type: 'doener' | 'drink'
  priceCents: number
  bestseller: boolean
  soldOut: boolean
  allergens: string[]
  imagePath: string | null
  defaultIngredientIds: number[]
  diet: Diet
  crimeScore: number
  crimeLevel: CrimeLevel
}

export interface Menu {
  categories: MenuCategory[]
  products: MenuProduct[]
  drinks: MenuProduct[]
}

export type ServiceType = 'DINE_IN' | 'TAKEAWAY'
export type PaymentMethod = 'CARD' | 'CASH'

export interface OrderItemRequest {
  type: 'doener' | 'drink'
  productId?: number
  ingredientIds?: number[]
}

export interface PlaceOrderPayload {
  serviceType: ServiceType
  paymentMethod: PaymentMethod
  paymentToken?: string
  items: OrderItemRequest[]
}

export interface Order {
  id: number
  pickupNumber: string
  status: string
  serviceType: ServiceType
  paymentMethod: PaymentMethod | null
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED'
  totalCents: number
  items: { name: string; priceCents: number; crimeScore: number; offenses: Offense[] }[]
}

export type OrderStatus = 'NEW' | 'IN_PROGRESS' | 'READY' | 'HANDED_OUT' | 'CANCELLED'

export interface KitchenOrder {
  id: number
  pickupNumber: string | null
  status: OrderStatus
  serviceType: ServiceType
  paymentMethod: PaymentMethod | null
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED'
  totalCents: number
  createdAt: string
  items: { name: string; crimeScore: number; ingredients: string[] }[]
}

export interface DisplayData {
  preparing: string[]
  ready: string[]
}

export interface AdminIngredient {
  id: number
  code: string
  name: string
  priceCents: number
  active: boolean
  soldOut: boolean
  classic: boolean
  crimePoints: number
  diet: Diet
  allergens: string[]
  imagePath: string | null
}

export interface AdminCategory {
  id: number
  code: string
  name: string
  emptyCrimePoints: number
  ingredients: AdminIngredient[]
}

export interface AdminProduct {
  id: number
  code: string
  name: string
  type: 'doener' | 'drink'
  basePriceCents: number
  active: boolean
  soldOut: boolean
  bestseller: boolean
  imagePath: string | null
}

export interface NewIngredient {
  name: string
  priceCents: number
  diet: Diet
  crimePoints: number
  classic: boolean
  allergens: string[]
}

export interface AdminCatalog {
  categories: AdminCategory[]
  products: AdminProduct[]
}

export interface AdminStats {
  ordersByStatus: Record<string, number>
  paidRevenueCents: number
  topItems: { name: string; count: number }[]
  maxCrimeScore: number
}
