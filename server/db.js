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
    },
    // ---- 18 ADDITIONAL ITEMS (TOTAL 36 PRODUCTS, 9 CATEGORIES) ----
    {
        name: "Biryani Feast Combo",
        category: "Combo Meals",
        price: 449,
        original_price: 530,
        unit: "bundle",
        stock: 18,
        emoji: "🍲",
        description: "Aged Basmati Rice 1 kg, Biryani Masala, Fresh Mint, Ghee 200ml & Curd 500g.",
        badge: "Chef Pick",
        is_featured: true,
        is_available: true
    },
    {
        name: "Ooty Baby Potatoes",
        category: "Fresh Produce",
        price: 46,
        original_price: 58,
        unit: "kg",
        stock: 65,
        emoji: "🥔",
        description: "Creamy farm-fresh baby potatoes perfect for dum aloo and crispy roast.",
        badge: "Fresh",
        is_featured: false,
        is_available: true
    },
    {
        name: "Fresh Green Broccoli",
        category: "Fresh Produce",
        price: 78,
        original_price: 95,
        unit: "piece",
        stock: 26,
        emoji: "🥦",
        description: "Crunchy nutrient-rich broccoli florets ideal for stir-fry and pasta.",
        badge: "Organic",
        is_featured: false,
        is_available: true
    },
    {
        name: "Shimla Crisp Apples",
        category: "Fresh Produce",
        price: 179,
        original_price: 220,
        unit: "kg",
        stock: 38,
        emoji: "🍎",
        description: "Naturally sweet Himalayan apples packed with crunch and fibre.",
        badge: "Bestseller",
        is_featured: false,
        is_available: true
    },
    {
        name: "Pure Desi Cow Ghee",
        category: "Dairy & Eggs",
        price: 345,
        original_price: 399,
        unit: "500ml jar",
        stock: 24,
        emoji: "🧈",
        description: "Aromatic golden bilona cow ghee for dosa, pongal, and festive sweets.",
        badge: "Pure",
        is_featured: false,
        is_available: true
    },
    {
        name: "Salted Table Butter",
        category: "Dairy & Eggs",
        price: 58,
        original_price: 62,
        unit: "100g",
        stock: 52,
        emoji: "🧈",
        description: "Creamy classic salted butter for toast, parathas, and baking.",
        badge: null,
        is_featured: false,
        is_available: true
    },
    {
        name: "Chakki Fresh Atta",
        category: "Pantry & Grains",
        price: 249,
        original_price: 295,
        unit: "5 kg bag",
        stock: 40,
        emoji: "🌾",
        description: "100% MP whole wheat stone-ground flour for soft fluffy chapatis.",
        badge: "Bestseller",
        is_featured: false,
        is_available: true
    },
    {
        name: "White Chickpeas (Kabuli Chana)",
        category: "Pantry & Grains",
        price: 142,
        original_price: 168,
        unit: "kg",
        stock: 35,
        emoji: "🧆",
        description: "Large protein-packed chickpeas for rich chole, hummus, and salads.",
        badge: "High Protein",
        is_featured: false,
        is_available: true
    },
    {
        name: "Idli & Dosa Batter",
        category: "Bakery & Breakfast",
        price: 62,
        original_price: 75,
        unit: "1 kg pack",
        stock: 34,
        emoji: "🥞",
        description: "Stone-ground naturally fermented batter for fluffy idlis & crispy dosas.",
        badge: "Fresh",
        is_featured: false,
        is_available: true
    },
    {
        name: "Crunchy Peanut Butter",
        category: "Bakery & Breakfast",
        price: 215,
        original_price: 260,
        unit: "500g jar",
        stock: 29,
        emoji: "🥜",
        description: "Zero added sugar roasted peanut spread with 30g protein per 100g.",
        badge: "Popular",
        is_featured: false,
        is_available: true
    },
    {
        name: "Dark Chocolate Almonds",
        category: "Snacks & Drinks",
        price: 189,
        original_price: 230,
        unit: "150g",
        stock: 27,
        emoji: "🍫",
        description: "California roasted almonds coated in rich 70% dark cocoa.",
        badge: "Hot Deal",
        is_featured: false,
        is_available: true
    },
    {
        name: "Salted Banana Chips",
        category: "Snacks & Drinks",
        price: 75,
        original_price: 90,
        unit: "200g",
        stock: 46,
        emoji: "🍟",
        description: "Authentic Kerala coconut-oil crisped nendran banana wafers.",
        badge: null,
        is_featured: false,
        is_available: true
    },
    {
        name: "Salem Turmeric Powder",
        category: "Spices & Masalas",
        price: 64,
        original_price: 78,
        unit: "200g",
        stock: 60,
        emoji: "🧂",
        description: "High-curcumin aromatic haldi powder freshly milled without fillers.",
        badge: "Pure",
        is_featured: false,
        is_available: true
    },
    {
        name: "Guntur Red Chilli Powder",
        category: "Spices & Masalas",
        price: 88,
        original_price: 105,
        unit: "200g",
        stock: 54,
        emoji: "🌶️",
        description: "Vibrant spicy Guntur mirchi powder for authentic South & North curries.",
        badge: "Hot Deal",
        is_featured: false,
        is_available: true
    },
    {
        name: "Royal Garam Masala",
        category: "Spices & Masalas",
        price: 92,
        original_price: 110,
        unit: "100g",
        stock: 45,
        emoji: "✨",
        description: "Slow-roasted blend of 12 whole spices including cardamom, clove & mace.",
        badge: "Chef Pick",
        is_featured: false,
        is_available: true
    },
    {
        name: "Cold-Pressed Orange Juice",
        category: "Beverages & Juices",
        price: 120,
        original_price: 145,
        unit: "1 litre",
        stock: 30,
        emoji: "🍊",
        description: "100% pure Valencia orange juice with zero added sugar or preservatives.",
        badge: "Fresh",
        is_featured: false,
        is_available: true
    },
    {
        name: "Tender Coconut Water",
        category: "Beverages & Juices",
        price: 45,
        original_price: 55,
        unit: "330ml can",
        stock: 50,
        emoji: "🥥",
        description: "Naturally hydrating electrolyte-rich young coconut water.",
        badge: "Popular",
        is_featured: false,
        is_available: true
    },
    {
        name: "Lemon Dishwash Liquid",
        category: "Household & Care",
        price: 135,
        original_price: 165,
        unit: "750ml bottle",
        stock: 42,
        emoji: "🧴",
        description: "Grease-cutting fresh lemon formula gentle on hands and tough on oil.",
        badge: "Essential",
        is_featured: false,
        is_available: true
    },
    // ---- Batch 3: 18 More Products (2 per category across all 9 categories) ----
    {
        name: "South Indian Breakfast Combo",
        category: "Combo Meals",
        price: 279,
        original_price: 349,
        unit: "bundle",
        stock: 22,
        emoji: "🍽️",
        description: "1 kg Idli/Dosa Batter, 200 g Filter Coffee, Fresh Coconut & Sambar Dal combo.",
        badge: "Combo Deal",
        is_featured: true,
        is_available: true
    },
    {
        name: "Quick 15-Min Pasta Dinner Kit",
        category: "Combo Meals",
        price: 245,
        original_price: 299,
        unit: "kit",
        stock: 18,
        emoji: "🍝",
        description: "Penne pasta, herb tomato sauce, olive oil sachet & shredded cheese ready in 15 mins.",
        badge: "Chef Pick",
        is_featured: false,
        is_available: true
    },
    {
        name: "Fresh Baby Spinach (Palak)",
        category: "Fresh Produce",
        price: 28,
        original_price: 38,
        unit: "250g bunch",
        stock: 55,
        emoji: "🥬",
        description: "Tender iron-rich green spinach leaves harvested fresh every morning.",
        badge: "Fresh",
        is_featured: false,
        is_available: true
    },
    {
        name: "Sweet Alphonso Mangoes",
        category: "Fresh Produce",
        price: 299,
        original_price: 380,
        unit: "1 kg",
        stock: 28,
        emoji: "🥭",
        description: "Naturally ripened Ratnagiri Alphonso mangoes rich in aroma and sweetness.",
        badge: "Seasonal",
        is_featured: true,
        is_available: true
    },
    {
        name: "Mozzarella Shredded Cheese",
        category: "Dairy & Eggs",
        price: 142,
        original_price: 175,
        unit: "200g pack",
        stock: 36,
        emoji: "🧀",
        description: "Perfectly stretchy pizza and pasta cheese blend with rich creamy melt.",
        badge: "Bestseller",
        is_featured: false,
        is_available: true
    },
    {
        name: "Natural Greek Yogurt",
        category: "Dairy & Eggs",
        price: 95,
        original_price: 115,
        unit: "400g tub",
        stock: 30,
        emoji: "🍦",
        description: "Thick strained high-protein unsweetened yogurt great for bowls and smoothies.",
        badge: "High Protein",
        is_featured: false,
        is_available: true
    },
    {
        name: "Green Moong Dal (Split)",
        category: "Pantry & Grains",
        price: 129,
        original_price: 158,
        unit: "1 kg",
        stock: 48,
        emoji: "🫘",
        description: "Unpolished protein-rich split moong dal ideal for khichdi, tadka, and dosa.",
        badge: "Organic",
        is_featured: false,
        is_available: true
    },
    {
        name: "Extra Virgin Olive Oil",
        category: "Pantry & Grains",
        price: 499,
        original_price: 649,
        unit: "500ml bottle",
        stock: 24,
        emoji: "🫒",
        description: "First cold-pressed Mediterranean olive oil for salads, pasta, and healthy sautés.",
        badge: "Premium",
        is_featured: false,
        is_available: true
    },
    {
        name: "Raw Wildflower Honey",
        category: "Bakery & Breakfast",
        price: 215,
        original_price: 270,
        unit: "500g jar",
        stock: 34,
        emoji: "🍯",
        description: "Pure unprocessed golden honey rich in antioxidants with floral sweetness.",
        badge: "Pure",
        is_featured: false,
        is_available: true
    },
    {
        name: "Whole Wheat Burger Buns",
        category: "Bakery & Breakfast",
        price: 48,
        original_price: 58,
        unit: "4 pcs pack",
        stock: 32,
        emoji: "🍔",
        description: "Soft freshly baked sesame-topped whole wheat buns for homemade burgers.",
        badge: "Fresh",
        is_featured: false,
        is_available: true
    },
    {
        name: "Peri-Peri Baked Cashews",
        category: "Snacks & Drinks",
        price: 199,
        original_price: 249,
        unit: "150g jar",
        stock: 35,
        emoji: "🥜",
        description: "Crunchy slow-roasted whole cashews tossed in tangy spicy peri-peri seasoning.",
        badge: "Hot Deal",
        is_featured: false,
        is_available: true
    },
    {
        name: "Classic Salted Kettle Chips",
        category: "Snacks & Drinks",
        price: 65,
        original_price: 80,
        unit: "120g pack",
        stock: 60,
        emoji: "🥔",
        description: "Thick-cut crispy kettle-cooked potato chips dusted with flaky sea salt.",
        badge: "Crunchy",
        is_featured: false,
        is_available: true
    },
    {
        name: "Whole Green Cardamom (Elaichi)",
        category: "Spices & Masalas",
        price: 189,
        original_price: 235,
        unit: "50g pack",
        stock: 40,
        emoji: "🌿",
        description: "Bold aromatic Idukki green cardamom pods ideal for masala chai, biryani & sweets.",
        badge: "Aromatic",
        is_featured: false,
        is_available: true
    },
    {
        name: "Kashmiri Saffron Strands",
        category: "Spices & Masalas",
        price: 349,
        original_price: 420,
        unit: "1g box",
        stock: 20,
        emoji: "🌺",
        description: "Hand-picked Mongra saffron strands for golden color and rich flavor in kheer & pulao.",
        badge: "Premium",
        is_featured: false,
        is_available: true
    },
    {
        name: "Himalayan Green Tea Bags",
        category: "Beverages & Juices",
        price: 159,
        original_price: 199,
        unit: "25 bags",
        stock: 44,
        emoji: "🍵",
        description: "Crisp whole-leaf green tea rich in natural antioxidants for calm daily energy.",
        badge: "Wellness",
        is_featured: false,
        is_available: true
    },
    {
        name: "Real Mango Fruit Nectar",
        category: "Beverages & Juices",
        price: 89,
        original_price: 110,
        unit: "1 litre",
        stock: 48,
        emoji: "🥤",
        description: "Thick chilled Alphonso mango beverage loved by kids and families.",
        badge: "Popular",
        is_featured: false,
        is_available: true
    },
    {
        name: "Lavender Floor Cleaner",
        category: "Household & Care",
        price: 165,
        original_price: 210,
        unit: "1 litre",
        stock: 38,
        emoji: "🧹",
        description: "Disinfectant floral surface cleaner that leaves tiles sparkling and fresh.",
        badge: "Value Pack",
        is_featured: false,
        is_available: true
    },
    {
        name: "Liquid Laundry Detergent",
        category: "Household & Care",
        price: 249,
        original_price: 310,
        unit: "1 litre",
        stock: 34,
        emoji: "🫧",
        description: "Color-safe enzyme wash liquid suitable for both front-load and top-load machines.",
        badge: "Bestseller",
        is_featured: false,
        is_available: true
    }
];

