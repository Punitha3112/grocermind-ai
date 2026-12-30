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

// Deterministic realistic supermarket catalog generator (1,050+ unique SKUs across 16 departments)
const DEPARTMENTS = [
    {
        category: "Fresh Vegetables",
        emoji: "🥬",
        variants: ["Fresh", "Farm", "Organic"],
        packSizes: [["500g", 0.55], ["1 kg", 1]],
        items: [
            ["Potato", 36, "🥔"], ["Tomato Hybrid", 40, "🍅"], ["White Onion", 52, "🧅"], ["Small Onion (Sambar)", 68, "🧅"],
            ["Carrot Ooty", 64, "🥕"], ["Beetroot", 48, "🫜"], ["Green Capsicum", 72, "🫑"], ["Red Bell Pepper", 130, "🫑"],
            ["Yellow Bell Pepper", 130, "🫑"], ["Purple Brinjal", 54, "🍆"], ["Green Long Brinjal", 52, "🍆"], ["Cauliflower", 46, "🥦"],
            ["Green Cabbage", 38, "🥬"], ["Red Cabbage", 66, "🥬"], ["Ladyfinger (Bhindi)", 60, "🫛"], ["Drumstick (Moringa)", 84, "🌿"],
            ["Bottle Gourd", 38, "🥒"], ["Ridge Gourd", 54, "🥒"], ["Bitter Gourd", 62, "🥒"], ["Snake Gourd", 48, "🥒"],
            ["Ash Gourd", 34, "🍈"], ["French Beans", 78, "🫛"], ["Cluster Beans", 64, "🫛"], ["Broad Beans", 76, "🫛"],
            ["Green Peas Fresh", 92, "🫛"], ["Sweet Corn Cob", 42, "🌽"], ["White Radish", 38, "🥕"], ["Turnip", 46, "🥔"],
            ["Yam (Suran)", 58, "🥔"], ["Colocasia (Arbi)", 62, "🥔"], ["Sweet Potato", 52, "🍠"], ["English Cucumber", 48, "🥒"],
            ["Desi Cucumber", 36, "🥒"], ["Pumpkin Orange", 34, "🎃"], ["Green Zucchini", 96, "🥒"], ["Button Mushroom", 120, "🍄"],
            ["Garlic Bulb", 160, "🧄"], ["Fresh Ginger", 140, "🫚"], ["Green Chilli", 88, "🌶️"], ["Fresh Mint Leaves", 30, "🌿"],
            ["Amaranthus Greens", 32, "🥬"], ["Fenugreek Leaves (Methi)", 34, "🌿"], ["Spring Onion", 44, "🧅"], ["Iceberg Lettuce", 78, "🥬"],
            ["Baby Corn", 98, "🌽"], ["Raw Banana", 48, "🍌"], ["Raw Green Mango", 76, "🥭"], ["Curry Leaves Bundle", 24, "🌿"]
        ]
    },
    {
        category: "Fresh Fruits",
        emoji: "🍎",
        variants: ["Fresh", "Selected", "Premium"],
        packSizes: [["500g", 0.55], ["1 kg", 1]],
        items: [
            ["Fuji Apple", 185, "🍎"], ["Royal Gala Apple", 195, "🍎"], ["Green Granny Smith Apple", 210, "🍏"], ["Yelakki Banana", 84, "🍌"],
            ["Red Banana", 92, "🍌"], ["Nendran Banana", 88, "🍌"], ["Kesar Mango", 240, "🥭"], ["Banganapalli Mango", 170, "🥭"],
            ["Totapuri Mango", 130, "🥭"], ["Green Seedless Grapes", 120, "🍇"], ["Black Seedless Grapes", 135, "🍇"], ["Red Globe Grapes", 190, "🍇"],
            ["Pomegranate Bhagwa", 175, "🍎"], ["Ripe Papaya", 54, "🍈"], ["Watermelon Kiran", 42, "🍉"], ["Muskmelon", 58, "🍈"],
            ["Fresh Pineapple", 88, "🍍"], ["Sweet Lime (Mosambi)", 76, "🍊"], ["Nagpur Orange", 95, "🍊"], ["Kinnow Mandarin", 82, "🍊"],
            ["Fresh Yellow Lemon", 110, "🍋"], ["Green Kiwi", 220, "🥝"], ["Bartlett Pear", 165, "🍐"], ["Red Plum", 195, "🍑"],
            ["White Guava", 68, "🍐"], ["Pink Guava", 78, "🍐"], ["Sapota (Chikoo)", 72, "🥔"], ["Custard Apple", 140, "🍈"],
            ["Dragon Fruit", 220, "🐉"], ["Fresh Strawberry", 260, "🍓"], ["Blueberry Pack", 360, "🫐"], ["Fresh Fig (Anjeer)", 180, "🍇"],
            ["Avocado Hass", 290, "🥑"], ["Lychee Fresh", 190, "🍒"], ["Peach Fresh", 210, "🍑"], ["Sweet Starfruit", 125, "⭐"]
        ]
    },
    {
        category: "Dairy & Eggs",
        emoji: "🥛",
        variants: ["Daily Fresh", "Classic", "Organic"],
        packSizes: [["250ml/g", 0.55], ["500ml/g", 1]],
        items: [
            ["Toned Milk", 56, "🥛"], ["Double Toned Milk", 52, "🥛"], ["Skimmed Milk", 60, "🥛"], ["A2 Desi Cow Milk", 98, "🥛"],
            ["Buffalo Full Cream Milk", 76, "🥛"], ["Lactose Free Milk", 88, "🥛"], ["Almond Milk Unsweetened", 165, "🥛"], ["Soy Milk Original", 120, "🥛"],
            ["Oat Milk Barista", 175, "🥛"], ["Spiced Buttermilk", 32, "🥛"], ["Sweet Punjabi Lassi", 42, "🥛"], ["Mango Lassi", 48, "🥭"],
            ["Unsalted White Butter", 120, "🧈"], ["Garlic Herb Butter", 145, "🧈"], ["Cheddar Cheese Block", 195, "🧀"], ["Processed Cheese Slices", 148, "🧀"],
            ["Cheese Cubes Pack", 140, "🧀"], ["Cream Cheese Spread", 165, "🧀"], ["Feta Cheese", 220, "🧀"], ["Parmesan Grated", 260, "🧀"],
            ["Fresh Cooking Cream", 115, "🥛"], ["Whipping Cream", 155, "🍦"], ["Sweetened Condensed Milk", 142, "🥫"], ["Skimmed Milk Powder", 210, "🥛"],
            ["Chocolate Flavoured Milk", 45, "🍫"], ["Badam Kesaria Milk", 52, "🥛"], ["Probiotic Yogurt Plain", 78, "🥣"], ["Blueberry Yogurt", 96, "🫐"],
            ["Strawberry Yogurt", 92, "🍓"], ["Mango Fruit Yogurt", 92, "🥭"], ["Low-Fat Paneer", 118, "🧀"], ["Tofu Firm Block", 88, "🧈"],
            ["Farm White Eggs (6 pcs)", 54, "🥚"], ["Omega-3 Eggs (6 pcs)", 84, "🥚"], ["Free-Range Eggs (6 pcs)", 78, "🥚"], ["Buffalo Pure Ghee", 340, "🧈"]
        ]
    },
    {
        category: "Bakery & Breakfast",
        emoji: "🍞",
        variants: ["Fresh Baked", "Artisan", "Classic"],
        packSizes: [["Regular", 1], ["Family Pack", 1.7]],
        items: [
            ["White Sandwich Bread", 46, "🍞"], ["Brown Wheat Bread", 52, "🍞"], ["Honey Oats Bread", 68, "🍞"], ["Sourdough Loaf", 140, "🍞"],
            ["Milk Bread", 50, "🍞"], ["Garlic Bread Loaf", 78, "🥖"], ["Pav Buns (6 pcs)", 38, "🍔"], ["Sweet Milk Buns", 44, "🥐"],
            ["Kulcha Bread", 52, "🫓"], ["Butter Croissant", 85, "🥐"], ["Chocolate Muffin", 75, "🧁"], ["Blueberry Muffin", 82, "🧁"],
            ["Elaichi Wheat Rusk", 56, "🍞"], ["Crispy Suji Rusk", 60, "🍞"], ["Butter Khari Puff", 68, "🥐"], ["Sesame Breadsticks", 74, "🥖"],
            ["Cornflakes Original", 148, "🥣"], ["Almond Honey Muesli", 245, "🥣"], ["Dark Choco Granola", 275, "🥣"], ["Choco Crunch Loops", 165, "🥣"],
            ["Steel-Cut Oats", 220, "🌾"], ["Masala Instant Oats", 118, "🥣"], ["Pancake Mix Classic", 145, "🥞"], ["Smooth Peanut Butter", 175, "🥜"],
            ["Almond Butter Jar", 360, "🥜"], ["Hazelnut Choco Spread", 285, "🍫"], ["Mixed Fruit Jam", 125, "🍓"], ["Strawberry Jam", 138, "🍓"],
            ["Mango Jam", 132, "🥭"], ["Orange Marmalade", 145, "🍊"], ["Maple Syrup", 320, "🍁"], ["Ragi Dosa Batter", 78, "🥣"],
            ["Thick Poha Flattened Rice", 62, "🌾"], ["Roasted Vermicelli", 54, "🍜"], ["Sooji Upma Mix", 92, "🥣"], ["Millet Pongal Mix", 115, "🥣"]
        ]
    },
    {
        category: "Rice, Grains & Flours",
        emoji: "🌾",
        variants: ["Premium", "Unpolished", "Classic"],
        packSizes: [["500g", 0.54], ["1 kg", 1]],
        items: [
            ["Sona Masoori Rice", 72, "🍚"], ["Ponni Boiled Rice", 68, "🍚"], ["Idli Rice Raw", 64, "🍚"], ["Kolam Steam Rice", 82, "🍚"],
            ["Brown Basmati Rice", 135, "🍚"], ["Kerala Matta Rice", 86, "🍚"], ["Jeera Samba Rice", 155, "🍚"], ["Indrayani Aromatic Rice", 118, "🍚"],
            ["Black Forbidden Rice", 245, "🍚"], ["Jasmine Fragrant Rice", 195, "🍚"], ["MP Sharbati Atta", 74, "🌾"], ["Multigrain Health Atta", 92, "🌾"],
            ["Ragi Finger Millet Flour", 68, "🌾"], ["Jowar Sorghum Flour", 72, "🌾"], ["Bajra Pearl Millet Flour", 66, "🌾"], ["Chana Besan Flour", 104, "🌾"],
            ["Refined Maida Flour", 48, "🌾"], ["Fine Sooji Rava", 56, "🌾"], ["Roasted Rice Flour", 62, "🌾"], ["Pure Cornflour", 64, "🌽"],
            ["Chana Sattu Flour", 98, "🌾"], ["Buckwheat Kuttu Flour", 130, "🌾"], ["White Quinoa", 265, "🌾"], ["Foxtail Millet (Thinai)", 118, "🌾"],
            ["Little Millet (Samai)", 122, "🌾"], ["Kodo Millet (Varagu)", 115, "🌾"], ["Barnyard Millet", 128, "🌾"], ["Pearl Barley", 92, "🌾"],
            ["Sabudana Pearls", 76, "⚪"], ["Broken Wheat Dalia", 68, "🌾"], ["Oat Flour", 110, "🌾"], ["Amaranth Rajgira Flour", 128, "🌾"]
        ]
    },
    {
        category: "Pulses & Dals",
        emoji: "🫘",
        variants: ["Unpolished", "Farm", "Organic"],
        packSizes: [["500g", 0.54], ["1 kg", 1]],
        items: [
            ["Yellow Moong Dal", 132, "🫘"], ["Whole Green Moong", 126, "🫘"], ["Urad Dal Split", 148, "🫘"], ["Whole White Urad Gota", 154, "🫘"],
            ["Whole Black Urad", 138, "🫘"], ["Chana Dal Split", 96, "🫘"], ["Red Masoor Dal", 112, "🫘"], ["Whole Brown Masoor", 108, "🫘"],
            ["Red Rajma Jammu", 168, "🫘"], ["Chitra Rajma", 158, "🫘"], ["Kashmiri Rajma", 185, "🫘"], ["Kala Chana Brown", 98, "🫘"],
            ["White Lobia (Cowpeas)", 118, "🫘"], ["Red Lobia Beans", 124, "🫘"], ["Horse Gram (Kollu)", 106, "🫘"], ["Dried Green Peas", 94, "🫛"],
            ["Dried White Vatana", 92, "🫛"], ["Moth Beans (Matki)", 116, "🫘"], ["Whole Soybeans", 104, "🫘"], ["Soya Chunks Mini", 112, "🟤"],
            ["Soya Granules", 118, "🟤"], ["Roasted Chana Dal (Dalia)", 118, "🫘"], ["Pigeon Pea Whole", 142, "🫘"], ["Mix Dal Panchratna", 146, "🫘"]
        ]
    },
    {
        category: "Cooking Oils & Ghee",
        emoji: "🫗",
        variants: ["Cold-Pressed", "Pure", "Refined"],
        packSizes: [["500ml", 0.54], ["1 litre", 1]],
        items: [
            ["Sunflower Oil", 162, "🌻"], ["Kachi Ghani Mustard Oil", 188, "🫗"], ["Virgin Coconut Oil", 320, "🥥"], ["Filtered Coconut Oil", 245, "🥥"],
            ["Gingelly Sesame Oil", 295, "🫗"], ["Rice Bran Heart Oil", 174, "🫗"], ["Pomace Olive Oil", 495, "🫒"], ["Light Olive Oil", 560, "🫒"],
            ["Soybean Cooking Oil", 152, "🫗"], ["Canola Oil", 215, "🫗"], ["Corn Oil", 198, "🌽"], ["Avocado Oil", 640, "🥑"],
            ["Flaxseed Oil", 385, "🫗"], ["Wood-Pressed Groundnut Oil", 268, "🥜"], ["Vegetable Cooking Oil", 148, "🫗"], ["Bilona A2 Cow Ghee", 820, "🧈"],
            ["Classic Cow Ghee", 640, "🧈"], ["Farm Buffalo Ghee", 660, "🧈"]
        ]
    },
    {
        category: "Spices & Masalas",
        emoji: "🌶️",
        variants: ["Pure", "Organic", "Aromatic"],
        packSizes: [["100g", 1], ["200g", 1.85]],
        items: [
            ["Coriander Powder", 48, "🌿"], ["Cumin Powder (Jeera)", 78, "🌿"], ["Kashmiri Red Chilli Powder", 96, "🌶️"], ["Byadgi Chilli Powder", 88, "🌶️"],
            ["Cumin Seeds Whole", 84, "🌿"], ["Black Mustard Seeds", 36, "⚫"], ["Yellow Mustard Seeds", 42, "🟡"], ["Fenugreek Seeds (Methi)", 38, "🌿"],
            ["Fennel Seeds (Saunf)", 76, "🌿"], ["Carom Seeds (Ajwain)", 82, "🌿"], ["Nigella Seeds (Kalonji)", 88, "⚫"], ["Black Peppercorns", 125, "⚫"],
            ["White Pepper Powder", 145, "⚪"], ["Whole Cloves (Laung)", 155, "🌿"], ["Cinnamon Sticks", 92, "🪵"], ["Black Cardamom", 185, "🌿"],
            ["Bay Leaves (Tej Patta)", 48, "🍃"], ["Star Anise", 132, "⭐"], ["Whole Nutmeg", 148, "🌰"], ["Asafoetida (Hing)", 128, "🫙"],
            ["Dry Ginger Powder", 86, "🫚"], ["Amchur Mango Powder", 74, "🥭"], ["Kasuri Methi Dried", 64, "🌿"], ["Himalayan Pink Salt", 42, "🧂"],
            ["Black Rock Salt", 36, "🧂"], ["Sambar Masala", 72, "🍛"], ["Rasam Powder", 68, "🍲"], ["Hyderabadi Biryani Masala", 84, "🍚"],
            ["Chole Masala", 74, "🍛"], ["Rajma Masala", 72, "🍛"], ["Pav Bhaji Masala", 76, "🍔"], ["Kitchen King Masala", 78, "👑"],
            ["Chaat Masala", 66, "🥗"], ["Tandoori Masala", 82, "🔥"], ["Paneer Butter Masala Mix", 78, "🧀"], ["Mixed Italian Herbs", 94, "🌿"],
            ["Oregano Seasoning", 86, "🌿"], ["Red Chilli Flakes", 78, "🌶️"], ["Peri-Peri Spice Mix", 92, "🌶️"], ["Garlic Powder", 84, "🧄"]
        ]
    },
    {
        category: "Snacks & Biscuits",
        emoji: "🍿",
        variants: ["Crunchy", "Classic", "Baked"],
        packSizes: [["100g", 1], ["250g", 1.9]],
        items: [
            ["Masala Potato Chips", 45, "🥔"], ["Cream & Onion Chips", 48, "🥔"], ["Salted Tortilla Nachos", 76, "🌮"], ["Jalapeno Nacho Chips", 82, "🌮"],
            ["Bikaneri Bhujia Sev", 68, "🥨"], ["South Indian Mixture", 72, "🥨"], ["Spicy Boondi", 58, "🟠"], ["Butter Murukku", 84, "🌀"],
            ["Crispy Thattai", 78, "🍪"], ["Mini Chakli Spirals", 82, "🌀"], ["Jeera Khakhra", 64, "🫓"], ["Salted Mathri", 68, "🍪"],
            ["Caramel Popcorn", 88, "🍿"], ["Butter Movie Popcorn", 68, "🍿"], ["Salted Roasted Peanuts", 54, "🥜"], ["Peri-Peri Peanuts", 62, "🥜"],
            ["Marie Gold Biscuits", 42, "🍪"], ["Glucose Tea Biscuits", 38, "🍪"], ["Bourbon Cream Biscuits", 48, "🍪"], ["Digestive Wheat Biscuits", 74, "🍪"],
            ["Oats & Almond Cookies", 96, "🍪"], ["Butter Danish Cookies", 125, "🍪"], ["Jeera Salt Crackers", 52, "🍪"], ["Coconut Cookies", 68, "🥥"],
            ["Choco Chip Cookies", 84, "🍪"], ["Dark Choco Wafers", 76, "🍫"], ["Strawberry Cream Wafers", 68, "🍓"], ["Dark Chocolate 70%", 165, "🍫"],
            ["Hazelnut Milk Chocolate", 148, "🍫"], ["White Almond Chocolate", 142, "🍫"], ["Protein Peanut Bar", 92, "💪"], ["Mixed Berry Granola Bar", 88, "🫐"],
            ["Instant Masala Noodles", 54, "🍜"], ["Veg Cup Noodles", 62, "🍜"], ["Cheese Macaroni Cup", 78, "🧀"], ["Tapioca Masala Chips", 64, "🥔"],
            ["Beetroot Veggie Chips", 94, "🫜"], ["Ragi Baked Crisps", 86, "🌾"], ["Mint Fruit Candies", 44, "🍬"], ["Ginger Honey Drops", 52, "🍯"]
        ]
    },
    {
        category: "Beverages & Juices",
        emoji: "🥤",
        variants: ["Chilled", "Natural", "Classic"],
        packSizes: [["500ml", 0.62], ["1 litre", 1]],
        items: [
            ["Apple Clear Juice", 118, "🍎"], ["Pineapple Tropical Juice", 115, "🍍"], ["Mixed Fruit Juice", 112, "🍹"], ["Red Grape Juice", 132, "🍇"],
            ["Cranberry Delight Juice", 168, "🫐"], ["Pomegranate Pure Juice", 175, "🍎"], ["Pink Guava Nectar", 108, "🍐"], ["Lychee Refresh Juice", 116, "🍒"],
            ["Beetroot Carrot Juice", 138, "🥕"], ["Aloe Vera Mint Juice", 145, "🌿"], ["Amla Immunity Juice", 155, "🟢"], ["Sparkling Soda Water", 58, "💧"],
            ["Tonic Water Classic", 74, "🥤"], ["Ginger Ale Sparkling", 82, "🫚"], ["Lemon Lime Soda", 48, "🍋"], ["Zero Sugar Cola", 56, "🥤"],
            ["Lemon Iced Tea", 86, "🍵"], ["Peach Iced Tea", 92, "🍑"], ["Vanilla Cold Coffee", 72, "☕"], ["Hazelnut Cold Coffee", 78, "☕"],
            ["Electrolyte Orange Drink", 64, "⚡"], ["Rose Sharbat Syrup", 128, "🌹"], ["Khus Mint Syrup", 134, "🌿"], ["Badam Thandai Syrup", 185, "🥛"],
            ["Classic Lemon Squash", 124, "🍋"], ["Nannari Sarsaparilla", 142, "🥤"], ["Kombucha Ginger", 165, "🍵"], ["Mineral Water Bottle", 32, "💧"]
        ]
    },
    {
        category: "Tea, Coffee & Health Drinks",
        emoji: "☕",
        variants: ["Classic", "Premium", "Estate"],
        packSizes: [["100g/25s", 1], ["250g/50s", 2.1]],
        items: [
            ["Assam CTC Strong Tea", 118, "🍵"], ["Darjeeling Leaf Tea", 195, "🍵"], ["Nilgiri Gold Tea", 138, "🍵"], ["Masala Chai Blend", 158, "☕"],
            ["Ginger Elaichi Tea", 148, "🍵"], ["Tulsi Detox Tea", 165, "🌿"], ["Chamomile Sleep Tea", 215, "🌼"], ["Peppermint Herbal Tea", 188, "🌿"],
            ["Jasmine Green Tea", 198, "🍵"], ["Japanese Matcha Powder", 420, "🍵"], ["Oolong Whole Leaf Tea", 265, "🍵"], ["Hibiscus Rose Tea", 205, "🌺"],
            ["Kashmiri Kahwa Mix", 240, "🍵"], ["Instant Classic Coffee", 165, "☕"], ["Instant Gold Coffee", 248, "☕"], ["Chikmagalur Filter Roast", 172, "☕"],
            ["Dark Espresso Roast", 245, "☕"], ["Cold Brew Coffee Bags", 260, "☕"], ["80:20 Coffee Chicory", 152, "☕"], ["Chocolate Malt Drink", 168, "🍫"],
            ["Classic Health Malt", 175, "🥛"], ["Dark Cocoa Baking Powder", 148, "🍫"], ["Turmeric Golden Latte", 210, "🟡"], ["Whey Protein Chocolate", 680, "💪"],
            ["Plant Protein Vanilla", 620, "💪"]
        ]
    },
    {
        category: "Ready-to-Cook & Sauces",
        emoji: "🍝",
        variants: ["Chef", "Homestyle", "Classic"],
        packSizes: [["Regular", 1], ["Family Pack", 1.75]],
        items: [
            ["Penne Durum Pasta", 118, "🍝"], ["Fusilli Spiral Pasta", 122, "🍝"], ["Spaghetti Pasta", 126, "🍝"], ["Elbow Macaroni", 94, "🍝"],
            ["Veg Hakka Noodles", 68, "🍜"], ["Whole Wheat Noodles", 78, "🍜"], ["Rice Stick Noodles", 118, "🍜"], ["Thin Pizza Base (2 pcs)", 64, "🍕"],
            ["Whole Wheat Tortilla Wraps", 115, "🌯"], ["Classic Tomato Ketchup", 96, "🍅"], ["Hot & Sweet Sauce", 104, "🌶️"], ["Red Chilli Sauce", 74, "🌶️"],
            ["Green Chilli Sauce", 68, "🌶️"], ["Dark Soy Sauce", 82, "🫙"], ["White Synthetic Vinegar", 58, "🫙"], ["Apple Cider Vinegar", 265, "🍎"],
            ["Schezwan Chutney", 98, "🌶️"], ["Mint Coriander Chutney", 82, "🌿"], ["Sweet Tamarind Chutney", 78, "🫙"], ["Classic Eggless Mayo", 118, "🫙"],
            ["Tandoori Mayo Dip", 126, "🫙"], ["Garlic Chilli Mayo", 126, "🧄"], ["Dijon Mustard Sauce", 142, "🟡"], ["Basil Tomato Pasta Sauce", 148, "🍅"],
            ["Green Basil Pesto", 225, "🌿"], ["Chunky Tomato Salsa", 136, "🌮"], ["Smoky BBQ Sauce", 152, "🔥"], ["Thai Coconut Milk", 128, "🥥"],
            ["Mango Avakkai Pickle", 142, "🥭"], ["Lime Salt Pickle", 124, "🍋"], ["Mixed Veg Pickle", 132, "🫙"], ["Garlic Spicy Pickle", 148, "🧄"],
            ["Urad Dal Papad", 68, "🫓"], ["Garlic Masala Papad", 78, "🫓"], ["Ready Dal Makhani", 118, "🍲"], ["Ready Palak Paneer", 132, "🥬"],
            ["Ready Chole Masala", 112, "🍛"], ["Ready Rajma Chawal", 118, "🍚"], ["Instant Rava Idli Mix", 94, "⚪"], ["Baking Powder", 48, "🧁"],
            ["Baking Soda", 36, "🧁"], ["Vanilla Essence", 62, "🧴"]
        ]
    },
    {
        category: "Dry Fruits & Nuts",
        emoji: "🥜",
        variants: ["Premium", "Roasted", "Raw"],
        packSizes: [["100g", 0.56], ["250g", 1.25]],
        items: [
            ["California Almonds", 215, "🥜"], ["Mamra Royal Almonds", 360, "🥜"], ["Whole Cashews W240", 245, "🥜"], ["Whole Cashews W320", 220, "🥜"],
            ["Chilean Walnut Kernels", 285, "🌰"], ["Roasted Pistachios", 310, "🥜"], ["Golden Raisins (Kishmish)", 118, "🍇"], ["Black Seedless Raisins", 138, "🍇"],
            ["Dried Figs (Anjeer)", 320, "🍇"], ["Kimia Soft Dates", 185, "🌴"], ["Medjool Large Dates", 360, "🌴"], ["Dried Apricots", 210, "🍑"],
            ["Dried Cranberries", 245, "🫐"], ["Dried Blueberries", 320, "🫐"], ["Pitted Prunes", 220, "🍇"], ["Hazelnut Kernels", 340, "🌰"],
            ["Roasted Flax Seeds", 78, "🌾"], ["Raw Chia Seeds", 168, "⚫"], ["Green Pumpkin Seeds", 185, "🎃"], ["White Sunflower Seeds", 112, "🌻"],
            ["White Sesame Seeds", 92, "⚪"], ["Seven Seed Trail Mix", 210, "🥗"], ["Berry Nut Fitness Mix", 245, "💪"], ["Lotus Seeds (Makhana)", 198, "⚪"]
        ]
    },
    {
        category: "Frozen & Ice Cream",
        emoji: "🍦",
        variants: ["Quick Frozen", "Classic", "Family"],
        packSizes: [["250g/ml", 0.65], ["500g/ml", 1]],
        items: [
            ["Frozen Green Peas", 92, "🫛"], ["Frozen Sweet Corn", 86, "🌽"], ["Frozen Mixed Vegetables", 96, "🥕"], ["Frozen Broccoli Florets", 142, "🥦"],
            ["Classic French Fries", 138, "🍟"], ["Masala Crinkle Fries", 148, "🍟"], ["Potato Smiles Pack", 132, "🙂"], ["Crispy Aloo Tikki", 118, "🥔"],
            ["Veg Cheese Nuggets", 168, "🧀"], ["Chilli Garlic Shots", 142, "🌶️"], ["Frozen Veg Momos", 148, "🥟"], ["Frozen Paneer Momos", 172, "🥟"],
            ["Malabar Layered Paratha", 108, "🫓"], ["Aloo Stuffed Paratha", 118, "🫓"], ["Methi Thepla Paratha", 112, "🫓"], ["Vanilla Bean Ice Cream", 165, "🍦"],
            ["Belgian Chocolate Ice Cream", 225, "🍫"], ["Butterscotch Crunch Tub", 185, "🍦"], ["Fresh Strawberry Ice Cream", 175, "🍓"], ["Alphonso Mango Ice Cream", 215, "🥭"],
            ["Malai Kulfi Stick Pack", 148, "🍨"], ["Pista Kulfi Tub", 198, "🍨"], ["Cookies & Cream Tub", 210, "🍪"], ["Tender Coconut Ice Cream", 228, "🥥"],
            ["Mango Sorbet Cup", 158, "🥭"], ["Frozen Mixed Berries", 265, "🫐"]
        ]
    },
    {
        category: "Household & Cleaning",
        emoji: "🧴",
        variants: ["Power Clean", "Fresh", "Value"],
        packSizes: [["Regular", 1], ["Jumbo Pack", 1.8]],
        items: [
            ["Dishwash Gel Lime", 128, "🧴"], ["Dishwash Soap Bar", 38, "🧼"], ["Steel Scrubber Pads", 44, "🧽"], ["Foam Scrub Sponges", 58, "🧽"],
            ["Front-Load Laundry Powder", 215, "🫧"], ["Top-Load Laundry Powder", 195, "🫧"], ["Laundry Detergent Pods", 295, "🫧"], ["Lavender Fabric Softener", 185, "🌸"],
            ["Oxygen Stain Remover", 198, "✨"], ["Pine Floor Cleaner", 142, "🧹"], ["Citrus Floor Cleaner", 148, "🍋"], ["Disinfectant Toilet Cleaner", 118, "🚽"],
            ["Sparkle Glass Cleaner", 126, "🪟"], ["Kitchen Grease Spray", 168, "🧴"], ["Biodegradable Garbage Bags", 86, "🗑️"], ["Medium Dustbin Liners", 72, "🗑️"],
            ["Heavy Aluminium Foil", 138, "🧻"], ["Food Cling Wrap Roll", 112, "🧻"], ["Baking Parchment Paper", 145, "📄"], ["Kitchen Paper Towels", 118, "🧻"],
            ["Soft Facial Tissue Box", 94, "🧻"], ["Dinner Paper Napkins", 68, "🧻"], ["Microfiber Dust Cloths", 148, "🧹"], ["Floor Microfiber Refill", 185, "🧹"],
            ["Jasmine Room Freshener", 162, "🌸"], ["Ocean Spray Air Freshener", 168, "🌊"], ["Mosquito Vaporizer Refill", 92, "🦟"], ["Sandalwood Agarbatti", 78, "🪔"],
            ["Pure Camphor Tablets", 88, "🔥"], ["Safety Matchbox Pack", 28, "🔥"], ["AA Alkaline Batteries (4)", 128, "🔋"], ["AAA Alkaline Batteries (4)", 124, "🔋"],
            ["LED 9W Cool Bulb", 98, "💡"], ["Liquid Drain Unclogger", 148, "🧴"]
        ]
    },
    {
        category: "Personal Care & Wellness",
        emoji: "🧼",
        variants: ["Gentle", "Herbal", "Classic"],
        packSizes: [["Regular", 1], ["Value Pack", 1.75]],
        items: [
            ["Neem Herbal Bath Soap", 48, "🧼"], ["Sandalwood Cream Soap", 56, "🧼"], ["Aloe Vera Body Wash", 178, "🧴"], ["Shea Butter Shower Gel", 195, "🧴"],
            ["Antibacterial Handwash", 112, "🧴"], ["Moisture Care Handwash", 118, "🧴"], ["Pocket Hand Sanitizer", 58, "🧴"], ["Anti-Dandruff Shampoo", 215, "🧴"],
            ["Keratin Smooth Shampoo", 238, "🧴"], ["Herbal Amla Shampoo", 185, "🧴"], ["Silky Repair Conditioner", 218, "🧴"], ["Pure Coconut Hair Oil", 142, "🥥"],
            ["Sweet Almond Hair Oil", 175, "🥜"], ["Bhringraj Scalp Oil", 192, "🌿"], ["Argan Frizz Serum", 248, "✨"], ["Mint Fresh Toothpaste", 92, "🦷"],
            ["Charcoal Whitening Paste", 118, "🦷"], ["Herbal Clove Toothpaste", 98, "🦷"], ["Soft Bristle Toothbrush", 46, "🪥"], ["Cool Mint Mouthwash", 132, "💧"],
            ["Waxed Dental Floss", 84, "🦷"], ["Neem Purifying Face Wash", 145, "🌿"], ["Vitamin C Glow Face Wash", 198, "🍊"], ["Daily Moisturizing Cream", 165, "🧴"],
            ["SPF 50 Gel Sunscreen", 285, "☀️"], ["Cocoa Butter Lip Balm", 78, "💄"], ["Almond Body Lotion", 225, "🧴"], ["Cooling Talcum Powder", 96, "❄️"],
            ["Fresh Citrus Deodorant", 185, "✨"], ["Sensitive Shaving Gel", 148, "🪒"], ["Twin Blade Razors (5)", 98, "🪒"], ["Pure Cotton Buds", 52, "🧻"],
            ["Refreshing Wet Wipes", 88, "🧻"], ["First Aid Bandages (20)", 68, "🩹"], ["Antiseptic Liquid", 128, "🩺"], ["Headache Relief Balm", 64, "💆"],
            ["Honey Ginger Lozenges", 58, "🍯"], ["Gentle Baby Wipes", 148, "👶"], ["Mild Baby Bath Soap", 78, "👶"], ["Baby Massage Oil", 185, "👶"]
        ]
    }
];

