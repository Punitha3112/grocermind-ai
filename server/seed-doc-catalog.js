import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
    console.error("Missing DATABASE_URL in server/.env");
    process.exit(1);
}
const sql = neon(DATABASE_URL);

const DOC_IMG_DIR = path.resolve(__dirname, "../public/products/doc");
const EXISTING_ITEMS_DIR = path.resolve(__dirname, "../public/products/items");
fs.mkdirSync(DOC_IMG_DIR, { recursive: true });

// EXACT 191 products from user's 8-page document — zero invented prices/barcodes/stock!
const CATALOG = [
    // 1. Fruits (10)
    ...["Apple", "Banana", "Orange", "Mango", "Grapes", "Pomegranate", "Papaya", "Watermelon", "Guava", "Pineapple"].map(name => ({
        category: "Fruits", subcategory: "Fresh Fruits", brand: "", variant: "", name, wiki: name === "Orange" ? "Orange_(fruit)" : name
    })),

    // 2. Vegetables (15)
    ...[
        ["Tomato", "Tomato"], ["Potato", "Potato"], ["Onion", "Onion"], ["Carrot", "Carrot"],
        ["Beans", "Green_bean"], ["Cabbage", "Cabbage"], ["Cauliflower", "Cauliflower"],
        ["Brinjal", "Eggplant"], ["Drumstick", "Moringa_oleifera"], ["Beetroot", "Beetroot"],
        ["Spinach", "Spinach"], ["Cucumber", "Cucumber"], ["Green Chilli", "Chili_pepper"],
        ["Capsicum", "Bell_pepper"], ["Ladies Finger", "Okra"]
    ].map(([name, wiki]) => ({
        category: "Vegetables", subcategory: "Fresh Vegetables", brand: "", variant: "", name, wiki
    })),

    // 3. Rice & Grains (10)
    ...[
        ["Basmati Rice", "Basmati"], ["Sona Masoori Rice", "Sona_Masoori"], ["Ponni Rice", "Ponni_rice"],
        ["Brown Rice", "Brown_rice"], ["Wheat", "Wheat"], ["Ragi", "Finger_millet"],
        ["Millets", "Millet"], ["Corn", "Maize"], ["Oats", "Oat"], ["Barley", "Barley"]
    ].map(([name, wiki]) => ({
        category: "Rice & Grains", subcategory: "Staples", brand: "", variant: "", name, wiki
    })),

    // 4. Dals & Pulses (8)
    ...[
        ["Toor Dal", "Pigeon_pea"], ["Urad Dal", "Vigna_mungo"], ["Moong Dal", "Mung_bean"],
        ["Chana Dal", "Chickpea"], ["Masoor Dal", "Lentil"], ["Rajma", "Kidney_bean"],
        ["Green Gram", "Mung_bean"], ["Black Chickpeas", "Chickpea"]
    ].map(([name, wiki]) => ({
        category: "Dals & Pulses", subcategory: "Pulses", brand: "", variant: "", name, wiki
    })),

    // 5. Oils & Ghee (7)
    ...[
        ["Sunflower Oil", "Sunflower_oil"], ["Groundnut Oil", "Peanut_oil"], ["Coconut Oil", "Coconut_oil"],
        ["Sesame Oil", "Sesame_oil"], ["Olive Oil", "Olive_oil"], ["Ghee", "Ghee"], ["Butter", "Butter"]
    ].map(([name, wiki]) => ({
        category: "Oils & Ghee", subcategory: "Cooking Oils", brand: "", variant: "", name, wiki
    })),

    // 6. Spices & Masala (10)
    ...[
        ["Turmeric Powder", "Turmeric"], ["Chilli Powder", "Chili_powder"], ["Coriander Powder", "Coriander"],
        ["Pepper", "Black_pepper"], ["Cumin", "Cumin"], ["Mustard Seeds", "Mustard_seed"],
        ["Garam Masala", "Garam_masala"], ["Sambar Powder", "Sambar_(dish)"], ["Rasam Powder", "Rasam_(dish)"],
        ["Biryani Masala", "Biryani"]
    ].map(([name, wiki]) => ({
        category: "Spices & Masala", subcategory: "Spices", brand: "", variant: "", name, wiki
    })),

    // 7. Dairy Products (8)
    ...[
        ["Milk", "Milk"], ["Curd", "Dahi_(curd)"], ["Paneer", "Paneer"], ["Cheese", "Cheese"],
        ["Butter", "Butter"], ["Buttermilk", "Buttermilk"], ["Cream", "Cream"], ["Yogurt", "Yogurt"]
    ].map(([name, wiki]) => ({
        category: "Dairy Products", subcategory: "Dairy", brand: "", variant: "", name, wiki
    })),

    // 8. Bakery (7)
    ...[
        ["Bread", "Bread"], ["Bun", "Bun"], ["Cake", "Cake"], ["Rusk", "Rusk"],
        ["Cookies", "Cookie"], ["Croissant", "Croissant"], ["Pizza Base", "Pizza_dough"]
    ].map(([name, wiki]) => ({
        category: "Bakery", subcategory: "Baked Goods", brand: "", variant: "", name, wiki
    })),

    // 9. Snacks (9 general items)
    ...[
        ["Potato Chips", "Potato_chip"], ["Biscuits", "Biscuit"], ["Mixture", "Bombay_mix"],
        ["Murukku", "Murukku"], ["Popcorn", "Popcorn"], ["Chocolates", "Chocolate"],
        ["Candies", "Candy"], ["Nuts", "Mixed_nuts"], ["Namkeen", "Sev_(food)"]
    ].map(([name, wiki]) => ({
        category: "Snacks", subcategory: "General Snacks", brand: "", variant: "", name, wiki
    })),

    // 10. Beverages (8)
    ...[
        ["Tea", "Tea"], ["Coffee", "Coffee"], ["Green Tea", "Green_tea"], ["Fruit Juice", "Juice"],
        ["Soft Drinks", "Soft_drink"], ["Energy Drinks", "Energy_drink"],
        ["Packaged Water", "Bottled_water"], ["Coconut Water", "Coconut_water"]
    ].map(([name, wiki]) => ({
        category: "Beverages", subcategory: "Drinks", brand: "", variant: "", name, wiki
    })),

    // 11. Frozen Foods (6)
    ...[
        ["Frozen Peas", "Frozen_vegetables"], ["Frozen Corn", "Sweet_corn"], ["French Fries", "French_fries"],
        ["Frozen Parotta", "Parotta"], ["Ice Cream", "Ice_cream"], ["Frozen Nuggets", "Chicken_nugget"]
    ].map(([name, wiki]) => ({
        category: "Frozen Foods", subcategory: "Frozen", brand: "", variant: "", name, wiki
    })),

    // 12. Personal Care (9)
    ...[
        ["Bath Soap", "Soap"], ["Shampoo", "Shampoo"], ["Conditioner", "Hair_conditioner"],
        ["Toothpaste", "Toothpaste"], ["Toothbrush", "Toothbrush"], ["Face Wash", "Cleanser"],
        ["Hair Oil", "Hair_oil"], ["Body Lotion", "Lotion"], ["Deodorant", "Deodorant"]
    ].map(([name, wiki]) => ({
        category: "Personal Care", subcategory: "Daily Care", brand: "", variant: "", name, wiki
    })),

    // 13. Household Cleaning (8)
    ...[
        ["Detergent", "Laundry_detergent"], ["Dishwash Liquid", "Dishwashing_liquid"],
        ["Floor Cleaner", "Floor_cleaning"], ["Toilet Cleaner", "Toilet_cleaner"],
        ["Phenyl", "Phenyl"], ["Fabric Softener", "Fabric_softener"],
        ["Scrub Pad", "Scourer"], ["Garbage Bags", "Bin_bag"]
    ].map(([name, wiki]) => ({
        category: "Household Cleaning", subcategory: "Cleaning", brand: "", variant: "", name, wiki
    })),

    // 14. Baby Care (6)
    ...[
        ["Baby Diapers", "Diaper"], ["Baby Soap", "Soap"], ["Baby Shampoo", "Shampoo"],
        ["Baby Powder", "Baby_powder"], ["Baby Wipes", "Wet_wipe"], ["Baby Food", "Baby_food"]
    ].map(([name, wiki]) => ({
        category: "Baby Care", subcategory: "Baby Essentials", brand: "", variant: "", name, wiki
    })),

    // 15. Kitchen Essentials (6)
    ...[
        ["Aluminium Foil", "Aluminium_foil"], ["Tissue Paper", "Facial_tissue"],
        ["Paper Cups", "Paper_cup"], ["Storage Containers", "Food_storage_container"],
        ["Matchbox", "Match"], ["Garbage Bags", "Bin_bag"]
    ].map(([name, wiki]) => ({
        category: "Kitchen Essentials", subcategory: "Kitchen Utility", brand: "", variant: "", name, wiki
    })),

    // 16. Ready-to-Cook (7) — Maggi is branded so fetch real Open Food Facts package photo!
    { category: "Ready-to-Cook", subcategory: "Instant Foods", brand: "Nestlé", variant: "Masala Noodles", name: "Maggi", offQuery: "Maggi 2-Minute Noodles Masala" },
    ...[
        ["Pasta", "Pasta"], ["Vermicelli", "Vermicelli"], ["Idli Mix", "Idli"],
        ["Dosa Mix", "Dosa"], ["Gulab Jamun Mix", "Gulab_jamun"], ["Soup Mix", "Soup"]
    ].map(([name, wiki]) => ({
        category: "Ready-to-Cook", subcategory: "Instant Mixes", brand: "", variant: "", name, wiki
    })),

    // 17. Snacks — A. Potato Chips (brand-wise exact variants!)
    { category: "Snacks", subcategory: "Potato Chips", brand: "Lay's", variant: "Magic Masala", name: "Lay's Magic Masala", offQuery: "Lays Magic Masala" },
    { category: "Snacks", subcategory: "Potato Chips", brand: "Lay's", variant: "American Style Cream & Onion", name: "Lay's American Style Cream & Onion", offQuery: "Lays American Style Cream and Onion" },
    { category: "Snacks", subcategory: "Potato Chips", brand: "Lay's", variant: "India's Classic Salted", name: "Lay's India's Classic Salted", offQuery: "Lays Classic Salted India" },
    { category: "Snacks", subcategory: "Potato Chips", brand: "Bingo!", variant: "Mad Angles", name: "Bingo! Mad Angles", offQuery: "Bingo Mad Angles" },
    { category: "Snacks", subcategory: "Potato Chips", brand: "Bingo!", variant: "Tedhe Medhe", name: "Bingo! Tedhe Medhe", offQuery: "Bingo Tedhe Medhe" },
    { category: "Snacks", subcategory: "Potato Chips", brand: "Uncle Chipps", variant: "Spicy Treat", name: "Uncle Chipps Spicy Treat", offQuery: "Uncle Chipps Spicy Treat" },
    { category: "Snacks", subcategory: "Potato Chips", brand: "Uncle Chipps", variant: "Plain Salted", name: "Uncle Chipps Plain Salted", offQuery: "Uncle Chipps Plain Salted" },
    { category: "Snacks", subcategory: "Potato Chips", brand: "Pringles", variant: "Original", name: "Pringles Original", offQuery: "Pringles Original" },
    { category: "Snacks", subcategory: "Potato Chips", brand: "Pringles", variant: "Sour Cream & Onion", name: "Pringles Sour Cream & Onion", offQuery: "Pringles Sour Cream and Onion" },
    { category: "Snacks", subcategory: "Potato Chips", brand: "Too Yumm!", variant: "Karare", name: "Too Yumm! Karare", offQuery: "Too Yumm Karare" },
    { category: "Snacks", subcategory: "Potato Chips", brand: "Too Yumm!", variant: "Multigrain Chips", name: "Too Yumm! Multigrain Chips", offQuery: "Too Yumm Multigrain Chips" },

    // 17. Snacks — B. Biscuits (brand-wise exact variants!)
    { category: "Snacks", subcategory: "Biscuits", brand: "Parle", variant: "Parle-G", name: "Parle-G", offQuery: "Parle-G Original Gluco Biscuits" },
    { category: "Snacks", subcategory: "Biscuits", brand: "Parle", variant: "Monaco", name: "Parle Monaco", offQuery: "Parle Monaco Salted Biscuits" },
    { category: "Snacks", subcategory: "Biscuits", brand: "Parle", variant: "KrackJack", name: "Parle KrackJack", offQuery: "Parle KrackJack" },
    { category: "Snacks", subcategory: "Biscuits", brand: "Parle", variant: "Hide & Seek", name: "Parle Hide & Seek", offQuery: "Parle Hide and Seek Chocolate Chip" },
    { category: "Snacks", subcategory: "Biscuits", brand: "Britannia", variant: "Good Day", name: "Britannia Good Day", offQuery: "Britannia Good Day Butter" },
    { category: "Snacks", subcategory: "Biscuits", brand: "Britannia", variant: "Marie Gold", name: "Britannia Marie Gold", offQuery: "Britannia Marie Gold" },
    { category: "Snacks", subcategory: "Biscuits", brand: "Britannia", variant: "50-50", name: "Britannia 50-50", offQuery: "Britannia 50-50 Sweet and Salty" },
    { category: "Snacks", subcategory: "Biscuits", brand: "Britannia", variant: "NutriChoice", name: "Britannia NutriChoice", offQuery: "Britannia NutriChoice Digestive" },
    { category: "Snacks", subcategory: "Biscuits", brand: "Britannia", variant: "Jim Jam", name: "Britannia Jim Jam", offQuery: "Britannia Jim Jam" },
    { category: "Snacks", subcategory: "Biscuits", brand: "Sunfeast", variant: "Dark Fantasy", name: "Sunfeast Dark Fantasy", offQuery: "Sunfeast Dark Fantasy Choco Fills" },
    { category: "Snacks", subcategory: "Biscuits", brand: "Sunfeast", variant: "Marie Light", name: "Sunfeast Marie Light", offQuery: "Sunfeast Marie Light" },
    { category: "Snacks", subcategory: "Biscuits", brand: "Sunfeast", variant: "Mom's Magic", name: "Sunfeast Mom's Magic", offQuery: "Sunfeast Moms Magic" },
    { category: "Snacks", subcategory: "Biscuits", brand: "Oreo", variant: "Original", name: "Oreo Original", offQuery: "Oreo Original Cadbury India" },
    { category: "Snacks", subcategory: "Biscuits", brand: "Oreo", variant: "Chocolate Creme", name: "Oreo Chocolate Creme", offQuery: "Oreo Chocolate Creme" },
    { category: "Snacks", subcategory: "Biscuits", brand: "Unibic", variant: "Choco Chip", name: "Unibic Choco Chip", offQuery: "Unibic Choco Chip Cookies" },
    { category: "Snacks", subcategory: "Biscuits", brand: "Unibic", variant: "Butter Cookies", name: "Unibic Butter Cookies", offQuery: "Unibic Butter Cookies" },
    { category: "Snacks", subcategory: "Biscuits", brand: "McVitie's", variant: "Digestive", name: "McVitie's Digestive", offQuery: "McVities Digestive Biscuits" },
    { category: "Snacks", subcategory: "Biscuits", brand: "McVitie's", variant: "Fruit & Oats", name: "McVitie's Fruit & Oats", offQuery: "McVities Fruit and Oats" },

    // 18. Chocolates — A. Cadbury (10)
    { category: "Chocolates", subcategory: "Cadbury", brand: "Cadbury", variant: "Dairy Milk", name: "Cadbury Dairy Milk", offQuery: "Cadbury Dairy Milk Chocolate" },
    { category: "Chocolates", subcategory: "Cadbury", brand: "Cadbury", variant: "Dairy Milk Silk", name: "Cadbury Dairy Milk Silk", offQuery: "Cadbury Dairy Milk Silk" },
    { category: "Chocolates", subcategory: "Cadbury", brand: "Cadbury", variant: "5 Star", name: "Cadbury 5 Star", offQuery: "Cadbury 5 Star" },
    { category: "Chocolates", subcategory: "Cadbury", brand: "Cadbury", variant: "Perk", name: "Cadbury Perk", offQuery: "Cadbury Perk" },
    { category: "Chocolates", subcategory: "Cadbury", brand: "Cadbury", variant: "Gems", name: "Cadbury Gems", offQuery: "Cadbury Gems" },
    { category: "Chocolates", subcategory: "Cadbury", brand: "Cadbury", variant: "Fuse", name: "Cadbury Fuse", offQuery: "Cadbury Fuse" },
    { category: "Chocolates", subcategory: "Cadbury", brand: "Cadbury", variant: "Bournville", name: "Cadbury Bournville", offQuery: "Cadbury Bournville Rich Cocoa" },
    { category: "Chocolates", subcategory: "Cadbury", brand: "Cadbury", variant: "Nutties", name: "Cadbury Nutties", offQuery: "Cadbury Nutties" },
    { category: "Chocolates", subcategory: "Cadbury", brand: "Cadbury", variant: "Temptations", name: "Cadbury Temptations", offQuery: "Cadbury Temptations" },
    { category: "Chocolates", subcategory: "Cadbury", brand: "Cadbury", variant: "Celebrations", name: "Cadbury Celebrations", offQuery: "Cadbury Celebrations" },

    // 18. Chocolates — B. Nestlé (6)
    { category: "Chocolates", subcategory: "Nestlé", brand: "Nestlé", variant: "KitKat", name: "Nestlé KitKat", offQuery: "Nestle KitKat" },
    { category: "Chocolates", subcategory: "Nestlé", brand: "Nestlé", variant: "Munch", name: "Nestlé Munch", offQuery: "Nestle Munch" },
    { category: "Chocolates", subcategory: "Nestlé", brand: "Nestlé", variant: "Munch Max", name: "Nestlé Munch Max", offQuery: "Nestle Munch Max" },
    { category: "Chocolates", subcategory: "Nestlé", brand: "Nestlé", variant: "Milkybar", name: "Nestlé Milkybar", offQuery: "Nestle Milkybar" },
    { category: "Chocolates", subcategory: "Nestlé", brand: "Nestlé", variant: "Nestlé Classic", name: "Nestlé Classic", offQuery: "Nestle Classic Chocolate" },
    { category: "Chocolates", subcategory: "Nestlé", brand: "Nestlé", variant: "KitKat Pops", name: "Nestlé KitKat Pops", offQuery: "KitKat Pops" },

    // 18. Chocolates — C. Amul (7)
    { category: "Chocolates", subcategory: "Amul", brand: "Amul", variant: "Milk Chocolate", name: "Amul Milk Chocolate", offQuery: "Amul Milk Chocolate" },
    { category: "Chocolates", subcategory: "Amul", brand: "Amul", variant: "Dark Chocolate", name: "Amul Dark Chocolate", offQuery: "Amul Dark Chocolate" },
    { category: "Chocolates", subcategory: "Amul", brand: "Amul", variant: "Fruit & Nut", name: "Amul Fruit & Nut", offQuery: "Amul Fruit and Nut Chocolate" },
    { category: "Chocolates", subcategory: "Amul", brand: "Amul", variant: "Tropical Orange", name: "Amul Tropical Orange", offQuery: "Amul Tropical Orange" },
    { category: "Chocolates", subcategory: "Amul", brand: "Amul", variant: "99% Cacao", name: "Amul 99% Cacao", offQuery: "Amul 99% Cacao" },
    { category: "Chocolates", subcategory: "Amul", brand: "Amul", variant: "Chocominis", name: "Amul Chocominis", offQuery: "Amul Chocominis" },
    { category: "Chocolates", subcategory: "Amul", brand: "Amul", variant: "Sugar Free Dark Chocolate", name: "Amul Sugar Free Dark Chocolate", offQuery: "Amul Sugar Free Dark Chocolate" },

    // 18. Chocolates — D. Ferrero (5)
    { category: "Chocolates", subcategory: "Ferrero", brand: "Ferrero", variant: "Ferrero Rocher", name: "Ferrero Rocher", offQuery: "Ferrero Rocher" },
    { category: "Chocolates", subcategory: "Ferrero", brand: "Ferrero", variant: "Kinder Joy", name: "Kinder Joy", offQuery: "Kinder Joy Ferrero" },
    { category: "Chocolates", subcategory: "Ferrero", brand: "Ferrero", variant: "Kinder Bueno", name: "Kinder Bueno", offQuery: "Kinder Bueno Ferrero" },
    { category: "Chocolates", subcategory: "Ferrero", brand: "Ferrero", variant: "Kinder Chocolate", name: "Kinder Chocolate", offQuery: "Kinder Chocolate Ferrero" },
    { category: "Chocolates", subcategory: "Ferrero", brand: "Ferrero", variant: "Raffaello", name: "Raffaello", offQuery: "Raffaello Ferrero" }
];

