import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });

const sql = neon(process.env.DATABASE_URL);
const DOC_IMG_DIR = path.resolve(__dirname, "../public/products/doc");
const UA = "GrocerMindAI/1.0 (https://grocermind-ai.vercel.app; grocery-catalog)";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const sha256 = buf => crypto.createHash("sha256").update(buf).digest("hex");
const norm = s => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

// Load hashes of all already-saved images so we NEVER reuse an image!
const usedHashes = new Set();
for (const f of fs.readdirSync(DOC_IMG_DIR)) {
    const p = path.join(DOC_IMG_DIR, f);
    if (fs.statSync(p).isFile()) {
        usedHashes.add(sha256(fs.readFileSync(p)));
    }
}

// Targeted exact queries for the remaining branded items using Open Food Facts v2 Search (much faster & more reliable!)
const TARGETS = [
    ["GM-128", "maggi", ["maggi", "noodles"], ["maggi masala", "maggi 2 minute noodles"]],
    ["GM-135", "lay", ["magic", "masala"], ["magic masala", "lays magic masala"]],
    ["GM-137", "lay", ["classic", "salted"], ["classic salted lays", "lays salted"]],
    ["GM-138", "bingo", ["mad", "angles"], ["mad angles", "bingo mad angles"]],
    ["GM-139", "bingo", ["tedhe", "medhe"], ["tedhe medhe", "bingo tedhe medhe"]],
    ["GM-140", "uncle", ["spicy"], ["uncle chipps spicy treat", "uncle chipps"]],
    ["GM-141", "uncle", ["salted"], ["uncle chipps plain salted", "uncle chipps salted"]],
    ["GM-147", "parle", ["monaco"], ["parle monaco", "monaco biscuit"]],
    ["GM-148", "parle", ["krackjack"], ["krackjack", "parle krackjack"]],
    ["GM-150", "britannia", ["good", "day"], ["britannia good day", "good day butter"]],
    ["GM-151", "britannia", ["marie", "gold"], ["marie gold", "britannia marie gold"]],
    ["GM-152", "britannia", ["50", "50"], ["britannia 50 50", "britannia 50-50"]],
    ["GM-155", "sunfeast", ["dark", "fantasy"], ["dark fantasy", "sunfeast dark fantasy"]],
    ["GM-156", "sunfeast", ["marie", "light"], ["marie light", "sunfeast marie light"]],
    ["GM-158", "oreo", ["oreo"], ["oreo original", "oreo biscuit"]],
    ["GM-159", "oreo", ["chocolate"], ["oreo chocolate creme", "oreo chocolate"]],
    ["GM-160", "unibic", ["choco", "chip"], ["unibic choco chip", "choco chip unibic"]],
    ["GM-161", "unibic", ["butter"], ["unibic butter cookies", "unibic butter"]],
    ["GM-162", "mcvitie", ["digestive"], ["mcvities digestive", "mcvitie digestive"]],
    ["GM-163", "mcvitie", ["oat"], ["mcvities fruit oats", "mcvities oats"]],
    ["GM-164", "cadbury", ["dairy", "milk"], ["dairy milk", "cadbury dairy milk"]],
    ["GM-165", "cadbury", ["silk"], ["dairy milk silk", "cadbury silk"]],
    ["GM-167", "cadbury", ["perk"], ["cadbury perk", "perk chocolate"]],
    ["GM-169", "cadbury", ["fuse"], ["cadbury fuse"]],
    ["GM-170", "cadbury", ["bournville"], ["bournville", "cadbury bournville"]],
    ["GM-172", "cadbury", ["temptation"], ["cadbury temptations", "temptations"]],
    ["GM-174", "kitkat", ["kitkat"], ["kitkat nestle", "kit kat"]],
    ["GM-179", "kitkat", ["pop"], ["kitkat pops", "kit kat pops"]],
    ["GM-180", "amul", ["milk", "chocolate"], ["amul milk chocolate"]],
    ["GM-181", "amul", ["dark", "chocolate"], ["amul dark chocolate"]],
    ["GM-183", "amul", ["orange"], ["amul tropical orange", "amul orange"]],
    ["GM-185", "amul", ["chocominis"], ["amul chocominis", "chocominis"]],
    ["GM-186", "amul", ["sugar", "free"], ["amul sugar free dark", "amul sugar free"]],
    ["GM-187", "ferrero", ["rocher"], ["ferrero rocher"]],
    ["GM-188", "kinder", ["joy"], ["kinder joy"]],
    ["GM-189", "kinder", ["bueno"], ["kinder bueno"]],
    ["GM-190", "kinder", ["chocolate"], ["kinder chocolate"]],
    ["GM-191", "raffaello", ["raffaello"], ["raffaello ferrero", "raffaello"]]
];

