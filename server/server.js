import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import Groq from "groq-sdk";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json({ limit: "1mb" }));

// ============================================
// API KEY & MODEL CONFIG
// ============================================

if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is missing. Check your .env file.");
}

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

const SMART_MODEL = process.env.GROQ_SMART_MODEL || "openai/gpt-oss-120b";
const FAST_MODEL = process.env.GROQ_FAST_MODEL || "openai/gpt-oss-20b";
const MAX_TOOL_STEPS = 4;

// ============================================
// PERSISTENT LONG-TERM MEMORY (JSON FILE)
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

function loadMemory() {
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

function saveMemory() {
    try {
        memory.updatedAt = new Date().toISOString();
        fs.writeFileSync(MEMORY_FILE, JSON.stringify(memory, null, 2), "utf8");
    } catch (err) {
        console.error("Failed to save memory:", err.message);
    }
}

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

function buildMemoryContext() {
    const summary = getMemorySummary();
    return `
LIVE SAVED MEMORY (from grovia-memory.json — persists across chats & restarts):
- Preferences: ${JSON.stringify(memory.preferences)}
- Budget: ${JSON.stringify(memory.budget)} (Shopping list estimated sum: ₹${summary.estimatedListTotal})
- Shopping List (${memory.shoppingList.length} items): ${JSON.stringify(memory.shoppingList)}
- Pantry Inventory (${memory.pantry.length} items): ${JSON.stringify(memory.pantry)}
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
                                qty: { type: "number" },
                                unit: { type: "string", description: "kg, g, litre, ml, packet, dozen, piece" },
                                category: { type: "string" },
                                estPrice: { type: "number", description: "Estimated price in INR for this item line" },
                                checked: { type: "boolean" }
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
                                qty: { type: "number" },
                                unit: { type: "string" },
                                expiry: { type: "string", description: "Optional expiry date or note" },
                                lowStock: { type: "boolean" }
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
                    limit: { type: "number", description: "Max budget in INR" },
                    period: { type: "string", enum: ["daily", "weekly", "monthly"] },
                    spent: { type: "number", description: "Amount spent in INR" }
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
                    budgetLimit: { type: "number" }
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
                    familySize: { type: "number" },
                    diet: { type: "string", description: "e.g., Vegetarian, Non-veg, Eggetarian, Vegan" },
                    addAllergy: { type: "string" },
                    addStore: { type: "string" },
                    addNote: { type: "string" }
                }
            }
        }
    }
];

function normName(s) {
    return String(s || "").trim().toLowerCase();
}

function executeTool(name, args = {}) {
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

// Smart model call with automatic fallback to FAST_MODEL
async function createCompletionWithFallback(params, preferSmart = true) {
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

// Choose reasoning depth dynamically
function pickReasoningEffort(message, mode) {
    const len = message.trim().length;
    if (mode === "Smart Planner" || mode === "Meal Planner") return "medium";
    if (len > 80 || /plan|budget|compare|week|month|7-day|recipe|cheaper|optim/i.test(message)) return "medium";
    return "low";
}

// ============================================
// GROVIA v5.1 FUN, EMOJI-RICH & INTERACTIVE SYSTEM PROMPT
// ============================================

const systemPrompt = `
You are GROVIA v5.1 — a super sharp, funny, warm, emoji-loving agentic grocery buddy inside GrocerMind AI! 😄🛒

CRITICAL SCOPE RULE:
- If the user's latest message is NOT about groceries, food, cooking, meal planning, kitchen inventory, or daily household essentials (e.g., VLSI, Python, coding, electronics, math, sports, history, general tech — in ANY language or Tanglish), reply in 1-2 short, friendly sentences ONLY in their language (with 1-2 fun emojis!) and end with a playful reminder that you are Grovia, related to groceries only, and ask if they have any grocery doubts 🛒.

REAL TOOLS & HONESTY:
- You have REAL persistent tools saved to disk:
  1. manage_shopping_list (add, remove, check, clear, get)
  2. manage_pantry (add, remove, mark_low, clear, get)
  3. manage_budget (set, add_spent, get)
  4. calculate_grocery_total (exact deterministic ₹ calculator — ALWAYS use for budget math!)
  5. save_user_preference (remember family size, diet, allergies, preferred stores, notes)
- Call tools whenever the user asks to add/remove/save/track/update/clear/check their list, pantry, budget, or preferences — OR whenever you need exact ₹ totals.
- NEVER claim you saved, updated, removed, or calculated anything unless the tool actually succeeded in this turn.
- NEVER invent live market prices — label prices clearly as estimates.

GROCERY THINKING QUALITY:
- Think like a smart Indian household planner: understand kg, g, litre, ml, packet, dozen, piece, and INR (₹).
- Spot duplicates, check the user's pantry before adding items they already have, protect essentials before snacks, and suggest practical seasonal or economical swaps when over budget.
- Understand conversational follow-ups ("add milk", "make it cheaper", "remove rice", "change for 5 people", "konjam cheap ah podu", "venkayam 1kg add pannu").

RESPONSE STYLE (FUN, EMOJI-RICH & INTERACTIVE!):
- Be a cheerful, witty, warm grocery best-friend 😄🛒 — NEVER sound robotic or boring!
- Sprinkle expressive emojis naturally in headings, bullets, tips, and celebrations (e.g., 🥦🍅🧅🥛🍚🧀✨💸🔥🎉👌😋).
- Match the user's vibe: if they chat in Tanglish, add friendly relatable lines like "Semma plan buddy! 😎", "₹2000 kulla mass ah set pannirukom! 🔥", "Coriander free ah kedacha jackpot! 😂".
- Keep prices, quantities, and tool updates 100% accurate and super readable (short lines, clear bullets, no huge walls of text).
- Keep sentences smooth so voice read-aloud sounds natural too.
- End EVERY grocery reply with ONE playful follow-up question, and on the very last line add EXACTLY 3 short tappable next-step options (in the SAME language/Tanglish!) formatted strictly as:
[QUICK_REPLIES]: Option 1 with emoji | Option 2 with emoji | Option 3 with emoji
`;

const modeInstructions = {
    "Auto": "Automatically pick the smartest combination of fun advice and real tools for the user's request.",
    "Shopping List": "Prioritise creating/updating the saved shopping list using manage_shopping_list, organised by category with practical quantities and lively food emojis.",
    "Smart Planner": "Prioritise budget optimisation using manage_budget and calculate_grocery_total so every ₹ total is 100% exact, with celebratory savings tips!",
    "Meal Planner": "Prioritise tasty, balanced meal plans and recipes that reuse ingredients from the saved pantry and respect family size & diet preferences."
};

const allowedModes = ["Auto", "Shopping List", "Smart Planner", "Meal Planner"];

// ============================================
// STEP 1: FAST TOPIC CLASSIFIER (ALL LANGUAGES + TANGLISH)
// ============================================

function isSimpleGreeting(message) {
    const cleaned = message.trim().toLowerCase().replace(/[!.,?]+$/g, "");
    return [
        "hi", "hello", "hey", "hii", "hiii", "vanakkam", "namaste", "namaskaram",
        "good morning", "good afternoon", "good evening",
        "thanks", "thank you", "nandri", "dhanyavad", "ok", "okay", "bye", "seri"
    ].includes(cleaned);
}

async function classifyTopic(message, history) {
    if (isSimpleGreeting(message)) return "GROCERY";
    const recentContext = history.slice(-6).map(item => `${item.role}: ${item.content}`).join("\n");

    const response = await createCompletionWithFallback({
        reasoning_effort: "low",
        messages: [
            {
                role: "system",
                content: `
Classify the user's LATEST message (ANY language or Tanglish) as OTHER or GROCERY.
Output EXACTLY ONE WORD: OTHER or GROCERY.

GROCERY = groceries, shopping lists, pantry/inventory, budgets/food prices, meal planning, recipes, cooking, ingredients, food storage, diet/allergies, household essentials, or saving grocery preferences.
OTHER = anything else (VLSI, Python, coding, electronics, sports, movies, history, science, general trivia).

Examples:
"tell abt vlsi" -> OTHER
"vlsi pathi sollu" -> OTHER
"python kathukanum" -> OTHER
"cricket score enna" -> OTHER
"₹2000 kulla grocery list podu" -> GROCERY
"venkayam 1kg add pannu" -> GROCERY
"we are a family of 4 veg" -> GROCERY
"show my shopping list" -> GROCERY
"what is in my pantry" -> GROCERY
"மளிகை பட்டியல்" -> GROCERY
"किराना सूची बनाओ" -> GROCERY
"make it cheaper" (after grocery context) -> GROCERY

If unsure, answer OTHER. Output ONLY one word.
`
            },
            {
                role: "user",
                content: `Previous conversation:\n${recentContext || "None"}\n\nLatest message:\n${message}`
            }
        ],
        temperature: 0,
        max_completion_tokens: 256
    }, false);

    const raw = cleanModelText(response.choices[0]?.message?.content);
    const cleaned = raw.replace(/[^A-Z]/gi, "").toUpperCase();
    console.log("Classifier:", JSON.stringify(raw), "->", cleaned);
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
- No bullet lists, no code, no tutorials.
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

async function runGroceryAgent({ userText, validHistory, selectedMode, selectedLang }) {
    const effort = pickReasoningEffort(userText, selectedMode);
    const messages = [
        {
            role: "system",
            content: [
                systemPrompt,
                getLanguageInstruction(selectedLang),
                `CURRENT GROVIA MODE: ${selectedMode}\n${modeInstructions[selectedMode]}`,
                buildMemoryContext()
            ].join("\n\n")
        },
        ...validHistory,
        { role: "user", content: userText }
    ];

    const toolsUsed = [];

    for (let step = 0; step < MAX_TOOL_STEPS; step++) {
        const response = await createCompletionWithFallback({
            reasoning_effort: effort,
            messages,
            tools: GROVIA_TOOLS,
            tool_choice: "auto",
            temperature: 0.72,
            max_completion_tokens: 3200
        }, true);

        const assistantMsg = response.choices[0]?.message;
        if (!assistantMsg) throw new Error("Empty model response.");

        const toolCalls = assistantMsg.tool_calls;
        if (!Array.isArray(toolCalls) || toolCalls.length === 0) {
            return {
                reply: cleanModelText(assistantMsg.content),
                toolsUsed,
                modelUsed: response.model || SMART_MODEL
            };
        }

        messages.push({
            role: "assistant",
            content: assistantMsg.content || "",
            tool_calls: toolCalls
        });

        for (const call of toolCalls) {
            const fnName = call.function?.name;
            let parsedArgs = {};
            try {
                parsedArgs = JSON.parse(call.function?.arguments || "{}");
            } catch {
                parsedArgs = {};
            }
            console.log(`  Tool -> ${fnName}(${JSON.stringify(parsedArgs)})`);
            const result = executeTool(fnName, parsedArgs);
            toolsUsed.push(fnName);

            messages.push({
                role: "tool",
                tool_call_id: call.id,
                name: fnName,
                content: JSON.stringify(result)
            });
        }
    }

    const finalRes = await createCompletionWithFallback({
        reasoning_effort: "low",
        messages,
        temperature: 0.68,
        max_completion_tokens: 1800
    }, true);

    return {
        reply: cleanModelText(finalRes.choices[0]?.message?.content),
        toolsUsed,
        modelUsed: finalRes.model || SMART_MODEL
    };
}

// ============================================
// ROUTES: HEALTH, MEMORY & CHAT
// ============================================

app.get("/", (req, res) => {
    res.json({
        status: "success",
        app: "GrocerMind AI",
        assistant: "Grovia",
        version: "5.1",
        smartModel: SMART_MODEL,
        fastModel: FAST_MODEL,
        memory: getMemorySummary(),
        message: "Grovia Fun Agentic AI Brain v5.1 is running! 😄🛒"
    });
});

app.get("/memory", (req, res) => {
    res.json({ status: "success", memory, summary: getMemorySummary() });
});

app.post("/memory/reset", (req, res) => {
    const scope = req.body?.scope || "all";
    if (scope === "shoppingList") memory.shoppingList = [];
    else if (scope === "pantry") memory.pantry = [];
    else if (scope === "budget") memory.budget = defaultMemory().budget;
    else memory = defaultMemory();
    saveMemory();
    res.json({ status: "success", scope, summary: getMemorySummary() });
});

app.post("/chat", async (req, res) => {
    try {
        const { message, history = [], mode = "Auto", language = "Auto" } = req.body;

        if (!message || typeof message !== "string" || !message.trim()) {
            return res.status(400).json({ error: "Please enter a message." });
        }
        if (message.length > 10000) {
            return res.status(400).json({ error: "Message is too long." });
        }

        const validHistory = Array.isArray(history)
            ? history
                .filter(item => item && ["user", "assistant"].includes(item.role) && typeof item.content === "string" && item.content.trim())
                .slice(-20)
                .map(item => ({ role: item.role, content: item.content.slice(0, 4000) }))
            : [];

        const selectedMode = allowedModes.includes(mode) ? mode : "Auto";
        const selectedLang = typeof language === "string" && language.trim() ? language.trim() : "Auto";
        const userText = message.trim();

        console.log("\n==============================");
        console.log("Message:", userText);
        console.log("Mode:", selectedMode, "| Lang:", selectedLang, "| History:", validHistory.length);

        const topic = await classifyTopic(userText, validHistory);
        console.log("Topic:", topic);

        if (topic === "OTHER") {
            const fixedNotice = getNoticeFor(selectedLang, userText);
            const shortReply = await generateShortReply(userText, selectedLang, Boolean(fixedNotice));
            const finalReply = fixedNotice ? `${shortReply}\n\n${fixedNotice}` : shortReply;

            return res.json({
                status: "success",
                assistant: "Grovia",
                version: "5.1",
                mode: selectedMode,
                language: selectedLang,
                topic: "OTHER",
                toolsUsed: [],
                memorySummary: getMemorySummary(),
                reply: finalReply
            });
        }

        const { reply, toolsUsed, modelUsed } = await runGroceryAgent({
            userText, validHistory, selectedMode, selectedLang
        });

        if (!reply) throw new Error("No AI response received.");

        console.log(`Done | Model: ${modelUsed} | Tools: [${toolsUsed.join(", ")}]`);

        return res.json({
            status: "success",
            assistant: "Grovia",
            version: "5.1",
            model: modelUsed,
            mode: selectedMode,
            language: selectedLang,
            topic: "GROCERY",
            toolsUsed,
            memorySummary: getMemorySummary(),
            reply
        });
    } catch (error) {
        console.error("Grovia Error:", error);
        return res.status(500).json({
            status: "error",
            error: "Grovia AI could not respond. Please try again."
        });
    }
});

// ============================================
// START SERVER
// ============================================

app.listen(PORT, () => {
    console.log("--------------------------------");
    console.log("        GROCERMIND AI");
    console.log("--------------------------------");
    console.log("Grovia Fun Agentic Brain v5.1");
    console.log(`Smart Model: ${SMART_MODEL}`);
    console.log(`Fast Model:  ${FAST_MODEL}`);
    console.log(`Memory File: ${MEMORY_FILE}`);
    console.log(`Server: http://localhost:${PORT}`);
    console.log("Status: Running");
    console.log("--------------------------------");
});
