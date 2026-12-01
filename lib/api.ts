const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const TOKEN_KEY = "sportinuity_shop_token";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export type StaffUser = { id: string; email: string; name: string; role: "shop_manager" | "manager" };
export type ProductStatus = "draft" | "published" | "archived";

export type Category = { id: string; slug: string; name: string; description: string | null; imageUrl: string | null; sortOrder: number; active: boolean; productCount: number };
export type Variant = {
  id: string; productId: string; sku: string; name: string; options: Record<string, string>;
  priceCents: number; compareAtCents: number | null; stock: number; trackStock: boolean;
  lowStockThreshold: number; lowStock: boolean; active: boolean; sortOrder: number;
};
export type ProductImage = { id: string; url: string; alt: string | null; sortOrder: number };
export type ProductListItem = {
  id: string; slug: string; name: string; categoryId: string | null; categoryName: string | null; summary: string | null; description: string | null;
  brand: string | null; currency: string; status: ProductStatus; featured: boolean; tags: string[]; coverUrl: string | null; variantCount: number;
  priceFromCents: number | null; priceToCents: number | null; totalStock: number; lowStockCount: number; createdAt: string; updatedAt: string;
};
export type Product = ProductListItem & { images: ProductImage[]; variants: Variant[] };
export type StockMovement = { id: string; delta: number; balanceAfter: number; reason: string; note: string | null; orderId: string | null; by: string | null; createdAt: string };
export type LowStockVariant = Variant & { productName: string; productStatus: ProductStatus };
export type Staff = { id: string; email: string; name: string; status: "active" | "disabled"; createdAt: string };

export const getToken = () => (typeof window === "undefined" ? null : sessionStorage.getItem(TOKEN_KEY));
export const saveToken = (t: string) => sessionStorage.setItem(TOKEN_KEY, t);
export function signOut() {
  sessionStorage.removeItem(TOKEN_KEY);
  window.location.replace("/login");
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function request<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/shop/admin${path}`, {
      ...options,
      headers: { ...(options.body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && token && !path.startsWith("/login")) signOut();
    throw new ApiError(data.message || "Request failed", response.status);
  }
  return data as T;
}

const qs = (params: Record<string, unknown>) => {
  const s = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v !== undefined && v !== null && v !== "" && s.set(k, String(v)));
  const t = s.toString();
  return t ? `?${t}` : "";
};
const send = (method: string, body?: unknown): RequestInit => ({ method, body: body === undefined ? undefined : JSON.stringify(body) });
const data = async <T>(p: Promise<{ data: T }>) => (await p).data;

export type ProductInput = {
  name: string; categoryId: string | null; summary: string | null; description: string | null; brand: string | null;
  currency: string; featured: boolean; tags: string[];
};
export type VariantInput = {
  name: string; sku: string | null; options: Record<string, string>; priceCents: number; compareAtCents: number | null;
  stock?: number; trackStock: boolean; lowStockThreshold: number; active: boolean;
};
export type CategoryInput = { name: string; description: string | null; imageUrl: string | null; sortOrder: number; active: boolean };

export const shopApi = {
  login: (email: string, password: string) => request<{ token: string; user: StaffUser }>("/login", send("POST", { email, password })),
  me: async () => (await request<{ user: StaffUser }>("/me")).user,

  categories: () => data<Category[]>(request("/categories")),
  createCategory: (b: CategoryInput) => data<Category>(request("/categories", send("POST", b))),
  updateCategory: (id: string, b: Partial<CategoryInput>) => data<Category>(request(`/categories/${id}`, send("PATCH", b))),
  deleteCategory: (id: string) => request(`/categories/${id}`, send("DELETE")),

  products: (p: { status?: string; categoryId?: string; q?: string; lowStock?: boolean } = {}) =>
    request<{ data: ProductListItem[]; counts: Partial<Record<ProductStatus, number>> }>(`/products${qs({ ...p, lowStock: p.lowStock ? "1" : "" })}`),
  product: (id: string) => data<Product>(request(`/products/${id}`)),
  createProduct: (b: ProductInput & { variants?: VariantInput[] }) => data<Product>(request("/products", send("POST", b))),
  updateProduct: (id: string, b: Partial<ProductInput>) => data<Product>(request(`/products/${id}`, send("PATCH", b))),
  setStatus: (id: string, status: ProductStatus) => data<Product>(request(`/products/${id}/status`, send("POST", { status }))),
  deleteProduct: (id: string) => request(`/products/${id}`, send("DELETE")),

  addVariant: (id: string, b: VariantInput) => data<Product>(request(`/products/${id}/variants`, send("POST", b))),
  updateVariant: (vid: string, b: Partial<Omit<VariantInput, "stock">>) => data<Product>(request(`/variants/${vid}`, send("PATCH", b))),
  deleteVariant: (vid: string) => data<Product>(request(`/variants/${vid}`, send("DELETE"))),
  adjustStock: (vid: string, b: { delta: number; reason: string; note: string | null }) => data<Product>(request(`/variants/${vid}/stock`, send("POST", b))),
  movements: (vid: string) => data<StockMovement[]>(request(`/variants/${vid}/movements`)),
  lowStock: () => data<LowStockVariant[]>(request("/stock/low")),

  addImage: (id: string, b: { url?: string; dataUrl?: string; alt?: string | null }) => data<Product>(request(`/products/${id}/images`, send("POST", b))),
  updateImage: (iid: string, b: { alt?: string | null }) => data<Product>(request(`/images/${iid}`, send("PATCH", b))),
  reorderImages: (id: string, ids: string[]) => data<Product>(request(`/products/${id}/images/reorder`, send("POST", { ids }))),
  deleteImage: (iid: string) => data<Product>(request(`/images/${iid}`, send("DELETE"))),

  staff: () => data<Staff[]>(request("/staff")),
  createStaff: (b: { name: string; email: string; password: string }) => data<Staff>(request("/staff", send("POST", b))),
  updateStaff: (id: string, b: { status?: "active" | "disabled"; password?: string }) => data<Staff>(request(`/staff/${id}`, send("PATCH", b))),
};
