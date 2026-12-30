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
const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

// Remove the bad GM-110 painting immediately!
const old110 = path.join(DOC_IMG_DIR, "gm-110.jpg");
if (fs.existsSync(old110)) fs.unlinkSync(old110);
await sql`UPDATE products SET image_url = '', updated_at = NOW() WHERE product_code = 'GM-110'`;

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
        if (buf.length < 4000 || buf.length > 3000000) return null;
        const hash = sha256(buf);
        if (usedHashes.has(hash)) return null;
        usedHashes.add(hash);
        const ext = ct.includes("png") ? "png" : ct.includes("webp") ? "webp" : "jpg";
        const fname = `${code.toLowerCase()}.${ext}`;
        // Clean any previous file for this code with different extension
        for (const e of ["jpg", "png", "webp"]) {
            const prev = path.join(DOC_IMG_DIR, `${code.toLowerCase()}.${e}`);
            if (fs.existsSync(prev)) fs.unlinkSync(prev);
        }
        fs.writeFileSync(path.join(DOC_IMG_DIR, fname), buf);
        return `/products/doc/${fname}`;
    } catch { return null; }
}

async function searchOpenX(hosts, code, queries, matchFn) {
    for (const host of hosts) {
        for (const q of queries) {
            try {
                const url = `${host}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=24&fields=code,product_name,product_name_en,brands,image_front_url,image_url,image_front_small_url`;
                const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(14000) });
                if (!res.ok) continue;
                const data = await res.json();
                for (const cand of data.products || []) {
                    const hay = norm(`${cand.brands || ""} ${cand.product_name || ""} ${cand.product_name_en || ""}`);
                    if (!matchFn(hay)) continue;
                    const img = cand.image_front_url || cand.image_url || cand.image_front_small_url || "";
                    const saved = await downloadUnique(code, img);
                    if (saved) return { path: saved, src: `${host}: ${cand.brands || ""} - ${cand.product_name || cand.product_name_en || ""}` };
                }
            } catch { /* next */ }
        }
    }
    return null;
}

const TARGETS = [
    {
        code: "GM-104", // Face Wash
        hosts: ["https://world.openbeautyfacts.org"],
        queries: ["himalaya neem face wash", "garnier face wash", "nivea face wash", "face wash", "facial wash"],
        match: h => (h.includes("face wash") || h.includes("facial wash") || h.includes("cleansing gel")) && !h.includes("soap") && !h.includes("wipes")
    },
    {
        code: "GM-110", // Floor Cleaner
        hosts: ["https://world.openproductsfacts.org"],
        queries: ["lizol floor cleaner", "floor cleaner", "fabuloso", "mr clean", "pine sol"],
        match: h => h.includes("floor") || h.includes("lizol") || h.includes("fabuloso") || h.includes("surface cleaner") || h.includes("pine sol")
    },
    {
        code: "GM-113", // Fabric Softener
        hosts: ["https://world.openproductsfacts.org"],
        queries: ["comfort fabric conditioner", "fabric softener", "lenor", "downy", "snuggle"],
        match: h => h.includes("softener") || h.includes("conditioner") || h.includes("lenor") || h.includes("downy") || h.includes("comfort")
    },
    {
        code: "GM-147", // Parle Monaco (STRICTLY monaco, NEVER Parle-G!)
        hosts: ["https://in.openfoodfacts.org", "https://world.openfoodfacts.org"],
        queries: ["monaco biscuit", "parle monaco salted", "monaco classic", "monaco"],
        match: h => h.includes("monaco") && !h.includes("parle g") && (h.includes("parle") || h.includes("biscuit") || h.includes("salted") || h.includes("cracker") || h.includes("classic"))
    }
];

for (const t of TARGETS) {
    console.log(`Searching ${t.code}...`);
    const found = await searchOpenX(t.hosts, t.code, t.queries, t.match);
    if (found) {
        await sql`UPDATE products SET image_url = ${found.path}, updated_at = NOW() WHERE product_code = ${t.code}`;
        console.log(`  FOUND ${t.code} -> ${found.path} (${found.src})`);
    } else {
        console.log(`  MISS  ${t.code}`);
    }
}
