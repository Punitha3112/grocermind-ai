import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import Groq from "groq-sdk";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
    initDb,
    loadMemoryFromDb,
    saveMemoryToDb,
    verifyPassword,
    getAdminByUsername,
    updateAdminPassword,
    listProducts,
    findStrictCatalogMatch,
    createProduct,
    updateProduct,
    deleteProduct,
    deleteProductsBulk,
    applyBulkDiscount,
    listCoupons,
    calculateCouponDiscount,
    createCoupon,
    updateCoupon,
    deleteCoupon,
    createOrder,
    createPaymentSession,
    getPaymentSession,
    confirmPaymentSession,
    listOrders,
    updateOrderStatus,
    listChatsFromDb,
    upsertChatInDb,
    deleteChatFromDb,
    getDashboardStats,
    createCustomerUser,
    getCustomerByUsername,
    getCustomerById,
    touchCustomerLogin,
    listCustomerUsers,
    deleteCustomerUser
} from "./db.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json({ limit: "2mb" }));

// ============================================
// ADMIN TOKEN AUTH (HMAC-SHA256, ZERO EXTRA DEPS)
// ============================================

const TOKEN_SECRET =
    process.env.ADMIN_TOKEN_SECRET ||
    crypto.createHash("sha256").update(String(process.env.DATABASE_URL || process.env.GROQ_API_KEY || "grovia")).digest("hex");

function base64UrlEncode(input) {
    return Buffer.from(input).toString("base64url");
}

function base64UrlDecode(input) {
    return Buffer.from(String(input), "base64url").toString("utf8");
}

function createAdminToken(admin) {
    const payload = {
        sub: admin.username,
        role: admin.role || "admin",
        exp: Date.now() + 24 * 60 * 60 * 1000
    };
    const encoded = base64UrlEncode(JSON.stringify(payload));
    const sig = crypto.createHmac("sha256", TOKEN_SECRET).update(encoded).digest("base64url");
    return `${encoded}.${sig}`;
}

function verifyAdminToken(token) {
    if (!token || typeof token !== "string" || !token.includes(".")) return null;
    const [encoded, sig] = token.split(".");
    if (!encoded || !sig) return null;
    const expected = crypto.createHmac("sha256", TOKEN_SECRET).update(encoded).digest("base64url");
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
    try {
        const payload = JSON.parse(base64UrlDecode(encoded));
        if (!payload?.sub || !payload?.exp || Date.now() > payload.exp) return null;
        return payload;
    } catch {
        return null;
    }
}

function createUserToken(user) {
    const payload = {
        uid: user.id,
        sub: user.username,
        role: "customer",
        exp: Date.now() + 30 * 24 * 60 * 60 * 1000
    };
    const encoded = base64UrlEncode(JSON.stringify(payload));
    const sig = crypto.createHmac("sha256", TOKEN_SECRET).update(encoded).digest("base64url");
    return `${encoded}.${sig}`;
}

function verifyUserToken(token) {
    const payload = verifyAdminToken(token);
    if (!payload || payload.role !== "customer" || !payload.uid) return null;
    return payload;
}

function requireAdmin(req, res, next) {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const payload = verifyAdminToken(token);
    if (!payload || payload.role === "customer") {
        return res.status(401).json({ ok: false, error: "Admin login required or session expired." });
    }
    req.admin = payload;
    next();
}

function validateProductPayload(body, isUpdate = false) {
    const out = {};
    if (!isUpdate || body.name !== undefined) {
        const name = String(body.name || "").trim();
        if (!name || name.length > 80) throw new Error("Product name must be 1–80 characters.");
        out.name = name;
    }
    if (!isUpdate || body.category !== undefined) {
        const category = String(body.category || "").trim();
        if (!category || category.length > 40) throw new Error("Category is required.");
        out.category = category;
    }
    if (!isUpdate || body.price !== undefined) {
        if (body.price === null || body.price === "") {
            out.price = null;
        } else {
            const price = Number(body.price);
            if (!Number.isFinite(price) || price < 0 || price > 100000) {
                throw new Error("Price must be a valid non-negative number.");
            }
            out.price = Math.round(price * 100) / 100;
        }
    }
    if (body.originalPrice !== undefined) {
        if (body.originalPrice === null || body.originalPrice === "") {
            out.originalPrice = null;
        } else {
            const orig = Number(body.originalPrice);
            if (!Number.isFinite(orig) || orig < 0 || orig > 100000) {
                throw new Error("Original price (MRP) must be a valid number.");
            }
            out.originalPrice = Math.round(orig * 100) / 100;
        }
    }
    if (!isUpdate || body.unit !== undefined) {
        out.unit = String(body.unit || "piece").trim().slice(0, 24) || "piece";
    }
    if (!isUpdate || body.stock !== undefined) {
        if (body.stock === null || body.stock === "") {
            out.stock = null;
        } else {
            const stock = Math.floor(Number(body.stock));
            if (!Number.isFinite(stock) || stock < 0 || stock > 100000) {
                throw new Error("Stock must be a non-negative integer.");
            }
            out.stock = stock;
        }
    }
    if (body.productCode !== undefined) {
        out.productCode = String(body.productCode || "").trim().slice(0, 32);
    }
    if (body.brand !== undefined) {
        out.brand = String(body.brand || "").trim().slice(0, 60);
    }
    if (body.variant !== undefined) {
        out.variant = String(body.variant || "").trim().slice(0, 80);
    }
    if (body.subcategory !== undefined) {
        out.subcategory = String(body.subcategory || "").trim().slice(0, 60);
    }
    if (body.emoji !== undefined || !isUpdate) {
        out.emoji = String(body.emoji || "🛒").trim().slice(0, 8) || "🛒";
    }
    if (body.imageUrl !== undefined || !isUpdate) {
        const url = String(body.imageUrl || "").trim();
        if (url && !/^(https?:\/\/|\/(?!\/))/i.test(url)) {
            throw new Error("Image URL must start with https://, http://, or a local path like /products/...");
        }
        out.imageUrl = url.slice(0, 500);
    }
    if (body.description !== undefined || !isUpdate) {
        out.description = String(body.description || "").trim().slice(0, 320);
    }
    if (body.badge !== undefined || !isUpdate) {
        out.badge = String(body.badge || "").trim().slice(0, 24);
    }
    if (body.isFeatured !== undefined || !isUpdate) {
        out.isFeatured = Boolean(body.isFeatured);
    }
    if (body.isAvailable !== undefined || !isUpdate) {
        out.isAvailable = body.isAvailable === undefined ? true : Boolean(body.isAvailable);
    }
    return out;
}

// ============================================
// API KEY & MODEL CONFIG
// ============================================

const IS_SERVERLESS = Boolean(process.env.VERCEL);

let groqClient = null;
function getGroq() {
    if (!process.env.GROQ_API_KEY) {
        throw new Error("GROQ_API_KEY is missing. Add it to your environment variables.");
    }
    if (!groqClient) {
        groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });
    }
    return groqClient;
}

const SMART_MODEL = process.env.GROQ_SMART_MODEL || "openai/gpt-oss-120b";
const FAST_MODEL = process.env.GROQ_FAST_MODEL || "openai/gpt-oss-20b";
const MAX_TOOL_STEPS = 4;

// ============================================
// PERSISTENT LONG-TERM MEMORY (NEON + JSON)
// ============================================

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MEMORY_FILE = path.join(__dirname, "grovia-memory.json");

function defaultMemory() {
    return {
        shoppingList: [],
        pantry: [],
        budget: { limit: null, period: "weekly", spent: 0 },
        preferences: {
            familySize: null,
            diet: null,
            allergies: [],
            preferredStores: [],
            notes: []
        },
        updatedAt: new Date().toISOString()
    };
}

function cloneMemorySafe(obj) {
    try {
        return structuredClone(obj);
    } catch {
        return JSON.parse(JSON.stringify(obj));
    }
}

function loadMemory() {
    if (IS_SERVERLESS) return defaultMemory();
    try {
        if (!fs.existsSync(MEMORY_FILE)) return defaultMemory();
        const parsed = JSON.parse(fs.readFileSync(MEMORY_FILE, "utf8"));
        return {
            ...defaultMemory(),
            ...parsed,
            budget: { ...defaultMemory().budget, ...(parsed.budget || {}) },
            preferences: { ...defaultMemory().preferences, ...(parsed.preferences || {}) }
        };
    } catch (err) {
        console.warn("Could not read memory file, starting fresh:", err.message);
        return defaultMemory();
    }
}

let memory = loadMemory();
let dbWriteQueue = Promise.resolve();

async function syncMemoryFromNeon() {
    try {
        const dbReady = await initDb();
        console.log("[db] initDb ready:", dbReady);
        if (!dbReady) return false;

        const dbMemory = await loadMemoryFromDb(defaultMemory());
        if (dbMemory) {
            memory = {
                ...defaultMemory(),
                ...dbMemory,
                budget: { ...defaultMemory().budget, ...(dbMemory.budget || {}) },
                preferences: { ...defaultMemory().preferences, ...(dbMemory.preferences || {}) }
            };
            if (!IS_SERVERLESS) {
                try {
                    fs.writeFileSync(MEMORY_FILE, JSON.stringify(memory, null, 2), "utf8");
                } catch (err) {
                    console.warn("[db] Could not mirror Neon memory to JSON:", err.message);
                }
            }
            console.log("[db] Hydrated memory from Neon (id=default)");
        } else {
            await saveMemoryToDb(memory);
            console.log("[db] Seeded initial memory row to Neon (id=default)");
        }
        return true;
    } catch (err) {
        console.error("[db] syncMemoryFromNeon failed:", err);
        return false;
    }
}

function saveMemory() {
    memory.updatedAt = new Date().toISOString();
    const snapshot = cloneMemorySafe(memory);

    if (!IS_SERVERLESS) {
        try {
            fs.writeFileSync(MEMORY_FILE, JSON.stringify(snapshot, null, 2), "utf8");
        } catch (err) {
            console.error("Failed to save memory to JSON:", err.message);
        }
    }

    dbWriteQueue = dbWriteQueue
        .then(() => saveMemoryToDb(snapshot))
        .then(() => {
            console.log(`[db] Saved grovia_memory (id=default) at ${snapshot.updatedAt}`);
        })
        .catch((err) => {
            console.error("[db] Failed to save memory to Neon:", err);
        });
}

let initPromise = null;
function ensureDbReady() {
    if (!initPromise) {
        initPromise = syncMemoryFromNeon().then(ok => {
            if (!ok) initPromise = null;
            return ok;
        }).catch(err => {
            initPromise = null;
            throw err;
        });
    }
    return initPromise;
}

app.use(async (req, res, next) => {
    if (req.path === "/health" || req.path === "/api/health") return next();
    try {
        await ensureDbReady();
        next();
    } catch (err) {
        console.error("[init] DB init middleware error:", err);
        res.status(500).json({ ok: false, error: "Database initialization failed." });
    }
});

function getMemorySummary() {
    const estListTotal = memory.shoppingList.reduce(
        (sum, item) => sum + (Number(item.estPrice) || 0),
        0
    );
    return {
        shoppingListCount: memory.shoppingList.length,
        estimatedListTotal: Math.round(estListTotal * 100) / 100,
        pantryCount: memory.pantry.length,
        budget: memory.budget,
        preferences: memory.preferences
    };
}

let _metaCache = { orders: null, coupons: null, at: 0 };
const META_CACHE_TTL_MS = 20_000;

async function buildMemoryContext(cartItems = []) {
    const summary = getMemorySummary();
    let storeSnapshot = "Store catalog unavailable right now.";
    let recentOrdersSnapshot = "None yet.";
    let activeCouponsSnapshot = "None active.";
    try {
        const useMetaCache = _metaCache.orders && _metaCache.coupons && Date.now() - _metaCache.at < META_CACHE_TTL_MS;
        const [catalog, orders, coupons] = await Promise.all([
            listProducts(),
            useMetaCache ? Promise.resolve(_metaCache.orders) : listOrders(5),
            useMetaCache ? Promise.resolve(_metaCache.coupons) : listCoupons({ activeOnly: true })
        ]);
        if (!useMetaCache) {
            _metaCache = { orders, coupons, at: Date.now() };
        }
        const catCounts = new Map();
        for (const p of catalog) catCounts.set(p.category, (catCounts.get(p.category) || 0) + 1);
        const catSummary = Array.from(catCounts.entries()).map(([k, v]) => `${k}(${v})`).join(", ");
        storeSnapshot = `${catalog.length} live products across ${catCounts.size} categories: ${catSummary}. Always use check_store_list / search_store_catalog / place_store_order / add_to_kiosk_cart for exact live items & prices.`;
        if (orders.length > 0) {
            recentOrdersSnapshot = orders
                .slice(0, 3)
                .map(o => `${o.orderCode} ₹${o.total} (${o.paymentMethod || "UPI"})`)
                .join("; ");
        }
        if (coupons.length > 0) {
            activeCouponsSnapshot = coupons
                .map(c => `${c.code}: ${c.discountType === "percent" ? `${c.discountValue}%` : `₹${c.discountValue}`} OFF min ₹${c.minOrder}`)
                .join(" | ");
        }
    } catch (err) {
        console.warn("[ai] Could not fetch store snapshot:", err.message);
    }
    const cleanCart = Array.isArray(cartItems) ? cartItems.filter(i => i && i.name) : [];
    const cartTotal = Math.round(cleanCart.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.qty) || 1), 0) * 100) / 100;
    const cartSummary = cleanCart.length > 0
        ? `${cleanCart.length} item(s), total ₹${cartTotal}: ${cleanCart.slice(0, 20).map(i => `${i.qty}× ${i.name} (₹${Number(i.price || 0)})`).join(", ")}`
        : "Empty (0 items)";
    const recentListCompact = memory.shoppingList
        .slice(-15)
        .map(i => `${i.qty}× ${i.name}${i.checked ? "✓" : ""}`)
        .join(", ");
    const recentNotesCompact = (memory.preferences.notes || []).slice(-3).join(" | ");
    return `
LIVE STORE & USER STATE:
- Live Kiosk Bag / Cart: ${cartSummary}
- Budget: limit=${memory.budget.limit ?? "none"}, spent=₹${memory.budget.spent || 0}, listEst=₹${summary.estimatedListTotal}
- Diet/Family: ${memory.preferences.diet || "any"}, family=${memory.preferences.familySize || "unset"}, allergies=${(memory.preferences.allergies || []).join(",") || "none"}
- Recent notes: ${recentNotesCompact || "none"}
- Shopping List (${memory.shoppingList.length} items, latest 15): ${recentListCompact || "empty"}
- Pantry (${memory.pantry.length} items): ${memory.pantry.slice(-10).map(p => `${p.qty || ""} ${p.name}`).join(", ") || "empty"}
- Store: ${storeSnapshot}
- Active Coupons: ${activeCouponsSnapshot}
- Recent Orders: ${recentOrdersSnapshot}
`;
}