function buildProducts() {
    const out = [];
    const seen = new Set();
    let idx = 0;
    const badges = ["", "", "Fresh", "Value Deal", "Bestseller", "Popular", "Hot Deal", "Smart Pick"];

    for (const dept of DEPARTMENTS) {
        for (const [baseName, basePrice, emoji] of dept.items) {
            for (const variant of dept.variants) {
                for (const [unit, mult] of dept.packSizes) {
                    const name = `${variant} ${baseName} (${unit})`;
                    const key = name.toLowerCase();
                    if (seen.has(key)) continue;
                    seen.add(key);

                    // Slight realistic price variation by variant
                    const varMult = variant.includes("Organic") || variant.includes("Premium") || variant.includes("Artisan") || variant.includes("Cold-Pressed") || variant.includes("A2") || variant.includes("Estate") || variant.includes("Chef")
                        ? 1.15
                        : variant.includes("Roasted") || variant.includes("Value") || variant.includes("Family") || variant.includes("Herbal") || variant.includes("Baked")
                            ? 1.06
                            : 1.0;

                    const mrp = Math.max(15, Math.round(basePrice * mult * varMult * (1.12 + ((idx % 12) * 0.014))));
                    const discPct = 8 + (idx % 18); // 8% to 25% OFF
                    const price = Math.max(10, Math.round(mrp * (1 - discPct / 100)));
                    const stock = 18 + ((idx * 7) % 110);
                    const badge = badges[idx % badges.length];
                    const isFeatured = idx % 37 === 0;
                    const desc = `${variant} quality ${baseName.toLowerCase()} in a convenient ${unit} supermarket pack — fresh stock synced live with Neon Postgres.`;

                    out.push({
                        name,
                        category: dept.category,
                        price,
                        original_price: mrp > price ? mrp : price + 5,
                        unit,
                        stock,
                        emoji: emoji || dept.emoji,
                        description: desc,
                        badge,
                        is_featured: isFeatured,
                        is_available: true
                    });
                    idx++;
                }
            }
        }
    }
    return out;
}

