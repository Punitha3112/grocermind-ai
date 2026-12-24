import "dotenv/config";
import crypto from "crypto";
import { neon } from "@neondatabase/serverless";

function getSql() {
    const connectionString = process.env.DATABASE_URL;
    return connectionString ? neon(connectionString) : null;
}

// ============================================
// PASSWORD HASHING (BUILT-IN NODE SCRYPT)
// ============================================

export function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");
    const derived = crypto.scryptSync(String(password), salt, 64).toString("hex");
    return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
    if (!storedHash || !storedHash.includes(":")) return false;
    const [salt, keyHex] = storedHash.split(":");
    if (!salt || !keyHex) return false;
    const keyBuf = Buffer.from(keyHex, "hex");
    const derived = crypto.scryptSync(String(password), salt, 64);
    if (keyBuf.length !== derived.length) return false;
    return crypto.timingSafeEqual(keyBuf, derived);
}

// ============================================
// SEED CATALOG (18 INDIAN GROCERY + COMBO ITEMS)
// ============================================

const SEED_PRODUCTS = [
    {
        name: "Weekly Essentials Bucket",
        category: "Combo Meals",
        price: 499,
        original_price: 599,
        unit: "bundle",
        stock: 25,
        emoji: "🧺",
        description: "Kiosk bestseller! 2 kg Ponni Rice, 1 L Milk, 1 kg Tomatoes, 1 kg Onions & 12 Farm Eggs in one tap.",
        badge: "Bestseller",
        is_featured: true,
        is_available: true
    },
    {
        name: "Chai & Snacks Party Box",
        category: "Combo Meals",
        price: 279,
        original_price: 340,
        unit: "box",
        stock: 30,
        emoji: "🍿",
        description: "Assam Tea 250g, Butter Cookies, Salted Chips, Masala Peanuts & Roasted Cashews.",
        badge: "Hot Deal",
        is_featured: true,
        is_available: true
    },
    {
        name: "High-Protein Veg Pack",
        category: "Combo Meals",
        price: 389,
        original_price: 450,
        unit: "bundle",
        stock: 20,
        emoji: "💪",
        description: "Fresh Paneer 200g, Toor Dal 1 kg, Oats 500g, Roasted Almonds & Greek Curd.",
        badge: "Popular",
        is_featured: true,
        is_available: true
    },
    {
        name: "Country Tomatoes",
        category: "Fresh Produce",
        price: 42,
        original_price: 55,
        unit: "kg",
        stock: 80,
        emoji: "🍅",
        description: "Juicy farm-fresh red tomatoes, hand-picked for daily curries and chutneys.",
        badge: "Fresh",
        is_featured: false,
        is_available: true
    },
    {
        name: "Red Onions (Big)",
        category: "Fresh Produce",
        price: 48,
        original_price: 60,
        unit: "kg",
        stock: 95,
        emoji: "🧅",
        description: "Crisp Nashik red onions ideal for gravies, salads, and everyday cooking.",
        badge: null,
        is_featured: false,
        is_available: true
    },
    {
        name: "Fresh Coriander & Curry Leaves",
        category: "Fresh Produce",
        price: 25,
        original_price: null,
        unit: "bunch",
        stock: 60,
        emoji: "🌿",
        description: "Aromatic herb duo washed and packed fresh every morning.",
        badge: "Organic",
        is_featured: false,
        is_available: true
    },
    {
        name: "Sweet Robusta Bananas",
        category: "Fresh Produce",
        price: 56,
        original_price: 70,
        unit: "dozen",
        stock: 45,
        emoji: "🍌",
        description: "Naturally ripened energy-packed bananas great for smoothies and breakfast.",
        badge: null,
        is_featured: false,
        is_available: true
    },
    {
        name: "Fresh Full-Cream Milk",
        category: "Dairy & Eggs",
        price: 68,
        original_price: null,
        unit: "litre",
        stock: 75,
        emoji: "🥛",
        description: "Rich pasteurized full-cream milk for coffee, tea, curd, and desserts.",
        badge: "Bestseller",
        is_featured: false,
        is_available: true
    },
    {
        name: "Malai Fresh Paneer",
        category: "Dairy & Eggs",
        price: 98,
        original_price: 115,
        unit: "200g pack",
        stock: 32,
        emoji: "🧀",
        description: "Ultra-soft cottage cheese cubes perfect for paneer butter masala & tikka.",
        badge: "Fresh",
        is_featured: true,
        is_available: true
    },
    {
        name: "Free-Range Brown Eggs",
        category: "Dairy & Eggs",
        price: 108,
        original_price: 125,
        unit: "12 pcs",
        stock: 40,
        emoji: "🥚",
        description: "Protein-rich farm brown eggs sorted for freshness and strong shells.",
        badge: "Organic",
        is_featured: false,
        is_available: true
    },
    {
        name: "Thick Creamy Curd",
        category: "Dairy & Eggs",
        price: 45,
        original_price: null,
        unit: "500g tub",
        stock: 55,
        emoji: "🥣",
        description: "Smooth probiotic curd ideal for curd rice, raita, and lassi.",
        badge: null,
        is_featured: false,
        is_available: true
    },
    {
        name: "Royal Basmati Rice",
        category: "Pantry & Grains",
        price: 138,
        original_price: 165,
        unit: "kg",
        stock: 70,
        emoji: "🍚",
        description: "Aged extra-long grain aromatic basmati rice for biryanis and pulao.",
        badge: "Hot Deal",
        is_featured: false,
        is_available: true
    },
    {
        name: "Organic Toor Dal",
        category: "Pantry & Grains",
        price: 168,
        original_price: 190,
        unit: "kg",
        stock: 48,
        emoji: "🫘",
        description: "Unpolished high-protein yellow pigeon peas for rich sambar and dal tadka.",
        badge: "Organic",
        is_featured: false,
        is_available: true
    },
    {
        name: "Cold-Pressed Groundnut Oil",
        category: "Pantry & Grains",
        price: 229,
        original_price: 265,
        unit: "litre",
        stock: 22,
        emoji: "🫙",
        description: "Wood-pressed chemical-free cooking oil with authentic nutty aroma.",
        badge: "Popular",
        is_featured: false,
        is_available: true
    },
    {
        name: "Whole Wheat Multigrain Bread",
        category: "Bakery & Breakfast",
        price: 54,
        original_price: 60,
        unit: "loaf",
        stock: 28,
        emoji: "🍞",
        description: "Soft baked multigrain loaf loaded with oats, flaxseed, and whole wheat.",
        badge: "Fresh",
        is_featured: false,
        is_available: true
    },
    {
        name: "Rolled Breakfast Oats",
        category: "Bakery & Breakfast",
        price: 175,
        original_price: 210,
        unit: "500g",
        stock: 42,
        emoji: "🌾",
        description: "High-fibre wholegrain oats ready in 3 minutes with milk or fruits.",
        badge: null,
        is_featured: false,
        is_available: true
    },
    {
        name: "South Indian Filter Coffee",
        category: "Snacks & Drinks",
        price: 195,
        original_price: 225,
        unit: "250g",
        stock: 36,
        emoji: "☕",
        description: "80:20 Arabica-chicory dark roast ground fresh for café-style decoction.",
        badge: "Bestseller",
        is_featured: false,
        is_available: true
    },
    {
        name: "Roasted Masala Makhana",
        category: "Snacks & Drinks",
        price: 119,
        original_price: 149,
        unit: "100g",
        stock: 8,
        emoji: "🥨",
        description: "Guilt-free crunchy fox nuts tossed in tangy peri-peri spice blend.",
        badge: "Hot Deal",
        is_featured: false,
        is_available: true
    }
];

