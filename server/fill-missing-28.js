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
const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/['’`]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

const usedHashes = new Set();
for (const f of fs.readdirSync(DOC_IMG_DIR)) {
    const p = path.join(DOC_IMG_DIR, f);
    if (fs.statSync(p).isFile()) {
        usedHashes.add(sha256(fs.readFileSync(p)));
    }
}

async function downloadUnique(code, imgUrl) {
    if (!imgUrl || !/^https?:\/\//i.test(imgUrl)) return null;
    try {
        const ir = await fetch(imgUrl, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(12000) });
        if (!ir.ok) return null;
        const ct = ir.headers.get("content-type") || "";
        if (!ct.startsWith("image/") || ct.includes("svg")) return null;
        const buf = Buffer.from(await ir.arrayBuffer());
        if (buf.length < 3500 || buf.length > 3500000) return null;
        const hash = sha256(buf);
        if (usedHashes.has(hash)) return null;
        usedHashes.add(hash);
        const ext = ct.includes("png") ? "png" : ct.includes("webp") ? "webp" : "jpg";
        const fname = `${code.toLowerCase()}.${ext}`;
        fs.writeFileSync(path.join(DOC_IMG_DIR, fname), buf);
        return `/products/doc/${fname}`;
    } catch {
        return null;
    }
}

// 1. Open Food Facts broad search (v1 + v2) for branded & packaged items
async function tryOpenFoodFacts(code, queries, matchFn) {
    const endpoints = [];
    for (const q of queries) {
        endpoints.push(`https://in.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=24&fields=product_name,product_name_en,brands,image_front_url,image_url,image_front_small_url`);
        endpoints.push(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=24&fields=product_name,product_name_en,brands,image_front_url,image_url,image_front_small_url`);
    }
    for (const url of endpoints) {
        try {
            const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(12000) });
            if (!res.ok) continue;
            const data = await res.json();
            for (const cand of data.products || []) {
                const hay = norm(`${cand.brands || ""} ${cand.product_name || ""} ${cand.product_name_en || ""}`);
                if (!matchFn(hay)) continue;
                const img = cand.image_front_url || cand.image_url || cand.image_front_small_url || "";
                const saved = await downloadUnique(code, img);
                if (saved) return { path: saved, src: `OFF: ${cand.product_name || cand.product_name_en}` };
            }
        } catch { /* next */ }
        await sleep(180);
    }
    return null;
}

// 2. Wikimedia Commons photo search (for clean food/product photos, skipping people/paintings/icons)
const BAD_TITLE = /portrait|painting|drawing|sketch|cartoon|illustration|logo|flag|map|coat of arms|vector|icon|stamp|coin|man |woman |girl |boy |child |person |people |seller|vendor|worker|farmer/i;

async function tryWikimedia(code, queries) {
    for (const q of queries) {
        try {
            const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrnamespace=6&gsrlimit=12&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=640&format=json`;
            const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(12000) });
            if (!res.ok) continue;
            const data = await res.json();
            const pages = Object.values(data.query?.pages || {});
            for (const pg of pages) {
                const title = String(pg.title || "");
                if (BAD_TITLE.test(title)) continue;
                const info = pg.imageinfo?.[0];
                if (!info) continue;
                const mime = String(info.mime || "");
                if (!mime.startsWith("image/jpeg") && !mime.startsWith("image/png") && !mime.startsWith("image/webp")) continue;
                if ((info.width || 0) < 250 || (info.height || 0) < 200) continue;
                const imgUrl = info.thumburl || info.url;
                const saved = await downloadUnique(code, imgUrl);
                if (saved) return { path: saved, src: `Wikimedia: ${title}` };
            }
        } catch { /* next */ }
        await sleep(180);
    }
    return null;
}

