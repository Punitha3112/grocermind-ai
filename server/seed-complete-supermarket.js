import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { neon } from "@neondatabase/serverless";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
    console.error("Missing DATABASE_URL in server/.env");
    process.exit(1);
}
const sql = neon(DATABASE_URL);

const BRANDS_BY_DEPT = {
    "Fresh Vegetables": ["FarmFresh", "Kisan Direct", "GreenHarvest", "Local Farm"],
    "Fresh Fruits": ["OrchardGold", "FarmFresh", "NaturePick", "FreshSelect"],
    "Fresh Produce": ["FarmFresh", "Kisan Direct", "NaturePick"],
    "Dairy & Eggs": ["Amul", "Aavin", "Milky Mist", "Nandini", "Country Delight"],
    "Bakery & Breakfast": ["Britannia", "Harvest Gold", "Modern", "Kellogg's", "Quaker"],
    "Rice, Grains & Flours": ["Aashirvaad", "India Gate", "Daawat", "Fortune", "24 Mantra"],
    "Pulses & Dals": ["Tata Sampann", "24 Mantra", "Fortune", "GrocerMind Select"],
    "Pantry & Grains": ["Tata Sampann", "Aashirvaad", "India Gate"],
    "Cooking Oils & Ghee": ["Fortune", "Saffola", "Idhayam", "Dhara", "GRB"],
    "Spices & Masalas": ["Aachi", "Sakthi", "MDH", "Everest", "MTR"],
    "Dry Fruits & Nuts": ["Happilo", "Nutraj", "Farmley", "Tulsi"],
    "Snacks & Biscuits": ["Britannia", "Parle", "Lay's", "Haldiram's", "A2B"],
    "Snacks & Drinks": ["Haldiram's", "A2B", "Britannia", "Farmley"],
    "Beverages & Juices": ["Real", "Tropicana", "Paper Boat", "Coca-Cola", "Sprite"],
    "Tea, Coffee & Health Drinks": ["Bru", "Nescafé", "Taj Mahal", "Red Label", "Horlicks"],
    "Ready-to-Cook & Sauces": ["MTR", "Maggi", "Kissan", "Ching's", "Dr. Oetker"],
    "Frozen & Ice Cream": ["Amul", "Kwality Wall's", "McCain", "Arun", "Sumeru"],
    "Household & Cleaning": ["Surf Excel", "Ariel", "Vim", "Harpic", "Lizol"],
    "Household & Care": ["Vim", "Lizol", "Scotch-Brite"],
    "Personal Care & Wellness": ["Dove", "Nivea", "Himalaya", "Colgate", "Dettol"],
    "Baby Care": ["Pampers", "Huggies", "Johnson's", "Himalaya Baby", "Cerelac"],
    "Pet Care": ["Pedigree", "Whiskas", "Drools", "Me-O", "Purepet"],
    "Kitchen & Home Essentials": ["Prestige", "Milton", "Cello", "Borosil", "Pigeon"],
    "Pooja Essentials": ["Cycle Pure", "Mangaldeep", "Gopuram", "Zed Black"],
    "Stationery": ["Classmate", "Cello", "Faber-Castell", "Camlin", "Apsara"],
    "Electronics & Accessories": ["Duracell", "Philips", "Syska", "Anchor", "boAt"],
    "Organic Products": ["24 Mantra", "Organic India", "Organic Tattva", "Pro Nature"],
    "Imported & Gourmet Foods": ["Borges", "Barilla", "Lindt", "Kellogg's", "Lee Kum Kee"],
    "Combo Meals": ["GrocerMind Value", "Family Basket"]
};