function formatProductRow(row) {
    if (!row) return null;
    return {
        id: Number(row.id),
        name: row.name,
        category: row.category,
        price: Number(row.price),
        originalPrice: row.original_price !== null && row.original_price !== undefined ? Number(row.original_price) : null,
        unit: row.unit,
        stock: Number(row.stock),
        emoji: row.emoji || "🛒",
        imageUrl: row.image_url || "",
        description: row.description || "",
        badge: row.badge || "",
        isFeatured: Boolean(row.is_featured),
        isAvailable: Boolean(row.is_available),
        createdAt: row.created_at,
        updatedAt: row.updated_at
    };
}

function formatOrderRow(row) {
    if (!row) return null;
    return {
        id: Number(row.id),
        orderCode: row.order_code,
        customerName: row.customer_name,
        orderType: row.order_type,
        items: Array.isArray(row.items) ? row.items : [],
        subtotal: Number(row.subtotal),
        tax: Number(row.tax),
        total: Number(row.total),
        status: row.status,
        notes: row.notes || "",
        createdAt: row.created_at
    };
}

function formatChatRow(row) {
    if (!row) return null;
    return {
        id: row.id,
        title: row.title,
        messages: Array.isArray(row.messages) ? row.messages : [],
        pinned: Boolean(row.pinned),
        locked: Boolean(row.locked),
        archived: Boolean(row.archived),
        projectId: row.project_id || null,
        updatedAt: row.updated_at ? new Date(row.updated_at).getTime() : Date.now()
    };
}

