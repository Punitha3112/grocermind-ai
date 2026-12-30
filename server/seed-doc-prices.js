import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });

if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing in server/.env");
}

const sql = neon(process.env.DATABASE_URL);

// [product_code, price_inr, original_price_inr_or_null, unit, stock, badge_or_empty, bestseller, new_arrival]
const PRICING = [
    // ---- Fruits (GM-001..010) ----
    ["GM-001", 180, 210, "kg", 55, "Fresh", true, false],
    ["GM-002", 52, 65, "dozen", 80, "", true, false],
    ["GM-003", 95, 115, "kg", 60, "", false, false],
    ["GM-004", 160, 195, "kg", 40, "Seasonal", true, true],
    ["GM-005", 110, 130, "kg", 45, "", false, false],
    ["GM-006", 190, 225, "kg", 38, "Fresh", false, false],
    ["GM-007", 55, null, "piece", 35, "", false, false],
    ["GM-008", 65, 80, "piece", 30, "", false, true],
    ["GM-009", 78, null, "kg", 42, "", false, false],
    ["GM-010", 85, 99, "piece", 28, "", false, false],

    // ---- Vegetables (GM-011..025) ----
    ["GM-011", 38, 48, "kg", 110, "Fresh", true, false],
    ["GM-012", 34, 42, "kg", 120, "", true, false],
    ["GM-013", 44, 55, "kg", 115, "", true, false],
    ["GM-014", 54, 65, "kg", 65, "", false, false],
    ["GM-015", 68, null, "kg", 50, "", false, false],
    ["GM-016", 32, 40, "piece", 60, "", false, false],
    ["GM-017", 45, 55, "piece", 45, "", false, false],
    ["GM-018", 48, null, "kg", 52, "", false, false],
    ["GM-019", 60, 72, "bunch", 40, "", false, false],
    ["GM-020", 46, null, "kg", 55, "", false, false],
    ["GM-021", 25, 30, "bunch", 70, "Organic", false, false],
    ["GM-022", 36, 45, "kg", 68, "", false, false],
    ["GM-023", 28, null, "250g", 75, "", false, false],
    ["GM-024", 72, 85, "kg", 48, "", false, false],
    ["GM-025", 52, 64, "kg", 58, "", false, false],

    // ---- Rice & Grains (GM-026..035) ----
    ["GM-026", 145, 175, "kg", 65, "Bestseller", true, false],
    ["GM-027", 72, 85, "kg", 90, "", true, false],
    ["GM-028", 68, 78, "kg", 95, "", false, false],
    ["GM-029", 118, 138, "kg", 45, "Healthy", false, false],
    ["GM-030", 54, 62, "kg", 85, "", false, false],
    ["GM-031", 75, 88, "kg", 50, "", false, false],
    ["GM-032", 125, 145, "kg", 40, "", false, true],
    ["GM-033", 62, null, "500g", 55, "", false, false],
    ["GM-034", 165, 199, "kg", 48, "Hot Deal", true, false],
    ["GM-035", 82, null, "500g", 38, "", false, false],

    // ---- Dals & Pulses (GM-036..043) ----
    ["GM-036", 168, 195, "kg", 70, "Bestseller", true, false],
    ["GM-037", 148, 170, "kg", 60, "", false, false],
    ["GM-038", 136, 158, "kg", 62, "", false, false],
    ["GM-039", 104, 120, "kg", 68, "", false, false],
    ["GM-040", 118, 135, "kg", 55, "", false, false],
    ["GM-041", 155, 180, "kg", 42, "", false, false],
    ["GM-042", 132, 150, "kg", 48, "", false, false],
    ["GM-043", 98, 115, "kg", 58, "", false, false],

    // ---- Oils & Ghee (GM-044..050) ----
    ["GM-044", 149, 175, "litre", 75, "Hot Deal", true, false],
    ["GM-045", 198, 225, "litre", 50, "", false, false],
    ["GM-046", 245, 280, "litre", 45, "", false, false],
    ["GM-047", 295, 340, "litre", 32, "", false, false],
    ["GM-048", 599, 720, "500ml", 24, "Premium", false, true],
    ["GM-049", 645, 710, "litre", 30, "Bestseller", true, false],
    ["GM-050", 268, 295, "500g", 40, "", false, false],

    // ---- Spices & Masala (GM-051..060) ----
    ["GM-051", 42, 50, "100g", 90, "", false, false],
    ["GM-052", 58, 68, "100g", 85, "", false, false],
    ["GM-053", 38, 45, "100g", 88, "", false, false],
    ["GM-054", 115, 135, "100g", 45, "", false, false],
    ["GM-055", 72, 85, "100g", 55, "", false, false],
    ["GM-056", 28, 35, "100g", 95, "", false, false],
    ["GM-057", 78, 92, "100g", 65, "Popular", true, false],
    ["GM-058", 52, 60, "100g", 72, "", false, false],
    ["GM-059", 48, 56, "100g", 65, "", false, false],
    ["GM-060", 68, 82, "100g", 60, "", false, false],

    // ---- Dairy Products (GM-061..068) ----
    ["GM-061", 66, 72, "litre", 95, "Fresh", true, false],
    ["GM-062", 42, 48, "500g", 70, "", false, false],
    ["GM-063", 95, 110, "200g", 48, "Fresh", true, false],
    ["GM-064", 132, 150, "200g", 42, "", false, false],
    ["GM-065", 58, 62, "100g", 55, "", false, false],
    ["GM-066", 22, 25, "500ml", 65, "", false, false],
    ["GM-067", 72, 82, "250ml", 38, "", false, false],
    ["GM-068", 65, 75, "400g", 40, "", false, true],

    // ---- Bakery (GM-069..075) ----
    ["GM-069", 45, 52, "pack", 65, "Fresh", true, false],
    ["GM-070", 30, 35, "pack", 60, "", false, false],
    ["GM-071", 120, 145, "pack", 30, "", false, false],
    ["GM-072", 48, 58, "pack", 52, "", false, false],
    ["GM-073", 65, 80, "pack", 58, "", false, false],
    ["GM-074", 45, 55, "piece", 35, "", false, true],
    ["GM-075", 55, 65, "pack", 40, "", false, false],

    // ---- Snacks (GM-076..084 + Branded GM-135..163) ----
    ["GM-076", 35, 40, "pack", 90, "", false, false],
    ["GM-077", 30, 35, "pack", 95, "", false, false],
    ["GM-078", 55, 65, "250g", 65, "", false, false],
    ["GM-079", 62, 75, "200g", 58, "", false, false],
    ["GM-080", 40, 48, "pack", 70, "", false, false],
    ["GM-081", 85, 99, "pack", 60, "", false, false],
    ["GM-082", 35, 40, "pack", 75, "", false, false],
    ["GM-083", 199, 240, "200g", 40, "Hot Deal", false, false],
    ["GM-084", 58, 70, "250g", 68, "", false, false],
    ["GM-135", 20, 25, "pack", 110, "Bestseller", true, false],
    ["GM-136", 20, 25, "pack", 105, "Popular", true, false],
    ["GM-137", 20, null, "pack", 100, "", false, false],
    ["GM-138", 20, 25, "pack", 85, "", false, false],
    ["GM-139", 20, null, "pack", 85, "", false, false],
    ["GM-140", 20, null, "pack", 75, "", false, false],
    ["GM-141", 20, null, "pack", 70, "", false, false],
    ["GM-142", 110, 125, "can", 42, "Premium", false, true],
    ["GM-143", 110, 125, "can", 40, "", false, true],
    ["GM-144", 25, 30, "pack", 65, "", false, false],
    ["GM-145", 30, 35, "pack", 60, "", false, true],
    ["GM-146", 10, null, "pack", 150, "Bestseller", true, false],
    ["GM-147", 15, null, "pack", 110, "", false, false],
    ["GM-148", 15, null, "pack", 105, "", false, false],
    ["GM-149", 30, 35, "pack", 95, "Popular", true, false],
    ["GM-150", 30, 35, "pack", 110, "Bestseller", true, false],
    ["GM-151", 32, 38, "pack", 95, "", false, false],
    ["GM-152", 25, 30, "pack", 88, "", false, false],
    ["GM-153", 38, 45, "pack", 75, "", false, false],
    ["GM-154", 35, 40, "pack", 82, "", false, false],
    ["GM-155", 40, 48, "pack", 78, "Hot Deal", true, false],
    ["GM-156", 30, 35, "pack", 85, "", false, false],
    ["GM-157", 35, 42, "pack", 80, "", false, false],
    ["GM-158", 35, 40, "pack", 95, "Bestseller", true, false],
    ["GM-159", 38, 45, "pack", 85, "", false, false],
    ["GM-160", 42, 50, "pack", 65, "", false, false],
    ["GM-161", 40, 48, "pack", 62, "", false, false],
    ["GM-162", 45, 55, "pack", 68, "", false, false],
    ["GM-163", 48, 58, "pack", 55, "", false, true],

    // ---- Chocolates (GM-164..191) ----
    ["GM-164", 45, 50, "bar", 100, "Bestseller", true, false],
    ["GM-165", 85, 95, "bar", 75, "Popular", true, false],
    ["GM-166", 20, null, "bar", 120, "", false, false],
    ["GM-167", 15, null, "bar", 125, "", false, false],
    ["GM-168", 20, null, "pack", 110, "", false, false],
    ["GM-169", 35, 40, "bar", 80, "", false, false],
    ["GM-170", 110, 125, "bar", 52, "Premium", false, false],
    ["GM-171", 45, 52, "pack", 65, "", false, false],
    ["GM-172", 95, 110, "bar", 50, "", false, false],
    ["GM-173", 175, 210, "box", 38, "Gift Pack", true, true],
    ["GM-174", 35, 40, "bar", 115, "Bestseller", true, false],
    ["GM-175", 15, null, "bar", 120, "", false, false],
    ["GM-176", 25, 30, "bar", 95, "", false, false],
    ["GM-177", 20, null, "bar", 110, "", false, false],
    ["GM-178", 30, 35, "bar", 85, "", false, false],
    ["GM-179", 40, 48, "pack", 70, "", false, true],
    ["GM-180", 45, 50, "bar", 75, "", false, false],
    ["GM-181", 110, 125, "bar", 58, "Hot Deal", false, false],
    ["GM-182", 115, 130, "bar", 52, "", false, false],
    ["GM-183", 115, 130, "bar", 44, "", false, true],
    ["GM-184", 135, 150, "bar", 36, "Premium", false, false],
    ["GM-185", 125, 140, "pack", 48, "", false, false],
    ["GM-186", 130, 145, "bar", 40, "", false, false],
    ["GM-187", 349, 399, "box", 28, "Luxury", true, true],
    ["GM-188", 45, 50, "piece", 80, "Popular", true, false],
    ["GM-189", 65, 75, "pack", 55, "", false, true],
    ["GM-190", 55, 65, "pack", 60, "", false, false],
    ["GM-191", 285, 330, "box", 25, "Premium", false, true],

    // ---- Beverages (GM-085..092) ----
    ["GM-085", 145, 168, "250g", 70, "Bestseller", true, false],
    ["GM-086", 185, 215, "100g", 58, "", true, false],
    ["GM-087", 160, 190, "pack", 45, "Healthy", false, false],
    ["GM-088", 110, 128, "litre", 65, "", false, false],
    ["GM-089", 45, 50, "750ml", 85, "", false, false],
    ["GM-090", 115, 125, "can", 50, "", false, false],
    ["GM-091", 20, null, "litre", 140, "", false, false],
    ["GM-092", 42, 48, "200ml", 72, "Fresh", false, false],

    // ---- Frozen Foods (GM-093..098) ----
    ["GM-093", 95, 115, "500g", 52, "", false, false],
    ["GM-094", 105, 125, "500g", 48, "", false, false],
    ["GM-095", 135, 160, "500g", 44, "Popular", true, false],
    ["GM-096", 120, 140, "pack", 40, "", false, false],
    ["GM-097", 185, 220, "tub", 35, "Hot Deal", true, false],
    ["GM-098", 165, 195, "pack", 38, "", false, true],

    // ---- Ready-to-Cook (GM-128..134) ----
    ["GM-128", 14, null, "pack", 150, "Bestseller", true, false],
    ["GM-129", 68, 82, "500g", 65, "", false, false],
    ["GM-130", 42, 50, "400g", 72, "", false, false],
    ["GM-131", 85, 99, "500g", 55, "", false, false],
    ["GM-132", 88, 105, "500g", 52, "", false, false],
    ["GM-133", 115, 135, "pack", 48, "Festive", false, false],
    ["GM-134", 55, 65, "pack", 62, "", false, false],

    // ---- Personal Care (GM-099..107) ----
    ["GM-099", 42, 48, "bar", 95, "", false, false],
    ["GM-100", 185, 220, "bottle", 48, "", false, false],
    ["GM-101", 175, 210, "bottle", 42, "", false, false],
    ["GM-102", 95, 112, "150g", 70, "Bestseller", true, false],
    ["GM-103", 38, 45, "piece", 85, "", false, false],
    ["GM-104", 165, 195, "tube", 45, "", false, false],
    ["GM-105", 125, 148, "200ml", 52, "", false, false],
    ["GM-106", 215, 255, "250ml", 38, "", false, true],
    ["GM-107", 195, 240, "can", 42, "Hot Deal", false, false],

    // ---- Household Cleaning (GM-108..115) ----
    ["GM-108", 165, 195, "kg", 55, "Bestseller", true, false],
    ["GM-109", 115, 135, "500ml", 62, "", false, false],
    ["GM-110", 145, 175, "litre", 48, "", false, false],
    ["GM-111", 98, 115, "500ml", 58, "", false, false],
    ["GM-112", 75, 90, "litre", 50, "", false, false],
    ["GM-113", 185, 220, "bottle", 36, "", false, true],
    ["GM-114", 35, 42, "pack", 85, "", false, false],
    ["GM-115", 85, 105, "roll", 68, "", false, false],

    // ---- Baby Care (GM-116..121) ----
    ["GM-116", 399, 465, "pack", 35, "Popular", true, false],
    ["GM-117", 58, 68, "bar", 65, "", false, false],
    ["GM-118", 195, 225, "bottle", 40, "", false, false],
    ["GM-119", 145, 170, "200g", 44, "", false, false],
    ["GM-120", 125, 155, "pack", 50, "Hot Deal", false, false],
    ["GM-121", 265, 305, "box", 32, "", false, false],

    // ---- Kitchen Essentials (GM-122..127) ----
    ["GM-122", 115, 138, "roll", 55, "", false, false],
    ["GM-123", 68, 82, "pack", 75, "", false, false],
    ["GM-124", 48, 58, "pack", 80, "", false, false],
    ["GM-125", 249, 320, "set", 28, "Hot Deal", false, true],
    ["GM-126", 15, 20, "pack", 120, "", false, false],
    ["GM-127", 95, 115, "roll", 64, "", false, false]
];