function checkMatch(code, cand, brandKey, reqTokens) {
    const name = norm(`${cand.product_name || ""} ${cand.product_name_en || ""}`);
    const brands = norm(cand.brands || "");
    const all = `${brands} ${name}`;

    // Disambiguate KitKat vs KitKat Pops and Dairy Milk vs Dairy Milk Silk
    if (code === "GM-164" && name.includes("silk")) return false;
    if (code === "GM-164" && (name.includes("oreo") || name.includes("crackle") || name.includes("roast almond") || name.includes("fruit and nut") || name.includes("bubbly"))) return false;
    if (code === "GM-174" && (name.includes("pop") || name.includes("chunky") || name.includes("dark") || name.includes("white") || name.includes("spread") || name.includes("cereal"))) return false;
    if (code === "GM-158" && (name.includes("chocolate") || name.includes("strawberry") || name.includes("golden"))) return false;
    if (code === "GM-181" && name.includes("sugar free")) return false;
    if (code === "GM-190" && (name.includes("joy") || name.includes("bueno") || name.includes("schoko"))) return false;

    const brandMatch = all.includes(brandKey) || (brandKey === "kitkat" && (all.includes("kit kat") || all.includes("kitkat")));
    if (!brandMatch) return false;
    for (const tok of reqTokens) {
        if (tok === "kitkat") {
            if (!all.includes("kitkat") && !all.includes("kit kat")) return false;
        } else if (!all.includes(tok)) {
            return false;
        }
    }
    return true;
}

async function searchExact(code, brandKey, reqTokens, queries) {
    const hosts = [
        "https://in.openfoodfacts.org",
        "https://world.openfoodfacts.org"
    ];
    for (const qText of queries) {
        for (const host of hosts) {
            try {
                const url = `${host}/cgi/search.pl?search_terms=${encodeURIComponent(qText)}&search_simple=1&action=process&json=1&page_size=20&fields=code,product_name,product_name_en,brands,image_front_url,image_url,image_front_small_url`;
                const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(12000) });
                if (!res.ok) continue;
                const data = await res.json();
                for (const cand of data.products || []) {
                    if (!checkMatch(code, cand, brandKey, reqTokens)) continue;
                    const imgUrl = cand.image_front_url || cand.image_url || cand.image_front_small_url || "";
                    if (!imgUrl) continue;
                    const ir = await fetch(imgUrl, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(10000) });
                    if (!ir.ok) continue;
                    const ct = ir.headers.get("content-type") || "";
                    if (!ct.startsWith("image/")) continue;
                    const buf = Buffer.from(await ir.arrayBuffer());
                    if (buf.length < 4000) continue;
                    const hash = sha256(buf);
                    if (usedHashes.has(hash)) continue;
                    usedHashes.add(hash);
                    const ext = ct.includes("png") ? "png" : ct.includes("webp") ? "webp" : "jpg";
                    const fname = `${code.toLowerCase()}.${ext}`;
                    fs.writeFileSync(path.join(DOC_IMG_DIR, fname), buf);
                    return { path: `/products/doc/${fname}`, matchedName: cand.product_name || cand.product_name_en };
                }
            } catch { /* try next host/query */ }
            await sleep(250);
        }
    }
    return null;
}

async function run() {
    let found = 0;
    for (const [code, brandKey, reqTokens, queries] of TARGETS) {
        const rows = await sql`SELECT image_url FROM products WHERE product_code = ${code} LIMIT 1`;
        if (rows[0]?.image_url) continue;
        const result = await searchExact(code, brandKey, reqTokens, queries);
        if (result) {
            await sql`UPDATE products SET image_url = ${result.path}, updated_at = NOW() WHERE product_code = ${code}`;
            console.log(`  FOUND ${code} -> ${result.path} (${result.matchedName})`);
            found++;
        } else {
            console.log(`  MISS  ${code} (stays 'Image unavailable')`);
        }
    }
    const [{ total, with_img }] = await sql`
        SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE COALESCE(image_url, '') <> '')::int AS with_img
        FROM products
    `;
    console.log(`SECOND PASS DONE! Added ${found} exact branded photos. TOTAL: ${with_img}/${total} with unique exact images.`);
}

run().catch(err => {
    console.error("Error:", err);
    process.exit(1);
});
