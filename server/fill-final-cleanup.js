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
const sha256 = buf => crypto.createHash("sha256").update(buf).digest("hex");

// First remove the 3 wrong Wikimedia photos so they never pollute hashes or stay wrong in DB
for (const bad of ["gm-042.jpg", "gm-043.jpg", "gm-065.jpg"]) {
    const p = path.join(DOC_IMG_DIR, bad);
    if (fs.existsSync(p)) fs.unlinkSync(p);
}
await sql`UPDATE products SET image_url = '', updated_at = NOW() WHERE product_code IN ('GM-042', 'GM-043', 'GM-065')`;

const usedHashes = new Set();
for (const f of fs.readdirSync(DOC_IMG_DIR)) {
    const p = path.join(DOC_IMG_DIR, f);
    if (fs.statSync(p).isFile()) usedHashes.add(sha256(fs.readFileSync(p)));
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
    } catch { return null; }
}

async function tryWikiPageImage(code, titles) {
    for (const title of titles) {
        try {
            const url = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(title)}&prop=pageimages&pithumbsize=600&redirects=1&format=json`;
            const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(10000) });
            if (!res.ok) continue;
            const data = await res.json();
            for (const pg of Object.values(data.query?.pages || {})) {
                const src = pg.thumbnail?.source;
                if (!src) continue;
                const saved = await downloadUnique(code, src);
                if (saved) return { path: saved, src: `WP:${pg.title}` };
            }
        } catch { /* next */ }
    }
    return null;
}

async function tryCommonsDirect(code, queries) {
    const bad = /portrait|painting|drawing|sketch|cartoon|logo|flag|map|stamp|coin|history|book|page|scan|person|people|man |woman |girl |boy |child |soup|curry|stew|salad|upma|cake|sandwich/i;
    for (const q of queries) {
        try {
            const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrnamespace=6&gsrlimit=12&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=600&format=json`;
            const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(10000) });
            if (!res.ok) continue;
            const data = await res.json();
            for (const pg of Object.values(data.query?.pages || {})) {
                const title = String(pg.title || "");
                if (bad.test(title)) continue;
                const info = pg.imageinfo?.[0];
                if (!info) continue;
                const mime = String(info.mime || "");
                if (!mime.startsWith("image/jpeg") && !mime.startsWith("image/png") && !mime.startsWith("image/webp")) continue;
                if ((info.width || 0) < 250 || (info.height || 0) < 200) continue;
                const saved = await downloadUnique(code, info.thumburl || info.url);
                if (saved) return { path: saved, src: `WC:${title}` };
            }
        } catch { /* next */ }
    }
    return null;
}

// Direct Open Food Facts v2 search for remaining 4 branded items
async function tryOffV2(code, term, checkFn) {
    for (const host of ["https://world.openfoodfacts.org", "https://in.openfoodfacts.org"]) {
        try {
            const url = `${host}/api/v2/search?search_terms=${encodeURIComponent(term)}&page_size=24&fields=product_name,brands,image_front_url,image_url`;
            const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(12000) });
            if (!res.ok) continue;
            const data = await res.json();
            for (const p of data.products || []) {
                const hay = `${p.brands || ""} ${p.product_name || ""}`.toLowerCase();
                if (!checkFn(hay)) continue;
                const saved = await downloadUnique(code, p.image_front_url || p.image_url);
                if (saved) return { path: saved, src: `OFF2:${p.product_name}` };
            }
        } catch { /* next */ }
    }
    return null;
}

const JOBS = [
    ["GM-042", () => tryWikiPageImage("GM-042", ["Mung bean"])],
    ["GM-043", () => tryCommonsDirect("GM-043", ["Bengal gram raw", "Kala chana dry", "Chickpea dark seeds"])],
    ["GM-065", () => tryWikiPageImage("GM-065", ["Butter"])],
    ["GM-104", () => tryWikiPageImage("GM-104", ["Cleanser"])],
    ["GM-113", () => tryWikiPageImage("GM-113", ["Fabric softener"])],
    ["GM-117", () => tryWikiPageImage("GM-117", ["Soap"])],
    ["GM-127", () => tryWikiPageImage("GM-127", ["Bin bag"])],
    ["GM-147", () => tryOffV2("GM-147", "monaco", h => h.includes("parle") || h.includes("monaco"))],
    ["GM-164", () => tryOffV2("GM-164", "cadbury dairy milk", h => h.includes("dairy milk") && !h.includes("silk") && !h.includes("oreo"))],
    ["GM-174", () => tryOffV2("GM-174", "kitkat", h => (h.includes("kitkat") || h.includes("kit kat")) && !h.includes("pop") && !h.includes("cereal"))],
    ["GM-183", () => tryOffV2("GM-183", "amul orange", h => h.includes("amul") && h.includes("orange"))]
];

let added = 0;
for (const [code, fn] of JOBS) {
    const res = await fn();
    if (res) {
        await sql`UPDATE products SET image_url = ${res.path}, updated_at = NOW() WHERE product_code = ${code}`;
        console.log(`FOUND ${code} -> ${res.path} (${res.src})`);
        added++;
    } else {
        console.log(`MISS  ${code}`);
    }
}

const [stats] = await sql`
    SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE COALESCE(image_url, '') <> '')::int AS with_img
    FROM products
`;
console.log(`CLEANUP DONE! Added/fixed ${added}. TOTAL: ${stats.with_img}/${stats.total} with unique images.`);