async function run() {
    // Load existing names to avoid duplicates
    const existingRows = await sql`SELECT LOWER(name) AS n FROM products`;
    const existingNames = new Set(existingRows.map(r => r.n));

    const allGenerated = buildProducts();
    // Pick up to 1,050 unique new products evenly distributed across all departments
    const targetCount = 1050;
    const byCat = new Map();
    for (const p of allGenerated) {
        if (existingNames.has(p.name.toLowerCase())) continue;
        if (!byCat.has(p.category)) byCat.set(p.category, []);
        byCat.get(p.category).push(p);
    }

    const picked = [];
    const queues = Array.from(byCat.values());
    let round = 0;
    while (picked.length < targetCount) {
        let addedInRound = false;
        for (const q of queues) {
            if (round < q.length && picked.length < targetCount) {
                picked.push(q[round]);
                addedInRound = true;
            }
        }
        if (!addedInRound) break;
        round++;
    }

    console.log(`Generated ${allGenerated.length} unique SKUs; inserting ${picked.length} new products into Neon...`);

    const BATCH_SIZE = 100;
    let inserted = 0;
    for (let i = 0; i < picked.length; i += BATCH_SIZE) {
        const batch = picked.slice(i, i + BATCH_SIZE);
        const names = batch.map(p => p.name);
        const cats = batch.map(p => p.category);
        const prices = batch.map(p => p.price);
        const mrps = batch.map(p => p.original_price);
        const units = batch.map(p => p.unit);
        const stocks = batch.map(p => p.stock);
        const emojis = batch.map(p => p.emoji);
        const descs = batch.map(p => p.description);
        const badges = batch.map(p => p.badge);
        const featured = batch.map(p => p.is_featured);
        const available = batch.map(p => p.is_available);

        await sql`
            INSERT INTO products (
                name, category, price, original_price, unit, stock,
                emoji, description, badge, is_featured, is_available
            )
            SELECT * FROM UNNEST(
                ${names}::text[],
                ${cats}::text[],
                ${prices}::numeric[],
                ${mrps}::numeric[],
                ${units}::text[],
                ${stocks}::int[],
                ${emojis}::text[],
                ${descs}::text[],
                ${badges}::text[],
                ${featured}::boolean[],
                ${available}::boolean[]
            )
        `;
        inserted += batch.length;
        console.log(`  Batch inserted: ${inserted} / ${picked.length}`);
    }

    const summary = await sql`
        SELECT category, COUNT(*)::int AS items
        FROM products
        GROUP BY category
        ORDER BY items DESC, category ASC
    `;
    const total = summary.reduce((s, r) => s + r.items, 0);
    console.log(`DONE! TOTAL LIVE PRODUCTS IN NEON: ${total}`);
    for (const r of summary) {
        console.log(` - ${r.category}: ${r.items}`);
    }
}

run().catch(err => {
    console.error("Seed error:", err);
    process.exit(1);
});
