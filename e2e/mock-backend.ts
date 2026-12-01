import http from "http";
import * as jose from "jose";

async function createSignedToken(payload: any): Promise<string> {
  const secret = new TextEncoder().encode(
    process.env.AUTH_SECRET || "isolated-e2e-auth-secret-at-least-32-characters"
  );
  return await new jose.SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secret);
}

const SHARED_INVOICE = {
  id: "inv-1",
  invoiceNumber: "FAC-2026-0042",
  invoiceDate: "2026-07-01",
  dueDate: "2026-08-01",
  status: "UNPAID",
  totalAmount: 1000,
  paidAmount: 600,
  remainingAmount: 400,
  isSent: true,
  orders: [
    { id: "o1", orderNumber: "CMD-E2E-1", orderDate: "2026-06-01", totalAmount: 400 },
    { id: "o2", orderNumber: "CMD-E2E-2", orderDate: "2026-06-05", totalAmount: 300 },
    { id: "o3", orderNumber: "CMD-E2E-3", orderDate: "2026-06-10", totalAmount: 300 },
  ],
};

function mockOrderDetail(orderId: string, orderNumber: string, totalAmount: number) {
  return {
    id: orderId,
    orderNumber,
    orderDate: "2026-06-01",
    status: "DELIVERED",
    totalAmount,
    lockedAt: "2026-07-01",
    createdAt: "2026-06-01",
    billingState: "INVOICED",
    invoiceCount: 1,
    _count: { items: 1 },
    quote: null,
    billing: { state: "INVOICED", invoices: [SHARED_INVOICE] },
    items: [
      {
        id: "item-1",
        productId: "prod-2",
        quantity: 1,
        unitPrice: totalAmount,
        discount: 0,
        taxRate: 20,
        totalPrice: totalAmount,
        product: { name: "Produit Pro 2", sku: "PP-2", imageUrl: null },
      },
    ],
    deliveryCity: null,
  };
}

export class MockBackend {
  private server: http.Server | null = null;
  public retailCartItems: any[] = [];
  public proCartItems: any[] = [];
  public loggedIn = false;
  public loggedInPro = false;
  public catalogOrdering = false;
  public catalogOrder = { status: "PENDING", quantity: 1, saleUnit: "PACK" as "PACK" | "UNIT", updatedAt: "2026-11-08T04:00:00.000Z" };
  public deliveryZoneChecks = 0;
  public registeredPostalCode: string | null = null;

  constructor(private port: number = 3001) {}