// ============================================
// INIT DATABASE & SEEDING
// ============================================

export async function initDb() {
    const sql = getSql();
    if (!sql) {
        console.error("[db] DATABASE_URL is missing/empty when initDb() ran");
        return false;
    }

    await sql`
        CREATE TABLE IF NOT EXISTS grovia_memory (
            id TEXT PRIMARY KEY,
            data JSONB NOT NULL,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `;

    await sql`
        CREATE TABLE IF NOT EXISTS admin_users (
            id SERIAL PRIMARY KEY,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'admin',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `;

    await sql`
        CREATE TABLE IF NOT EXISTS products (
            id SERIAL PRIMARY KEY,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
            original_price NUMERIC(10, 2),
            unit TEXT NOT NULL DEFAULT 'piece',
            stock INTEGER NOT NULL DEFAULT 50 CHECK (stock >= 0),
            emoji TEXT NOT NULL DEFAULT '🛒',
            image_url TEXT DEFAULT '',
            description TEXT DEFAULT '',
            badge TEXT DEFAULT '',
            is_featured BOOLEAN NOT NULL DEFAULT FALSE,
            is_available BOOLEAN NOT NULL DEFAULT TRUE,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `;

    await sql`
        CREATE TABLE IF NOT EXISTS orders (
            id SERIAL PRIMARY KEY,
            order_code TEXT UNIQUE NOT NULL,
            customer_name TEXT NOT NULL DEFAULT 'Walk-in Guest',
            order_type TEXT NOT NULL DEFAULT 'Pickup',
            items JSONB NOT NULL DEFAULT '[]'::jsonb,
            subtotal NUMERIC(10, 2) NOT NULL,
            tax NUMERIC(10, 2) NOT NULL DEFAULT 0,
            total NUMERIC(10, 2) NOT NULL,
            status TEXT NOT NULL DEFAULT 'Preparing',
            notes TEXT DEFAULT '',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `;

    await sql`
        CREATE TABLE IF NOT EXISTS ai_history (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            messages JSONB NOT NULL DEFAULT '[]'::jsonb,
            pinned BOOLEAN NOT NULL DEFAULT FALSE,
            locked BOOLEAN NOT NULL DEFAULT FALSE,
            archived BOOLEAN NOT NULL DEFAULT FALSE,
            project_id TEXT,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `;

    // Seed default admin user if table is empty
    const adminCountRows = await sql`SELECT COUNT(*)::int AS cnt FROM admin_users`;
    if ((adminCountRows[0]?.cnt || 0) === 0) {
        const defaultUser = (process.env.ADMIN_USERNAME || "admin").trim();
        const defaultPass = process.env.ADMIN_PASSWORD || "";
        if (defaultPass) {
            const passHash = hashPassword(defaultPass);
            await sql`
                INSERT INTO admin_users (username, password_hash, role)
                VALUES (${defaultUser}, ${passHash}, 'admin')
                ON CONFLICT (username) DO NOTHING
            `;
            console.log(`[db] Seeded default admin user '${defaultUser}'`);
        } else {
            console.warn("[db] ADMIN_PASSWORD is not set; skipping admin_users seed.");
        }
    }

    // Seed sample grocery catalog if empty
    const prodCountRows = await sql`SELECT COUNT(*)::int AS cnt FROM products`;
    if ((prodCountRows[0]?.cnt || 0) === 0) {
        for (const p of SEED_PRODUCTS) {
            await sql`
                INSERT INTO products (
                    name, category, price, original_price, unit, stock,
                    emoji, description, badge, is_featured, is_available
                )
                VALUES (
                    ${p.name}, ${p.category}, ${p.price}, ${p.original_price},
                    ${p.unit}, ${p.stock}, ${p.emoji}, ${p.description},
                    ${p.badge || ""}, ${p.is_featured}, ${p.is_available}
                )
            `;
        }
        console.log(`[db] Seeded ${SEED_PRODUCTS.length} initial products into Neon`);
    }

    return true;
}

// ============================================
// MEMORY (EXISTING)
// ============================================