// Local verified exact item photos (used at MOST ONCE per image hash so ZERO images are ever reused!)
const LOCAL_EXACT_MAP = {
    apple: "apple.jpg",
    banana: "banana.jpg",
    mango: "mango.jpg",
    grapes: "grape.jpg",
    tomato: "tomato.jpg",
    potato: "potato.jpg",
    onion: "onion.jpg",
    carrot: "carrot.jpg",
    beetroot: "beetroot.jpg",
    spinach: "spinach.jpg",
    capsicum: "capsicum.jpg",
    brinjal: "brinjal.jpg",
    "basmati rice": "basmati.jpg",
    "brown rice": "brown-basmati.jpg",
    oats: "oats.jpg",
    "toor dal": "toor-dal.jpg",
    "urad dal": "urad.jpg",
    "moong dal": "green-moong.jpg",
    "masoor dal": "masoor.jpg",
    rajma: "rajma.jpg",
    "sunflower oil": "sunflower-oil.jpg",
    "groundnut oil": "groundnut-oil.jpg",
    "coconut oil": "coconut-oil.jpg",
    "sesame oil": "sesame-oil.jpg",
    "olive oil": "olive-oil.jpg",
    ghee: "ghee.jpg",
    butter: "butter.jpg",
    "turmeric powder": "turmeric.jpg",
    "chilli powder": "chilli-powder.jpg",
    "coriander powder": "coriander-powder.jpg",
    cumin: "cumin-powder.jpg",
    "mustard seeds": "mustard-seed.jpg",
    "garam masala": "garam-masala.jpg",
    "biryani masala": "biryani.jpg",
    milk: "milk.jpg",
    curd: "curd.jpg",
    paneer: "paneer.jpg",
    buttermilk: "buttermilk.jpg",
    yogurt: "greek-yogurt.jpg",
    bread: "bread.jpg",
    bun: "burger-bun.jpg",
    croissant: "croissant.jpg",
    "potato chips": "kettle-chips.jpg",
    mixture: "mixture.jpg",
    murukku: "murukku.jpg",
    tea: "tea.jpg",
    coffee: "filter-coffee.jpg",
    "green tea": "green-tea.jpg",
    "coconut water": "coconut-water.jpg",
    "frozen peas": "green-peas.jpg",
    "frozen corn": "sweet-corn.jpg",
    "french fries": "french-fries.jpg",
    "frozen nuggets": "nuggets.jpg",
    "bath soap": "soap.jpg",
    shampoo: "shampoo.jpg",
    conditioner: "conditioner.jpg",
    detergent: "detergent.jpg",
    "dishwash liquid": "dishwash.jpg",
    "floor cleaner": "floor-cleaner.jpg",
    "scrub pad": "sponge.jpg",
    pasta: "penne.jpg",
    "idli mix": "idli.jpg"
};