const NEW_DEPARTMENTS = [
    {
        category: "Baby Care",
        subcategory: "Infant Essentials",
        emoji: "👶",
        items: [
            ["Baby Diapers (S - 40 pcs)", 499, 649, "pack"],
            ["Baby Diapers (M - 46 pcs)", 599, 799, "pack"],
            ["Baby Diapers (L - 42 pcs)", 649, 849, "pack"],
            ["Gentle Baby Wet Wipes (72s)", 145, 199, "pack"],
            ["No-Tears Baby Soap", 68, 85, "100g"],
            ["Mild Baby Shampoo", 198, 250, "200ml"],
            ["Baby Moisturizing Lotion", 215, 275, "200ml"],
            ["Gentle Baby Talc Powder", 142, 180, "200g"],
            ["Baby Massage Olive Oil", 225, 285, "200ml"],
            ["Soft Baby Rash Cream", 168, 215, "50g"],
            ["Baby Cereal Wheat Apple", 249, 295, "300g"],
            ["Infant Milk Formula Stage 1", 495, 560, "400g"],
            ["Anti-Colic Feeding Bottle", 245, 320, "250ml"],
            ["Spill-Proof Baby Sipper Cup", 199, 260, "piece"],
            ["Sensitive Baby Laundry Liquid", 269, 349, "500ml"]
        ]
    },
    {
        category: "Pet Care",
        subcategory: "Dog & Cat Supplies",
        emoji: "🐶",
        items: [
            ["Adult Dog Dry Food Chicken", 345, 420, "1.2 kg"],
            ["Puppy Starter Dry Food", 399, 480, "1.2 kg"],
            ["Adult Cat Food Ocean Fish", 285, 350, "1 kg"],
            ["Kitten Growth Dry Food", 315, 390, "1 kg"],
            ["Gentle Anti-Tick Pet Shampoo", 215, 275, "200ml"],
            ["Neem Pet Bath Soap", 85, 110, "100g"],
            ["Calcium Bone Dog Treats", 165, 210, "150g"],
            ["Creamy Cat Treat Sticks", 148, 190, "pack"],
            ["Bentonite Clumping Cat Litter", 389, 499, "5 kg"],
            ["Stainless Steel Pet Bowl", 159, 220, "piece"],
            ["Rubber Chew Ring Toy", 129, 175, "piece"],
            ["Pet Grooming Slicker Brush", 189, 250, "piece"]
        ]
    },
    {
        category: "Kitchen & Home Essentials",
        subcategory: "Cookware & Storage",
        emoji: "🍽️",
        items: [
            ["Stainless Steel Dinner Plates (4)", 449, 599, "set"],
            ["Steel Serving Bowls (4)", 269, 360, "set"],
            ["Steel Spoon & Fork Set (12)", 229, 299, "set"],
            ["Chef Kitchen Knife 8-Inch", 189, 260, "piece"],
            ["Clear Drinking Glasses (6)", 279, 360, "set"],
            ["Insulated Steel Water Bottle", 349, 499, "1 litre"],
            ["3-Container Steel Lunch Box", 499, 680, "set"],
            ["Airtight Storage Containers (6)", 399, 549, "set"],
            ["7-Cup Steel Masala Box", 425, 580, "piece"],
            ["3L Inner-Lid Pressure Cooker", 1299, 1699, "piece"],
            ["Non-Stick Frying Pan 24cm", 649, 899, "piece"],
            ["Induction Cooking Pot 2L", 599, 799, "piece"],
            ["Wooden Cutting Board", 249, 349, "piece"],
            ["Stainless Vegetable Peeler", 79, 110, "piece"],
            ["4-Sided Box Cheese Grater", 149, 210, "piece"],
            ["Cotton Kitchen Towels (3)", 169, 230, "pack"],
            ["Reusable Ziplock Bags (20)", 129, 175, "pack"],
            ["Pedal Plastic Dustbin 12L", 349, 460, "piece"],
            ["Heavy-Duty Bath Bucket 20L", 229, 299, "piece"],
            ["Plastic Bath Mug 1L", 49, 70, "piece"],
            ["Non-Slip Clothes Hangers (10)", 199, 269, "pack"],
            ["Aluminium Foil Roll 18m", 138, 179, "roll"]
        ]
    },
    {
        category: "Pooja Essentials",
        subcategory: "Daily Worship",
        emoji: "🪔",
        items: [
            ["Sandalwood Agarbathi Pack", 65, 85, "100 sticks"],
            ["Jasmine Fragrance Incense", 62, 80, "100 sticks"],
            ["Pure Bhimseni Camphor", 145, 190, "100g"],
            ["Round Cotton Wicks (100)", 38, 52, "pack"],
            ["Pure Til Pooja Oil", 168, 215, "500ml"],
            ["Organic Red Kumkum Powder", 42, 58, "100g"],
            ["Sacred Turmeric Haldi Pack", 38, 52, "100g"],
            ["Chandan Sandalwood Powder", 92, 125, "50g"],
            ["Brass Pooja Plate Thali", 399, 520, "piece"],
            ["Clay Earthen Diyas (12 pcs)", 75, 105, "pack"],
            ["Traditional Brass Deepam Lamp", 299, 399, "piece"],
            ["Natural Sambrani Dhoop Cups", 88, 115, "12 pcs"],
            ["Sacred Red Kalawa Thread", 28, 40, "roll"]
        ]
    },
    {
        category: "Stationery",
        subcategory: "School & Office",
        emoji: "📚",
        items: [
            ["Single-Line Ruled Notebook", 58, 75, "172 pages"],
            ["Unruled Drawing Notebook", 52, 68, "100 pages"],
            ["Blue Ballpoint Pens (10 pcs)", 68, 90, "pack"],
            ["Black Gel Pens (5 pcs)", 55, 70, "pack"],
            ["HB Graphite Pencils (10 pcs)", 48, 65, "pack"],
            ["Dust-Free Erasers (5 pcs)", 28, 38, "pack"],
            ["Dual-Blade Sharpeners (5)", 32, 45, "pack"],
            ["Clear Plastic Ruler 30cm", 22, 30, "piece"],
            ["Wax Crayons Box (24 shades)", 78, 99, "box"],
            ["Colour Pencils (12 shades)", 92, 120, "box"],
            ["Washable Sketch Pens (12)", 64, 85, "pack"],
            ["Permanent Black Markers (2)", 48, 65, "pack"],
            ["Pastel Highlighter Set (4)", 98, 130, "pack"],
            ["White Craft Glue Bottle", 42, 55, "100ml"],
            ["Stainless Office Scissors", 69, 95, "piece"],
            ["Mini Stapler + Pin Box", 85, 115, "set"],
            ["A4 Button Folders (5 pcs)", 89, 120, "pack"],
            ["Sticky Notes Cube (400s)", 75, 99, "pack"],
            ["Complete Geometry Box", 135, 175, "box"],
            ["Zipper Canvas Pencil Pouch", 118, 160, "piece"]
        ]
    },
    {
        category: "Electronics & Accessories",
        subcategory: "Home Utility",
        emoji: "🔋",
        items: [
            ["AA Alkaline Batteries (4 pcs)", 128, 160, "pack"],
            ["AAA Alkaline Batteries (4 pcs)", 124, 155, "pack"],
            ["9W Cool Day LED Bulb", 89, 140, "piece"],
            ["12W Bright LED Bulb", 118, 185, "piece"],
            ["4-Socket Surge Extension Board", 449, 649, "piece"],
            ["20W Fast USB-C Wall Charger", 549, 899, "piece"],
            ["Braided Type-C USB Cable 1m", 199, 349, "piece"],
            ["Wired Stereo Earphones", 299, 499, "piece"],
            ["10000mAh Slim Power Bank", 899, 1499, "piece"],
            ["Rechargeable LED Torch", 279, 399, "piece"],
            ["Portable Emergency LED Light", 499, 699, "piece"],
            ["3-Pin Heavy Electrical Plug", 68, 95, "piece"]
        ]
    },
    {
        category: "Organic Products",
        subcategory: "Certified Organic",
        emoji: "🌱",
        items: [
            ["Organic Raw Brown Rice", 138, 175, "1 kg"],
            ["Organic Natural Jaggery Powder", 96, 128, "500g"],
            ["Organic Forest Multiflora Honey", 285, 360, "500g"],
            ["Organic Cold-Pressed Coconut Oil", 349, 440, "500ml"],
            ["Organic Yellow Toor Dal", 198, 250, "1 kg"],
            ["Organic Foxtail Millet", 129, 165, "500g"],
            ["Organic Tulsi Green Tea", 189, 240, "25 bags"],
            ["Organic Salem Turmeric Powder", 78, 105, "200g"],
            ["Organic Groundnut Oil", 298, 375, "1 litre"],
            ["Organic Roasted Flax Seeds", 118, 155, "250g"],
            ["Organic Red Poha", 82, 108, "500g"],
            ["Organic Cane Brown Sugar", 76, 98, "500g"]
        ]
    },
    {
        category: "Imported & Gourmet Foods",
        subcategory: "World Pantry",
        emoji: "🌍",
        items: [
            ["Spanish Extra Virgin Olive Oil", 649, 850, "500ml"],
            ["Italian Aged Balsamic Vinegar", 389, 499, "250ml"],
            ["Arrabbiata Gourmet Pasta Sauce", 229, 295, "400g"],
            ["Belgian 85% Dark Chocolate", 299, 375, "100g"],
            ["Pure Canadian Maple Syrup", 499, 650, "250ml"],
            ["Peruvian Tri-Colour Quinoa", 349, 440, "500g"],
            ["Thai Red Curry Paste", 189, 245, "115g"],
            ["Pitted Kalamata Black Olives", 269, 340, "340g"],
            ["Roasted Sushi Nori Sheets", 249, 320, "10 sheets"],
            ["Cold-Pressed Avocado Oil", 699, 899, "250ml"],
            ["Sea Salt Sourdough Crackers", 215, 275, "150g"],
            ["Truffle Flavoured Olive Oil", 599, 799, "250ml"]
        ]
    }
];

