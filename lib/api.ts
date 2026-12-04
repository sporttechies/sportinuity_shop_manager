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
export type ProductStatus = "draft" | "pending_review" | "published" | "archived";

export type VendorStatus = "pending" | "approved" | "suspended" | "rejected";
export type OrderStatus = "pending" | "paid" | "shipped" | "completed" | "cancelled";
export type ShipmentStatus = OrderStatus;
export type Earning = { grossCents: number; commissionBps: number; commissionCents: number; netCents: number; status: "pending" | "payable" | "paid" | "void" };
export type Shipment = {
  id: string; reference: string; vendorId: string | null; sellerName: string; status: ShipmentStatus; subtotalCents: number; trackingInfo: string | null;
  paidAt: string | null; shippedAt: string | null; completedAt: string | null; cancelReason: string | null; earning: Earning | null;
};
export type OrderItem = {
  id: string; productId: string | null; variantId: string | null; productName: string; variantName: string; sku: string; options: Record<string, string>;
  imageUrl: string | null; unitPriceCents: number; quantity: number; shipmentId: string | null; vendorName: string | null;
};
export type OrderInvoice = { number: string; status: "issued" | "paid" | "void"; issuedAt: string; dueDate: string | null; paidAt: string | null; voidedAt: string | null };
export type OrderEvent = { id: string; action: string; note: string | null; actorName: string | null; createdAt: string };
export type OrderSummary = {
  id: string; reference: string; status: OrderStatus; deliveryMethod: "delivery" | "pickup"; contactName: string; contactEmail: string | null; contactPhone: string | null;
  shipping: { address: string | null; city: string | null; country: string | null; notes: string | null } | null; currency: string;
  subtotalCents: number; deliveryFeeCents: number; totalCents: number; itemCount: number; notes: string | null; managerNotes: string | null; cancelReason: string | null;
  trackingInfo: string | null; shippedAt: string | null; completedAt: string | null; invoice: OrderInvoice | null; createdAt: string; updatedAt: string;
};
export type Order = OrderSummary & { items: OrderItem[]; shipments: Shipment[]; events: OrderEvent[] };
export type OrderPatch = Partial<{
  contactName: string; contactEmail: string | null; contactPhone: string | null; shipAddress: string | null; shipCity: string | null; shipCountry: string | null;
  shipNotes: string | null; managerNotes: string | null; trackingInfo: string | null;
}>;
export type ShopSettings = {
  currency: string; deliveryEnabled: boolean; deliveryFeeCents: number; freeDeliveryOverCents: number | null; deliveryInfo: string | null;
  pickupEnabled: boolean; pickupAddress: string | null; pickupInstructions: string | null;
};
export type Vendor = {
  id: string; slug: string; name: string; description: string | null; logoUrl: string | null; contactName: string; contactEmail: string; contactPhone: string | null;
  country: string | null; city: string | null; address: string | null; websiteUrl: string | null; payoutDetails: string | null; status: VendorStatus; reviewNote: string | null;
  commissionPercent: number; commissionBps: number; managerNotes: string | null; approvedAt: string | null; createdAt: string;
  productCount: number; publishedCount: number; reviewCount: number;
};
export type LedgerEntry = {
  id: string; kind: "sale" | "adjustment"; status: "pending" | "payable" | "paid" | "void"; currency: string; grossCents: number; commissionBps: number; commissionCents: number;
  netCents: number; note: string | null; shipmentReference: string | null; orderReference: string | null; payoutReference: string | null; createdAt: string;
};
export type Totals = Record<string, { pendingCents: number; payableCents: number; paidCents: number }>;
export type Payout = {
  id: string; reference: string; vendorId: string; vendorName: string; currency: string; amountCents: number; method: string | null; paymentReference: string | null;
  note: string | null; paidOn: string; status: "paid" | "void"; voidReason: string | null; createdAt: string;
};
export type Balance = { vendorId: string; vendorName: string; currency: string; pendingCents: number; payableCents: number; paidCents: number };