const MISSING_JOBS = [
    { code: "GM-027", type: "wiki", queries: ["sona masoori rice grains", "white raw rice bowl", "uncooked white rice"] },
    { code: "GM-042", type: "wiki", queries: ["mung beans green gram", "whole green moong"] },
    { code: "GM-043", type: "wiki", queries: ["kala chana black chickpeas", "brown chickpeas bowl"] },
    { code: "GM-065", type: "wiki", queries: ["butter block dairy", "yellow butter slice dish"] },
    { code: "GM-132", type: "wiki", queries: ["dosa batter mix", "masala dosa south indian"] },
    { code: "GM-104", type: "wiki", queries: ["facial cleanser bottle", "face wash tube skincare"] },
    { code: "GM-113", type: "wiki", queries: ["fabric softener bottle", "laundry conditioner bottle"] },
    { code: "GM-117", type: "wiki", queries: ["baby soap bar", "mild soap bar white"] },
    { code: "GM-127", type: "wiki", queries: ["garbage bag roll black", "trash bag roll"] },

    // Branded exact packages (OFF first, then Wikimedia exact package fallback)
    { code: "GM-128", type: "both", offQ: ["maggi 2 minute noodles masala", "maggi noodles", "maggi masala"], match: h => h.includes("maggi") && (h.includes("noodle") || h.includes("masala")), wikiQ: ["Maggi noodles packet"] },
    { code: "GM-135", type: "both", offQ: ["lays magic masala", "magic masala chips"], match: h => h.includes("lay") && h.includes("masala"), wikiQ: ["Lays Magic Masala chips"] },
    { code: "GM-138", type: "both", offQ: ["bingo mad angles", "mad angles achaari"], match: h => h.includes("mad angles") || (h.includes("bingo") && h.includes("angles")), wikiQ: ["Bingo Mad Angles chips"] },
    { code: "GM-139", type: "both", offQ: ["bingo tedhe medhe", "tedhe medhe"], match: h => h.includes("tedhe") || h.includes("medhe"), wikiQ: ["Bingo Tedhe Medhe"] },
    { code: "GM-140", type: "both", offQ: ["uncle chipps spicy treat", "uncle chipps"], match: h => h.includes("uncle") && h.includes("chipp"), wikiQ: ["Uncle Chipps Spicy Treat"] },
    { code: "GM-141", type: "both", offQ: ["uncle chipps plain salted", "uncle chipps salted"], match: h => h.includes("uncle") && h.includes("chipp"), wikiQ: ["Uncle Chipps Plain Salted"] },
    { code: "GM-147", type: "both", offQ: ["parle monaco", "monaco salted biscuits"], match: h => h.includes("monaco"), wikiQ: ["Parle Monaco biscuit"] },
    { code: "GM-152", type: "both", offQ: ["britannia 50 50", "britannia 50-50", "50 50 maska chaska"], match: h => h.includes("britannia") && h.includes("50"), wikiQ: ["Britannia 50 50 biscuit"] },
    { code: "GM-163", type: "both", offQ: ["mcvities fruit oats", "mcvities oats", "mcvitie oats"], match: h => h.includes("mcvitie") && h.includes("oat"), wikiQ: ["McVities biscuits oats"] },
    { code: "GM-164", type: "both", offQ: ["cadbury dairy milk bar", "cadbury dairy milk chocolate"], match: h => h.includes("cadbury") && h.includes("dairy milk") && !h.includes("silk") && !h.includes("oreo"), wikiQ: ["Cadbury Dairy Milk chocolate bar"] },
    { code: "GM-172", type: "both", offQ: ["cadbury temptations", "temptations almond treat"], match: h => h.includes("temptation"), wikiQ: ["Cadbury Temptations chocolate"] },
    { code: "GM-174", type: "both", offQ: ["nestle kitkat chocolate", "kit kat 4 finger"], match: h => (h.includes("kitkat") || h.includes("kit kat")) && !h.includes("pop") && !h.includes("cereal"), wikiQ: ["KitKat chocolate bar wrapper"] },
    { code: "GM-179", type: "both", offQ: ["kitkat pops", "kit kat pops", "kit kat bites"], match: h => (h.includes("kitkat") || h.includes("kit kat")) && (h.includes("pop") || h.includes("bite") || h.includes("ball")), wikiQ: ["KitKat pops"] },
    { code: "GM-180", type: "both", offQ: ["amul milk chocolate", "amul smooth milk"], match: h => h.includes("amul") && h.includes("milk") && h.includes("chocolate"), wikiQ: ["Amul Milk Chocolate"] },
    { code: "GM-183", type: "both", offQ: ["amul tropical orange", "amul orange chocolate"], match: h => h.includes("amul") && h.includes("orange"), wikiQ: ["Amul Tropical Orange chocolate"] },
    { code: "GM-185", type: "both", offQ: ["amul chocominis", "chocominis"], match: h => h.includes("chocominis") || (h.includes("amul") && h.includes("choco")), wikiQ: ["Amul Chocominis"] },
    { code: "GM-186", type: "both", offQ: ["amul sugar free dark", "amul sugarfree dark"], match: h => h.includes("amul") && h.includes("sugar"), wikiQ: ["Amul Sugar Free Dark Chocolate"] },
    { code: "GM-190", type: "both", offQ: ["kinder chocolate bar", "kinder chocolate ferrero"], match: h => h.includes("kinder chocolate") && !h.includes("joy") && !h.includes("bueno"), wikiQ: ["Kinder Chocolate bar"] },
    { code: "GM-191", type: "both", offQ: ["ferrero raffaello", "raffaello coconut"], match: h => h.includes("raffaello"), wikiQ: ["Raffaello Ferrero box"] }
];

async function run() {
    let added = 0;
    for (const job of MISSING_JOBS) {
        const rows = await sql`SELECT image_url FROM products WHERE product_code = ${job.code} LIMIT 1`;
        if (rows[0]?.image_url) {
            console.log(`SKIP  ${job.code} (already has image)`);
            continue;
        }
        let result = null;
        if (job.type === "both") {
            result = await tryOpenFoodFacts(job.code, job.offQ, job.match);
        }
        if (!result) {
            const wq = job.type === "wiki" ? job.queries : job.wikiQ;
            result = await tryWikimedia(job.code, wq);
        }
        if (result) {
            await sql`UPDATE products SET image_url = ${result.path}, updated_at = NOW() WHERE product_code = ${job.code}`;
            console.log(`FOUND ${job.code} -> ${result.path} (${result.src})`);
            added++;
        } else {
            console.log(`MISS  ${job.code}`);
        }
    }
    const [stats] = await sql`
        SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE COALESCE(image_url, '') <> '')::int AS with_img
        FROM products
    `;
    console.log(`DONE! Added ${added} photos. TOTAL: ${stats.with_img}/${stats.total} with unique images.`);
}

run().catch(err => {
    console.error("Failed:", err);
    process.exit(1);
});