export async function loadMemoryFromDb(fallback) {
    const sql = getSql();
    if (!sql) return null;
    const rows = await sql`SELECT data FROM grovia_memory WHERE id = 'default' LIMIT 1`;
    if (!rows.length) return null;
    return {
        ...fallback,
        ...rows[0].data,
        budget: { ...fallback.budget, ...(rows[0].data?.budget || {}) },
        preferences: { ...fallback.preferences, ...(rows[0].data?.preferences || {}) }
    };
}

export async function saveMemoryToDb(memoryObj) {
    const sql = getSql();
    if (!sql) return;
    await sql`
        INSERT INTO grovia_memory (id, data, updated_at)
        VALUES ('default', ${JSON.stringify(memoryObj)}::jsonb, NOW())
        ON CONFLICT (id)
        DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()
    `;
}

// ============================================
// ADMIN AUTH
// ============================================

export async function getAdminByUsername(username) {
    const sql = getSql();
    if (!sql) return null;
    const rows = await sql`
        SELECT id, username, password_hash, role, created_at, updated_at
        FROM admin_users
        WHERE LOWER(username) = LOWER(${username})
        LIMIT 1
    `;
    return rows[0] || null;
}

export async function updateAdminPassword(username, newPassword) {
    const sql = getSql();
    if (!sql) throw new Error("Database not configured.");
    const passHash = hashPassword(newPassword);
    const rows = await sql`
        UPDATE admin_users
        SET password_hash = ${passHash}, updated_at = NOW()
        WHERE LOWER(username) = LOWER(${username})
        RETURNING id, username, role
    `;
    return rows[0] || null;
}

// ============================================
// PRODUCTS CRUD
// ============================================