const usedHashes = new Set();
const usedUrls = new Set();
const UA = "GrocerMindAI/1.0 (https://grocermind-ai.vercel.app; grocery-catalog-sync)";
const sleep = ms => new Promise(r => setTimeout(r, ms));

function sha256(buf) {
    return crypto.createHash("sha256").update(buf).digest("hex");
}

function saveIfUnique(code, buf, ext = "jpg") {
    if (!buf || buf.length < 3000) return "";
    const hash = sha256(buf);
    if (usedHashes.has(hash)) return "";
    usedHashes.add(hash);
    const fname = `${code.toLowerCase()}.${ext}`;
    fs.writeFileSync(path.join(DOC_IMG_DIR, fname), buf);
    return `/products/doc/${fname}`;
}

function normalize(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

// Strict brand + variant check so "Dairy Milk Silk" NEVER matches plain "Dairy Milk"!
function matchesBrandedProduct(candidate, item) {
    const cname = normalize(`${candidate.product_name || ""} ${candidate.product_name_en || ""}`);
    const cbrand = normalize(candidate.brands || "");
    const all = `${cbrand} ${cname}`;
    const brandTokens = normalize(item.brand).split(" ").filter(t => t.length >= 2);
    const variantTokens = normalize(item.variant).split(" ").filter(t => t.length >= 2 && !["and", "the", "style", "indias"].includes(t));

    // Must match brand (allow "kinder" for Ferrero Kinder items)
    const brandOk = brandTokens.some(t => all.includes(t)) ||
        (item.brand === "Ferrero" && item.name.toLowerCase().includes("kinder") && all.includes("kinder")) ||
        (item.brand === "Ferrero" && item.name.toLowerCase().includes("raffaello") && all.includes("raffaello"));
    if (!brandOk) return false;

    // Must match ALL distinctive variant tokens
    for (const vt of variantTokens) {
        if (!cname.includes(vt)) return false;
    }

    // Disambiguate Dairy Milk vs Dairy Milk Silk!
    if (item.variant === "Dairy Milk" && cname.includes("silk")) return false;
    // Disambiguate KitKat vs KitKat Pops!
    if (item.variant === "KitKat" && cname.includes("pops")) return false;
    // Disambiguate Munch vs Munch Max!
    if (item.variant === "Munch" && cname.includes("max")) return false;
    // Disambiguate Amul Dark Chocolate vs Sugar Free Dark Chocolate!
    if (item.variant === "Dark Chocolate" && cname.includes("sugar free")) return false;

    return true;
}

async function fetchOpenFoodFactsPhoto(code, item) {
    const q = encodeURIComponent(item.offQuery || item.name);
    const endpoints = [
        `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${q}&search_simple=1&action=process&json=1&page_size=12&fields=product_name,product_name_en,brands,image_front_url,image_url,image_front_small_url`
    ];
    for (const url of endpoints) {
        try {
            const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(10000) });
            if (!res.ok) continue;
            const data = await res.json();
            const products = data.products || [];
            for (const cand of products) {
                if (!matchesBrandedProduct(cand, item)) continue;
                const imgUrl = cand.image_front_url || cand.image_url || cand.image_front_small_url || "";
                if (!imgUrl || usedUrls.has(imgUrl)) continue;
                const imgRes = await fetch(imgUrl, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(10000) });
                if (!imgRes.ok) continue;
                const ct = imgRes.headers.get("content-type") || "";
                if (!ct.startsWith("image/")) continue;
                const buf = Buffer.from(await imgRes.arrayBuffer());
                const saved = saveIfUnique(code, buf, ct.includes("png") ? "png" : ct.includes("webp") ? "webp" : "jpg");
                if (saved) {
                    usedUrls.add(imgUrl);
                    return saved;
                }
            }
        } catch { /* ignore and return "" -> Image unavailable */ }
    }
    return "";
}