const SEED_COUPONS = [
    {
        code: "FRESH10",
        description: "10% OFF orders above ₹199 (max ₹100)",
        discount_type: "percent",
        discount_value: 10,
        min_order: 199,
        max_discount: 100,
        is_active: true
    },
    {
        code: "SAVE50",
        description: "Flat ₹50 OFF orders above ₹499",
        discount_type: "flat",
        discount_value: 50,
        min_order: 499,
        max_discount: 50,
        is_active: true
    },
    {
        code: "WELCOME15",
        description: "15% OFF first basket above ₹299 (max ₹150)",
        discount_type: "percent",
        discount_value: 15,
        min_order: 299,
        max_discount: 150,
        is_active: true
    }
];

function formatProductRow(row) {
    if (!row) return null;
    return {
        id: Number(row.id),
        productCode: row.product_code || `GM-${String(row.id).padStart(3, "0")}`,
        name: row.name,
        category: row.category,
        subcategory: row.subcategory || "",
        brand: row.brand || "",
        variant: row.variant || "",
        price: row.price !== null && row.price !== undefined ? Number(row.price) : null,
        originalPrice: row.original_price !== null && row.original_price !== undefined ? Number(row.original_price) : null,
        unit: row.unit || "",
        stock: row.stock !== null && row.stock !== undefined ? Number(row.stock) : null,
        emoji: row.emoji || "",
        imageUrl: row.image_url || "",
        description: row.description || "",
        badge: row.badge || "",
        rating: row.rating !== null && row.rating !== undefined ? Number(row.rating) : null,
        reviewCount: Number(row.review_count || 0),
        isBestseller: Boolean(row.is_bestseller),
        isNewArrival: Boolean(row.is_new_arrival),
        isFeatured: Boolean(row.is_featured),
        isAvailable: Boolean(row.is_available),
        createdAt: row.created_at,
        updatedAt: row.updated_at
    };
}

function formatOrderRow(row) {
    if (!row) return null;
    const tax = Number(row.tax || 0);
    return {
        id: Number(row.id),
        orderCode: row.order_code,
        invoiceNumber: row.invoice_number || `INV-${String(row.id).padStart(4, "0")}`,
        customerName: row.customer_name,
        customerPhone: row.customer_phone || "",
        orderType: row.order_type,
        paymentMethod: row.payment_method || "UPI",
        couponCode: row.coupon_code || "",
        discountAmount: Number(row.discount_amount || 0),
        items: Array.isArray(row.items) ? row.items : [],
        subtotal: Number(row.subtotal),
        tax,
        total: Number(row.total),
        status: row.status,
        notes: row.notes || "",
        createdAt: row.created_at
    };
}