export type Category = { id: string; slug: string; name: string; description: string | null; imageUrl: string | null; sortOrder: number; active: boolean; productCount: number };
export type Variant = {
  id: string; productId: string; sku: string; name: string; options: Record<string, string>;
  priceCents: number; compareAtCents: number | null; stock: number; trackStock: boolean;
  lowStockThreshold: number; lowStock: boolean; active: boolean; sortOrder: number;
};
export type ProductImage = { id: string; url: string; alt: string | null; sortOrder: number };
export type ProductListItem = {
  id: string; slug: string; name: string; categoryId: string | null; categoryName: string | null; summary: string | null; description: string | null;
  brand: string | null; currency: string; status: ProductStatus;
  vendorId: string | null; vendorName: string | null; vendorSlug: string | null; vendorStatus: VendorStatus | null; reviewNote: string | null; featured: boolean; tags: string[]; coverUrl: string | null; variantCount: number;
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
  vendorId?: string | null;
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

  products: (p: { status?: string; categoryId?: string; q?: string; lowStock?: boolean; vendorId?: string } = {}) =>
    request<{ data: ProductListItem[]; counts: Partial<Record<ProductStatus, number>> }>(`/products${qs({ ...p, lowStock: p.lowStock ? "1" : "" })}`),
  product: (id: string) => data<Product>(request(`/products/${id}`)),
  createProduct: (b: ProductInput & { variants?: VariantInput[] }) => data<Product>(request("/products", send("POST", b))),
  updateProduct: (id: string, b: Partial<ProductInput>) => data<Product>(request(`/products/${id}`, send("PATCH", b))),
  setStatus: (id: string, status: Exclude<ProductStatus, "pending_review">, note?: string | null) => data<Product>(request(`/products/${id}/status`, send("POST", { status, note: note ?? null }))),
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

  reviewSummary: () => data<{ pendingVendors: number; pendingProducts: number }>(request("/review/summary")),

  orders: (p: { status?: string; q?: string; vendorId?: string; deliveryMethod?: string; limit?: number; offset?: number } = {}) =>
    request<{ data: OrderSummary[]; total: number; counts: Partial<Record<OrderStatus, number>> }>(`/orders${qs(p)}`),
  order: (id: string) => data<Order>(request(`/orders/${id}`)),
  updateOrder: (id: string, b: OrderPatch) => data<Order>(request(`/orders/${id}`, send("PATCH", b))),
  setOrderStatus: (id: string, b: { status: Exclude<OrderStatus, "pending">; reason?: string | null; trackingInfo?: string | null }) => data<Order>(request(`/orders/${id}/status`, send("POST", b))),
  setShipmentStatus: (id: string, sid: string, b: { status: Exclude<ShipmentStatus, "pending">; reason?: string | null; trackingInfo?: string | null }) =>
    data<Order>(request(`/orders/${id}/shipments/${sid}/status`, send("POST", b))),
  issueInvoice: (id: string, dueDate?: string | null) => data<Order>(request(`/orders/${id}/invoice`, send("POST", { dueDate: dueDate || null }))),
  invoicePaid: (id: string) => data<Order>(request(`/orders/${id}/invoice/paid`, send("POST", {}))),
  invoiceUnpaid: (id: string) => data<Order>(request(`/orders/${id}/invoice/unpaid`, send("POST", {}))),
  invoicePdf: async (id: string) => {
    const token = getToken();
    const r = await fetch(`${API_URL}/api/shop/admin/orders/${id}/invoice.pdf`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!r.ok) throw new ApiError((await r.json().catch(() => ({}))).message || "Couldn't open the invoice", r.status);
    return r.blob();
  },

  settings: () => data<ShopSettings>(request("/settings")),
  saveSettings: (b: ShopSettings) => data<ShopSettings>(request("/settings", send("PUT", b))),

  vendors: (p: { status?: string; q?: string } = {}) => request<{ data: Vendor[]; counts: Partial<Record<VendorStatus, number>> }>(`/vendors${qs(p)}`),
  vendor: (id: string) => data<Vendor>(request(`/vendors/${id}`)),
  createVendor: (b: { businessName: string; contactName: string; email: string; password: string; phone?: string | null; commissionPercent?: number }) => data<Vendor>(request("/vendors", send("POST", b))),
  updateVendor: (id: string, b: Partial<{ name: string; description: string | null; contactPhone: string | null; country: string | null; city: string | null; address: string | null; websiteUrl: string | null; payoutDetails: string | null; managerNotes: string | null; commissionPercent: number }>) =>
    data<Vendor>(request(`/vendors/${id}`, send("PATCH", b))),
  vendorAction: (id: string, action: "approve" | "reject" | "suspend" | "reinstate", note?: string | null) => data<Vendor>(request(`/vendors/${id}/status`, send("POST", { action, note: note ?? null }))),
  ledger: (id: string) => request<{ data: LedgerEntry[]; totals: Totals; payouts: Payout[] }>(`/vendors/${id}/ledger`),
  adjust: (id: string, b: { amountCents: number; currency: string; note: string }) => request(`/vendors/${id}/adjustments`, send("POST", b)),
  createPayout: (id: string, b: { entryIds?: string[]; currency?: string; method?: string | null; paymentReference?: string | null; note?: string | null; paidOn?: string | null }) =>
    data<Payout>(request(`/vendors/${id}/payouts`, send("POST", b))),
  balances: () => data<Balance[]>(request("/payouts/balances")),
  payouts: (vendorId?: string) => data<Payout[]>(request(`/payouts${qs({ vendorId })}`)),
  voidPayout: (pid: string, reason: string) => data<Payout>(request(`/payouts/${pid}/void`, send("POST", { reason }))),
};