async function fetchWikiPhoto(code, wikiTitle) {
    if (!wikiTitle) return "";
    try {
        const api = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(wikiTitle)}&prop=pageimages&piprop=thumbnail&pithumbsize=500&redirects=1&format=json`;
        const res = await fetch(api, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(10000) });
        if (!res.ok) return "";
        const data = await res.json();
        const pages = Object.values(data.query?.pages || {});
        const imgUrl = pages[0]?.thumbnail?.source || "";
        if (!imgUrl || usedUrls.has(imgUrl)) return "";
        if (/\.(svg|gif)(\?|$)/i.test(imgUrl)) return "";
        if (/diagram|anatomy|map|flag|logo|icon|stamp|chart|structure|drawing|sketch|painting|woman|women|child|boy|girl|portrait/i.test(imgUrl)) return "";
        const cleanUrl = imgUrl.split("?")[0];
        const imgRes = await fetch(cleanUrl, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(10000) });
        if (!imgRes.ok) return "";
        const ct = imgRes.headers.get("content-type") || "";
        if (!ct.startsWith("image/")) return "";
        const buf = Buffer.from(await imgRes.arrayBuffer());
        const saved = saveIfUnique(code, buf, ct.includes("png") ? "png" : "jpg");
        if (saved) {
            usedUrls.add(imgUrl);
            return saved;
        }
    } catch { /* ignore */ }
    return "";
}

async function run() {
    console.log(`Preparing exact ${CATALOG.length} products from user's document...`);
    // Clear old doc images so every run is clean and deterministic
    for (const f of fs.readdirSync(DOC_IMG_DIR)) {
        try { fs.unlinkSync(path.join(DOC_IMG_DIR, f)); } catch {}
    }

    const finalRows = [];
    let withImg = 0, unavail = 0;

    for (let i = 0; i < CATALOG.length; i++) {
        const item = CATALOG[i];
        const code = `GM-${String(i + 1).padStart(3, "0")}`;
        let imageUrl = "";

        // 1. Branded packaged products -> strictly fetch real packaging photo from Open Food Facts!
        if (item.offQuery) {
            imageUrl = await fetchOpenFoodFactsPhoto(code, item);
            await sleep(250);
        } else {
            // 2. Fresh / unbranded items -> try unique local verified photo first (only ONCE per image hash!)
            const localName = LOCAL_EXACT_MAP[item.name.toLowerCase()];
            if (localName) {
                const localPath = path.join(EXISTING_ITEMS_DIR, localName);
                if (fs.existsSync(localPath)) {
                    const buf = fs.readFileSync(localPath);
                    imageUrl = saveIfUnique(code, buf, "jpg");
                }
            }
            // 3. Otherwise try Wikipedia single-item photo
            if (!imageUrl && item.wiki) {
                imageUrl = await fetchWikiPhoto(code, item.wiki);
                await sleep(180);
            }
        }

        if (imageUrl) withImg++;
        else unavail++;

        const desc = item.brand
            ? `${item.brand} — ${item.variant || item.name} (${item.category}${item.subcategory ? ` · ${item.subcategory}` : ""})`
            : `${item.name} (${item.category})`;

        finalRows.push({
            product_code: code,
            name: item.name,
            category: item.category,
            subcategory: item.subcategory || "",
            brand: item.brand || "",
            variant: item.variant || "",
            image_url: imageUrl,
            description: desc
        });

        if ((i + 1) % 25 === 0 || i === CATALOG.length - 1) {
            console.log(`  Resolved ${i + 1}/${CATALOG.length} (exact image: ${withImg}, image unavailable: ${unavail})`);
        }
    }

    // Ensure DB columns exist & allow NULL for price/stock (never invent prices/stock!)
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

    // Replace products cleanly with EXACT document catalog
    await sql`DELETE FROM products`;

    await sql`
        INSERT INTO products (
            product_code, name, category, subcategory, brand, variant,
            price, original_price, unit, stock, emoji, image_url, description,
            badge, rating, review_count, is_bestseller, is_new_arrival, is_featured, is_available
        )
        SELECT * FROM UNNEST(
            ${finalRows.map(r => r.product_code)}::text[],
            ${finalRows.map(r => r.name)}::text[],
            ${finalRows.map(r => r.category)}::text[],
            ${finalRows.map(r => r.subcategory)}::text[],
            ${finalRows.map(r => r.brand)}::text[],
            ${finalRows.map(r => r.variant)}::text[],
            ${finalRows.map(() => null)}::numeric[],
            ${finalRows.map(() => null)}::numeric[],
            ${finalRows.map(() => "")}::text[],
            ${finalRows.map(() => null)}::int[],
            ${finalRows.map(() => "")}::text[],
            ${finalRows.map(r => r.image_url)}::text[],
            ${finalRows.map(r => r.description)}::text[],
            ${finalRows.map(() => "")}::text[],
            ${finalRows.map(() => null)}::numeric[],
            ${finalRows.map(() => 0)}::int[],
            ${finalRows.map(() => false)}::boolean[],
            ${finalRows.map(() => false)}::boolean[],
            ${finalRows.map(() => false)}::boolean[],
            ${finalRows.map(() => true)}::boolean[]
        )
    `;

    console.log(`SEEDED ${finalRows.length} EXACT PRODUCTS INTO NEON! (with unique image: ${withImg}, 'Image unavailable': ${unavail})`);
    // Log branded summary
    const branded = finalRows.filter(r => r.brand);
    console.log(`Branded items: ${branded.length} | With exact package photo: ${branded.filter(r => r.image_url).length}`);
    for (const r of branded.filter(r => r.image_url).slice(0, 12)) {
        console.log(`  OK  ${r.product_code} ${r.name} -> ${r.image_url}`);
    }
    const missingBranded = branded.filter(r => !r.image_url);
    if (missingBranded.length) {
        console.log(`Branded marked 'Image unavailable' (${missingBranded.length}):`);
        for (const r of missingBranded) console.log(`  --  ${r.product_code} ${r.name}`);
    }
}

run().catch(err => {
    console.error("Seed error:", err);
    process.exit(1);
});