function formatCouponRow(row) {
    if (!row) return null;
    return {
        id: Number(row.id),
        code: row.code,
        description: row.description || "",
        discountType: row.discount_type,
        discountValue: Number(row.discount_value),
        minOrder: Number(row.min_order || 0),
        maxDiscount: row.max_discount !== null && row.max_discount !== undefined ? Number(row.max_discount) : null,
        isActive: Boolean(row.is_active),
        usageCount: Number(row.usage_count || 0),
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
            brand TEXT DEFAULT 'GrocerMind Fresh',
            subcategory TEXT DEFAULT '',
            rating NUMERIC(2, 1) DEFAULT 4.5,
            review_count INTEGER DEFAULT 0,
            is_bestseller BOOLEAN NOT NULL DEFAULT FALSE,
            is_new_arrival BOOLEAN NOT NULL DEFAULT FALSE,
            is_featured BOOLEAN NOT NULL DEFAULT FALSE,
            is_available BOOLEAN NOT NULL DEFAULT TRUE,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `;

    // Safe migrations for richer Indian supermarket catalog metadata (never invent prices/stock!)
    await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS product_code TEXT`;
    await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS brand TEXT DEFAULT ''`;
    await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS variant TEXT DEFAULT ''`;
    await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS subcategory TEXT DEFAULT ''`;
    await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS rating NUMERIC(2, 1)`;
    await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS review_count INTEGER DEFAULT 0`;
    await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS is_bestseller BOOLEAN NOT NULL DEFAULT FALSE`;
    await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS is_new_arrival BOOLEAN NOT NULL DEFAULT FALSE`;
    await sql`ALTER TABLE products ALTER COLUMN price DROP NOT NULL`;
    await sql`ALTER TABLE products ALTER COLUMN stock DROP NOT NULL`;

    await sql`
        CREATE TABLE IF NOT EXISTS customer_users (
            id SERIAL PRIMARY KEY,
            full_name TEXT NOT NULL,
            username TEXT UNIQUE NOT NULL,
            email TEXT DEFAULT '',
            phone TEXT DEFAULT '',
            password_hash TEXT NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            last_login_at TIMESTAMPTZ
        )
    `;

    await sql`
        CREATE TABLE IF NOT EXISTS orders (
            id SERIAL PRIMARY KEY,
            order_code TEXT UNIQUE NOT NULL,
            invoice_number TEXT,
            customer_name TEXT NOT NULL DEFAULT 'Walk-in Guest',
            customer_phone TEXT DEFAULT '',
            order_type TEXT NOT NULL DEFAULT 'Pickup',
            payment_method TEXT NOT NULL DEFAULT 'UPI',
            coupon_code TEXT DEFAULT '',
            discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
            items JSONB NOT NULL DEFAULT '[]'::jsonb,
            subtotal NUMERIC(10, 2) NOT NULL,
            tax NUMERIC(10, 2) NOT NULL DEFAULT 0,
            total NUMERIC(10, 2) NOT NULL,
            status TEXT NOT NULL DEFAULT 'Recorded',
            notes TEXT DEFAULT '',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `;

    // Safe migrations for existing orders table
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS invoice_number TEXT`;
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_phone TEXT DEFAULT ''`;
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method TEXT NOT NULL DEFAULT 'UPI'`;
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_code TEXT DEFAULT ''`;
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0`;
    await sql`ALTER TABLE orders DROP COLUMN IF EXISTS cgst`;
    await sql`ALTER TABLE orders DROP COLUMN IF EXISTS sgst`;

    await sql`
        CREATE TABLE IF NOT EXISTS coupons (
            id SERIAL PRIMARY KEY,
            code TEXT UNIQUE NOT NULL,
            description TEXT DEFAULT '',
            discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'flat')),
            discount_value NUMERIC(10, 2) NOT NULL CHECK (discount_value > 0),
            min_order NUMERIC(10, 2) NOT NULL DEFAULT 0,
            max_discount NUMERIC(10, 2),
            is_active BOOLEAN NOT NULL DEFAULT TRUE,
            usage_count INTEGER NOT NULL DEFAULT 0,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `;

    await sql`
        CREATE TABLE IF NOT EXISTS invoices (
            id SERIAL PRIMARY KEY,
            invoice_number TEXT UNIQUE NOT NULL,
            order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
            customer_name TEXT NOT NULL DEFAULT 'Walk-in Guest',
            customer_phone TEXT DEFAULT '',
            payment_method TEXT NOT NULL DEFAULT 'UPI',
            subtotal NUMERIC(10, 2) NOT NULL,
            discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
            grand_total NUMERIC(10, 2) NOT NULL,
            issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `;
    await sql`ALTER TABLE invoices DROP COLUMN IF EXISTS cgst`;
    await sql`ALTER TABLE invoices DROP COLUMN IF EXISTS sgst`;

    await sql`
        CREATE TABLE IF NOT EXISTS payment_sessions (
            id TEXT PRIMARY KEY,
            status TEXT NOT NULL DEFAULT 'PENDING',
            customer_name TEXT NOT NULL DEFAULT 'Walk-in Guest',
            customer_phone TEXT DEFAULT '',
            order_type TEXT NOT NULL DEFAULT 'Pickup',
            payment_method TEXT NOT NULL DEFAULT 'UPI',
            coupon_code TEXT DEFAULT '',
            notes TEXT DEFAULT '',
            items JSONB NOT NULL DEFAULT '[]'::jsonb,
            subtotal NUMERIC(10, 2) NOT NULL,
            discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
            tax NUMERIC(10, 2) NOT NULL DEFAULT 0,
            total NUMERIC(10, 2) NOT NULL,
            order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
            invoice_number TEXT,
            paid_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `;
    await sql`ALTER TABLE payment_sessions DROP COLUMN IF EXISTS cgst`;
    await sql`ALTER TABLE payment_sessions DROP COLUMN IF EXISTS sgst`;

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

    // Auto-seeding is paused so the store stays empty until new products are added.
    // Set ENABLE_PRODUCT_SEED=true to re-seed the starter SEED_PRODUCTS catalog.
    if (process.env.ENABLE_PRODUCT_SEED === "true") {
        let addedProducts = 0;
        for (const p of SEED_PRODUCTS) {
            const inserted = await sql`
                INSERT INTO products (
                    name, category, price, original_price, unit, stock,
                    emoji, description, badge, is_featured, is_available
                )
                SELECT
                    ${p.name}, ${p.category}, ${p.price}, ${p.original_price},
                    ${p.unit}, ${p.stock}, ${p.emoji}, ${p.description},
                    ${p.badge || ""}, ${p.is_featured}, ${p.is_available}
                WHERE NOT EXISTS (
                    SELECT 1 FROM products WHERE LOWER(name) = LOWER(${p.name})
                )
                RETURNING id
            `;
            if (inserted.length > 0) addedProducts++;
        }
        if (addedProducts > 0) {
            console.log(`[db] Seeded ${addedProducts} new product(s) into Neon`);
        }
    }

    // Seed promo coupons if missing
    for (const c of SEED_COUPONS) {
        await sql`
            INSERT INTO coupons (code, description, discount_type, discount_value, min_order, max_discount, is_active)
            VALUES (${c.code}, ${c.description}, ${c.discount_type}, ${c.discount_value}, ${c.min_order}, ${c.max_discount}, ${c.is_active})
            ON CONFLICT (code) DO NOTHING
        `;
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

const SEARCH_STOP_WORDS = new Set([
    "a", "an", "the", "for", "of", "in", "on", "to", "is", "me", "my", "with", "and",
    "need", "want", "buy", "get", "price", "cost", "rate", "how", "much", "please", "pls",
    "kg", "kgs", "g", "gm", "gms", "gram", "grams", "l", "ltr", "litre", "liter", "litres", "liters",
    "ml", "pack", "packs", "packet", "packets", "pcs", "pc", "piece", "pieces", "nos", "no",
    "bottle", "bottles", "box", "boxes", "jar", "jars", "tin", "tins", "can", "cans",
    "bag", "bags", "roll", "rolls", "bunch", "dozen", "dz", "small", "big", "large", "medium",
    "fresh", "pure", "organic", "natural", "extra", "regular", "normal", "standard"
]);

const GENERIC_MODIFIER_WORDS = new Set([
    "powder", "oil", "dal", "rice", "cleaner", "liquid", "soap", "wash", "bar", "gel",
    "paste", "brush", "cream", "lotion", "spray", "mix", "masala", "seed", "seeds",
    "leaf", "leaves", "flour", "atta", "sugar", "salt", "salted", "free", "dark",
    "light", "lite", "sweet", "spicy", "classic", "original", "plain", "special",
    "premium", "india", "indias", "indian", "style", "american", "good", "day",
    "green", "black", "red", "white", "yellow", "brown", "blue", "pink", "purple",
    "dry", "raw", "whole", "split", "roasted", "instant", "frozen", "soft", "hard",
    "care", "baby", "bath", "hair", "face", "body", "hand", "floor", "toilet",
    "dish", "paper", "cups", "cup", "pad", "pads", "chips", "water", "tea", "milk"
]);

const EXACT_CATALOG_ALIASES = {
    "haldi": "Turmeric Powder",
    "haldi powder": "Turmeric Powder",
    "turmeric": "Turmeric Powder",
    "mirchi powder": "Chilli Powder",
    "red chilli powder": "Chilli Powder",
    "lal mirch": "Chilli Powder",
    "lal mirch powder": "Chilli Powder",
    "chili powder": "Chilli Powder",
    "red chili powder": "Chilli Powder",
    "dhania powder": "Coriander Powder",
    "dhaniya powder": "Coriander Powder",
    "jeera": "Cumin",
    "cumin seeds": "Cumin",
    "cumin powder": "Cumin",
    "rai": "Mustard Seeds",
    "sarson": "Mustard Seeds",
    "mustard": "Mustard Seeds",
    "black pepper": "Pepper",
    "pepper powder": "Pepper",
    "kala chana": "Black Chickpeas",
    "chana": "Chana Dal",
    "bengal gram": "Chana Dal",
    "toor": "Toor Dal",
    "arhar dal": "Toor Dal",
    "thuvaram paruppu": "Toor Dal",
    "urad": "Urad Dal",
    "black gram": "Urad Dal",
    "moong": "Moong Dal",
    "green moong": "Green Gram",
    "green moong dal": "Green Gram",
    "whole moong": "Green Gram",
    "masoor": "Masoor Dal",
    "kidney beans": "Rajma",
    "kidney bean": "Rajma",
    "gingelly oil": "Sesame Oil",
    "til oil": "Sesame Oil",
    "nalla ennai": "Sesame Oil",
    "peanut oil": "Groundnut Oil",
    "ground nut oil": "Groundnut Oil",
    "finger millet": "Ragi",
    "ragi flour": "Ragi",
    "eggplant": "Brinjal",
    "aubergine": "Brinjal",
    "okra": "Ladies Finger",
    "bhindi": "Ladies Finger",
    "lady finger": "Ladies Finger",
    "ladyfinger": "Ladies Finger",
    "bell pepper": "Capsicum",
    "dahi": "Curd",
    "curds": "Curd",
    "bathing soap": "Bath Soap",
    "whole wheat flour": "Wheat",
    "wheat flour": "Wheat",
    "atta": "Wheat",
    "ponni": "Ponni Rice",
    "sona masoori": "Sona Masoori Rice",
    "basmati": "Basmati Rice",
    "coriander": "Coriander Powder",
    "scrub": "Scrub Pad",
    "scrubber": "Scrub Pad",
    "sponge": "Scrub Pad",
    "steel scrubber": "Scrub Pad",
    "dishwash": "Dishwash Liquid",
    "dishwashing liquid": "Dishwash Liquid",
    "dishwash gel": "Dishwash Liquid",
    "washing powder": "Detergent",
    "detergent powder": "Detergent",
    "liquid detergent": "Detergent",
    "laundry detergent": "Detergent",
    "fabric conditioner": "Fabric Softener",
    "aluminum foil": "Aluminium Foil",
    "kitchen foil": "Aluminium Foil",
    "tissue": "Tissue Paper",
    "tissues": "Tissue Paper",
    "facial tissue": "Tissue Paper",
    "garbage bag": "Garbage Bags",
    "trash bag": "Garbage Bags",
    "trash bags": "Garbage Bags",
    "bin bag": "Garbage Bags",
    "bin bags": "Garbage Bags",
    "matches": "Matchbox",
    "match box": "Matchbox",
    "semiaya": "Vermicelli",
    "semiya": "Vermicelli",
    "seviyan": "Vermicelli",
    "maggi noodles": "Maggi",
    "instant noodles": "Maggi",
    "noodles": "Maggi",
    "soft drink": "Soft Drinks",
    "cold drink": "Soft Drinks",
    "energy drink": "Energy Drinks",
    "water bottle": "Packaged Water",
    "mineral water": "Packaged Water",
    "biscuit": "Biscuits",
    "cookie": "Cookies",
    "chocolate": "Chocolates",
    "candy": "Candies",
    "diaper": "Baby Diapers",
    "diapers": "Baby Diapers",
    "wipes": "Baby Wipes",
    "deo": "Deodorant",
    "perfume": "Deodorant",
    "soap": "Bath Soap",
    "toilet cleaning liquid": "Toilet Cleaner",
    "floor cleaning liquid": "Floor Cleaner",
    "tea powder": "Tea",
    "coffee powder": "Coffee",
    "cooking oil": "Sunflower Oil",
    "sunflower": "Sunflower Oil",
    "groundnut": "Groundnut Oil",
    "coconut oil": "Coconut Oil",
    "sesame": "Sesame Oil",
    "gingelly": "Sesame Oil",
    "pottukadalai": "Chana Dal",
    "kala": "Black Chickpeas"
};

const SEARCH_SYNONYMS = {
    veggies: ["produce", "vegetable", "vegetables", "veg"],
    veggie: ["produce", "vegetable", "vegetables", "veg"],
    veg: ["produce", "vegetable", "vegetables"],
    vegetables: ["produce", "veg"],
    fruits: ["produce", "fruit"],
    fruit: ["produce", "fruits"],
    promo: ["badge", "deal", "offer"],
    offer: ["deal", "badge"],
    masala: ["spice", "spices"],
    spices: ["masala"]
};

function normalizeSearchText(value) {
    return String(value || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/['’`]/g, "")
        .replace(/[^a-z0-9\s-]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function escapeRegex(s) {
    return String(s || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasWholeWord(text, word) {
    if (!text || !word) return false;
    return new RegExp(`\\b${escapeRegex(word)}\\b`).test(text);
}

function singularizeWord(word) {
    if (word.length <= 3) return word;
    if (word.endsWith("ies") && word.length > 4) return word.slice(0, -3) + "y";
    if (word.endsWith("oes") && word.length > 4) return word.slice(0, -2);
    if (word.endsWith("es") && (word.endsWith("shes") || word.endsWith("ches") || word.endsWith("xes") || word.endsWith("ses"))) {
        return word.slice(0, -2);
    }
    if (word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
    return word;
}

function tokensRoughlyEqual(a, b) {
    if (!a || !b) return false;
    if (a === b) return true;
    return singularizeWord(a) === singularizeWord(b);
}

function cleanQueryVariants(rawQuery) {
    const raw = String(rawQuery || "").trim();
    if (!raw) return [];
    const variants = [];
    const add = (v) => {
        const n = normalizeSearchText(v).replace(/-/g, " ").replace(/\s+/g, " ").trim();
        if (n && !variants.includes(n)) variants.push(n);
    };
    const addSplit = (s) => {
        for (const part of String(s || "").split(/\s*\/\s*|\s+or\s+/i)) {
            if (part.trim()) add(part);
        }
    };
    // Full query without parentheticals first (splitting on "/" / "or"), then parenthetical contents
    const withoutParens = raw.replace(/\([^)]*\)/g, " ").trim();
    if (withoutParens) {
        add(withoutParens);
        addSplit(withoutParens);
    }
    const parenMatches = raw.match(/\(([^)]+)\)/g) || [];
    for (const pm of parenMatches) {
        const inner = pm.slice(1, -1);
        add(inner);
        addSplit(inner);
    }
    add(raw);
    return variants;
}

const PRODUCT_CACHE_TTL_MS = 30_000;
let _productCache = null;
let _productCacheAt = 0;

export function invalidateProductCache() {
    _productCache = null;
    _productCacheAt = 0;
}

async function getAllProductsCached() {
    const sql = getSql();
    if (!sql) return [];
    if (_productCache && Date.now() - _productCacheAt < PRODUCT_CACHE_TTL_MS) {
        return _productCache;
    }
    const rows = await sql`
        SELECT *
        FROM products
        ORDER BY
            CASE category
                WHEN 'Fruits' THEN 1
                WHEN 'Vegetables' THEN 2
                WHEN 'Rice & Grains' THEN 3
                WHEN 'Dals & Pulses' THEN 4
                WHEN 'Oils & Ghee' THEN 5
                WHEN 'Spices & Masala' THEN 6
                WHEN 'Dairy Products' THEN 7
                WHEN 'Bakery' THEN 8
                WHEN 'Snacks' THEN 9
                WHEN 'Chocolates' THEN 10
                WHEN 'Beverages' THEN 11
                WHEN 'Frozen Foods' THEN 12
                WHEN 'Ready-to-Cook' THEN 13
                WHEN 'Personal Care' THEN 14
                WHEN 'Household Cleaning' THEN 15
                WHEN 'Baby Care' THEN 16
                WHEN 'Kitchen Essentials' THEN 17
                ELSE 99
            END ASC,
            COALESCE(product_code, ''),
            id ASC
    `;
    _productCache = rows.map(formatProductRow);
    _productCacheAt = Date.now();
    return _productCache;
}

export async function listProducts({ search = "", category = "", availableOnly = false, maxPrice = null } = {}) {
    const allProducts = await getAllProductsCached();
    const qRaw = String(search || "").trim().toLowerCase();
    const q = normalizeSearchText(qRaw);
    const cat = String(category || "").trim().toLowerCase();
    const tokens = q
        .replace(/-/g, " ")
        .split(/\s+/)
        .filter(t => t.length >= 2 && !SEARCH_STOP_WORDS.has(t));

    const filtered = allProducts
        .filter(p => {
            if (availableOnly && (!p.isAvailable || (p.stock !== null && p.stock !== undefined && p.stock <= 0))) return false;
            if (cat && cat !== "all" && p.category.toLowerCase() !== cat) return false;
            if (typeof maxPrice === "number" && !Number.isNaN(maxPrice) && p.price !== null && p.price > maxPrice) return false;
            return true;
        });

    if (!q) return filtered;

    const scored = filtered
        .map(p => {
            const nameL = normalizeSearchText(p.name).replace(/-/g, " ");
            const catL = normalizeSearchText(p.category).replace(/-/g, " ");
            const subcatL = normalizeSearchText(p.subcategory).replace(/-/g, " ");
            const brandL = normalizeSearchText(p.brand).replace(/-/g, " ");
            const variantL = normalizeSearchText(p.variant).replace(/-/g, " ");
            const codeL = normalizeSearchText(p.productCode);
            const badgeL = normalizeSearchText(p.badge).replace(/-/g, " ");
            const descL = normalizeSearchText(p.description).replace(/-/g, " ");
            const qFlat = q.replace(/-/g, " ");
            const hay = `${codeL} ${brandL} ${nameL} ${variantL} ${catL} ${subcatL} ${badgeL} ${descL}`.trim();

            let score = 0;
            if (codeL && codeL === q) score += 200;
            if (nameL === qFlat) score += 180;
            else if (nameL === qFlat.replace(/s$/, "") || singularizeWord(nameL) === singularizeWord(qFlat)) score += 160;
            else if (brandL && variantL && `${brandL} ${variantL}` === qFlat) score += 170;

            if (hasWholeWord(nameL, qFlat)) score += 90;
            else if (qFlat.length >= 4 && nameL.includes(qFlat)) score += 45;
            if (brandL && hasWholeWord(brandL, qFlat)) score += 65;
            if (variantL && hasWholeWord(variantL, qFlat)) score += 55;
            if (badgeL && hasWholeWord(badgeL, qFlat)) score += 50;

            let matchedTokCount = 0;
            for (const tok of tokens) {
                if (codeL && codeL.includes(tok)) { score += 35; matchedTokCount++; }
                else if (hasWholeWord(nameL, tok) || hasWholeWord(nameL, singularizeWord(tok))) { score += 30; matchedTokCount++; }
                else if (hasWholeWord(brandL, tok)) { score += 24; matchedTokCount++; }
                else if (hasWholeWord(variantL, tok)) { score += 22; matchedTokCount++; }
                else if (hasWholeWord(badgeL, tok)) { score += 20; matchedTokCount++; }
                else if (hasWholeWord(catL, tok) || hasWholeWord(subcatL, tok)) { score += 12; matchedTokCount++; }
                else if (tok.length >= 4 && nameL.includes(tok)) { score += 10; matchedTokCount++; }
                else if (hasWholeWord(descL, tok)) { score += 6; }
                else {
                    const syns = SEARCH_SYNONYMS[tok] || [];
                    if (syns.some(s => hasWholeWord(hay, s))) score += 8;
                }
            }
            if (tokens.length > 0 && matchedTokCount === tokens.length) score += 35;

            return { product: p, score };
        })
        .filter(entry => entry.score > 0)
        .sort((a, b) => b.score - a.score);

    return scored.map(entry => entry.product);
}

// Strict high-confidence matcher for AI chat cart / order tools!
// Prevents false positives like "sugar" -> "Amul Sugar Free Dark Chocolate",
// "salt" -> "Lay's India's Classic Salted", "washing powder" -> "Turmeric Powder",
// "washing bar" -> "Barley", or unmatched items silently inflating quantities.
export async function findStrictCatalogMatch(query, { availableOnly = false } = {}) {
    const raw = String(query || "").trim();
    if (!raw) return null;
    const allProducts = await getAllProductsCached();
    const candidates = availableOnly
        ? allProducts.filter(p => p.isAvailable && (p.stock === null || p.stock === undefined || p.stock > 0))
        : allProducts;
    if (candidates.length === 0) return null;

    const variants = cleanQueryVariants(raw);
    if (variants.length === 0) return null;

    // Pass 1: Exact code, exact name, singular/plural exact name, or exact alias
    for (const v of variants) {
        const vNoStop = v.split(/\s+/).filter(t => t && !SEARCH_STOP_WORDS.has(t)).join(" ") || v;
        const vSingular = vNoStop.split(/\s+/).map(singularizeWord).join(" ");

        // Exact product code match
        const codeMatch = candidates.find(p => normalizeSearchText(p.productCode).replace(/-/g, " ") === v);
        if (codeMatch) return codeMatch;

        // Exact alias match
        const aliasTarget = EXACT_CATALOG_ALIASES[v] || EXACT_CATALOG_ALIASES[vNoStop] || EXACT_CATALOG_ALIASES[vSingular];
        if (aliasTarget) {
            const aliasNorm = normalizeSearchText(aliasTarget).replace(/-/g, " ");
            const aliasMatch = candidates.find(p => normalizeSearchText(p.name).replace(/-/g, " ") === aliasNorm);
            if (aliasMatch) return aliasMatch;
        }

        // Exact normalized product name or brand+variant match
        const exactMatch = candidates.find(p => {
            const pn = normalizeSearchText(p.name).replace(/-/g, " ");
            const pnSingular = pn.split(/\s+/).map(singularizeWord).join(" ");
            const bv = normalizeSearchText(`${p.brand || ""} ${p.variant || ""}`).replace(/-/g, " ").trim();
            return pn === v || pn === vNoStop || pnSingular === vSingular || (bv && (bv === v || bv === vNoStop));
        });
        if (exactMatch) return exactMatch;
    }

    // Pass 2: Strict whole-word token coverage match (zero weak substring hacks!)
    let best = null;
    let bestScore = 0;

    for (const v of variants) {
        const qTokens = v
            .split(/\s+/)
            .filter(t => t.length >= 2 && !SEARCH_STOP_WORDS.has(t));
        if (qTokens.length === 0) continue;

        const hasFreeInQuery = qTokens.includes("free");
        const hasChocInQuery = qTokens.some(t => t.includes("choc") || t === "amul" || t === "cadbury" || t === "nestle");
        const hasSnackInQuery = qTokens.some(t => t.includes("lay") || t.includes("chip") || t.includes("bingo") || t.includes("pringle") || t === "salted");

        // Disallow single generic modifier word from fuzzy-matching a multi-word product!
        if (qTokens.length === 1 && GENERIC_MODIFIER_WORDS.has(qTokens[0])) continue;

        for (const p of candidates) {
            const pn = normalizeSearchText(p.name).replace(/-/g, " ");
            const pv = normalizeSearchText(p.variant).replace(/-/g, " ");
            const pb = normalizeSearchText(p.brand).replace(/-/g, " ");
            const pTokens = pn.split(/\s+/).filter(Boolean);
            const bvTokens = `${pb} ${pv}`.trim().split(/\s+/).filter(Boolean);
            const allProdTokens = Array.from(new Set([...pTokens, ...bvTokens]));

            // Hard safety guards against common grocery false positives
            if (!hasFreeInQuery && pTokens.includes("free")) continue;
            if (!hasChocInQuery && p.category === "Chocolates") continue;
            if (!hasSnackInQuery && p.subcategory === "Potato Chips" && !qTokens.includes("potato")) continue;

            // Every query token must match a WHOLE word (or singular/plural) in the product name/brand/variant
            const allQueryMatched = qTokens.every(qt =>
                allProdTokens.some(pt => tokensRoughlyEqual(qt, pt))
            );
            if (!allQueryMatched) continue;

            // Also ensure at least one matched token is a non-generic distinguishing word
            const hasDistinguishing = qTokens.some(qt => !GENERIC_MODIFIER_WORDS.has(qt) && !GENERIC_MODIFIER_WORDS.has(singularizeWord(qt)));
            if (!hasDistinguishing) continue;

            // Coverage check: prevent 1 word from matching a 5-word unrelated product
            const matchedProdCount = pTokens.filter(pt =>
                qTokens.some(qt => tokensRoughlyEqual(qt, pt))
            ).length;
            const prodCoverage = pTokens.length > 0 ? matchedProdCount / pTokens.length : 0;
            if (qTokens.length === 1 && prodCoverage < 0.5) continue;
            if (qTokens.length >= 2 && matchedProdCount === 0) continue;

            const score = (allQueryMatched ? 100 : 0) + prodCoverage * 60 + matchedProdCount * 15 - Math.abs(pTokens.length - qTokens.length) * 8;
            if (score > bestScore) {
                bestScore = score;
                best = p;
            }
        }
    }

    return bestScore >= 120 ? best : null;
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
            product_code, name, category, subcategory, brand, variant,
            price, original_price, unit, stock,
            emoji, image_url, description, badge, is_featured, is_available
        )
        VALUES (
            ${input.productCode || null},
            ${input.name},
            ${input.category},
            ${input.subcategory || ""},
            ${input.brand || ""},
            ${input.variant || ""},
            ${input.price ?? null},
            ${input.originalPrice ?? null},
            ${input.unit || "piece"},
            ${input.stock ?? null},
            ${input.emoji || "🛒"},
            ${input.imageUrl || ""},
            ${input.description || ""},
            ${input.badge || ""},
            ${Boolean(input.isFeatured)},
            ${input.isAvailable !== false}
        )
        RETURNING *
    `;
    invalidateProductCache();
    return formatProductRow(rows[0]);
}

export async function updateProduct(id, input) {
    const sql = getSql();
    if (!sql) throw new Error("Database not configured.");
    const existing = await getProductById(id);
    if (!existing) return null;

    const merged = {
        productCode: input.productCode !== undefined ? (input.productCode || null) : (existing.productCode || null),
        name: input.name !== undefined ? input.name : existing.name,
        category: input.category !== undefined ? input.category : existing.category,
        subcategory: input.subcategory !== undefined ? input.subcategory : (existing.subcategory || ""),
        brand: input.brand !== undefined ? input.brand : (existing.brand || ""),
        variant: input.variant !== undefined ? input.variant : (existing.variant || ""),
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
            product_code = ${merged.productCode},
            name = ${merged.name},
            category = ${merged.category},
            subcategory = ${merged.subcategory},
            brand = ${merged.brand},
            variant = ${merged.variant},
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
    invalidateProductCache();
    return rows.length ? formatProductRow(rows[0]) : null;
}

export async function deleteProduct(id) {
    const sql = getSql();
    if (!sql) throw new Error("Database not configured.");
    const rows = await sql`DELETE FROM products WHERE id = ${Number(id)} RETURNING id`;
    invalidateProductCache();
    return rows.length > 0;
}

export async function deleteProductsBulk(ids = []) {
    const sql = getSql();
    if (!sql) throw new Error("Database not configured.");
    const cleanIds = ids.map(n => Number(n)).filter(n => Number.isInteger(n) && n > 0);
    if (cleanIds.length === 0) return 0;
    const rows = await sql`DELETE FROM products WHERE id = ANY(${cleanIds}::int[]) RETURNING id`;
    invalidateProductCache();
    return rows.length;
}

export async function applyBulkDiscount({ ids = [], category = "", applyAll = false, percent = 0 } = {}) {
    const sql = getSql();
    if (!sql) throw new Error("Database not configured.");

    const pct = Number(percent);
    if (!Number.isFinite(pct) || pct < 0 || pct > 90) {
        throw new Error("Discount percentage must be between 0 and 90.");
    }

    const cleanIds = Array.isArray(ids)
        ? ids.map(n => Number(n)).filter(n => Number.isInteger(n) && n > 0)
        : [];
    const cleanCategory = String(category || "").trim();

    if (!applyAll && cleanIds.length === 0 && (!cleanCategory || cleanCategory === "All")) {
        throw new Error("Select products, choose a category, or enable Apply to All Products.");
    }

    const factor = 1 - pct / 100;

    let rows;
    if (pct === 0) {
        if (cleanIds.length > 0) {
            rows = await sql`
                UPDATE products
                SET price = CASE WHEN original_price IS NOT NULL AND original_price > price THEN original_price ELSE price END,
                    original_price = NULL,
                    updated_at = NOW()
                WHERE id = ANY(${cleanIds}::int[])
                RETURNING id
            `;
        } else if (cleanCategory && cleanCategory !== "All") {
            rows = await sql`
                UPDATE products
                SET price = CASE WHEN original_price IS NOT NULL AND original_price > price THEN original_price ELSE price END,
                    original_price = NULL,
                    updated_at = NOW()
                WHERE category = ${cleanCategory}
                RETURNING id
            `;
        } else {
            rows = await sql`
                UPDATE products
                SET price = CASE WHEN original_price IS NOT NULL AND original_price > price THEN original_price ELSE price END,
                    original_price = NULL,
                    updated_at = NOW()
                RETURNING id
            `;
        }
    } else if (cleanIds.length > 0) {
        rows = await sql`
            UPDATE products
            SET original_price = GREATEST(COALESCE(original_price, price), price),
                price = GREATEST(1, ROUND(GREATEST(COALESCE(original_price, price), price) * ${factor})),
                updated_at = NOW()
            WHERE id = ANY(${cleanIds}::int[])
            RETURNING id
        `;
    } else if (cleanCategory && cleanCategory !== "All") {
        rows = await sql`
            UPDATE products
            SET original_price = GREATEST(COALESCE(original_price, price), price),
                price = GREATEST(1, ROUND(GREATEST(COALESCE(original_price, price), price) * ${factor})),
                updated_at = NOW()
            WHERE category = ${cleanCategory}
            RETURNING id
        `;
    } else {
        rows = await sql`
            UPDATE products
            SET original_price = GREATEST(COALESCE(original_price, price), price),
                price = GREATEST(1, ROUND(GREATEST(COALESCE(original_price, price), price) * ${factor})),
                updated_at = NOW()
            RETURNING id
        `;
    }

    invalidateProductCache();
    return { updatedCount: rows.length, percent: pct };
}

// ============================================
// COUPONS CRUD & SERVER-SIDE VALIDATION
// ============================================

export async function listCoupons({ activeOnly = false } = {}) {
    const sql = getSql();
    if (!sql) return [];
    const rows = activeOnly
        ? await sql`SELECT * FROM coupons WHERE is_active = TRUE ORDER BY min_order ASC, id ASC`
        : await sql`SELECT * FROM coupons ORDER BY is_active DESC, id ASC`;
    return rows.map(formatCouponRow);
}

export async function getCouponByCode(code) {
    const sql = getSql();
    if (!sql) return null;
    const clean = String(code || "").trim().toUpperCase();
    if (!clean) return null;
    const rows = await sql`SELECT * FROM coupons WHERE UPPER(code) = ${clean} LIMIT 1`;
    return rows.length ? formatCouponRow(rows[0]) : null;
}

export async function calculateCouponDiscount(code, subtotal) {
    const clean = String(code || "").trim().toUpperCase();
    if (!clean) return { coupon: null, discountAmount: 0, error: null };
    const coupon = await getCouponByCode(clean);
    if (!coupon) return { coupon: null, discountAmount: 0, error: `Coupon "${clean}" not found.` };
    if (!coupon.isActive) return { coupon: null, discountAmount: 0, error: `Coupon "${clean}" is currently inactive.` };
    if (subtotal < coupon.minOrder) {
        return {
            coupon: null,
            discountAmount: 0,
            error: `Add ₹${Math.ceil(coupon.minOrder - subtotal)} more to use ${clean} (min ₹${coupon.minOrder}).`
        };
    }
    let discount = coupon.discountType === "percent"
        ? (subtotal * coupon.discountValue) / 100
        : coupon.discountValue;
    if (coupon.maxDiscount !== null && coupon.maxDiscount > 0) {
        discount = Math.min(discount, coupon.maxDiscount);
    }
    discount = Math.min(discount, subtotal);
    discount = Math.round(discount * 100) / 100;
    return { coupon, discountAmount: discount, error: null };
}

export async function createCoupon(input) {
    const sql = getSql();
    if (!sql) throw new Error("Database not configured.");
    const code = String(input.code || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    if (code.length < 3 || code.length > 20) throw new Error("Coupon code must be 3–20 letters/numbers.");
    const discountType = input.discountType === "flat" ? "flat" : "percent";
    const discountValue = Number(input.discountValue);
    if (!Number.isFinite(discountValue) || discountValue <= 0) throw new Error("Discount value must be > 0.");
    if (discountType === "percent" && discountValue > 90) throw new Error("Percent discount cannot exceed 90%.");
    const minOrder = Math.max(0, Number(input.minOrder) || 0);
    const maxDiscount = input.maxDiscount === "" || input.maxDiscount === null || input.maxDiscount === undefined
        ? null
        : Math.max(0, Number(input.maxDiscount));

    const rows = await sql`
        INSERT INTO coupons (code, description, discount_type, discount_value, min_order, max_discount, is_active)
        VALUES (
            ${code},
            ${String(input.description || "").trim().slice(0, 140)},
            ${discountType},
            ${discountValue},
            ${minOrder},
            ${maxDiscount},
            ${input.isActive !== false}
        )
        RETURNING *
    `;
    return formatCouponRow(rows[0]);
}

export async function updateCoupon(id, input) {
    const sql = getSql();
    if (!sql) throw new Error("Database not configured.");
    const existingRows = await sql`SELECT * FROM coupons WHERE id = ${Number(id)} LIMIT 1`;
    if (!existingRows.length) return null;
    const ex = formatCouponRow(existingRows[0]);
    const discountType = input.discountType ? (input.discountType === "flat" ? "flat" : "percent") : ex.discountType;
    const discountValue = input.discountValue !== undefined ? Number(input.discountValue) : ex.discountValue;
    const minOrder = input.minOrder !== undefined ? Math.max(0, Number(input.minOrder) || 0) : ex.minOrder;
    const maxDiscount = input.maxDiscount !== undefined
        ? (input.maxDiscount === "" || input.maxDiscount === null ? null : Math.max(0, Number(input.maxDiscount)))
        : ex.maxDiscount;

    const rows = await sql`
        UPDATE coupons
        SET
            description = ${input.description !== undefined ? String(input.description).trim().slice(0, 140) : ex.description},
            discount_type = ${discountType},
            discount_value = ${discountValue},
            min_order = ${minOrder},
            max_discount = ${maxDiscount},
            is_active = ${input.isActive !== undefined ? Boolean(input.isActive) : ex.isActive}
        WHERE id = ${Number(id)}
        RETURNING *
    `;
    return rows.length ? formatCouponRow(rows[0]) : null;
}

export async function deleteCoupon(id) {
    const sql = getSql();
    if (!sql) throw new Error("Database not configured.");
    const rows = await sql`DELETE FROM coupons WHERE id = ${Number(id)} RETURNING id`;
    return rows.length > 0;
}

// ============================================
// ORDERS & INVOICES (SELF-ORDER KIOSK + BILL)
// ============================================

export async function createOrder({ customerName, customerPhone, orderType, paymentMethod, couponCode, notes, items }) {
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
        const rawQty = Number(reqItem.qty) || 0;
        const qty = Math.round(rawQty * 100) / 100;
        if (!pid || qty <= 0) continue;

        const product = byId.get(pid);
        if (!product) {
            throw new Error(`Product #${pid} is no longer in the catalog.`);
        }
        if (!product.isAvailable) {
            throw new Error(`"${product.name}" is currently unavailable.`);
        }
        if (product.price === null || product.price === undefined || Number(product.price) <= 0) {
            throw new Error(`Price is not set yet for "${product.name}". Ask the owner to set prices in /admin before placing an order.`);
        }
        if (product.stock !== null && product.stock !== undefined && product.stock < qty) {
            throw new Error(`Only ${product.stock} left in stock for "${product.name}".`);
        }

        const lineTotal = Math.round(Number(product.price) * qty * 100) / 100;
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

    // Server-side coupon check (never trust client discount)
    let appliedCoupon = null;
    let discountAmount = 0;
    if (couponCode && String(couponCode).trim()) {
        const res = await calculateCouponDiscount(couponCode, subtotal);
        if (res.error) throw new Error(res.error);
        appliedCoupon = res.coupon;
        discountAmount = res.discountAmount;
    }

    const tax = 0;
    const total = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);

    const year = new Date().getFullYear();
    const codeSuffix = String(Math.floor(1000 + Math.random() * 9000));
    const timeTag = String(Date.now()).slice(-3);
    const orderCode = `GRV-${codeSuffix}${timeTag}`;
    const invoiceNumber = `INV-${year}-${codeSuffix}${timeTag}`;

    // Decrement product stocks safely (stock column is integer)
    for (const line of verifiedItems) {
        const deduct = Math.max(1, Math.round(Number(line.qty) || 1));
        await sql`
            UPDATE products
            SET stock = CASE WHEN stock IS NULL THEN NULL ELSE GREATEST(0, stock - ${deduct}) END,
                updated_at = NOW()
            WHERE id = ${line.productId}
        `;
    }

    // Track coupon usage
    if (appliedCoupon) {
        await sql`UPDATE coupons SET usage_count = usage_count + 1 WHERE id = ${appliedCoupon.id}`;
    }

    const allowedTypes = ["Pickup", "Delivery", "In-Store"];
    const safeType = allowedTypes.includes(orderType) ? orderType : "Pickup";
    const allowedPay = ["UPI", "Card", "Cash", "Pay on Delivery"];
    const safePay = allowedPay.includes(paymentMethod) ? paymentMethod : "UPI";
    const safeName = String(customerName || "Walk-in Guest").trim().slice(0, 60) || "Walk-in Guest";
    const safePhone = String(customerPhone || "").trim().slice(0, 20);

    const rows = await sql`
        INSERT INTO orders (
            order_code, invoice_number, customer_name, customer_phone, order_type,
            payment_method, coupon_code, discount_amount, items, subtotal, tax, total, status, notes
        )
        VALUES (
            ${orderCode},
            ${invoiceNumber},
            ${safeName},
            ${safePhone},
            ${safeType},
            ${safePay},
            ${appliedCoupon ? appliedCoupon.code : ""},
            ${discountAmount},
            ${JSON.stringify(verifiedItems)}::jsonb,
            ${subtotal},
            ${tax},
            ${total},
            'Recorded',
            ${String(notes || "").trim().slice(0, 250)}
        )
        RETURNING *
    `;

    const order = formatOrderRow(rows[0]);

    // Store linked invoice record in Neon invoices table
    await sql`
        INSERT INTO invoices (
            invoice_number, order_id, customer_name, customer_phone, payment_method,
            subtotal, discount_amount, grand_total
        )
        VALUES (
            ${invoiceNumber}, ${order.id}, ${safeName}, ${safePhone}, ${safePay},
            ${subtotal}, ${discountAmount}, ${total}
        )
        ON CONFLICT (invoice_number) DO NOTHING
    `;

    invalidateProductCache();
    return order;
}

function formatPaymentRow(row) {
    if (!row) return null;
    return {
        id: row.id,
        status: row.status,
        customerName: row.customer_name,
        customerPhone: row.customer_phone || "",
        orderType: row.order_type,
        paymentMethod: row.payment_method || "UPI",
        couponCode: row.coupon_code || "",
        notes: row.notes || "",
        items: Array.isArray(row.items) ? row.items : [],
        subtotal: Number(row.subtotal),
        discountAmount: Number(row.discount_amount || 0),
        tax: Number(row.tax || 0),
        total: Number(row.total),
        orderId: row.order_id ? Number(row.order_id) : null,
        invoiceNumber: row.invoice_number || null,
        paidAt: row.paid_at || null,
        createdAt: row.created_at
    };
}

export async function getOrderById(id) {
    const sql = getSql();
    if (!sql || !id) return null;
    const rows = await sql`SELECT * FROM orders WHERE id = ${Number(id)} LIMIT 1`;
    return rows.length ? formatOrderRow(rows[0]) : null;
}

export async function createPaymentSession({ customerName, customerPhone, orderType, paymentMethod, couponCode, notes, items }) {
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
        const rawQty = Number(reqItem.qty) || 0;
        const qty = Math.round(rawQty * 100) / 100;
        if (!pid || qty <= 0) continue;
        const product = byId.get(pid);
        if (!product) throw new Error(`Product #${pid} is no longer in the catalog.`);
        if (!product.isAvailable) throw new Error(`"${product.name}" is currently unavailable.`);
        if (product.price === null || product.price === undefined || Number(product.price) <= 0) {
            throw new Error(`Price is not set yet for "${product.name}". Ask the owner to set prices in /admin before paying.`);
        }
        if (product.stock !== null && product.stock !== undefined && product.stock < qty) {
            throw new Error(`Only ${product.stock} left in stock for "${product.name}".`);
        }
        const lineTotal = Math.round(Number(product.price) * qty * 100) / 100;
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

    if (verifiedItems.length === 0) throw new Error("No valid items in order.");
    subtotal = Math.round(subtotal * 100) / 100;

    let appliedCoupon = null;
    let discountAmount = 0;
    if (couponCode && String(couponCode).trim()) {
        const res = await calculateCouponDiscount(couponCode, subtotal);
        if (res.error) throw new Error(res.error);
        appliedCoupon = res.coupon;
        discountAmount = res.discountAmount;
    }

    const tax = 0;
    const total = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);

    const paymentId = `PAY-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    const safeType = ["Pickup", "Delivery", "In-Store"].includes(orderType) ? orderType : "Pickup";
    const safePay = ["UPI", "Card", "Cash", "Pay on Delivery"].includes(paymentMethod) ? paymentMethod : "UPI";
    const safeName = String(customerName || "Walk-in Guest").trim().slice(0, 60) || "Walk-in Guest";
    const safePhone = String(customerPhone || "").trim().slice(0, 20);

    const rows = await sql`
        INSERT INTO payment_sessions (
            id, status, customer_name, customer_phone, order_type, payment_method,
            coupon_code, notes, items, subtotal, discount_amount, tax, total
        )
        VALUES (
            ${paymentId}, 'PENDING', ${safeName}, ${safePhone}, ${safeType}, ${safePay},
            ${appliedCoupon ? appliedCoupon.code : ""}, ${String(notes || "").trim().slice(0, 250)},
            ${JSON.stringify(verifiedItems)}::jsonb, ${subtotal}, ${discountAmount},
            ${tax}, ${total}
        )
        RETURNING *
    `;
    return formatPaymentRow(rows[0]);
}

export async function getPaymentSession(id) {
    const sql = getSql();
    if (!sql) return null;
    const rows = await sql`SELECT * FROM payment_sessions WHERE id = ${String(id).trim()} LIMIT 1`;
    if (!rows.length) return null;
    const session = formatPaymentRow(rows[0]);
    let order = null;
    if (session.orderId) {
        order = await getOrderById(session.orderId);
    }
    return { session, order };
}

export async function confirmPaymentSession(id, chosenMethod) {
    const sql = getSql();
    if (!sql) throw new Error("Database not configured.");
    const existing = await getPaymentSession(id);
    if (!existing) throw new Error("Payment session not found.");
    if (existing.session.status === "PAID" && existing.order) {
        return { session: existing.session, order: existing.order, alreadyPaid: true };
    }

    const s = existing.session;
    const finalMethod = ["UPI", "Card", "Cash", "Pay on Delivery"].includes(chosenMethod) ? chosenMethod : s.paymentMethod;

    const order = await createOrder({
        customerName: s.customerName,
        customerPhone: s.customerPhone,
        orderType: s.orderType,
        paymentMethod: finalMethod,
        couponCode: s.couponCode,
        notes: s.notes,
        items: s.items.map(i => ({ productId: i.productId, qty: i.qty }))
    });

    const updatedRows = await sql`
        UPDATE payment_sessions
        SET
            status = 'PAID',
            payment_method = ${finalMethod},
            order_id = ${order.id},
            invoice_number = ${order.invoiceNumber},
            paid_at = NOW()
        WHERE id = ${s.id}
        RETURNING *
    `;
    return { session: formatPaymentRow(updatedRows[0]), order, alreadyPaid: false };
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
            COUNT(*) FILTER (WHERE is_available = TRUE AND (stock IS NULL OR stock > 0))::int AS active_products,
            COUNT(*) FILTER (WHERE stock IS NOT NULL AND stock > 0 AND stock <= 12)::int AS low_stock,
            COUNT(*) FILTER (WHERE (stock IS NOT NULL AND stock = 0) OR is_available = FALSE)::int AS out_of_stock,
            COUNT(DISTINCT category)::int AS categories,
            COALESCE(ROUND(AVG(price) FILTER (WHERE price IS NOT NULL AND price > 0), 2), 0)::float AS avg_price
        FROM products
    `;

    const [orderStats] = await sql`
        SELECT
            COUNT(*)::int AS total_orders,
            COALESCE(ROUND(SUM(total), 2), 0)::float AS revenue,
            COALESCE(ROUND(AVG(total), 2), 0)::float AS avg_order_value
        FROM orders
    `;

    const [chatStats] = await sql`
        SELECT COUNT(*)::int AS total_chats FROM ai_history
    `;

    const [couponStats] = await sql`
        SELECT COUNT(*) FILTER (WHERE is_active = TRUE)::int AS active_coupons FROM coupons
    `;

    const [invStats] = await sql`
        SELECT COUNT(*)::int AS total_invoices FROM invoices
    `;

    const [userStats] = await sql`
        SELECT COUNT(*)::int AS total_users FROM customer_users
    `;

    return {
        totalProducts: prodStats?.total_products || 0,
        activeProducts: prodStats?.active_products || 0,
        lowStock: prodStats?.low_stock || 0,
        outOfStock: prodStats?.out_of_stock || 0,
        categories: prodStats?.categories || 0,
        avgPrice: prodStats?.avg_price || 0,
        totalOrders: orderStats?.total_orders || 0,
        revenue: orderStats?.revenue || 0,
        avgOrderValue: orderStats?.avg_order_value || 0,
        totalChats: chatStats?.total_chats || 0,
        activeCoupons: couponStats?.active_coupons || 0,
        totalInvoices: invStats?.total_invoices || 0,
        totalUsers: userStats?.total_users || 0
    };
}

// ============================================
// CUSTOMER REGISTRATION & LOGIN (NEON)
// ============================================

function formatCustomerRow(row) {
    if (!row) return null;
    return {
        id: row.id,
        fullName: row.full_name,
        username: row.username,
        email: row.email || "",
        phone: row.phone || "",
        createdAt: row.created_at,
        lastLoginAt: row.last_login_at
    };
}

export async function createCustomerUser({ fullName, username, email = "", phone = "", password }) {
    const sql = getSql();
    if (!sql) throw new Error("Database not configured.");
    const cleanUsername = String(username || "").trim().toLowerCase();
    const cleanName = String(fullName || "").trim();
    if (cleanName.length < 2) throw new Error("Full name must be at least 2 characters.");
    if (!/^[a-z0-9_.-]{3,30}$/.test(cleanUsername)) {
        throw new Error("Username must be 3–30 characters (letters, numbers, _, ., -).");
    }
    if (String(password || "").length < 6) {
        throw new Error("Password must be at least 6 characters.");
    }
    const existing = await sql`SELECT id FROM customer_users WHERE LOWER(username) = ${cleanUsername} LIMIT 1`;
    if (existing.length > 0) {
        throw new Error("That username is already taken. Try another one!");
    }
    const passwordHash = hashPassword(password);
    const rows = await sql`
        INSERT INTO customer_users (full_name, username, email, phone, password_hash, last_login_at)
        VALUES (${cleanName}, ${cleanUsername}, ${String(email || "").trim()}, ${String(phone || "").trim()}, ${passwordHash}, NOW())
        RETURNING id, full_name, username, email, phone, created_at, last_login_at
    `;
    return formatCustomerRow(rows[0]);
}

export async function getCustomerByUsername(username) {
    const sql = getSql();
    if (!sql) return null;
    const clean = String(username || "").trim().toLowerCase();
    if (!clean) return null;
    const rows = await sql`SELECT * FROM customer_users WHERE LOWER(username) = ${clean} LIMIT 1`;
    return rows[0] || null;
}

export async function getCustomerById(id) {
    const sql = getSql();
    if (!sql) return null;
    const numId = Number(id);
    if (!Number.isInteger(numId) || numId <= 0) return null;
    const rows = await sql`
        SELECT id, full_name, username, email, phone, created_at, last_login_at
        FROM customer_users
        WHERE id = ${numId}
        LIMIT 1
    `;
    return formatCustomerRow(rows[0]);
}

export async function touchCustomerLogin(id) {
    const sql = getSql();
    if (!sql) return;
    await sql`UPDATE customer_users SET last_login_at = NOW() WHERE id = ${Number(id)}`;
}

export async function listCustomerUsers(limit = 200) {
    const sql = getSql();
    if (!sql) return [];
    const safeLimit = Math.min(Math.max(Number(limit) || 200, 1), 500);
    const rows = await sql`
        SELECT id, full_name, username, email, phone, created_at, last_login_at
        FROM customer_users
        ORDER BY created_at DESC
        LIMIT ${safeLimit}
    `;
    return rows.map(formatCustomerRow);
}

export async function deleteCustomerUser(id) {
    const sql = getSql();
    if (!sql) throw new Error("Database not configured.");
    const rows = await sql`DELETE FROM customer_users WHERE id = ${Number(id)} RETURNING id`;
    return rows.length > 0;
}