async function run() {
    let updated = 0;
    for (const [code, price, originalPrice, unit, stock, badge, bestseller, newArrival] of PRICING) {
        const rows = await sql`
            UPDATE products
            SET
                price = ${price},
                original_price = ${originalPrice},
                unit = ${unit},
                stock = ${stock},
                badge = ${badge || ""},
                is_bestseller = ${Boolean(bestseller)},
                is_new_arrival = ${Boolean(newArrival)},
                is_available = true,
                updated_at = NOW()
            WHERE product_code = ${code}
            RETURNING id
        `;
        if (rows.length > 0) updated++;
        else console.warn("NOT FOUND:", code);
    }

    const [stats] = await sql`
        SELECT
            COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE price IS NOT NULL AND price > 0)::int AS priced,
            COUNT(*) FILTER (WHERE stock IS NOT NULL AND stock > 0)::int AS stocked,
            COUNT(*) FILTER (WHERE original_price IS NOT NULL AND original_price > price)::int AS discounted,
            COUNT(*) FILTER (WHERE is_bestseller = true)::int AS bestsellers,
            COUNT(*) FILTER (WHERE is_new_arrival = true)::int AS new_arrivals
        FROM products
    `;
    console.log(`SEEDED ${updated}/${PRICING.length} PRODUCTS.`);
    console.log("NEON STATS:", stats);
}

run().catch(err => {
    console.error("Failed to seed prices:", err);
    process.exit(1);
});