export async function listProducts({ search = "", category = "", availableOnly = false, maxPrice = null } = {}) {
    const sql = getSql();
    if (!sql) return [];
    const rows = await sql`
        SELECT *
        FROM products
        ORDER BY is_featured DESC, category ASC, id ASC
    `;
    const q = String(search || "").trim().toLowerCase();
    const cat = String(category || "").trim().toLowerCase();

    return rows
        .map(formatProductRow)
        .filter(p => {
            if (availableOnly && (!p.isAvailable || p.stock <= 0)) return false;
            if (cat && cat !== "all" && p.category.toLowerCase() !== cat) return false;
            if (typeof maxPrice === "number" && !Number.isNaN(maxPrice) && p.price > maxPrice) return false;
            if (q) {
                const hay = `${p.name} ${p.category} ${p.description} ${p.badge}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
}

export async function getProductById(id) {
    const sql = getSql();
    if (!sql) return null;
    const rows = await sql`SELECT * FROM products WHERE id = ${Number(id)} LIMIT 1`;
    return rows.length ? formatProductRow(rows[0]) : null;
}

export async function createProduct(input) {
    const sql = getSql();
    if (!sql) throw new Error("Database not configured.");
    const rows = await sql`
        INSERT INTO products (
            name, category, price, original_price, unit, stock,
            emoji, image_url, description, badge, is_featured, is_available
        )
        VALUES (
            ${input.name},
            ${input.category},
            ${input.price},
            ${input.originalPrice ?? null},
            ${input.unit || "piece"},
            ${input.stock ?? 50},
            ${input.emoji || "🛒"},
            ${input.imageUrl || ""},
            ${input.description || ""},
            ${input.badge || ""},
            ${Boolean(input.isFeatured)},
            ${input.isAvailable !== false}
        )
        RETURNING *
    `;
    return formatProductRow(rows[0]);
}

export async function updateProduct(id, input) {
    const sql = getSql();
    if (!sql) throw new Error("Database not configured.");
    const existing = await getProductById(id);
    if (!existing) return null;

    const merged = {
        name: input.name !== undefined ? input.name : existing.name,
        category: input.category !== undefined ? input.category : existing.category,
        price: input.price !== undefined ? input.price : existing.price,
        originalPrice: input.originalPrice !== undefined ? input.originalPrice : existing.originalPrice,
        unit: input.unit !== undefined ? input.unit : existing.unit,
        stock: input.stock !== undefined ? input.stock : existing.stock,
        emoji: input.emoji !== undefined ? input.emoji : existing.emoji,
        imageUrl: input.imageUrl !== undefined ? input.imageUrl : existing.imageUrl,
        description: input.description !== undefined ? input.description : existing.description,
        badge: input.badge !== undefined ? input.badge : existing.badge,
        isFeatured: input.isFeatured !== undefined ? Boolean(input.isFeatured) : existing.isFeatured,
        isAvailable: input.isAvailable !== undefined ? Boolean(input.isAvailable) : existing.isAvailable
    };

    const rows = await sql`
        UPDATE products
        SET
            name = ${merged.name},
            category = ${merged.category},
            price = ${merged.price},
            original_price = ${merged.originalPrice ?? null},
            unit = ${merged.unit},
            stock = ${merged.stock},
            emoji = ${merged.emoji},
            image_url = ${merged.imageUrl || ""},
            description = ${merged.description || ""},
            badge = ${merged.badge || ""},
            is_featured = ${merged.isFeatured},
            is_available = ${merged.isAvailable},
            updated_at = NOW()
        WHERE id = ${Number(id)}
        RETURNING *
    `;
    return rows.length ? formatProductRow(rows[0]) : null;
}

export async function deleteProduct(id) {
    const sql = getSql();
    if (!sql) throw new Error("Database not configured.");
    const rows = await sql`DELETE FROM products WHERE id = ${Number(id)} RETURNING id`;
    return rows.length > 0;
}

// ============================================
// ORDERS (SELF-ORDER KIOSK)
// ============================================

export async function createOrder({ customerName, orderType, notes, items }) {
    const sql = getSql();
    if (!sql) throw new Error("Database not configured.");
    if (!Array.isArray(items) || items.length === 0) {
        throw new Error("Order must contain at least one item.");
    }

    const catalog = await listProducts();
    const byId = new Map(catalog.map(p => [p.id, p]));

    const verifiedItems = [];
    let subtotal = 0;

    for (const reqItem of items) {
        const pid = Number(reqItem.productId);
        const qty = Math.floor(Number(reqItem.qty) || 0);
        if (!pid || qty <= 0) continue;

        const product = byId.get(pid);
        if (!product) {
            throw new Error(`Product #${pid} is no longer in the catalog.`);
        }
        if (!product.isAvailable) {
            throw new Error(`"${product.name}" is currently unavailable.`);
        }
        if (product.stock < qty) {
            throw new Error(`Only ${product.stock} left in stock for "${product.name}".`);
        }

        const lineTotal = Math.round(product.price * qty * 100) / 100;
        subtotal += lineTotal;
        verifiedItems.push({
            productId: product.id,
            name: product.name,
            category: product.category,
            emoji: product.emoji,
            unit: product.unit,
            price: product.price,
            qty,
            lineTotal
        });
    }

    if (verifiedItems.length === 0) {
        throw new Error("No valid items in order.");
    }

    subtotal = Math.round(subtotal * 100) / 100;
    const tax = Math.round(subtotal * 0.05 * 100) / 100; // 5% GST
    const total = Math.round((subtotal + tax) * 100) / 100;

    const codeSuffix = String(Math.floor(1000 + Math.random() * 9000));
    const timeTag = String(Date.now()).slice(-3);
    const orderCode = `GRV-${codeSuffix}${timeTag}`;

    // Decrement product stocks
    for (const line of verifiedItems) {
        await sql`
            UPDATE products
            SET stock = GREATEST(0, stock - ${line.qty}), updated_at = NOW()
            WHERE id = ${line.productId}
        `;
    }

    const allowedTypes = ["Pickup", "Delivery", "In-Store"];
    const safeType = allowedTypes.includes(orderType) ? orderType : "Pickup";

    const rows = await sql`
        INSERT INTO orders (
            order_code, customer_name, order_type, items, subtotal, tax, total, status, notes
        )
        VALUES (
            ${orderCode},
            ${String(customerName || "Walk-in Guest").trim().slice(0, 60) || "Walk-in Guest"},
            ${safeType},
            ${JSON.stringify(verifiedItems)}::jsonb,
            ${subtotal},
            ${tax},
            ${total},
            'Preparing',
            ${String(notes || "").trim().slice(0, 250)}
        )
        RETURNING *
    `;
    return formatOrderRow(rows[0]);
}

export async function listOrders(limit = 50) {
    const sql = getSql();
    if (!sql) return [];
    const safeLimit = Math.min(Math.max(1, Number(limit) || 50), 200);
    const rows = await sql`
        SELECT *
        FROM orders
        ORDER BY created_at DESC
        LIMIT ${safeLimit}
    `;
    return rows.map(formatOrderRow);
}

export async function updateOrderStatus(id, status) {
    const sql = getSql();
    if (!sql) throw new Error("Database not configured.");
    const allowed = ["Preparing", "Ready", "Completed", "Cancelled"];
    if (!allowed.includes(status)) {
        throw new Error(`Invalid status: ${status}`);
    }
    const rows = await sql`
        UPDATE orders
        SET status = ${status}
        WHERE id = ${Number(id)}
        RETURNING *
    `;
    return rows.length ? formatOrderRow(rows[0]) : null;
}

// ============================================
// AI CHAT HISTORY (NEON PERSISTENCE)
// ============================================

export async function listChatsFromDb(limit = 100) {
    const sql = getSql();
    if (!sql) return [];
    const safeLimit = Math.min(Math.max(1, Number(limit) || 100), 300);
    const rows = await sql`
        SELECT *
        FROM ai_history
        ORDER BY pinned DESC, updated_at DESC
        LIMIT ${safeLimit}
    `;
    return rows.map(formatChatRow);
}

export async function upsertChatInDb(chat) {
    const sql = getSql();
    if (!sql) return null;
    const id = String(chat.id || "").trim();
    if (!id) throw new Error("Chat id is required.");
    const title = String(chat.title || "New chat").trim().slice(0, 120) || "New chat";
    const messages = Array.isArray(chat.messages) ? chat.messages.slice(-120) : [];

    const rows = await sql`
        INSERT INTO ai_history (id, title, messages, pinned, locked, archived, project_id, updated_at)
        VALUES (
            ${id},
            ${title},
            ${JSON.stringify(messages)}::jsonb,
            ${Boolean(chat.pinned)},
            ${Boolean(chat.locked)},
            ${Boolean(chat.archived)},
            ${chat.projectId || null},
            NOW()
        )
        ON CONFLICT (id)
        DO UPDATE SET
            title = EXCLUDED.title,
            messages = EXCLUDED.messages,
            pinned = EXCLUDED.pinned,
            locked = EXCLUDED.locked,
            archived = EXCLUDED.archived,
            project_id = EXCLUDED.project_id,
            updated_at = NOW()
        RETURNING *
    `;
    return formatChatRow(rows[0]);
}

export async function deleteChatFromDb(id) {
    const sql = getSql();
    if (!sql) return false;
    const rows = await sql`DELETE FROM ai_history WHERE id = ${String(id)} RETURNING id`;
    return rows.length > 0;
}

// ============================================
// ADMIN DASHBOARD STATS
// ============================================

export async function getDashboardStats() {
    const sql = getSql();
    if (!sql) return null;

    const [prodStats] = await sql`
        SELECT
            COUNT(*)::int AS total_products,
            COUNT(*) FILTER (WHERE is_available = TRUE AND stock > 0)::int AS active_products,
            COUNT(*) FILTER (WHERE stock > 0 AND stock <= 12)::int AS low_stock,
            COUNT(*) FILTER (WHERE stock = 0 OR is_available = FALSE)::int AS out_of_stock,
            COUNT(DISTINCT category)::int AS categories,
            COALESCE(ROUND(AVG(price), 2), 0)::float AS avg_price
        FROM products
    `;

    const [orderStats] = await sql`
        SELECT
            COUNT(*)::int AS total_orders,
            COUNT(*) FILTER (WHERE status = 'Preparing')::int AS preparing_orders,
            COALESCE(ROUND(SUM(total) FILTER (WHERE status <> 'Cancelled'), 2), 0)::float AS revenue,
            COALESCE(ROUND(AVG(total) FILTER (WHERE status <> 'Cancelled'), 2), 0)::float AS avg_order_value
        FROM orders
    `;

    const [chatStats] = await sql`
        SELECT COUNT(*)::int AS total_chats FROM ai_history
    `;

    return {
        totalProducts: prodStats?.total_products || 0,
        activeProducts: prodStats?.active_products || 0,
        lowStock: prodStats?.low_stock || 0,
        outOfStock: prodStats?.out_of_stock || 0,
        categories: prodStats?.categories || 0,
        avgPrice: prodStats?.avg_price || 0,
        totalOrders: orderStats?.total_orders || 0,
        preparingOrders: orderStats?.preparing_orders || 0,
        revenue: orderStats?.revenue || 0,
        avgOrderValue: orderStats?.avg_order_value || 0,
        totalChats: chatStats?.total_chats || 0
    };
}