async function run() {
    // 1. Ensure new columns exist on products
    await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS brand TEXT DEFAULT 'GrocerMind Fresh'`;
    await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS subcategory TEXT DEFAULT ''`;
    await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS rating NUMERIC(2, 1) DEFAULT 4.5`;
    await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS review_count INTEGER DEFAULT 0`;
    await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS is_bestseller BOOLEAN NOT NULL DEFAULT FALSE`;
    await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS is_new_arrival BOOLEAN NOT NULL DEFAULT FALSE`;

    // 2. Insert new Indian supermarket departments (idempotent: skip if name exists)
    const existingRows = await sql`SELECT LOWER(name) AS n FROM products`;
    const existing = new Set(existingRows.map(r => r.n));
    const toInsert = [];
    let idx = 0;

    for (const dept of NEW_DEPARTMENTS) {
        const brands = BRANDS_BY_DEPT[dept.category] || ["GrocerMind Select"];
        for (const [name, price, mrp, unit] of dept.items) {
            if (existing.has(name.toLowerCase())) continue;
            const brand = brands[idx % brands.length];
            const rating = Number((4.0 + ((idx * 3) % 10) * 0.1).toFixed(1));
            const reviews = 18 + ((idx * 29) % 340);
            const isBestseller = idx % 5 === 0;
            const isNewArrival = idx % 3 === 0;
            const badge = isBestseller ? "Bestseller" : isNewArrival ? "New" : "Value Deal";
            const stock = 22 + ((idx * 9) % 95);
            const desc = `${brand} ${name} (${unit}) — quality ${dept.subcategory.toLowerCase()} stocked fresh in our supermarket.`;
            toInsert.push({
                name,
                category: dept.category,
                subcategory: dept.subcategory,
                brand,
                price,
                original_price: mrp,
                unit,
                stock,
                emoji: dept.emoji,
                description: desc,
                badge,
                rating,
                review_count: reviews,
                is_bestseller: isBestseller,
                is_new_arrival: isNewArrival,
                is_featured: false,
                is_available: true
            });
            idx++;
        }
    }

    if (toInsert.length > 0) {
        console.log(`Inserting ${toInsert.length} new products across 8 Indian supermarket departments...`);
        await sql`
            INSERT INTO products (
                name, category, subcategory, brand, price, original_price, unit, stock,
                emoji, description, badge, rating, review_count, is_bestseller, is_new_arrival,
                is_featured, is_available
            )
            SELECT * FROM UNNEST(
                ${toInsert.map(p => p.name)}::text[],
                ${toInsert.map(p => p.category)}::text[],
                ${toInsert.map(p => p.subcategory)}::text[],
                ${toInsert.map(p => p.brand)}::text[],
                ${toInsert.map(p => p.price)}::numeric[],
                ${toInsert.map(p => p.original_price)}::numeric[],
                ${toInsert.map(p => p.unit)}::text[],
                ${toInsert.map(p => p.stock)}::int[],
                ${toInsert.map(p => p.emoji)}::text[],
                ${toInsert.map(p => p.description)}::text[],
                ${toInsert.map(p => p.badge)}::text[],
                ${toInsert.map(p => p.rating)}::numeric[],
                ${toInsert.map(p => p.review_count)}::int[],
                ${toInsert.map(p => p.is_bestseller)}::boolean[],
                ${toInsert.map(p => p.is_new_arrival)}::boolean[],
                ${toInsert.map(p => p.is_featured)}::boolean[],
                ${toInsert.map(p => p.is_available)}::boolean[]
            )
        `;
        console.log(`Inserted ${toInsert.length} products!`);
    } else {
        console.log("All 8 new departments already seeded.");
    }

    // 3. Backfill realistic brand, subcategory, rating, review_count, bestseller/new flags for existing products
    const allRows = await sql`
        SELECT id, category, badge, brand, review_count
        FROM products
        WHERE review_count = 0 OR brand IS NULL OR brand = 'GrocerMind Fresh'
    `;
    if (allRows.length > 0) {
        console.log(`Backfilling rich metadata for ${allRows.length} existing products...`);
        const BATCH = 200;
        for (let i = 0; i < allRows.length; i += BATCH) {
            const slice = allRows.slice(i, i + BATCH);
            const ids = slice.map(r => r.id);
            const brands = slice.map((r, j) => {
                const list = BRANDS_BY_DEPT[r.category] || ["GrocerMind Select"];
                return list[(r.id + j) % list.length];
            });
            const ratings = slice.map(r => Number((4.0 + ((r.id * 7) % 10) * 0.1).toFixed(1)));
            const reviews = slice.map(r => 24 + ((r.id * 37) % 420));
            const bestsellers = slice.map(r => /bestseller|popular/i.test(r.badge || "") || r.id % 9 === 0);
            const newArrivals = slice.map(r => /new/i.test(r.badge || "") || r.id % 11 === 0);

            await sql`
                UPDATE products AS p
                SET
                    brand = v.brand,
                    subcategory = CASE WHEN COALESCE(p.subcategory, '') = '' THEN p.category ELSE p.subcategory END,
                    rating = v.rating,
                    review_count = v.review_count,
                    is_bestseller = v.is_bestseller,
                    is_new_arrival = v.is_new_arrival
                FROM UNNEST(
                    ${ids}::int[],
                    ${brands}::text[],
                    ${ratings}::numeric[],
                    ${reviews}::int[],
                    ${bestsellers}::boolean[],
                    ${newArrivals}::boolean[]
                ) AS v(id, brand, rating, review_count, is_bestseller, is_new_arrival)
                WHERE p.id = v.id
            `;
        }
        console.log("Metadata backfill complete!");
    }

    const summary = await sql`
        SELECT category, COUNT(*)::int AS items
        FROM products
        GROUP BY category
        ORDER BY items DESC, category ASC
    `;
    console.log(`FINAL NEON TOTAL: ${summary.reduce((s, r) => s + r.items, 0)} products across ${summary.length} categories!`);
    for (const r of summary) console.log(`  - ${r.category}: ${r.items}`);
}

run().catch(err => {
    console.error("Error:", err);
    process.exit(1);
});