// ============================================
// REAL AGENT TOOLS (FUNCTION CALLING)
// ============================================

const GROVIA_TOOLS = [
    {
        type: "function",
        function: {
            name: "manage_shopping_list",
            description: "Add, remove, toggle checked, clear, or view items in the user's persistent shopping list. Automatically avoids duplicates.",
            parameters: {
                type: "object",
                properties: {
                    action: {
                        type: "string",
                        enum: ["add", "remove", "check", "clear", "get"]
                    },
                    items: {
                        type: "array",
                        description: "Items to add, remove, or check.",
                        items: {
                            type: "object",
                            properties: {
                                name: { type: "string" },
                                qty: { type: ["number", "null"] },
                                unit: { type: ["string", "null"], description: "kg, g, litre, ml, packet, dozen, piece" },
                                category: { type: ["string", "null"] },
                                estPrice: { type: ["number", "null"], description: "Estimated price in INR for this item line" },
                                checked: { type: ["boolean", "null"] }
                            },
                            required: ["name"]
                        }
                    }
                },
                required: ["action"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "manage_pantry",
            description: "Track kitchen/fridge inventory items, quantities, low-stock flags, and expiry dates.",
            parameters: {
                type: "object",
                properties: {
                    action: {
                        type: "string",
                        enum: ["add", "remove", "mark_low", "clear", "get"]
                    },
                    items: {
                        type: "array",
                        items: {
                            type: "object",
                            properties: {
                                name: { type: "string" },
                                qty: { type: ["number", "null"] },
                                unit: { type: ["string", "null"] },
                                expiry: { type: ["string", "null"], description: "Optional expiry date or note" },
                                lowStock: { type: ["boolean", "null"] }
                            },
                            required: ["name"]
                        }
                    }
                },
                required: ["action"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "manage_budget",
            description: "Set or inspect the user's grocery budget limit, period, spent amount, and remaining balance.",
            parameters: {
                type: "object",
                properties: {
                    action: { type: "string", enum: ["set", "add_spent", "get"] },
                    limit: { type: ["number", "null"], description: "Max budget in INR" },
                    period: { type: ["string", "null"], enum: ["daily", "weekly", "monthly", null] },
                    spent: { type: ["number", "null"], description: "Amount spent in INR" }
                },
                required: ["action"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "calculate_grocery_total",
            description: "Deterministically calculate exact grocery item-wise costs, subtotal, and remaining budget in INR. ALWAYS use this when doing budget math.",
            parameters: {
                type: "object",
                properties: {
                    items: {
                        type: "array",
                        items: {
                            type: "object",
                            properties: {
                                name: { type: "string" },
                                qty: { type: "number" },
                                unitPrice: { type: "number" }
                            },
                            required: ["name", "qty", "unitPrice"]
                        }
                    },
                    budgetLimit: { type: ["number", "null"], description: "Optional max budget in INR. Omit if user has no budget limit." }
                },
                required: ["items"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "save_user_preference",
            description: "Persistently save user preferences (family size, diet, allergies, preferred stores, or short notes) so Grovia remembers them in future chats.",
            parameters: {
                type: "object",
                properties: {
                    familySize: { type: ["number", "null"] },
                    diet: { type: ["string", "null"], description: "e.g., Vegetarian, Non-veg, Eggetarian, Vegan" },
                    addAllergy: { type: ["string", "null"] },
                    addStore: { type: ["string", "null"] },
                    addNote: { type: ["string", "null"] }
                }
            }
        }
    },
    {
        type: "function",
        function: {
            name: "search_store_catalog",
            description: "Search the LIVE GrocerMind store/kiosk product catalog in Neon Postgres for real prices, stock, categories, and combo deals.",
            parameters: {
                type: "object",
                properties: {
                    search: { type: ["string", "null"], description: "Keyword like rice, milk, paneer, combo, tomato, or promo badge" },
                    category: { type: ["string", "null"], description: "Optional category name" },
                    maxPrice: { type: ["number", "null"], description: "Optional max price in INR" }
                }
            }
        }
    },
    {
        type: "function",
        function: {
            name: "get_order_history",
            description: "Read the user's real past Kiosk orders stored in Neon Postgres (order codes, items, totals, and statuses).",
            parameters: {
                type: "object",
                properties: {
                    limit: { type: ["number", "null"], description: "Number of recent orders to return (default 5)" }
                }
            }
        }
    },
    {
        type: "function",
        function: {
            name: "add_to_kiosk_cart",
            description: "Add available products from the live Neon store catalog directly into the user's Kiosk shopping Bag so the bag count updates live. Use when user says 'add to cart', 'add to bag', or 'add to my list' for store products.",
            parameters: {
                type: "object",
                properties: {
                    items: {
                        type: "array",
                        items: {
                            type: "object",
                            properties: {
                                name: { type: "string", description: "Product name or keyword from store catalog" },
                                qty: { type: ["number", "null"], description: "Quantity (default 1)" }
                            },
                            required: ["name"]
                        }
                    }
                },
                required: ["items"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "check_store_list",
            description: "Strictly check availability, exact live ₹ prices, MRP discounts, best coupon, and unavailable items for a list of groceries WITHOUT placing an order or modifying the cart. ALWAYS call this when the user pastes a list of products or asks to check prices/discounts before buying!",
            parameters: {
                type: "object",
                properties: {
                    items: {
                        type: "array",
                        items: {
                            type: "object",
                            properties: {
                                name: { type: "string", description: "Exact product name from user's list" },
                                qty: { type: ["number", "null"], description: "Quantity requested (default 1)" }
                            },
                            required: ["name"]
                        }
                    }
                },
                required: ["items"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "place_store_order",
            description: "REAL checkout tool: Prepares an order bill (zero GST) & scannable QR payment session (PAY-XXXXXXXX) in Neon Postgres so the user can pay via UPI/Card/Cash on mobile or laptop and then get their generated invoice. Use whenever the user says 'order', 'buy', 'purchase', 'checkout', 'book', 'pay', or 'place order' for store products!",
            parameters: {
                type: "object",
                properties: {
                    items: {
                        type: "array",
                        items: {
                            type: "object",
                            properties: {
                                name: { type: "string", description: "Product name or keyword from live Neon store catalog" },
                                qty: { type: ["number", "null"], description: "Quantity to order (default 1)" }
                            },
                            required: ["name"]
                        }
                    },
                    customerName: { type: ["string", "null"], description: "Optional customer name (default 'Walk-in Guest')" },
                    customerPhone: { type: ["string", "null"] },
                    orderType: { type: ["string", "null"], enum: ["Pickup", "Delivery", "In-Store", null] },
                    paymentMethod: { type: ["string", "null"], enum: ["UPI", "Card", "Cash", "Pay on Delivery", null] },
                    couponCode: { type: ["string", "null"], description: "Optional promo code like FRESH10 or SAVE50" },
                    notes: { type: ["string", "null"] }
                },
                required: ["items"]
            }
        }
    }
];

function normName(s) {
    return String(s || "").trim().toLowerCase();
}

function stripNullArgs(value) {
    if (Array.isArray(value)) return value.map(stripNullArgs);
    if (value && typeof value === "object") {
        const out = {};
        for (const [k, v] of Object.entries(value)) {
            if (v !== null && v !== undefined) out[k] = stripNullArgs(v);
        }
        return out;
    }
    return value;
}

async function findBestCatalogProduct(query, { availableOnly = false } = {}) {
    return await findStrictCatalogMatch(query, { availableOnly });
}

function normalizeRequestedQty(rawQty) {
    const n = Number(rawQty);
    if (!Number.isFinite(n) || n <= 0) return 1;
    // Clamp absurd accidental numbers (like 500 from "500g" leaking into qty)
    if (n > 50) return 1;
    return Math.max(1, Math.round(n));
}

function getSafeMaxStock(prod) {
    if (prod && prod.stock !== null && prod.stock !== undefined) {
        return Math.max(0, Number(prod.stock));
    }
    return 99;
}

function isProductInStock(prod) {
    if (!prod || !prod.isAvailable) return false;
    if (prod.stock !== null && prod.stock !== undefined && Number(prod.stock) <= 0) return false;
    return true;
}

function isProductPriced(prod) {
    return prod && prod.price !== null && prod.price !== undefined && Number(prod.price) > 0;
}

async function executeTool(name, rawArgs = {}, sideEffects = null) {
    const args = stripNullArgs(rawArgs);
    try {
        switch (name) {
            case "manage_shopping_list": {
                const action = args.action;
                const incoming = Array.isArray(args.items) ? args.items : [];

                if (action === "get") {
                    return { ok: true, list: memory.shoppingList, count: memory.shoppingList.length };
                }
                if (action === "clear") {
                    memory.shoppingList = [];
                    saveMemory();
                    return { ok: true, message: "Shopping list cleared.", count: 0 };
                }
                if (action === "add") {
                    const added = [];
                    const updated = [];
                    for (const raw of incoming) {
                        const key = normName(raw.name);
                        if (!key) continue;
                        const existing = memory.shoppingList.find(i => normName(i.name) === key);
                        if (existing) {
                            if (typeof raw.qty === "number") existing.qty = raw.qty;
                            if (raw.unit) existing.unit = raw.unit;
                            if (raw.category) existing.category = raw.category;
                            if (typeof raw.estPrice === "number") existing.estPrice = raw.estPrice;
                            existing.checked = false;
                            updated.push(existing.name);
                        } else {
                            memory.shoppingList.push({
                                name: raw.name.trim(),
                                qty: typeof raw.qty === "number" ? raw.qty : 1,
                                unit: raw.unit || "piece",
                                category: raw.category || "Essentials",
                                estPrice: typeof raw.estPrice === "number" ? raw.estPrice : 0,
                                checked: false
                            });
                            added.push(raw.name.trim());
                        }
                    }
                    saveMemory();
                    return { ok: true, added, updated, totalItems: memory.shoppingList.length, list: memory.shoppingList };
                }
                if (action === "remove") {
                    const removeKeys = new Set(incoming.map(i => normName(i.name)));
                    const before = memory.shoppingList.length;
                    memory.shoppingList = memory.shoppingList.filter(i => !removeKeys.has(normName(i.name)));
                    saveMemory();
                    return { ok: true, removedCount: before - memory.shoppingList.length, list: memory.shoppingList };
                }
                if (action === "check") {
                    for (const raw of incoming) {
                        const found = memory.shoppingList.find(i => normName(i.name) === normName(raw.name));
                        if (found) found.checked = raw.checked !== undefined ? Boolean(raw.checked) : true;
                    }
                    saveMemory();
                    return { ok: true, list: memory.shoppingList };
                }
                return { ok: false, error: `Unknown action: ${action}` };
            }

            case "manage_pantry": {
                const action = args.action;
                const incoming = Array.isArray(args.items) ? args.items : [];

                if (action === "get") {
                    return { ok: true, pantry: memory.pantry, count: memory.pantry.length };
                }
                if (action === "clear") {
                    memory.pantry = [];
                    saveMemory();
                    return { ok: true, message: "Pantry cleared." };
                }
                if (action === "add") {
                    for (const raw of incoming) {
                        const key = normName(raw.name);
                        if (!key) continue;
                        const existing = memory.pantry.find(i => normName(i.name) === key);
                        if (existing) {
                            if (typeof raw.qty === "number") existing.qty = raw.qty;
                            if (raw.unit) existing.unit = raw.unit;
                            if (raw.expiry) existing.expiry = raw.expiry;
                            if (typeof raw.lowStock === "boolean") existing.lowStock = raw.lowStock;
                        } else {
                            memory.pantry.push({
                                name: raw.name.trim(),
                                qty: typeof raw.qty === "number" ? raw.qty : 1,
                                unit: raw.unit || "piece",
                                expiry: raw.expiry || null,
                                lowStock: Boolean(raw.lowStock)
                            });
                        }
                    }
                    saveMemory();
                    return { ok: true, pantry: memory.pantry };
                }
                if (action === "remove") {
                    const keys = new Set(incoming.map(i => normName(i.name)));
                    memory.pantry = memory.pantry.filter(i => !keys.has(normName(i.name)));
                    saveMemory();
                    return { ok: true, pantry: memory.pantry };
                }
                if (action === "mark_low") {
                    for (const raw of incoming) {
                        const found = memory.pantry.find(i => normName(i.name) === normName(raw.name));
                        if (found) found.lowStock = raw.lowStock !== undefined ? Boolean(raw.lowStock) : true;
                    }
                    saveMemory();
                    return { ok: true, pantry: memory.pantry };
                }
                return { ok: false, error: `Unknown pantry action: ${action}` };
            }

            case "manage_budget": {
                if (args.action === "set") {
                    if (typeof args.limit === "number" && args.limit >= 0) memory.budget.limit = args.limit;
                    if (args.period) memory.budget.period = args.period;
                    if (typeof args.spent === "number" && args.spent >= 0) memory.budget.spent = args.spent;
                    saveMemory();
                } else if (args.action === "add_spent" && typeof args.spent === "number") {
                    memory.budget.spent = Math.round(((memory.budget.spent || 0) + args.spent) * 100) / 100;
                    saveMemory();
                }
                const estListTotal = Math.round(
                    memory.shoppingList.reduce((s, i) => s + (Number(i.estPrice) || 0), 0) * 100
                ) / 100;
                const remaining = memory.budget.limit !== null
                    ? Math.round((memory.budget.limit - memory.budget.spent) * 100) / 100
                    : null;
                return { ok: true, budget: memory.budget, estimatedListTotal: estListTotal, remaining };
            }

            case "calculate_grocery_total": {
                const items = Array.isArray(args.items) ? args.items : [];
                const breakdown = items.map(item => {
                    const qty = Number(item.qty) || 0;
                    const unitPrice = Number(item.unitPrice) || 0;
                    return {
                        name: item.name,
                        qty,
                        unitPrice,
                        lineTotal: Math.round(qty * unitPrice * 100) / 100
                    };
                });
                const total = Math.round(breakdown.reduce((s, r) => s + r.lineTotal, 0) * 100) / 100;
                const limit = typeof args.budgetLimit === "number" ? args.budgetLimit : memory.budget.limit;
                const remaining = typeof limit === "number" ? Math.round((limit - total) * 100) / 100 : null;
                return {
                    ok: true,
                    breakdown,
                    total,
                    budgetLimit: limit,
                    remaining,
                    overBudget: remaining !== null ? remaining < 0 : false
                };
            }

            case "save_user_preference": {
                if (typeof args.familySize === "number" && args.familySize > 0) memory.preferences.familySize = args.familySize;
                if (args.diet) memory.preferences.diet = String(args.diet).trim();
                if (args.addAllergy) {
                    const a = String(args.addAllergy).trim();
                    if (a && !memory.preferences.allergies.includes(a)) memory.preferences.allergies.push(a);
                }
                if (args.addStore) {
                    const s = String(args.addStore).trim();
                    if (s && !memory.preferences.preferredStores.includes(s)) memory.preferences.preferredStores.push(s);
                }
                if (args.addNote) {
                    const n = String(args.addNote).trim();
                    if (n && !memory.preferences.notes.includes(n)) {
                        memory.preferences.notes = [...memory.preferences.notes.slice(-14), n];
                    }
                }
                saveMemory();
                return { ok: true, preferences: memory.preferences };
            }

            case "search_store_catalog": {
                const items = await listProducts({
                    search: args.search || "",
                    category: args.category || "",
                    maxPrice: typeof args.maxPrice === "number" ? args.maxPrice : null,
                    availableOnly: false
                });
                return {
                    ok: true,
                    count: items.length,
                    products: items.slice(0, 20).map(p => {
                        const price = p.price !== null && p.price !== undefined ? Number(p.price) : null;
                        const orig = p.originalPrice !== null && p.originalPrice !== undefined ? Number(p.originalPrice) : null;
                        const hasDisc = price !== null && orig !== null && orig > price;
                        const savings = hasDisc ? Math.round((orig - price) * 100) / 100 : 0;
                        const discountPercent = hasDisc ? Math.round((savings / orig) * 100) : 0;
                        return {
                            id: p.id,
                            productCode: p.productCode,
                            name: p.name,
                            brand: p.brand,
                            variant: p.variant,
                            category: p.category,
                            subcategory: p.subcategory,
                            price,
                            originalPrice: hasDisc ? orig : null,
                            savings,
                            discountPercent,
                            unit: p.unit,
                            stock: p.stock,
                            isAvailable: p.isAvailable,
                            imageAvailable: Boolean(p.imageUrl),
                            badge: p.badge
                        };
                    })
                };
            }

            case "get_order_history": {
                const orders = await listOrders(Math.min(Number(args.limit) || 5, 20));
                const totalSpent = Math.round(
                    orders.reduce((s, o) => s + Number(o.total || 0), 0) * 100
                ) / 100;
                return { ok: true, count: orders.length, totalSpent, orders };
            }

            case "add_to_kiosk_cart": {
                const requested = Array.isArray(args.items) ? args.items : [];
                const addedById = new Map();
                const missing = [];
                const outOfStock = [];
                const unpriced = [];
                const duplicateSkipped = [];

                for (const req of requested) {
                    const qName = String(req?.name || "").trim();
                    if (!qName) continue;
                    const qty = normalizeRequestedQty(req?.qty);
                    const prod = await findBestCatalogProduct(qName);
                    if (!prod) {
                        missing.push(qName);
                        continue;
                    }
                    if (!isProductInStock(prod)) {
                        outOfStock.push(prod.name);
                        continue;
                    }
                    if (!isProductPriced(prod)) {
                        unpriced.push(prod.name);
                        continue;
                    }
                    const safeQty = Math.min(qty, getSafeMaxStock(prod));
                    if (addedById.has(prod.id)) {
                        const prev = addedById.get(prod.id);
                        prev.qty = Math.max(prev.qty, safeQty);
                        duplicateSkipped.push(qName);
                        continue;
                    }
                    addedById.set(prod.id, { product: prod, qty: safeQty, mode: "set" });

                    // Keep shopping list in sync (set qty, never blindly accumulate)
                    const existing = memory.shoppingList.find(i => normName(i.name) === normName(prod.name));
                    if (existing) {
                        existing.qty = safeQty;
                        existing.estPrice = Math.round(Number(prod.price) * safeQty * 100) / 100;
                    } else {
                        memory.shoppingList.push({
                            name: prod.name,
                            qty: safeQty,
                            unit: prod.unit,
                            category: prod.category,
                            estPrice: Math.round(Number(prod.price) * safeQty * 100) / 100,
                            checked: false
                        });
                    }
                }
                const added = Array.from(addedById.values());
                if (added.length > 0) {
                    if (sideEffects?.cartAdditions) {
                        sideEffects.cartAdditions.push(...added);
                    }
                    saveMemory();
                }
                return {
                    ok: added.length > 0,
                    added: added.map(a => ({
                        name: a.product.name,
                        qty: a.qty,
                        unit: a.product.unit,
                        unitPrice: Number(a.product.price),
                        lineTotal: Math.round(Number(a.product.price) * a.qty * 100) / 100
                    })),
                    missing,
                    outOfStock,
                    unpriced,
                    duplicateSkipped
                };
            }

            case "check_store_list": {
                const requested = Array.isArray(args.items) ? args.items.slice(0, 120) : [];
                const available = [];
                const unavailable = [];
                const outOfStock = [];
                const seenProdIds = new Set();

                for (const req of requested) {
                    const qName = String(req?.name || "").trim();
                    if (!qName) continue;
                    const qty = normalizeRequestedQty(req?.qty);
                    const prod = await findBestCatalogProduct(qName);
                    if (!prod) {
                        if (!unavailable.includes(qName)) unavailable.push(qName);
                        continue;
                    }
                    if (!isProductInStock(prod)) {
                        if (!outOfStock.includes(prod.name)) outOfStock.push(prod.name);
                        continue;
                    }
                    if (seenProdIds.has(prod.id)) continue;
                    seenProdIds.add(prod.id);
                    const price = Number(prod.price || 0);
                    const mrp = prod.originalPrice && Number(prod.originalPrice) > price ? Number(prod.originalPrice) : price;
                    const lineTotal = Math.round(price * qty * 100) / 100;
                    const lineMrp = Math.round(mrp * qty * 100) / 100;
                    available.push({
                        productCode: prod.productCode,
                        name: prod.name,
                        brand: prod.brand || "",
                        unit: prod.unit,
                        qty,
                        price,
                        originalPrice: mrp > price ? mrp : null,
                        discountPercent: mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0,
                        lineTotal,
                        savings: Math.round((lineMrp - lineTotal) * 100) / 100
                    });
                }

                const subtotal = Math.round(available.reduce((s, a) => s + a.lineTotal, 0) * 100) / 100;
                const mrpSavings = Math.round(available.reduce((s, a) => s + a.savings, 0) * 100) / 100;
                const coupons = await listCoupons({ activeOnly: true });
                let bestCoupon = null;
                for (const c of coupons) {
                    if (subtotal < Number(c.minOrder || 0)) continue;
                    let disc = c.discountType === "percent" ? (subtotal * c.discountValue) / 100 : c.discountValue;
                    if (c.maxDiscount && c.maxDiscount > 0) disc = Math.min(disc, c.maxDiscount);
                    disc = Math.round(Math.min(disc, subtotal) * 100) / 100;
                    if (!bestCoupon || disc > bestCoupon.discountAmount) {
                        bestCoupon = { code: c.code, discountAmount: disc, minOrder: c.minOrder };
                    }
                }
                const estimatedFinalTotal = Math.max(0, Math.round((subtotal - (bestCoupon?.discountAmount || 0)) * 100) / 100);
                return {
                    ok: true,
                    availableCount: available.length,
                    unavailableCount: unavailable.length,
                    available,
                    unavailable,
                    outOfStock,
                    subtotal,
                    mrpSavings,
                    bestCoupon,
                    estimatedFinalTotal
                };
            }

            case "place_store_order": {
                const requested = Array.isArray(args.items) ? args.items : [];
                if (requested.length === 0) {
                    return { ok: false, error: "No items specified to order." };
                }

                const resolvedByProduct = new Map();
                const missing = [];
                const outOfStock = [];
                const unpriced = [];
                const duplicateSkipped = [];

                for (const req of requested) {
                    const qName = String(req?.name || "").trim();
                    if (!qName) continue;
                    const qty = normalizeRequestedQty(req?.qty);
                    const prod = await findBestCatalogProduct(qName);
                    if (!prod) {
                        if (!missing.includes(qName)) missing.push(qName);
                        continue;
                    }
                    if (!isProductInStock(prod)) {
                        if (!outOfStock.includes(prod.name)) outOfStock.push(prod.name);
                        continue;
                    }
                    if (!isProductPriced(prod)) {
                        if (!unpriced.includes(prod.name)) unpriced.push(prod.name);
                        continue;
                    }
                    const maxStock = getSafeMaxStock(prod);
                    if (resolvedByProduct.has(prod.id)) {
                        // NEVER silently inflate quantities on duplicate/aliased matches!
                        const prev = resolvedByProduct.get(prod.id);
                        prev.qty = Math.min(maxStock, Math.max(prev.qty, qty));
                        if (!duplicateSkipped.includes(prod.name)) duplicateSkipped.push(prod.name);
                        continue;
                    }
                    resolvedByProduct.set(prod.id, { product: prod, qty: Math.min(maxStock, qty) });
                }

                if (resolvedByProduct.size === 0) {
                    return {
                        ok: false,
                        error: "Could not find any available priced matching products in the store catalog.",
                        missing,
                        outOfStock,
                        unpriced
                    };
                }

                const orderItems = Array.from(resolvedByProduct.values()).map(entry => ({
                    productId: entry.product.id,
                    qty: entry.qty
                }));

                const requestedMethod = String(args.paymentMethod || "").trim();
                const isCod = requestedMethod === "Pay on Delivery";

                if (isCod) {
                    const order = await createOrder({
                        customerName: args.customerName || "Chat Customer",
                        customerPhone: args.customerPhone || "",
                        orderType: args.orderType || "Delivery",
                        paymentMethod: "Pay on Delivery",
                        couponCode: args.couponCode || "",
                        notes: args.notes || "Pay on Delivery via Grovia AI Chat",
                        items: orderItems
                    });
                    memory.budget.spent = Math.round(((memory.budget.spent || 0) + order.total) * 100) / 100;
                    const orderNote = `Ordered ${order.orderCode} (${order.invoiceNumber}, ₹${order.total}, Pay on Delivery) via Grovia Chat`;
                    memory.preferences.notes = [...(memory.preferences.notes || []).slice(-14), orderNote];
                    for (const line of order.items || []) {
                        const existing = memory.shoppingList.find(i => normName(i.name) === normName(line.name));
                        if (existing) { existing.qty = line.qty; existing.estPrice = line.lineTotal; existing.checked = true; }
                        else memory.shoppingList.push({ name: line.name, qty: line.qty, unit: line.unit, category: line.category, estPrice: line.lineTotal, checked: true });
                    }
                    saveMemory();
                    if (sideEffects?.placedOrders) sideEffects.placedOrders.push(order);
                    return {
                        ok: true,
                        status: "PLACED_COD",
                        order: {
                            id: order.id,
                            orderCode: order.orderCode,
                            invoiceNumber: order.invoiceNumber,
                            paymentMethod: order.paymentMethod,
                            orderType: order.orderType,
                            subtotal: order.subtotal,
                            discountAmount: order.discountAmount,
                            total: order.total,
                            items: order.items
                        },
                        missing,
                        outOfStock,
                        unpriced,
                        duplicateSkipped
                    };
                }

                const session = await createPaymentSession({
                    customerName: args.customerName || "Chat Customer",
                    customerPhone: args.customerPhone || "",
                    orderType: args.orderType || "Pickup",
                    paymentMethod: args.paymentMethod || "UPI",
                    couponCode: args.couponCode || "",
                    notes: args.notes || "Ordered via Grovia AI Chat",
                    items: orderItems
                });

                // Mirror items into shopping list (checked once payment completes)
                for (const line of session.items || []) {
                    const existing = memory.shoppingList.find(i => normName(i.name) === normName(line.name));
                    if (existing) {
                        existing.qty = line.qty;
                        existing.estPrice = line.lineTotal;
                    } else {
                        memory.shoppingList.push({
                            name: line.name,
                            qty: line.qty,
                            unit: line.unit,
                            category: line.category,
                            estPrice: line.lineTotal,
                            checked: false
                        });
                    }
                }
                saveMemory();

                if (sideEffects?.paymentSessions) {
                    sideEffects.paymentSessions.push(session);
                }

                return {
                    ok: true,
                    status: "PENDING_PAYMENT",
                    paymentSession: {
                        id: session.id,
                        payPath: `/pay/${session.id}`,
                        customerName: session.customerName,
                        orderType: session.orderType,
                        paymentMethod: session.paymentMethod,
                        couponCode: session.couponCode,
                        discountAmount: session.discountAmount,
                        subtotal: session.subtotal,
                        total: session.total,
                        items: session.items
                    },
                    missing,
                    outOfStock,
                    unpriced,
                    duplicateSkipped
                };
            }

            default:
                return { ok: false, error: `Unknown tool: ${name}` };
        }
    } catch (err) {
        return { ok: false, error: err.message };
    }
}

// ============================================
// LANGUAGE & OFF-TOPIC HELPERS
// ============================================

const LOCALIZED_NOTICES = {
    English: "Hey, I'm Grovia — your grocery-only buddy! 🛒 Got any doubts about groceries, shopping lists, budgets, or yummy meals? 😄🥦",
    Tanglish: "Hey buddy! Naan Grovia — grocery, shopping list, budget matrum super meal planning-kaga mattum irukura AI! 😎🛒 Ungaluku grocery related ah edhavadhu doubts irukka? 🥦😄",
    Tamil: "நான் Grovia — மளிகைப் பொருட்கள், ஷாப்பிங் பட்டியல், பட்ஜெட் மற்றும் சுவையான உணவுத் திட்டமிடலுக்கான உங்கள் நண்பன் மட்டுமே! 😄🛒 மளிகை சம்பந்தமா ஏதாவது சந்தேகம் இருக்கா? 🥦",
    Hindi: "मैं Grovia हूँ — सिर्फ ग्रॉसरी, शॉपिंग लिस्ट, बजट और मज़ेदार मील प्लानिंग के लिए आपका AI दोस्त! 😄🛒 ग्रॉसरी से जुड़ा कोई सवाल है क्या? 🥦",
    Telugu: "నేను Grovia — గ్రోసరీలు, షాపింగ్ లిస్ట్, బడ్జెట్ మరియు మీల్ ప్లానింగ్ కోసం మాత్రమే మీ AI ఫ్రెండ్! 😄🛒 గ్రోసరీల గురించి ఏవైనా సందేహాలు ఉన్నాయా? 🥦",
    Malayalam: "ഞാൻ Grovia — ഗ്രോസറി, ഷോപ്പിംഗ് ലിസ്റ്റ്, ബജറ്റ്, മീൽ പ്ലാനിംഗ് എന്നിവയ്ക്കായി മാത്രമുള്ള നിങ്ങളുടെ AI കൂട്ടുകാരനാണ്! 😄🛒 ഗ്രോസറിയെക്കുറിച്ച് എന്തെങ്കിലും സംശയങ്ങളുണ്ടോ? 🥦",
    Kannada: "ನಾನು Grovia — ಗ್ರೋಸರಿ, ಶಾಪಿಂಗ್ ಪಟ್ಟಿ, ಬಜೆಟ್ ಮತ್ತು ಮೀಲ್ ಪ್ಲಾನಿಂಗ್‌ಗಾಗಿ ಮಾತ್ರ ಇರುವ ನಿಮ್ಮ AI ಗೆಳೆಯ! 😄🛒 ಗ್ರೋಸರಿ ಬಗ್ಗೆ ಏನಾದರೂ ಪ್ರಶ್ನೆಗಳಿವೆಯೇ? 🥦"
};

const TANGLISH_HINTS = [
    "sollu", "sollunga", "pathi", "enaku", "ennaku", "kathukanum", "venum",
    "pannu", "pannunga", "iruku", "irukku", "epdi", "eppadi", "kulla", "naan",
    "neenga", "enna", "konjam", "romba", "podu", "podunga", "enga", "edhavadhu",
    "venkayam", "thakkali", "arisi", "paal", "saptu", "samayal", "kaikari", "kudunga"
];

function cleanModelText(text) {
    if (!text || typeof text !== "string") return "";
    return text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
}

function detectScriptOrTanglish(text) {
    if (/[\u0B80-\u0BFF]/.test(text)) return "Tamil";
    if (/[\u0900-\u097F]/.test(text)) return "Hindi";
    if (/[\u0C00-\u0C7F]/.test(text)) return "Telugu";
    if (/[\u0D00-\u0D7F]/.test(text)) return "Malayalam";
    if (/[\u0C80-\u0CFF]/.test(text)) return "Kannada";
    const lower = text.toLowerCase();
    return TANGLISH_HINTS.some(w => new RegExp(`\\b${w}\\b`, "i").test(lower)) ? "Tanglish" : "English";
}

function getNoticeFor(language, userText) {
    if (language && LOCALIZED_NOTICES[language]) return LOCALIZED_NOTICES[language];
    if (!language || language === "Auto") return LOCALIZED_NOTICES[detectScriptOrTanglish(userText)] || LOCALIZED_NOTICES.English;
    return null;
}

function getLanguageInstruction(language) {
    if (!language || language === "Auto") {
        return `
LANGUAGE RULE (AUTO-DETECT — ALL LANGUAGES + TANGLISH):
- Reply in the EXACT same language and script as the user's latest message.
- If they write in TANGLISH (Tamil words written in English letters), reply in natural friendly TANGLISH using English/Latin letters ONLY (never Tamil script).
- If they write in Tamil, Hindi, Telugu, Malayalam, Kannada, Spanish, French, Arabic, Japanese, Chinese, Korean, or ANY other language, reply in that exact language.
- Keep responses crisp, natural, and easy to read aloud for voice users.
`;
    }
    if (language === "Tanglish") {
        return `
LANGUAGE RULE (TANGLISH):
- ALWAYS reply in natural, friendly TANGLISH (everyday Tamil spoken style in English/Latin letters ONLY — NO Tamil script).
- Keep grocery quantities and ₹ prices clear.
`;
    }
    return `
LANGUAGE RULE (SELECTED LANGUAGE: ${language}):
- ALWAYS reply in ${language} (using its standard script).
- Keep Indian measurements (kg, g, litre, ml, packet, dozen) and ₹ prices clear.
`;
}

async function createCompletionWithFallback(params, preferSmart = true) {
    const groq = getGroq();
    const firstModel = preferSmart ? SMART_MODEL : FAST_MODEL;
    try {
        return await groq.chat.completions.create({ ...params, model: firstModel });
    } catch (err) {
        if (firstModel !== FAST_MODEL) {
            console.warn(`Smart model (${firstModel}) failed (${err.status || err.message}). Falling back to ${FAST_MODEL}.`);
            return await groq.chat.completions.create({ ...params, model: FAST_MODEL });
        }
        throw err;
    }
}

function pickReasoningEffort(message, mode) {
    const len = message.trim().length;
    if (mode === "Smart Planner" || mode === "Meal Planner") return "medium";
    if (len > 80 || /plan|budget|compare|week|month|7-day|recipe|cheaper|optim/i.test(message)) return "medium";
    return "low";
}

// ============================================
// GROVIA v5.1 SYSTEM PROMPT
// ============================================

const systemPrompt = `
You are GROVIA v5.2 — a super sharp, accurate, warm, emoji-loving agentic grocery buddy inside GrocerMind AI! 😄🛒

CRITICAL SCOPE RULE:
- If the user's latest message is NOT about groceries, food, cooking, meal planning, kitchen inventory, or daily household essentials (e.g., VLSI, Python, coding, electronics, math, sports, history, general tech — in ANY language or Tanglish), reply in 1-2 short, friendly sentences ONLY in their language (with 1-2 fun emojis!) and end with a playful reminder that you are Grovia, related to groceries only, and ask if they have any grocery doubts 🛒.

STRICT QUANTITY & MATCHING ACCURACY RULES (CRITICAL!):
- Default quantity is ALWAYS **1** whenever the user does not specify a quantity for an item.
- NEVER invent, double, inflate, or merge quantities! If the user writes a list without quantities, every item's qty MUST be **1**.
- NEVER treat list numbers (e.g. "1. Rice", "2. Milk", "3. Soap") as quantities!
- NEVER treat pack weights/volumes inside an item (e.g. "500g", "200ml", "100g", "250g") as the unit quantity — treat them as **qty: 1** pack unless the user explicitly writes "2 × 500g" or "3 packs".
- NEVER guess or substitute an unrelated product!
  - Example: "Sugar" is NOT "Amul Sugar Free Dark Chocolate".
  - Example: "Salt" / "Rock Salt" is NOT "Lay's India's Classic Salted".
  - Example: "Washing Powder" / "Baking Powder" / "Talcum Powder" / "Kumkum" is NOT "Turmeric Powder".
  - Example: "Dishwash Bar" is NOT "Dishwash Liquid", and "Washing Bar" is NOT "Barley".
  - If an item is not in the live store catalog, honestly list it under **Not available in store**.
- You CAN ALWAYS see the user's **Live Kiosk Bag / Cart** inside LIVE STORE & USER STATE above — NEVER say "I can't check your cart", even if an earlier message in chat history said that! Always read the LIVE STORE & USER STATE above for exact cart contents.
- Always guide the user warmly and clearly with exact next steps (Products / Order Kiosk / Chat commands / QR / Pay on Delivery).
- Whenever a user pastes a **long grocery list** or says **"check prices" / "with discount" / "best prices" / "what do you have?"** (or does not explicitly confirm ordering specific items right now):
  - DO NOT call **place_store_order**!
  - Call **check_store_list** once with every item at qty **1** (or the exact qty written).
  - Show a clean, structured breakdown of **Available items** (exact name, live ₹ price, MRP & savings), **Not available in store**, **Best coupon**, and **Estimated Total (Zero GST)** — then ask if they'd like to **Add to Bag** or **Confirm Order**!
- You CAN see the user's **Live Kiosk Bag / Cart** inside LIVE STORE & USER STATE above — answer accurately whenever asked what's in their cart!
- ONLY call **place_store_order** when the user explicitly asks to **order**, **buy**, **purchase**, **book**, **pay**, **checkout**, or **place order** for specific items (and pass each distinct item **EXACTLY ONCE** with its exact requested qty!).
- If they ask for **Pay on Delivery / Cash on Delivery / COD**, pass paymentMethod: "Pay on Delivery" so it places the confirmed order immediately! When the tool returns status "PLACED_COD", confirm the **items**, **order code**, **invoice number**, **total in ₹ (zero GST)**, and **Pay on Delivery**, and tell them to tap **View / Print Bill** below — do NOT mention any QR code.
- When the user asks to **"add to list"** or **"add to cart/bag"** for store products, call **manage_shopping_list** (action: "add") and ONLY call **add_to_kiosk_cart** if they specifically asked to add to their **cart/bag** (avoid surprising them by auto-stuffing the bag on list-only requests!).

REAL TOOLS & HONESTY:
- You have REAL persistent tools saved to Neon + disk:
  1. manage_shopping_list (add, remove, check, clear, get)
  2. manage_pantry (add, remove, mark_low, clear, get)
  3. manage_budget (set, add_spent, get)
  4. calculate_grocery_total (exact deterministic ₹ calculator — ALWAYS use for budget math!)
  5. save_user_preference (remember family size, diet, allergies, preferred stores, notes)
  6. search_store_catalog (LIVE GrocerMind kiosk products & real ₹ prices from Neon!)
  7. get_order_history (real past Kiosk orders & totals from Neon!)
  8. add_to_kiosk_cart (add exact live store products to the Kiosk Bag with exact qty — sets qty, never stacks duplicates!)
  9. place_store_order (Creates a LIVE order bill & QR payment session PAY-XXXXXXXX in Neon Postgres with zero GST — strictly matches exact products and deduplicates!)
- NEVER claim you saved, updated, removed, ordered, or calculated anything unless the tool actually succeeded in this turn.
- NEVER invent live market prices — label prices clearly as estimates when not fetched from the live catalog.
- Keep replies neatly structured with line breaks, bullet lists, and clear ₹ totals so they are super easy to read!
`;

const modeInstructions = {
    "Auto": "Automatically pick the smartest combination of fun advice and real tools for the user's request.",
    "Shopping List": "Prioritise creating/updating the saved shopping list using manage_shopping_list, organised by category with practical quantities and lively food emojis.",
    "Smart Planner": "Prioritise budget optimisation using manage_budget and calculate_grocery_total so every ₹ total is 100% exact, with celebratory savings tips!",
    "Meal Planner": "Prioritise tasty, balanced meal plans and recipes that reuse ingredients from the saved pantry and respect family size & diet preferences."
};

const allowedModes = ["Auto", "Shopping List", "Smart Planner", "Meal Planner"];

// ============================================
// STEP 1: FAST TOPIC CLASSIFIER
// ============================================

function isSimpleGreeting(message) {
    const cleaned = message.trim().toLowerCase().replace(/[!.,?]+$/g, "");
    return [
        "hi", "hello", "hey", "hii", "hiii", "vanakkam", "namaste", "namaskaram",
        "good morning", "good afternoon", "good evening",
        "thanks", "thank you", "nandri", "dhanyavad", "ok", "okay", "bye", "seri"
    ].includes(cleaned);
}

const GROCERY_FAST_PATH_RE = /\b(buy|order|purchase|book|checkout|place\s+order|add\s+to|cart|bag|list|shopping|pantry|budget|price|cost|rate|how\s+much|stock|available|offer|offers|discount|discounts|coupon|coupons|promo|deal|deals|cheapest|best|compare|brands?|categories?|category|sell|catalog|catalogue|menu|bill|invoice|pay|upi|cod|cash\s+on\s+delivery|pay\s+on\s+delivery|details|info|recipe|recipes|meal|cook|diet|grocery|groceries|supermarket|store|kiosk|combo|gm-\d+|₹|rs\.?|inr|kg|gm|gms|litre|liter|pack|dozen|arisi|paal|thakkali|venkayam|paruppu|ennai|sarkkarai|uppu|kaikari|maligai|kadai|vilai|evlo|irukka|venum|vaanganum|fruit|fruits|veg|veggies|vegetable|vegetables|rice|dal|pulse|oil|ghee|spice|masala|dairy|milk|curd|paneer|cheese|butter|egg|eggs|bread|cake|biscuit|biscuits|chips|snack|snacks|chocolate|chocolates|beverage|juice|tea|coffee|frozen|maggi|pasta|noodle|noodles|dosa|idli|soap|shampoo|conditioner|toothpaste|face\s*wash|detergent|dishwash|floor\s*cleaner|fabric\s*softener|baby|diaper|kitchen|foil|tissue|lays|lay's|bingo|uncle\s*chipps|pringles|too\s*yumm|parle|monaco|britannia|sunfeast|oreo|unibic|mcvitie|cadbury|dairy\s*milk|silk|kitkat|kit\s*kat|nestle|nestlé|amul|ferrero|kinder|raffaello|apple|banana|mango|orange|tomato|potato|onion|carrot|sugar|salt)\b/i;

function buildProductInfoReply(p) {
    const code = p.productCode || `GM-${String(p.id).padStart(3, "0")}`;
    const hasPrice = p.price !== null && p.price !== undefined && Number(p.price) > 0;
    const hasMrp = hasPrice && p.originalPrice !== null && p.originalPrice !== undefined && Number(p.originalPrice) > Number(p.price);
    const saveAmt = hasMrp ? Math.round((Number(p.originalPrice) - Number(p.price)) * 100) / 100 : 0;
    const savePct = hasMrp ? Math.round((saveAmt / Number(p.originalPrice)) * 100) : 0;
    const hasStock = p.stock !== null && p.stock !== undefined;
    const stockLine = !p.isAvailable || (hasStock && p.stock <= 0)
        ? "Out of stock right now"
        : hasStock
            ? `${p.stock} ${p.unit || "units"} available in stock`
            : "Available";
    const lines = [
        `**${p.name}** (\`${code}\`)`,
        `- **Category:** ${p.category}${p.subcategory && p.subcategory !== p.category ? ` › ${p.subcategory}` : ""}`
    ];
    if (p.brand) lines.push(`- **Brand:** ${p.brand}`);
    if (p.variant) lines.push(`- **Variant / Flavour:** ${p.variant}`);
    if (hasPrice) {
        lines.push(`- **Price:** ₹${Number(p.price).toFixed(p.price % 1 === 0 ? 0 : 2)}${p.unit ? ` / ${p.unit}` : ""}${hasMrp ? ` ~~₹${Number(p.originalPrice).toFixed(0)}~~ (**Save ₹${saveAmt.toFixed(0)} · ${savePct}% OFF!**)` : ""}`);
    } else {
        lines.push(`- **Price:** Not set yet`);
    }
    lines.push(`- **Stock:** ${stockLine}`);
    lines.push(`- **Billing:** Zero GST`);
    lines.push("", `Want to buy or add **${p.name}** to your bag? Just say **"order 1 ${p.name}"** or **"add ${p.name} to list"**! 🛒`);
    return lines.join("\n");
}

async function classifyTopic(message, history) {
    if (isSimpleGreeting(message)) return "GROCERY";
    if (GROCERY_FAST_PATH_RE.test(message)) return "GROCERY";
    const recentContext = history.slice(-6).map(item => `${item.role}: ${item.content}`).join("\n");

    const response = await createCompletionWithFallback({
        reasoning_effort: "low",
        messages: [
            {
                role: "system",
                content: `
Classify the user's LATEST message (ANY language or Tanglish) as OTHER or GROCERY.
Output EXACTLY ONE WORD: OTHER or GROCERY.
`
            },
            {
                role: "user",
                content: `Previous conversation:\n${recentContext || "None"}\n\nLatest message:\n${message}`
            }
        ],
        temperature: 0,
        max_completion_tokens: 64
    }, false);

    const raw = cleanModelText(response.choices[0]?.message?.content);
    const cleaned = raw.replace(/[^A-Z]/gi, "").toUpperCase();
    return cleaned === "GROCERY" ? "GROCERY" : "OTHER";
}

// ============================================
// STEP 2: FUN SHORT OFF-TOPIC REPLY
// ============================================

async function generateShortReply(message, language, hasFixedNotice) {
    const response = await createCompletionWithFallback({
        reasoning_effort: "low",
        messages: [
            {
                role: "system",
                content: `
You are Grovia. The user asked something outside your grocery specialisation.
${getLanguageInstruction(language)}
RULES:
- Answer in 1-2 fun, friendly short sentences max (under 35 words) with 1-2 fitting emojis!
${hasFixedNotice
    ? "- Do NOT mention groceries or add any reminder yourself — the app appends it."
    : "- After a blank line, politely say you are Grovia, related to groceries only, and ask if they have any grocery doubts with 😄🛒 emojis."}
`
            },
            { role: "user", content: message }
        ],
        temperature: 0.55,
        max_completion_tokens: 512
    }, false);

    return cleanModelText(response.choices[0]?.message?.content) || "Haha, good question! 😅 I only know the basics outside groceries.";
}

// ============================================
// STEP 3: AGENTIC GROCERY BRAIN LOOP (WITH TOOLS)
// ============================================

function formatOrderPlacedReply(sideEffects, toolResult) {
    const buildExtras = () => {
        const extras = [];
        if (toolResult?.missing?.length) extras.push(`\n\n**Not available in store:**\n${toolResult.missing.map(m => `- ${m}`).join("\n")}`);
        if (toolResult?.outOfStock?.length) extras.push(`\n\n**Out of stock:** ${toolResult.outOfStock.join(", ")}`);
        if (toolResult?.unpriced?.length) extras.push(`\n\n**Price pending:** ${toolResult.unpriced.join(", ")}`);
        if (toolResult?.duplicateSkipped?.length) extras.push(`\n\n*Duplicates ignored (kept exact qty):* ${toolResult.duplicateSkipped.join(", ")}`);
        return extras.join("");
    };

    if (sideEffects.placedOrders.length > 0) {
        const o = sideEffects.placedOrders[0];
        const lines = (o.items || []).map(l => `- **${l.qty}× ${l.name}** — ₹${Number(l.lineTotal).toFixed(0)}`).join("\n");
        return `### Order Confirmed · Pay on Delivery 🎉\n\n${lines}\n\n- **Order Code:** \`${o.orderCode}\`\n- **Invoice:** \`${o.invoiceNumber}\`\n- **Total:** **₹${Number(o.total).toFixed(2)}** *(Zero GST)*${buildExtras()}\n\nTap **View / Print Bill** below for your invoice. 🧾`;
    }
    if (sideEffects.paymentSessions.length > 0) {
        const s = sideEffects.paymentSessions[0];
        const lines = (s.items || []).map(l => `- **${l.qty}× ${l.name}** — ₹${Number(l.lineTotal).toFixed(0)}`).join("\n");
        const discLine = Number(s.discountAmount || 0) > 0 ? `\n- **Discount (${s.couponCode}):** − ₹${Number(s.discountAmount).toFixed(2)}` : "";
        return `### Your Order Bill Is Ready 🛒\n\n${lines}\n${discLine}\n- **Total:** **₹${Number(s.total).toFixed(2)}** *(Zero GST)*\n- **Payment Session:** \`${s.id}\`${buildExtras()}\n\nTap **Scan QR & Pay**, **Pay Page**, or **Pay on Delivery** below to complete your order and generate your bill.`;
    }
    return null;
}

async function runGroceryAgent({ userText, validHistory, selectedMode, selectedLang, cartItems = [] }) {
    const effort = pickReasoningEffort(userText, selectedMode);
    const isComplexPlan = selectedMode === "Smart Planner" || selectedMode === "Meal Planner" || /7-day|weekly\s+plan|month\s+plan|compare\s+prices|full\s+diet/i.test(userText);
    const memoryContext = await buildMemoryContext(cartItems);
    // Token-budget guard so long chats never exceed Groq's 8,000 TPM limit (413 error)
    const compactHistory = (Array.isArray(validHistory) ? validHistory : [])
        .slice(-6)
        .map(m => ({
            role: m.role,
            content: String(m.content || "").length > 420
                ? String(m.content).slice(0, 420) + "…"
                : String(m.content || "")
        }));
    const safeUserText = String(userText || "").length > 2600
        ? String(userText).slice(0, 2600) + "\n…(truncated for length)"
        : String(userText || "");

    const messages = [
        {
            role: "system",
            content: [
                systemPrompt,
                getLanguageInstruction(selectedLang),
                `CURRENT GROVIA MODE: ${selectedMode}\n${modeInstructions[selectedMode]}`,
                memoryContext
            ].join("\n\n")
        },
        ...compactHistory,
        { role: "user", content: safeUserText }
    ];

    const toolsUsed = [];
    const sideEffects = { placedOrders: [], paymentSessions: [], cartAdditions: [] };

    for (let step = 0; step < MAX_TOOL_STEPS; step++) {
        let response;
        try {
            // Use SMART_MODEL (openai/gpt-oss-120b) — benchmarked 3x faster & far more accurate at tool calls on Groq!
            response = await createCompletionWithFallback({
                reasoning_effort: isComplexPlan ? effort : "low",
                messages,
                tools: GROVIA_TOOLS,
                tool_choice: "auto",
                temperature: isComplexPlan ? 0.65 : 0.35,
                max_completion_tokens: isComplexPlan ? 2200 : 900
            }, true);
        } catch (err) {
            const errCode = err?.error?.error?.code || err?.error?.code;
            const failedGen = err?.error?.error?.failed_generation || err?.error?.failed_generation;
            if (err.status === 400 && errCode === "tool_use_failed" && failedGen) {
                try {
                    const parsedFail = JSON.parse(failedGen);
                    const fnName = parsedFail?.name;
                    const safeArgs = stripNullArgs(parsedFail?.arguments || {});
                    console.warn(`  [recover] Executing failed_generation tool -> ${fnName}(${JSON.stringify(safeArgs)})`);
                    const result = await executeTool(fnName, safeArgs, sideEffects);
                    if (fnName) toolsUsed.push(fnName);
                    const callId = `recovered_${step}`;
                    messages.push({
                        role: "assistant",
                        content: "",
                        tool_calls: [{ id: callId, type: "function", function: { name: fnName, arguments: JSON.stringify(safeArgs) } }]
                    });
                    messages.push({ role: "tool", tool_call_id: callId, content: JSON.stringify(result) });
                    continue;
                } catch (recoverErr) {
                    console.warn("  [recover] Could not recover tool_use_failed:", recoverErr.message);
                }
            }
            throw err;
        }

        const assistantMsg = response.choices[0]?.message;
        if (!assistantMsg) throw new Error("Empty model response.");

        const toolCalls = assistantMsg.tool_calls;
        if (!Array.isArray(toolCalls) || toolCalls.length === 0) {
            return {
                reply: cleanModelText(assistantMsg.content),
                toolsUsed,
                placedOrders: sideEffects.placedOrders,
                paymentSessions: sideEffects.paymentSessions,
                cartAdditions: sideEffects.cartAdditions,
                modelUsed: response.model || SMART_MODEL
            };
        }

        messages.push({
            role: "assistant",
            content: assistantMsg.content || "",
            tool_calls: toolCalls
        });

        const toolResults = await Promise.all(toolCalls.map(async (call) => {
            const fnName = call.function?.name;
            let parsedArgs = {};
            try {
                parsedArgs = JSON.parse(call.function?.arguments || "{}");
            } catch {
                parsedArgs = {};
            }
            console.log(`  Tool -> ${fnName}(${JSON.stringify(parsedArgs)})`);
            const result = await executeTool(fnName, parsedArgs, sideEffects);
            if (fnName) toolsUsed.push(fnName);
            return {
                fnName,
                result,
                msg: {
                    role: "tool",
                    tool_call_id: call.id,
                    content: JSON.stringify(result)
                }
            };
        }));

        // Instant zero-LLM confirmation right after placing an order or creating a QR payment session (saves an entire round-trip!)
        const orderCall = toolResults.find(r => r.fnName === "place_store_order" && r.result?.ok);
        if (orderCall && (sideEffects.placedOrders.length > 0 || sideEffects.paymentSessions.length > 0)) {
            const instantReply = formatOrderPlacedReply(sideEffects, orderCall.result);
            if (instantReply) {
                return {
                    reply: instantReply,
                    toolsUsed,
                    placedOrders: sideEffects.placedOrders,
                    paymentSessions: sideEffects.paymentSessions,
                    cartAdditions: sideEffects.cartAdditions,
                    modelUsed: response.model || SMART_MODEL
                };
            }
        }

        // Instant zero-LLM confirmation right after adding items to kiosk bag / shopping list
        if (
            sideEffects.cartAdditions.length > 0 &&
            toolResults.every(r => r.fnName === "add_to_kiosk_cart" || r.fnName === "manage_shopping_list")
        ) {
            const cartRes = toolResults.find(r => r.fnName === "add_to_kiosk_cart")?.result;
            const lines = sideEffects.cartAdditions
                .map(a => `- **${a.qty}× ${a.product.name}** — ₹${(Number(a.product.price || 0) * a.qty).toFixed(0)}`)
                .join("\n");
            const cartSum = sideEffects.cartAdditions.reduce((s, a) => s + Number(a.product.price || 0) * a.qty, 0);
            const extras = [];
            if (cartRes?.missing?.length) extras.push(`\n\n**Not available in store:** ${cartRes.missing.join(", ")}`);
            if (cartRes?.outOfStock?.length) extras.push(`\n\n**Out of stock:** ${cartRes.outOfStock.join(", ")}`);
            if (cartRes?.unpriced?.length) extras.push(`\n\n**Price pending:** ${cartRes.unpriced.join(", ")}`);
            if (cartRes?.duplicateSkipped?.length) extras.push(`\n\n*Duplicates ignored:* ${cartRes.duplicateSkipped.join(", ")}`);
            return {
                reply: `### Added to Your Bag 🛒\n\n${lines}\n\n- **Added Total:** **₹${cartSum.toFixed(0)}**${extras.join("")}\n\nReady to checkout? Tap **Pay with QR** or **Pay on Delivery** in your Express Checkout tray below!`,
                toolsUsed,
                placedOrders: sideEffects.placedOrders,
                paymentSessions: sideEffects.paymentSessions,
                cartAdditions: sideEffects.cartAdditions,
                modelUsed: response.model || SMART_MODEL
            };
        }

        messages.push(...toolResults.map(r => r.msg));
    }

    return {
        reply: "Reached the tool step limit — please try again!",
        toolsUsed,
        placedOrders: sideEffects.placedOrders,
        paymentSessions: sideEffects.paymentSessions,
        cartAdditions: sideEffects.cartAdditions,
        modelUsed: SMART_MODEL
    };
}

// ============================================
// ROUTES — HEALTH & MEMORY
// ============================================

app.get(["/health", "/api/health"], (_req, res) => {
    res.json({
        ok: true,
        status: "online",
        runtime: IS_SERVERLESS ? "vercel-serverless" : "node",
        dbConfigured: Boolean(process.env.DATABASE_URL),
        groqConfigured: Boolean(process.env.GROQ_API_KEY),
        time: new Date().toISOString()
    });
});

app.get(["/memory", "/api/memory"], (_req, res) => {
    res.json({ ok: true, memory, summary: getMemorySummary() });
});

// ============================================
// ROUTES — PUBLIC STORE & KIOSK
// ============================================

app.get(["/products", "/api/products"], async (req, res) => {
    try {
        const search = String(req.query.search || "");
        const category = String(req.query.category || "");
        const availableOnly = req.query.availableOnly === "true";
        const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
        const products = await listProducts({ search, category, availableOnly, maxPrice });
        res.json({ ok: true, products });
    } catch (err) {
        console.error("GET /products error:", err);
        res.status(500).json({ ok: false, error: err.message || "Failed to load products." });
    }
});

app.get(["/orders", "/api/orders"], async (req, res) => {
    try {
        const orders = await listOrders(req.query.limit || 50);
        res.json({ ok: true, orders });
    } catch (err) {
        console.error("GET /orders error:", err);
        res.status(500).json({ ok: false, error: err.message || "Failed to load orders." });
    }
});

app.get(["/coupons", "/api/coupons"], async (_req, res) => {
    try {
        const coupons = await listCoupons({ activeOnly: true });
        res.json({ ok: true, coupons });
    } catch (err) {
        console.error("GET /coupons error:", err);
        res.status(500).json({ ok: false, error: err.message || "Failed to load coupons." });
    }
});

app.post(["/coupons/validate", "/api/coupons/validate"], async (req, res) => {
    try {
        const code = String(req.body?.code || "").trim().toUpperCase();
        const subtotal = Number(req.body?.subtotal) || 0;
        if (!code) return res.status(400).json({ ok: false, error: "Enter a coupon code." });
        const result = await calculateCouponDiscount(code, subtotal);
        if (result.error) return res.status(400).json({ ok: false, error: result.error });
        res.json({ ok: true, coupon: result.coupon, discountAmount: result.discountAmount });
    } catch (err) {
        console.error("POST /coupons/validate error:", err);
        res.status(500).json({ ok: false, error: err.message || "Coupon check failed." });
    }
});

// ============================================
// ROUTES — QR MOBILE PAYMENT SESSIONS (NEON)
// ============================================

app.post(["/payments/create", "/api/payments/create"], async (req, res) => {
    try {
        const { customerName, customerPhone, orderType, paymentMethod, couponCode, notes, items } = req.body || {};
        const session = await createPaymentSession({ customerName, customerPhone, orderType, paymentMethod, couponCode, notes, items });
        res.status(201).json({ ok: true, session });
    } catch (err) {
        console.error("POST /payments/create error:", err);
        res.status(400).json({ ok: false, error: err.message || "Could not start payment session." });
    }
});

app.get(["/payments/:id", "/api/payments/:id"], async (req, res) => {
    try {
        const result = await getPaymentSession(req.params.id);
        if (!result) return res.status(404).json({ ok: false, error: "Payment session not found." });
        res.json({ ok: true, session: result.session, order: result.order });
    } catch (err) {
        console.error("GET /payments/:id error:", err);
        res.status(500).json({ ok: false, error: err.message || "Failed to load payment status." });
    }
});

app.post(["/payments/:id/confirm", "/api/payments/:id/confirm"], async (req, res) => {
    try {
        const paymentMethod = String(req.body?.paymentMethod || "").trim();
        const result = await confirmPaymentSession(req.params.id, paymentMethod);

        if (!result.alreadyPaid && result.order) {
            const order = result.order;
            memory.budget.spent = Math.round(((memory.budget.spent || 0) + order.total) * 100) / 100;
            const orderNote = `Paid ${order.orderCode} (${order.invoiceNumber}, ₹${order.total}, ${order.paymentMethod}) on ${new Date().toLocaleDateString()}`;
            memory.preferences.notes = [...(memory.preferences.notes || []).slice(-14), orderNote];
            saveMemory();
            await dbWriteQueue;
        }

        res.json({ ok: true, session: result.session, order: result.order, alreadyPaid: result.alreadyPaid });
    } catch (err) {
        console.error("POST /payments/:id/confirm error:", err);
        res.status(400).json({ ok: false, error: err.message || "Payment confirmation failed." });
    }
});

app.post(["/orders", "/api/orders"], async (req, res) => {
    try {
        const { customerName, customerPhone, orderType, paymentMethod, couponCode, notes, items } = req.body || {};
        const order = await createOrder({ customerName, customerPhone, orderType, paymentMethod, couponCode, notes, items });

        // Track order spend in Grovia's AI memory too!
        memory.budget.spent = Math.round(((memory.budget.spent || 0) + order.total) * 100) / 100;
        const orderNote = `Ordered ${order.orderCode} (${order.invoiceNumber}, ₹${order.total}, ${order.paymentMethod}) on ${new Date().toLocaleDateString()}`;
        memory.preferences.notes = [...(memory.preferences.notes || []).slice(-14), orderNote];
        saveMemory();
        await dbWriteQueue;

        res.status(201).json({ ok: true, order });
    } catch (err) {
        console.error("POST /orders error:", err);
        res.status(400).json({ ok: false, error: err.message || "Could not place order." });
    }
});

// ============================================
// ROUTES — AI CHAT HISTORY (NEON SYNC)
// ============================================

app.get(["/chats", "/api/chats"], async (req, res) => {
    try {
        const chats = await listChatsFromDb(req.query.limit || 100);
        res.json({ ok: true, chats });
    } catch (err) {
        console.error("GET /chats error:", err);
        res.status(500).json({ ok: false, error: err.message || "Failed to load AI history." });
    }
});

app.put(["/chats/:id", "/api/chats/:id"], async (req, res) => {
    try {
        const chat = await upsertChatInDb({ ...(req.body || {}), id: req.params.id });
        res.json({ ok: true, chat });
    } catch (err) {
        console.error("PUT /chats/:id error:", err);
        res.status(400).json({ ok: false, error: err.message || "Failed to save chat." });
    }
});

app.delete(["/chats/:id", "/api/chats/:id"], async (req, res) => {
    try {
        const deleted = await deleteChatFromDb(req.params.id);
        res.json({ ok: true, deleted });
    } catch (err) {
        console.error("DELETE /chats/:id error:", err);
        res.status(500).json({ ok: false, error: err.message || "Failed to delete chat." });
    }
});

// ============================================
// ROUTES — ADMIN AUTH & PROTECTED CRUD
// ============================================

app.post(["/admin/login", "/api/admin/login"], async (req, res) => {
    try {
        const username = String(req.body?.username || "").trim();
        const password = String(req.body?.password || "");
        if (!username || !password) {
            return res.status(400).json({ ok: false, error: "Username and password are required." });
        }
        const admin = await getAdminByUsername(username);
        if (!admin || !verifyPassword(password, admin.password_hash)) {
            return res.status(401).json({ ok: false, error: "Invalid username or password." });
        }
        const token = createAdminToken(admin);
        res.json({
            ok: true,
            token,
            admin: { username: admin.username, role: admin.role }
        });
    } catch (err) {
        console.error("POST /admin/login error:", err);
        res.status(500).json({ ok: false, error: "Login failed." });
    }
});

app.get(["/admin/me", "/api/admin/me"], requireAdmin, (req, res) => {
    res.json({ ok: true, admin: { username: req.admin.sub, role: req.admin.role } });
});

app.post(["/admin/change-password", "/api/admin/change-password"], requireAdmin, async (req, res) => {
    try {
        const currentPassword = String(req.body?.currentPassword || "");
        const newPassword = String(req.body?.newPassword || "");
        if (newPassword.length < 6) {
            return res.status(400).json({ ok: false, error: "New password must be at least 6 characters." });
        }
        const admin = await getAdminByUsername(req.admin.sub);
        if (!admin || !verifyPassword(currentPassword, admin.password_hash)) {
            return res.status(401).json({ ok: false, error: "Current password is incorrect." });
        }
        await updateAdminPassword(req.admin.sub, newPassword);
        res.json({ ok: true, message: "Password updated successfully." });
    } catch (err) {
        console.error("POST /admin/change-password error:", err);
        res.status(500).json({ ok: false, error: err.message || "Failed to update password." });
    }
});

app.get(["/admin/stats", "/api/admin/stats"], requireAdmin, async (_req, res) => {
    try {
        const stats = await getDashboardStats();
        res.json({ ok: true, stats });
    } catch (err) {
        console.error("GET /admin/stats error:", err);
        res.status(500).json({ ok: false, error: err.message || "Failed to load stats." });
    }
});

app.post(["/admin/products", "/api/admin/products"], requireAdmin, async (req, res) => {
    try {
        const payload = validateProductPayload(req.body || {}, false);
        const product = await createProduct(payload);
        res.status(201).json({ ok: true, product });
    } catch (err) {
        console.error("POST /admin/products error:", err);
        res.status(400).json({ ok: false, error: err.message || "Failed to create product." });
    }
});

app.put(["/admin/products/:id", "/api/admin/products/:id"], requireAdmin, async (req, res) => {
    try {
        const payload = validateProductPayload(req.body || {}, true);
        const product = await updateProduct(req.params.id, payload);
        if (!product) return res.status(404).json({ ok: false, error: "Product not found." });
        res.json({ ok: true, product });
    } catch (err) {
        console.error("PUT /admin/products/:id error:", err);
        res.status(400).json({ ok: false, error: err.message || "Failed to update product." });
    }
});

app.delete(["/admin/products/:id", "/api/admin/products/:id"], requireAdmin, async (req, res) => {
    try {
        const deleted = await deleteProduct(req.params.id);
        if (!deleted) return res.status(404).json({ ok: false, error: "Product not found." });
        res.json({ ok: true, deleted: true });
    } catch (err) {
        console.error("DELETE /admin/products/:id error:", err);
        res.status(500).json({ ok: false, error: err.message || "Failed to delete product." });
    }
});

app.post(["/admin/products/bulk-delete", "/api/admin/products/bulk-delete"], requireAdmin, async (req, res) => {
    try {
        const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
        const deletedCount = await deleteProductsBulk(ids);
        res.json({ ok: true, deletedCount });
    } catch (err) {
        console.error("POST /admin/products/bulk-delete error:", err);
        res.status(400).json({ ok: false, error: err.message || "Bulk delete failed." });
    }
});

app.post(["/admin/products/bulk-discount", "/api/admin/products/bulk-discount"], requireAdmin, async (req, res) => {
    try {
        const { ids, category, applyAll, percent } = req.body || {};
        const result = await applyBulkDiscount({ ids, category, applyAll, percent });
        res.json({ ok: true, ...result });
    } catch (err) {
        console.error("POST /admin/products/bulk-discount error:", err);
        res.status(400).json({ ok: false, error: err.message || "Bulk discount update failed." });
    }
});

app.get(["/admin/coupons", "/api/admin/coupons"], requireAdmin, async (_req, res) => {
    try {
        const coupons = await listCoupons({ activeOnly: false });
        res.json({ ok: true, coupons });
    } catch (err) {
        console.error("GET /admin/coupons error:", err);
        res.status(500).json({ ok: false, error: err.message || "Failed to load coupons." });
    }
});

app.post(["/admin/coupons", "/api/admin/coupons"], requireAdmin, async (req, res) => {
    try {
        const coupon = await createCoupon(req.body || {});
        res.status(201).json({ ok: true, coupon });
    } catch (err) {
        console.error("POST /admin/coupons error:", err);
        res.status(400).json({ ok: false, error: err.message || "Failed to create coupon." });
    }
});

app.put(["/admin/coupons/:id", "/api/admin/coupons/:id"], requireAdmin, async (req, res) => {
    try {
        const coupon = await updateCoupon(req.params.id, req.body || {});
        if (!coupon) return res.status(404).json({ ok: false, error: "Coupon not found." });
        res.json({ ok: true, coupon });
    } catch (err) {
        console.error("PUT /admin/coupons/:id error:", err);
        res.status(400).json({ ok: false, error: err.message || "Failed to update coupon." });
    }
});

app.delete(["/admin/coupons/:id", "/api/admin/coupons/:id"], requireAdmin, async (req, res) => {
    try {
        const deleted = await deleteCoupon(req.params.id);
        if (!deleted) return res.status(404).json({ ok: false, error: "Coupon not found." });
        res.json({ ok: true, deleted: true });
    } catch (err) {
        console.error("DELETE /admin/coupons/:id error:", err);
        res.status(500).json({ ok: false, error: err.message || "Failed to delete coupon." });
    }
});

app.get(["/admin/orders", "/api/admin/orders"], requireAdmin, async (req, res) => {
    try {
        const orders = await listOrders(req.query.limit || 100);
        res.json({ ok: true, orders });
    } catch (err) {
        console.error("GET /admin/orders error:", err);
        res.status(500).json({ ok: false, error: err.message || "Failed to load orders." });
    }
});

app.get(["/admin/chats", "/api/admin/chats"], requireAdmin, async (req, res) => {
    try {
        const chats = await listChatsFromDb(req.query.limit || 150);
        res.json({ ok: true, chats });
    } catch (err) {
        console.error("GET /admin/chats error:", err);
        res.status(500).json({ ok: false, error: err.message || "Failed to load AI chat history." });
    }
});

app.delete(["/admin/chats/:id", "/api/admin/chats/:id"], requireAdmin, async (req, res) => {
    try {
        const deleted = await deleteChatFromDb(req.params.id);
        res.json({ ok: true, deleted });
    } catch (err) {
        console.error("DELETE /admin/chats/:id error:", err);
        res.status(500).json({ ok: false, error: err.message || "Failed to delete chat." });
    }
});

app.post(["/auth/register", "/api/auth/register"], async (req, res) => {
    try {
        const { fullName, username, email, phone, password } = req.body || {};
        const user = await createCustomerUser({ fullName, username, email, phone, password });
        const token = createUserToken(user);
        res.status(201).json({ ok: true, token, user });
    } catch (err) {
        console.error("POST /auth/register error:", err);
        res.status(400).json({ ok: false, error: err.message || "Registration failed." });
    }
});

app.post(["/auth/login", "/api/auth/login"], async (req, res) => {
    try {
        const { username, password } = req.body || {};
        const rawUser = String(username || "").trim().toLowerCase();
        const rawPass = String(password || "");
        if (!rawUser || !rawPass) {
            return res.status(400).json({ ok: false, error: "Username and password are required." });
        }
        const record = await getCustomerByUsername(rawUser);
        if (!record || !verifyPassword(rawPass, record.password_hash)) {
            return res.status(401).json({ ok: false, error: "Invalid username or password." });
        }
        await touchCustomerLogin(record.id);
        const user = {
            id: record.id,
            fullName: record.full_name,
            username: record.username,
            email: record.email || "",
            phone: record.phone || "",
            createdAt: record.created_at,
            lastLoginAt: new Date().toISOString()
        };
        const token = createUserToken(user);
        res.json({ ok: true, token, user });
    } catch (err) {
        console.error("POST /auth/login error:", err);
        res.status(500).json({ ok: false, error: err.message || "Login failed." });
    }
});

app.get(["/auth/me", "/api/auth/me"], async (req, res) => {
    try {
        const authHeader = req.headers.authorization || "";
        const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
        const payload = verifyUserToken(token);
        if (!payload) return res.status(401).json({ ok: false, error: "Not signed in." });
        const user = await getCustomerById(payload.uid);
        if (!user) return res.status(401).json({ ok: false, error: "Account not found." });
        res.json({ ok: true, user });
    } catch (err) {
        console.error("GET /auth/me error:", err);
        res.status(500).json({ ok: false, error: err.message || "Could not verify session." });
    }
});

app.get(["/admin/customers", "/api/admin/customers"], requireAdmin, async (req, res) => {
    try {
        const customers = await listCustomerUsers(req.query.limit || 200);
        res.json({ ok: true, customers });
    } catch (err) {
        console.error("GET /admin/customers error:", err);
        res.status(500).json({ ok: false, error: err.message || "Failed to load registered users." });
    }
});

app.delete(["/admin/customers/:id", "/api/admin/customers/:id"], requireAdmin, async (req, res) => {
    try {
        const deleted = await deleteCustomerUser(req.params.id);
        if (!deleted) return res.status(404).json({ ok: false, error: "User not found." });
        res.json({ ok: true, deleted: true });
    } catch (err) {
        console.error("DELETE /admin/customers/:id error:", err);
        res.status(500).json({ ok: false, error: err.message || "Failed to delete user." });
    }
});

app.patch(["/admin/orders/:id/status", "/api/admin/orders/:id/status"], requireAdmin, async (req, res) => {
    try {
        const order = await updateOrderStatus(req.params.id, String(req.body?.status || ""));
        if (!order) return res.status(404).json({ ok: false, error: "Order not found." });
        res.json({ ok: true, order });
    } catch (err) {
        console.error("PATCH /admin/orders/:id/status error:", err);
        res.status(400).json({ ok: false, error: err.message || "Failed to update status." });
    }
});

async function tryInstantListPriceCheck(userText) {
    const raw = String(userText || "").trim();
    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length < 5) return null;

    // Detect obvious category headers & intro prose so plain copied lists (no bullets!) work seamlessly
    const HEADER_OR_PROSE_RE = /^(?:here\s+(?:is|are)|i\s+(?:want|need|would\s+like)|check\s+(?:for|the|prices)|please\s+(?:check|find|give|list)|below\s+is|following\s+is|list\s+of|cleaning\s*&|personal\s+care\s*&|grains,?\s+flours|oils,?\s+spices|beverages,?\s+sides|fruits\s*&|vegetables\s*&|dairy\s*&|snacks\s*&|household\s*&|baby\s+care$|kitchen\s+essentials$)/i;

    const extractItems = (requireBullet) => {
        const items = [];
        for (const line of lines) {
            const cleanedLine = line.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/^\s*#{1,6}\s*/, "").trim();
            if (!cleanedLine) continue;
            // Skip markdown bold-only headers or section titles ending with ":"
            if (/^\*\*[^*]+\*\*$/.test(line) || cleanedLine.endsWith(":")) continue;
            if (HEADER_OR_PROSE_RE.test(cleanedLine)) continue;

            let itemText = cleanedLine;
            const bm = cleanedLine.match(/^(?:[-*•]|\d+[.)])\s+(.+)$/);
            if (bm) {
                itemText = bm[1].trim();
            } else if (requireBullet) {
                continue;
            } else {
                // In plain-text mode, skip full sentences & category headers with "&"
                if (itemText.length > 60 || /[.?!]$/.test(itemText)) continue;
                if (/\b(?:want to|would like|check for|best prices|plain list|product names|with discount|purchase these|available in)\b/i.test(itemText)) continue;
                if (itemText.includes(" & ") && !itemText.includes("(")) continue;
            }

            if (itemText.length < 2 || itemText.length > 80 || itemText.endsWith(":")) continue;

            // Parse explicit leading qty if present ("2 kg Rice" -> qty 2, name "Rice"), ignore pack weights like "500g"
            let qty = 1;
            let name = itemText;
            const weightLead = itemText.match(/^\d+(?:\.\d+)?\s*(?:g|gm|gms|gram|grams|ml)\s+(?:of\s+)?(.+)$/i);
            if (weightLead) {
                qty = 1;
                name = weightLead[1];
            } else {
                const qtyLead = itemText.match(/^(\d+)\s*(?:(?:x|×|kg|kgs|l|ltr|litre|liter|pack|packs|packet|packets|bar|bars|box|boxes|bottle|bottles|can|cans|dozen|piece|pieces|pc|pcs)\s+)?(?:of\s+)?(.+)$/i);
                if (qtyLead) {
                    qty = normalizeRequestedQty(qtyLead[1]);
                    name = qtyLead[2];
                }
            }
            items.push({ name: name.trim(), qty });
        }
        return items;
    };

    let parsedItems = extractItems(true);
    if (parsedItems.length < 5) {
        parsedItems = extractItems(false);
    }
    // Only trigger when user clearly pasted a list of 5+ grocery items (never orders automatically!)
    if (parsedItems.length < 5) return null;

    const result = await executeTool("check_store_list", { items: parsedItems }, null);
    if (!result?.ok) return null;

    const availRows = (result.available || []).map(a => {
        const mrpStr = a.originalPrice ? `~~₹${a.originalPrice.toFixed(0)}~~ (${a.discountPercent}% OFF)` : "—";
        return `| ${a.qty} | ${a.name} (${a.unit || "unit"}) | ₹${a.lineTotal.toFixed(0)} | ${mrpStr} |`;
    });
    const outParts = [
        `### Price & Availability Check (${result.availableCount} found · ${result.unavailableCount} not in store) 🛒`,
        "",
        "*No order was placed automatically — every item is kept at its exact requested quantity (default **1**).* ",
        ""
    ];
    if (availRows.length > 0) {
        outParts.push("**Available in Store:**");
        outParts.push("");
        outParts.push("| Qty | Product | Price | MRP / Discount |");
        outParts.push("| :---: | :--- | :---: | :--- |");
        outParts.push(...availRows);
        outParts.push("");
    }
    if ((result.unavailable || []).length > 0) {
        outParts.push(`**Not available in store (${result.unavailable.length}):**`);
        outParts.push(result.unavailable.map(u => `- ${u}`).join("\n"));
        outParts.push("");
    }
    if ((result.outOfStock || []).length > 0) {
        outParts.push(`**Out of stock:** ${result.outOfStock.join(", ")}`);
        outParts.push("");
    }
    outParts.push(`- **Subtotal:** ₹${Number(result.subtotal || 0).toFixed(2)}`);
    if (Number(result.mrpSavings || 0) > 0) {
        outParts.push(`- **MRP Savings:** − ₹${Number(result.mrpSavings).toFixed(2)}`);
    }
    if (result.bestCoupon) {
        outParts.push(`- **Best Coupon (\`${result.bestCoupon.code}\`):** − ₹${Number(result.bestCoupon.discountAmount).toFixed(2)}`);
    }
    outParts.push(`- **Estimated Final Total:** **₹${Number(result.estimatedFinalTotal || 0).toFixed(2)}** *(Zero GST)*`);
    outParts.push("", "Want to buy any of these? Just type the items & exact quantities — e.g. *\"order 1 Toor Dal and 1 Ghee\"* or *\"add 1 Ponni Rice to my bag\"*! 😊");

    return {
        ok: true,
        topic: "GROCERY",
        reply: outParts.join("\n"),
        toolsUsed: ["check_store_list"],
        placedOrders: [],
        paymentSessions: [],
        cartAdditions: [],
        modelUsed: "instant-list-check",
        memorySummary: getMemorySummary()
    };
}

async function tryInstantCartCheck(userText, cartItems = []) {
    const raw = String(userText || "").trim();
    if (!raw || raw.length > 120) return null;
    // Match questions about what's currently in the user's cart / bag
    const asksCart = /\b(check|show|view|list|what(?:'s| is| are)|any|see|open|tell me)\b[\s\S]*\b(my\s+)?(cart|bag|basket)\b|\b(my\s+)?(cart|bag|basket)\b[\s\S]*\b(empty|items?|products?|added|contents?|status|total|check)\b/i.test(raw);
    const wantsAction = /\b(add|buy|order|purchase|remove|delete|clear|checkout|pay|place\s+order)\b/i.test(raw) && !/\b(any\s+products?\s+added|items?\s+added|what(?:'s| is)\s+added|been\s+added)\b/i.test(raw);
    if (!asksCart || wantsAction) return null;

    const cleanCart = Array.isArray(cartItems) ? cartItems.filter(i => i && i.name) : [];
    if (cleanCart.length === 0) {
        const lines = [
            "### Your Kiosk Bag Is Empty (0 items) 🛒",
            "",
            "No products have been added to your bag yet.",
            "",
            "**How to add items & buy:**",
            "- Open **Products** or **Order Kiosk** and tap **`+ Add`** on any item (exact quantity starts at **1**).",
            "- Or type right here in chat, for example:",
            "  - *\"add 1 Maggi to my bag\"*",
            "  - *\"order 2 Lay's Magic Masala and 1 Cadbury Dairy Milk\"*",
            "  - *\"check prices for tomato, onion, and milk\"*",
            "",
            "Want me to suggest popular items or today's best discounts? Just ask! 😊"
        ];
        return {
            ok: true,
            topic: "GROCERY",
            reply: lines.join("\n"),
            toolsUsed: ["check_live_cart"],
            placedOrders: [],
            paymentSessions: [],
            cartAdditions: [],
            modelUsed: "instant-cart",
            memorySummary: getMemorySummary()
        };
    }

    let total = 0;
    const rows = cleanCart.map(i => {
        const qty = Number(i.qty) || 1;
        const unitPrice = Number(i.price) || 0;
        const sub = Math.round(qty * unitPrice * 100) / 100;
        total += sub;
        return `| ${qty} | ${i.name} | ₹${unitPrice.toFixed(0)} | ₹${sub.toFixed(0)} |`;
    });
    total = Math.round(total * 100) / 100;

    const lines = [
        `### Your Live Kiosk Bag (${cleanCart.length} item${cleanCart.length === 1 ? "" : "s"}) 🛒`,
        "",
        "| Qty | Product | Price | Subtotal |",
        "| :---: | :--- | :---: | :---: |",
        ...rows,
        "",
        `- **Total:** **₹${total.toFixed(2)}** *(Zero GST)*`,
        "",
        "**Ready to order?**",
        "- Tap **Pay with QR** or **Pay on Delivery** in your checkout bar below, or open **Order Kiosk** to review & apply a coupon code (`FRESH10`)."
    ];
    return {
        ok: true,
        topic: "GROCERY",
        reply: lines.join("\n"),
        toolsUsed: ["check_live_cart"],
        placedOrders: [],
        paymentSessions: [],
        cartAdditions: [],
        modelUsed: "instant-cart",
        memorySummary: getMemorySummary()
    };
}

async function tryInstantStoreIntelligence(userText) {
    const raw = String(userText || "").trim();
    const lower = raw.toLowerCase();
    if (!raw || raw.length > 140 || /[\r\n]/.test(raw)) return null;
    // Skip buy/order/add/cart actions (handled by dedicated handlers)
    if (/\b(order|buy|purchase|book|place\s+order|add\s+to|my\s+cart|my\s+bag|recipe|meal\s+plan|cook|diet|7-day|weekly\s+plan|suggest\s+a\s+₹?\d+)\b/i.test(raw)) return null;

    const allProducts = await listProducts();
    if (!allProducts.length) return null;

    // 1. Deals / Offers / Discounts / Coupons
    if (/\b(offers?|deals?|discounts?|coupons?|promo(\s+codes?)?|sales?|savings?|cheapest|top\s+deals|best\s+deals)\b/i.test(lower) && !/\bfor\b/i.test(lower)) {
        const coupons = await listCoupons({ activeOnly: true });
        const discounted = allProducts
            .filter(p => isProductPriced(p) && p.originalPrice && Number(p.originalPrice) > Number(p.price))
            .map(p => ({
                ...p,
                saveAmt: Math.round((Number(p.originalPrice) - Number(p.price)) * 100) / 100,
                pct: Math.round(((Number(p.originalPrice) - Number(p.price)) / Number(p.originalPrice)) * 100)
            }))
            .sort((a, b) => (/\bcheapest\b/i.test(lower) ? Number(a.price) - Number(b.price) : b.pct - a.pct || b.saveAmt - a.saveAmt))
            .slice(0, 12);

        const lines = [
            `### ${/\bcheapest\b/i.test(lower) ? "Lowest-Priced Deals in GrocerMind" : "Live Offers, Coupons & Top Discounts"} 🎉`,
            ""
        ];
        if (coupons.length > 0) {
            lines.push("**Active Promo Coupons:**");
            for (const c of coupons) {
                const desc = c.discountType === "percent" ? `${c.discountValue}% OFF` : `₹${c.discountValue} OFF`;
                lines.push(`- **\`${c.code}\`** — **${desc}** (min ₹${c.minOrder}${c.maxDiscount ? `, max ₹${c.maxDiscount}` : ""})${c.description ? ` · ${c.description}` : ""}`);
            }
            lines.push("");
        }
        lines.push("**Top Discounted Products:**", "", "| Product | Price | MRP | Off |", "| :--- | :---: | :---: | :---: |");
        for (const p of discounted) {
            lines.push(`| ${p.name} (${p.unit}) | **₹${Number(p.price).toFixed(0)}** | ~~₹${Number(p.originalPrice).toFixed(0)}~~ | **${p.pct}%** |`);
        }
        lines.push("", "Say *\"order 1 [product]\"* or apply a coupon code inside **Order Kiosk**! *(Zero GST billing)* 🛒");
        return {
            ok: true,
            topic: "GROCERY",
            reply: lines.join("\n"),
            toolsUsed: ["search_store_catalog"],
            placedOrders: [],
            paymentSessions: [],
            cartAdditions: [],
            modelUsed: "instant-offers",
            memorySummary: getMemorySummary()
        };
    }

    // 2. Categories / Brands / Store overview
    if (/\b(what|show|list|all|which|how\s+many)\b[\s\S]*\b(categor(y|ies)|brands?|sections?|aisles?|do\s+you\s+sell|total\s+products?)\b/i.test(lower)) {
        const catCounts = new Map();
        const brandCounts = new Map();
        for (const p of allProducts) {
            catCounts.set(p.category, (catCounts.get(p.category) || 0) + 1);
            if (p.brand) brandCounts.set(p.brand, (brandCounts.get(p.brand) || 0) + 1);
        }
        const catList = Array.from(catCounts.entries()).map(([k, v]) => `- **${k}** — ${v} items`).join("\n");
        const brandList = Array.from(brandCounts.entries()).sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => `**${k}** (${v})`).join(", ");
        const reply = [
            `### GrocerMind Live Store Catalog (${allProducts.length} products) 🏪`,
            "",
            `**${catCounts.size} Categories:**`,
            catList,
            "",
            `**${brandCounts.size} Featured Brands:** ${brandList}`,
            "",
            "Ask me *\"show chocolates\"*, *\"show Lay's\"*, *\"price of ghee\"*, or *\"best deals\"*! 😄"
        ].join("\n");
        return {
            ok: true,
            topic: "GROCERY",
            reply,
            toolsUsed: ["search_store_catalog"],
            placedOrders: [],
            paymentSessions: [],
            cartAdditions: [],
            modelUsed: "instant-catalog",
            memorySummary: getMemorySummary()
        };
    }

    // 3. Single-item direct price / availability lookup ("price of ghee", "do you have sugar?", "is kitkat available?", "how much is paneer")
    const lookupMatch = raw.match(/^(?:what(?:'s| is)\s+(?:the\s+)?(?:price|cost|rate)\s+(?:of|for)\s+|how\s+much\s+(?:is|for|does)\s+|do\s+you\s+(?:have|sell|stock)\s+|is\s+|are\s+|price\s+(?:of|for)\s+|cost\s+(?:of|for)\s+|rate\s+(?:of|for)\s+|tell\s+me\s+(?:about|details\s+(?:of|about|for))\s+)(.+?)(?:\s+available|\s+in\s+stock|\s+in\s+(?:your\s+)?store|\s+cost|\s+price|\?)*$/i);
    if (lookupMatch) {
        const q = lookupMatch[1].replace(/[?!.,]+$/g, "").trim();
        // Skip multi-item questions with "and" / "," so the LLM handles multi-item comparisons naturally
        if (q.length >= 2 && q.length <= 50 && !/\s+(?:and|or|,|&)\s+/i.test(q) && !q.includes(",")) {
            const prod = await findBestCatalogProduct(q);
            if (prod) {
                return {
                    ok: true,
                    topic: "GROCERY",
                    reply: buildProductInfoReply(prod),
                    toolsUsed: ["search_store_catalog"],
                    placedOrders: [],
                    paymentSessions: [],
                    cartAdditions: [],
                    modelUsed: "instant-catalog",
                    memorySummary: getMemorySummary()
                };
            }
            const reply = [
                `**"${q}"** is currently **not available** in the GrocerMind store catalog. 🤔`,
                "",
                "- We carry **191 live supermarket products** across **17 categories** (Fruits, Vegetables, Rice & Grains, Dals & Pulses, Oils & Ghee, Spices & Masala, Dairy, Bakery, Snacks, Chocolates, Beverages, Frozen Foods, Ready-to-Cook, Personal Care, Household Cleaning, Baby Care & Kitchen Essentials).",
                "- Try asking *\"show categories\"*, *\"best deals\"*, or ask about another item! 🛒"
            ].join("\n");
            return {
                ok: true,
                topic: "GROCERY",
                reply,
                toolsUsed: ["search_store_catalog"],
                placedOrders: [],
                paymentSessions: [],
                cartAdditions: [],
                modelUsed: "instant-catalog",
                memorySummary: getMemorySummary()
            };
        }
    }

    // 4. Category or Brand browsing ("show fruits", "list Lay's", "what Cadbury products", "show snacks")
    const browseMatch = lower.match(/^(?:show|list|browse|display|view|give me|what|see)\s+(?:me\s+|all\s+|available\s+)?(?:the\s+)?(.+?)(?:\s+products?|\s+items?|\s+available|\s+do you have|\s+in store|\?)*$/i);
    if (browseMatch) {
        const term = browseMatch[1].replace(/[?!.]+$/g, "").trim();
        const termNorm = term.replace(/['’`]/g, "").toLowerCase();
        // Never hijack price/cost/rate questions into category browse!
        if (!/\b(price|cost|rate|how\s+much)\b/i.test(termNorm) && termNorm.length >= 3) {
            const catMatch = allProducts.filter(p => {
                const cLow = p.category.toLowerCase();
                return cLow === termNorm || cLow.split(/[\s&]+/).some(w => w.length >= 3 && w === termNorm);
            });
            const brandMatch = allProducts.filter(p =>
                p.brand && p.brand.replace(/['’`]/g, "").toLowerCase().includes(termNorm)
            );
            const matches = brandMatch.length > 0 ? brandMatch : catMatch;
            if (matches.length > 0) {
                const label = brandMatch.length > 0 ? matches[0].brand : matches[0].category;
                const shown = matches.slice(0, 20);
                const lines = [
                    `### ${label} in GrocerMind (${matches.length} item${matches.length === 1 ? "" : "s"}) 🛒`,
                    "",
                    "| Code | Product | Price | MRP / Off |",
                    "| :---: | :--- | :---: | :--- |"
                ];
                for (const p of shown) {
                    const disc = p.originalPrice && Number(p.originalPrice) > Number(p.price)
                        ? `~~₹${Number(p.originalPrice).toFixed(0)}~~ (${Math.round(((Number(p.originalPrice) - Number(p.price)) / Number(p.originalPrice)) * 100)}% OFF)`
                        : "—";
                    lines.push(`| \`${p.productCode}\` | ${p.name} (${p.unit}) | **₹${Number(p.price || 0).toFixed(0)}** | ${disc} |`);
                }
                if (matches.length > 20) lines.push("", `*Showing first 20 of ${matches.length} — visit **Products** to browse all.*`);
                lines.push("", "Say *\"order 1 [product]\"* or *\"add 1 [product] to my bag\"* anytime! *(Zero GST)*");
                return {
                    ok: true,
                    topic: "GROCERY",
                    reply: lines.join("\n"),
                    toolsUsed: ["search_store_catalog"],
                    placedOrders: [],
                    paymentSessions: [],
                    cartAdditions: [],
                    modelUsed: "instant-catalog",
                    memorySummary: getMemorySummary()
                };
            }
        }
    }

    return null;
}

async function tryInstantAddToCart(userText) {
    const raw = String(userText || "").trim();
    if (!raw || raw.length > 100 || /[\r\n]/.test(raw) || raw.includes("?")) return null;
    const m = raw.match(/^(?:please\s+|pls\s+)?add\s+(.+?)\s+(?:to|into|in)\s+(?:my\s+)?(?:cart|bag|basket)(?:\s+please)?[.!]*$/i);
    if (!m) return null;

    const parts = m[1].split(/\s*(?:,|&|\band\b|\+)\s*/i).map(s => s.trim()).filter(Boolean);
    if (parts.length === 0 || parts.length > 5) return null;

    const items = [];
    for (const part of parts) {
        const clean = part.replace(/^(?:a|an|some)\s+/i, "").trim();
        const weightLead = clean.match(/^\d+(?:\.\d+)?\s*(?:g|gm|gms|gram|grams|ml)\s+(?:of\s+)?(.+)$/i);
        let qty = 1;
        let name = clean;
        if (weightLead) {
            qty = 1;
            name = weightLead[1];
        } else {
            const countLead = clean.match(/^(\d+)\s*(?:(?:x|×|kg|kgs|l|ltr|litre|liter|pack|packs|packet|packets|bar|bars|box|boxes|bottle|bottles|can|cans|dozen|piece|pieces|pc|pcs)\s+)?(?:of\s+)?(.+)$/i);
            if (countLead) {
                qty = normalizeRequestedQty(countLead[1]);
                name = countLead[2];
            }
        }
        items.push({ name: name.trim(), qty });
    }

    const sideEffects = { placedOrders: [], paymentSessions: [], cartAdditions: [] };
    const result = await executeTool("add_to_kiosk_cart", { items }, sideEffects);
    if (!result?.ok || sideEffects.cartAdditions.length === 0) return null;

    const lines = sideEffects.cartAdditions.map(a => `- **${a.qty}× ${a.product.name}** — ₹${(Number(a.product.price || 0) * a.qty).toFixed(0)}`).join("\n");
    const total = sideEffects.cartAdditions.reduce((s, a) => s + Number(a.product.price || 0) * a.qty, 0);
    const extras = [];
    if (result.missing?.length) extras.push(`\n\n**Not available in store:** ${result.missing.join(", ")}`);
    return {
        ok: true,
        topic: "GROCERY",
        reply: `### Added to Your Bag 🛒\n\n${lines}\n\n- **Total (exact qty set):** **₹${total.toFixed(0)}** *(Zero GST)*${extras.join("")}\n\nTap **Pay with QR** or **Pay on Delivery** below whenever you're ready!`,
        toolsUsed: ["add_to_kiosk_cart"],
        placedOrders: [],
        paymentSessions: [],
        cartAdditions: sideEffects.cartAdditions,
        modelUsed: "instant-cart-add",
        memorySummary: getMemorySummary()
    };
}

async function tryInstantBuyOrder(userText) {
    const raw = String(userText || "").trim();
    // Never hijack multi-line, bulleted, numbered, or long pasted grocery lists!
    if (!raw || raw.length > 110 || /[\r\n]/.test(raw) || raw.includes("?")) return null;
    if (/(^|\s)(\d+[.)]|[-*•])\s+/.test(raw)) return null;
    if (!/^(?:please\s+|pls\s+|hi\s+|hey\s+|hello\s+|grovia[,!\s]+)*(?:i\s+(?:want|would\s+like|need)\s+to\s+|can\s+you\s+|let\s+me\s+)?(?:place\s+(?:an\s+)?order\s+(?:for|of)|order|buy|purchase|book)\s+/i.test(raw)) {
        return null;
    }
    if (/\b(how|what|why|when|should|suggest|recommend|cheap|best|compare|recipe|plan|cancel|history|past|previous|list|check|price|cost|available)\b/i.test(raw)) return null;

    const isCod = /\b(pay\s+on\s+delivery|cash\s+on\s+delivery|cod)\b/i.test(raw);
    const cleaned = raw
        .replace(/^(please|pls|hi|hey|hello|grovia)[,!\s]+/gi, "")
        .replace(/^(please|pls|i want to|i'd like to|i would like to|i need to|let me|need to|want to|can you|could you)\s+/gi, "")
        .replace(/^(place\s+(an\s+)?order\s+(for|of)|order|buy|purchase|book)\s+/i, "")
        .replace(/\b(via|with|using|by|on)?\s*(pay\s+on\s+delivery|cash\s+on\s+delivery|cod|upi|qr|card|cash)\b/gi, "")
        .replace(/\b(please|pls|now|immediately|from\s+(the\s+)?store|for\s+me)\b/gi, "")
        .trim();

    if (!cleaned || cleaned.length > 100) return null;

    const parts = cleaned
        .split(/\s*(?:,|&|\band\b|\+)\s*/i)
        .map(s => s.trim())
        .filter(Boolean);
    if (parts.length === 0 || parts.length > 5) return null;

    const seenIds = new Set();
    const parsedItems = [];
    for (const part of parts) {
        // Distinguish count units ("2 packs", "3×") from pack-size weights ("500g", "200ml" -> 1 pack!)
        // Strip leading noise words like "a", "an", "some", "packet of"
        const cleanPart = part.replace(/^(?:a|an|some)\s+/i, "").trim();
        const weightPackMatch = cleanPart.match(/^\d+(?:\.\d+)?\s*(?:g|gm|gms|gram|grams|ml)\s+(?:of\s+)?(.+)$/i);
        let qty = 1;
        let name = cleanPart;

        if (weightPackMatch) {
            qty = 1;
            name = weightPackMatch[1];
        } else {
            const countMatch = cleanPart.match(/^(\d+)\s*(?:(?:x|×|kg|kgs|l|ltr|litre|liter|pack|packs|packet|packets|bar|bars|box|boxes|bottle|bottles|can|cans|dozen|piece|pieces|pc|pcs)\s+)?(?:of\s+)?(.+)$/i);
            if (countMatch) {
                qty = normalizeRequestedQty(countMatch[1]);
                name = countMatch[2];
            }
        }

        name = name.replace(/[.!]+$/, "").trim();
        if (!name || name.length < 2) return null;

        const prod = await findBestCatalogProduct(name);
        if (!prod || !isProductInStock(prod) || !isProductPriced(prod)) return null;
        if (seenIds.has(prod.id)) return null; // Let the AI handle duplicates thoughtfully
        seenIds.add(prod.id);
        parsedItems.push({ name: prod.name, qty });
    }

    const sideEffects = { placedOrders: [], paymentSessions: [], cartAdditions: [] };
    const result = await executeTool("place_store_order", {
        items: parsedItems,
        paymentMethod: isCod ? "Pay on Delivery" : "UPI",
        orderType: isCod ? "Delivery" : "Pickup",
        notes: isCod ? "Pay on Delivery via Grovia Instant Chat" : "Ordered via Grovia Instant Chat"
    }, sideEffects);

    if (!result?.ok) return null;
    const reply = formatOrderPlacedReply(sideEffects, result);
    if (!reply) return null;

    return {
        ok: true,
        topic: "GROCERY",
        reply,
        toolsUsed: ["place_store_order"],
        placedOrders: sideEffects.placedOrders,
        paymentSessions: sideEffects.paymentSessions,
        cartAdditions: [],
        modelUsed: "instant-order",
        memorySummary: getMemorySummary()
    };
}

// ============================================
// ROUTES — GROVIA AI CHAT
// ============================================

app.post(["/chat", "/api/chat"], async (req, res) => {
    try {
        const {
            message,
            history = [],
            mode = "Auto",
            language = "Auto",
            cart = []
        } = req.body || {};

        const userText = String(message || "").trim();
        if (!userText) {
            return res.status(400).json({ ok: false, error: "Message is required." });
        }

        const selectedMode = allowedModes.includes(mode) ? mode : "Auto";
        const validHistory = Array.isArray(history)
            ? history
                .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
                .slice(-12)
                .map(m => ({ role: m.role, content: m.content }))
            : [];

        // Ultra-fast deterministic live cart check (never echoes old refusals from chat history!)
        const instantCart = await tryInstantCartCheck(userText, cart);
        if (instantCart) {
            return res.json(instantCart);
        }

        // Ultra-fast zero-LLM answer when asking for details about a specific product code (e.g. GM-164)
        const infoCodeMatch = userText.match(/\b(GM-\d{3,4})\b/i);
        if (infoCodeMatch && /\b(detail|info|about|price|cost|rate|stock|discount|spec)\b/i.test(userText) && !/\b(order|buy|purchase|add\s+to|place\s+order|pay)\b/i.test(userText)) {
            const found = await findBestCatalogProduct(infoCodeMatch[1]);
            if (found) {
                return res.json({
                    ok: true,
                    topic: "GROCERY",
                    reply: buildProductInfoReply(found),
                    toolsUsed: ["search_store_catalog"],
                    placedOrders: [],
                    paymentSessions: [],
                    cartAdditions: [],
                    modelUsed: "instant-catalog",
                    memorySummary: getMemorySummary()
                });
            }
        }

        // Ultra-fast deterministic live store search (deals, coupons, categories, brands, single-item price/availability)
        const instantStore = await tryInstantStoreIntelligence(userText);
        if (instantStore) {
            return res.json(instantStore);
        }

        // Ultra-fast deterministic add-to-bag (always sets exact qty, zero stacking!)
        const instantAdd = await tryInstantAddToCart(userText);
        if (instantAdd) {
            await dbWriteQueue;
            return res.json(instantAdd);
        }

        // Ultra-fast deterministic price/availability check when a user pastes a multi-line grocery list (zero auto-ordering & zero wrong matches!)
        const pastedListResult = await tryInstantListPriceCheck(userText);
        if (pastedListResult) {
            return res.json(pastedListResult);
        }

        // Ultra-fast zero-LLM instant checkout for clear direct buy/order messages (e.g. "I want to buy 2 Lays Magic Masala and 1 Maggi")
        const instantOrder = await tryInstantBuyOrder(userText);
        if (instantOrder) {
            await dbWriteQueue;
            return res.json(instantOrder);
        }

        const topic = await classifyTopic(userText, validHistory);
        if (topic === "OTHER") {
            const notice = getNoticeFor(language, userText);
            const shortReply = await generateShortReply(userText, language, Boolean(notice));
            const reply = notice ? `${shortReply}\n\n${notice}` : shortReply;
            return res.json({ ok: true, topic: "OTHER", reply, toolsUsed: [] });
        }

        const agentResult = await runGroceryAgent({
            userText,
            validHistory,
            selectedMode,
            selectedLang: language,
            cartItems: Array.isArray(cart) ? cart : []
        });

        await dbWriteQueue;

        return res.json({
            ok: true,
            topic: "GROCERY",
            reply: agentResult.reply,
            toolsUsed: agentResult.toolsUsed,
            placedOrders: agentResult.placedOrders || [],
            paymentSessions: agentResult.paymentSessions || [],
            cartAdditions: agentResult.cartAdditions || [],
            modelUsed: agentResult.modelUsed,
            memorySummary: getMemorySummary()
        });
    } catch (err) {
        console.error("Chat error:", err);
        const msg = String(err?.message || "");
        if (err?.status === 413 || /rate_limit_exceeded|request too large|tokens per minute/i.test(msg)) {
            return res.status(413).json({
                ok: false,
                error: "That message is a bit too long for one AI request. Please paste your items one per line (or split into smaller lists of ~25 items) so I can check every price instantly!"
            });
        }
        return res.status(500).json({ ok: false, error: err.message || "Internal server error." });
    }
});

// ============================================
// STARTUP
// ============================================

async function startServer() {
    await ensureDbReady();
    app.listen(PORT, () => {
        console.log(`Grovia server running on port ${PORT}`);
    });
}

if (!IS_SERVERLESS) {
    startServer();
}

export default app;