  public start(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.server = http.createServer((req, res) => {
        const url = new URL(req.url || "", `http://localhost:${this.port}`);
        const path = url.pathname;
        const method = req.method;

        // CORS headers
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, Cookie");
        res.setHeader("Access-Control-Allow-Credentials", "true");

        if (method === "OPTIONS") {
          res.writeHead(200);
          res.end();
          return;
        }

        // Helper to send JSON
        const sendJSON = (statusCode: number, body: any) => {
          res.writeHead(statusCode, { "Content-Type": "application/json" });
          res.end(JSON.stringify(body));
        };

        // Parse body helper
        let bodyBuffer = "";
        req.on("data", (chunk) => { bodyBuffer += chunk; });
        req.on("end", async () => {
          let reqBody: any = {};
          try {
            if (bodyBuffer) reqBody = JSON.parse(bodyBuffer);
          } catch (e) {}

          // Router
          if (path === "/api/v1/public/categories") {
            return sendJSON(200, { categories: [{ name: "epicerie" }] });
          }
          if (path.startsWith("/api/v1/public/deliveries/upcoming")) {
            return sendJSON(200, { deliveries: [] });
          }

          // Catalog endpoint
          if (path === "/api/v1/retail/catalog") {
            return sendJSON(200, {
              products: [
                {
                  id: "prod-1",
                  name: "Produit Retail 1",
                  sku: "PR-1",
                  category: "epicerie",
                  imageUrl: null,
                  unitsPerPack: 1,
                  baseUnit: "PIECE",
                  visibility: "BOTH",
                  sellingPrice: 5.5,
                  unitSellingPrice: null,
                  priceLevelC: 4.5,
                  price: 5.5,
                  b2cStatus: "VISIBLE",
                  b2bStatus: "VISIBLE"
                }
              ]
            });
          }

          if (path === "/api/v1/b2b/catalog") {
            if (!this.loggedInPro) {
              return sendJSON(401, { error: "Authentication required" });
            }
            return sendJSON(200, {
              orderingMode: this.catalogOrdering ? "CATALOG" : "INVENTORY",
              availabilityMessage: this.catalogOrdering ? {
                fr: "Commande sous réserve de disponibilité.",
                ar: "الطلب خاضع لتوفر المنتجات.",
              } : null,
              products: [
                {
                  id: "prod-2",
                  // lib/catalog reads a missing stock figure as 0, which would cap every quantity at 1.
                  ...(this.catalogOrdering ? { availableStock: null, canOrder: true, availabilityUnconfirmed: true } : { availableStock: 120 }),
                  name: "Produit Pro 2",
                  sku: "PP-2",
                  category: "epicerie",
                  imageUrl: null,
                  unitsPerPack: 12,
                  baseUnit: "KG",
                  visibility: "BOTH",
                  sellingPrice: 15.0,
                  unitSellingPrice: null,
                  priceLevelC: 12.0,
                  price: 12.0,
                  b2cStatus: "VISIBLE",
                  b2bStatus: "VISIBLE"
                }
              ]
            });
          }

          if (path === "/api/v1/retail/delivery-zone/check") {
            this.deliveryZoneChecks += 1;
            return sendJSON(200, { success: true, data: { allowed: false, label: null } });
          }

          // Registration fixture: addresses outside the delivery area are accepted.
          if (path === "/api/v1/retail/auth/register" && method === "POST") {
            this.registeredPostalCode = reqBody.postalCode;
            return sendJSON(201, { success: true, data: {
              needsEmailVerification: true,
              customer: { id: "cust-1", name: reqBody.name, phone: reqBody.phone },
            } });
          }

          if (path === "/api/v1/auth/verify-email" && method === "POST") {
            return sendJSON(200, { success: true, data: { verified: true, userId: "u-1" } });
          }

          // Auth
          if (path === "/api/v1/retail/auth/login") {
            this.loggedIn = true;
            const token = await createSignedToken({
              sub: "cust-1",
              userId: "u-1",
              name: "John Doe",
              phone: "12345678"
            });
            return sendJSON(200, {
              token,
              customer: { id: "cust-1", name: "John Doe", phone: "12345678" }
            });
          }

          if (path === "/api/v1/b2b/auth/login") {
            this.loggedInPro = true;
            const token = await createSignedToken({
              sub: "u-pro-1",
              customerId: "cust-pro-1",
              email: "pro@example.com",
              name: "Pro User"
            });
            return sendJSON(200, {
              token,
              user: { id: "u-pro-1", email: "pro@example.com" }
            });
          }

          if (path === "/api/v1/retail/me") {
            if (!this.loggedIn) {
              return sendJSON(401, { error: "Authentication required" });
            }
            return sendJSON(200, {
              user: { id: "u-1", email: "john@example.com", name: "John Doe", isActive: true, emailVerified: "yes" },
              customer: { id: "cust-1", name: "John Doe", phone: "12345678", city: "Paris", postalCode: "75001", address: "1 Rue de Rivoli", isActive: true, createdAt: "2026-06-01" }
            });
          }

          if (path === "/api/v1/b2b/me") {
            if (!this.loggedInPro) {
              return sendJSON(401, { error: "Authentication required" });
            }
            return sendJSON(200, {
              user: { id: "u-pro-1", email: "pro@example.com", name: "Pro User", role: "CLIENT", isActive: true, mustChangePassword: false, emailVerified: "yes" },
              customer: {
                id: "cust-pro-1",
                companyName: "Al Bakkal Pro",
                companyType: "SARL",
                siret: "12345678900012",
                vatNumber: "FR123456789",
                contactName: "Jean Pro",
                phone: "0102030405",
                address: "10 Rue des Pros",
                city: "Paris",
                postalCode: "75002",
                country: "France",
                pricingLevel: "C",
                outstandingBalance: 0
              }
            });
          }

          if (path === "/api/v1/b2b/invoices") {
            if (!this.loggedInPro) {
              return sendJSON(401, { error: "Authentication required" });
            }
            return sendJSON(200, { invoices: [SHARED_INVOICE] });
          }

          if (path === "/api/v1/b2b/orders" && method === "GET") {
            if (!this.loggedInPro) {
              return sendJSON(401, { error: "Authentication required" });
            }
            // Order summaries, newest first; their lines come from the detail route below.
            return sendJSON(200, {
              orders: [...SHARED_INVOICE.orders].reverse().map((o) => {
                const summary: Record<string, unknown> = { ...mockOrderDetail(o.id, o.orderNumber, o.totalAmount) };
                delete summary.items;
                return { ...summary, createdAt: o.orderDate };
              }),
            });
          }

          if (path.startsWith("/api/v1/b2b/orders/")) {
            if (!this.loggedInPro) {
              return sendJSON(401, { error: "Authentication required" });
            }
            const orderId = path.split("/").pop() as string;
            if (this.catalogOrdering && orderId === "checkout" && method === "POST") {
              this.catalogOrder.quantity = this.proCartItems[0]?.quantity ?? 1;
              this.proCartItems = [];
              return sendJSON(201, { order: { id: "catalog-order" } });
            }
            if (this.catalogOrdering && orderId === "catalog-order") {
              const order = this.catalogOrder;
              if (method === "POST") {
                if (order.status !== "PENDING") return sendJSON(409, { error: "Contactez-nous pour modifier cette commande." });
                if (reqBody.updatedAt !== order.updatedAt) return sendJSON(409, { error: "La commande a changé." });
                order.quantity = reqBody.items[0].quantity;
                order.saleUnit = reqBody.items[0].saleUnit;
                order.updatedAt = "2026-11-08T04:01:00.000Z";
                return sendJSON(200, { updated: true });
              }
              const detail = mockOrderDetail(orderId, "CMD-CATALOG", 144);
              return sendJSON(200, { order: {
                ...detail, ...order, lockedAt: null, canEdit: order.status === "PENDING",
                billing: { state: "UNINVOICED", invoices: [] },
                items: detail.items.map(item => ({ ...item, quantity: order.quantity, saleUnit: order.saleUnit,
                  editablePackSize: 12, unitPrice: order.saleUnit === "PACK" ? 144 : 12,
                  totalPrice: (order.saleUnit === "PACK" ? 144 : 12) * order.quantity })),
              } });
            }
            const order = SHARED_INVOICE.orders.find((o) => o.id === orderId);
            if (!order) {
              return sendJSON(404, { error: "Not found" });
            }
            return sendJSON(200, { order: mockOrderDetail(order.id, order.orderNumber, order.totalAmount) });
          }

          // Retail Cart
          if (path.startsWith("/api/v1/retail/cart")) {
            if (!this.loggedIn) {
              return sendJSON(401, { error: "Authentication required" });
            }
          }

          if (path === "/api/v1/retail/cart") {
            if (method === "GET") {
              return sendJSON(200, {
                cart: {
                  id: "cart-retail",
                  items: this.retailCartItems,
                  total: this.retailCartItems.reduce((acc, it) => acc + (it.product.effectivePrice * it.quantity), 0)
                }
              });
            }
            if (method === "DELETE") {
              this.retailCartItems = [];
              return sendJSON(200, { cleared: true });
            }
          }

          if (path === "/api/v1/retail/cart/items") {
            if (method === "POST") {
              const { productId, quantity, saleUnit } = reqBody;
              const existingIdx = this.retailCartItems.findIndex(it => it.productId === productId);
              const productDetail = {
                name: "Produit Retail 1",
                sku: "PR-1",
                category: "epicerie",
                imageUrl: null,
                unitsPerPack: 1,
                baseUnit: "PIECE",
                sellingPrice: 5.5,
                unitSellingPrice: null,
                effectivePrice: 5.5
              };
              if (existingIdx > -1) {
                this.retailCartItems[existingIdx].quantity += quantity;
                return sendJSON(200, { item: this.retailCartItems[existingIdx] });
              } else {
                const newItem = {
                  id: `line-${Date.now()}`,
                  productId,
                  quantity,
                  saleUnit: saleUnit || "UNIT",
                  product: productDetail
                };
                this.retailCartItems.push(newItem);
                return sendJSON(200, { item: newItem });
              }
            }
          }

          if (path.startsWith("/api/v1/retail/cart/items/")) {
            const lineId = path.split("/").pop();
            const existingIdx = this.retailCartItems.findIndex(it => it.id === lineId);
            if (existingIdx > -1) {
              if (method === "PATCH") {
                this.retailCartItems[existingIdx].quantity = reqBody.quantity;
                return sendJSON(200, { itemId: lineId });
              }
              if (method === "DELETE") {
                this.retailCartItems.splice(existingIdx, 1);
                return sendJSON(200, { itemId: lineId });
              }
            }
          }

          // Pro Cart (B2B)
          if (path.startsWith("/api/v1/b2b/cart")) {
            if (!this.loggedInPro) {
              return sendJSON(401, { error: "Authentication required" });
            }
          }

          if (path === "/api/v1/b2b/cart") {
            if (method === "GET") {
              return sendJSON(200, {
                cart: {
                  id: "cart-pro",
                  items: this.proCartItems,
                  total: this.proCartItems.reduce((acc, it) => acc + (it.product.effectivePrice * it.quantity), 0)
                }
              });
            }
            if (method === "DELETE") {
              this.proCartItems = [];
              return sendJSON(200, { cleared: true });
            }
          }

          if (path === "/api/v1/b2b/cart/items") {
            if (method === "POST") {
              const { productId, quantity, saleUnit } = reqBody;
              const existingIdx = this.proCartItems.findIndex(it => it.productId === productId);
              const productDetail = {
                name: "Produit Pro 2",
                sku: "PP-2",
                category: "epicerie",
                imageUrl: null,
                unitsPerPack: 12,
                baseUnit: "KG",
                sellingPrice: 15.0,
                unitSellingPrice: null,
                effectivePrice: 12.0
              };
              if (existingIdx > -1) {
                this.proCartItems[existingIdx].quantity += quantity;
                return sendJSON(200, { item: this.proCartItems[existingIdx] });
              } else {
                const newItem = {
                  id: `line-pro-${Date.now()}`,
                  productId,
                  quantity,
                  saleUnit: saleUnit || "PACK",
                  product: productDetail
                };
                this.proCartItems.push(newItem);
                return sendJSON(200, { item: newItem });
              }
            }
          }

          if (path.startsWith("/api/v1/b2b/cart/items/")) {
            const lineId = path.split("/").pop();
            const existingIdx = this.proCartItems.findIndex(it => it.id === lineId);
            if (existingIdx > -1) {
              if (method === "PATCH") {
                this.proCartItems[existingIdx].quantity = reqBody.quantity;
                return sendJSON(200, { itemId: lineId });
              }
              if (method === "DELETE") {
                this.proCartItems.splice(existingIdx, 1);
                return sendJSON(200, { itemId: lineId });
              }
            }
          }

          // Fallback: 404
          res.writeHead(404);
          res.end("Not Found");
        });
      });

      this.server.listen(this.port, () => {
        resolve();
      });
      this.server.on("error", (err) => {
        reject(err);
      });
    });
  }

  public stop(): Promise<void> {
    return new Promise((resolve) => {
      if (this.server) {
        this.server.close(() => {
          resolve();
        });
      } else {
        resolve();
      }
    });
  }
}
