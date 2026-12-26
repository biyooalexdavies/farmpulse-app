import type { GroundingSource } from "@/lib/ai/validation";

export type AgronomyTopic = "pest" | "disease" | "soil_nutrition" | "irrigation" | "post_harvest";

interface AgronomyEntry {
  id: string;
  title: string;
  institution: "IITA" | "NAERLS" | "FAO";
  crop: string;
  topic: AgronomyTopic;
  zones: readonly string[];
  keywords: readonly string[];
  guidance: string;
}

const AGRONOMY_CORPUS: readonly AgronomyEntry[] = [
  // TOMATO
  {
    id: "tomato-blight",
    title: "Tomato Leaf Spots and Blight Check",
    institution: "IITA",
    crop: "tomato",
    topic: "disease",
    zones: ["humid", "derived", "guinea", "plateau", "savanna"],
    keywords: [
      "blight",
      "spot",
      "spots",
      "concentric",
      "brown",
      "black",
      "yellow",
      "yellowing",
      "fungal",
      "leaf",
      "leaves",
      "rain",
      "humid",
    ],
    guidance:
      "Dark ringed spots on older tomato leaves often mean early blight or leaf spot spread by splashing rain. Remove and burn heavily spotted bottom leaves, stake vines for airflow, water at the base instead of overhead, and rotate tomatoes out of the bed next season.",
  },
  {
    id: "tomato-pests",
    title: "Tomato Fruit Worm and Whitefly IPM",
    institution: "NAERLS",
    crop: "tomato",
    topic: "pest",
    zones: ["all"],
    keywords: [
      "worm",
      "borer",
      "tuta",
      "miner",
      "whitefly",
      "aphid",
      "hole",
      "holes",
      "fruit",
      "insect",
      "pest",
      "moth",
      "curl",
    ],
    guidance:
      "Scout tomato tips and young fruit twice a week early in the morning. Hand-pick damaged fruits with holes, destroy crop residue after harvest, use yellow sticky traps to slow whiteflies, and ask your State ADP before choosing any approved crop-protection product.",
  },
  {
    id: "tomato-soil",
    title: "Tomato Soil Fertility and Basal Care",
    institution: "NAERLS",
    crop: "tomato",
    topic: "soil_nutrition",
    zones: ["all"],
    keywords: [
      "fertilizer",
      "npk",
      "compost",
      "manure",
      "soil",
      "blossom",
      "rot",
      "calcium",
      "nutrient",
      "stunted",
      "pale",
      "feed",
      "top-dress",
      "topdress",
    ],
    guidance:
      "Mix well-rotted poultry or cow manure into raised beds before transplanting to hold moisture and feed roots. Split inorganic fertilizer into a basal application and a lighter side-dressing at flowering, keeping fertilizer off the stem to avoid root burn and blossom-end rot.",
  },
  {
    id: "tomato-irrigation",
    title: "Tomato Watering and Harmattan Mulch",
    institution: "FAO",
    crop: "tomato",
    topic: "irrigation",
    zones: ["sahel", "sudan", "guinea", "savanna"],
    keywords: [
      "water",
      "watering",
      "irrigate",
      "irrigation",
      "dry",
      "harmattan",
      "drought",
      "wilt",
      "wilting",
      "mulch",
      "cracking",
      "flood",
      "drainage",
    ],
    guidance:
      "Water tomatoes deeply at the soil line every 2 to 3 days during dry weather and mulch with dry grass to slow evaporation. Avoid uneven watering that cracks fruit. During heavy rain, clear furrows so standing water drains fast and roots do not rot.",
  },
  {
    id: "tomato-postharvest",
    title: "Tomato Harvest and Spoilage Reduction",
    institution: "NAERLS",
    crop: "tomato",
    topic: "post_harvest",
    zones: ["all"],
    keywords: [
      "harvest",
      "spoil",
      "spoilage",
      "rot",
      "rotting",
      "crate",
      "basket",
      "raffia",
      "storage",
      "store",
      "transport",
      "market",
      "bruise",
      "sort",
      "grade",
    ],
    guidance:
      "Pick tomatoes early in the cool morning when firm and slightly red, not soft. Sort bruised or cracked fruit separately from Grade A lots. Pack in rigid ventilated plastic crates instead of tall raffia baskets, keep crates shaded, and move to market within 24 hours.",
  },

  // MAIZE
  {
    id: "maize-fall-armyworm",
    title: "Maize Fall Armyworm Early Control",
    institution: "IITA",
    crop: "maize",
    topic: "pest",
    zones: ["all"],
    keywords: [
      "armyworm",
      "worm",
      "caterpillar",
      "whorl",
      "window",
      "chewed",
      "holes",
      "frass",
      "sawdust",
      "pest",
      "stem",
      "borer",
      "insect",
    ],
    guidance:
      "Check maize funnels (whorls) early in the morning for sawdust-like droppings and ragged leaf holes. Crush visible egg masses and small worms by hand, clear grass weeds around field edges, and encourage early planting with clean seed to reduce fall armyworm losses.",
  },
  {
    id: "maize-streak-blight",
    title: "Maize Streak Virus and Leaf Blight",
    institution: "IITA",
    crop: "maize",
    topic: "disease",
    zones: ["all"],
    keywords: [
      "streak",
      "stripe",
      "stripes",
      "yellow",
      "pale",
      "mosaic",
      "virus",
      "blight",
      "rust",
      "spot",
      "leaf",
      "leaves",
      "disease",
    ],
    guidance:
      "Pale yellow streaks running parallel along maize veins often signal maize streak virus spread by leafhoppers. Uproot badly stunted early plants to slow spread, weed field borders, and plant streak-resistant certified maize varieties next season from your State ADP.",
  },
  {
    id: "maize-fertilizer",
    title: "Maize Split Fertilizer Timing",
    institution: "NAERLS",
    crop: "maize",
    topic: "soil_nutrition",
    zones: ["all"],
    keywords: [
      "fertilizer",
      "npk",
      "urea",
      "top-dress",
      "topdress",
      "side-dress",
      "nitrogen",
      "yellow",
      "purple",
      "stunted",
      "soil",
      "compost",
      "manure",
      "striga",
    ],
    guidance:
      "Apply basal NPK near the planting hole about 2 weeks after emergence when soil is moist, then cover with soil to stop rain wash-off. Top-dress with nitrogen fertilizer (such as urea) around knee-height (4 to 6 weeks after planting) following the bag label and local extension rate.",
  },
  {
    id: "maize-irrigation",
    title: "Maize Spacing and Moisture Stress",
    institution: "FAO",
    crop: "maize",
    topic: "irrigation",
    zones: ["savanna", "guinea", "sahel", "sudan"],
    keywords: [
      "water",
      "rain",
      "rainfall",
      "dry",
      "drought",
      "delay",
      "tassel",
      "silk",
      "spacing",
      "ridge",
      "tie",
      "mulch",
      "drainage",
      "flood",
    ],
    guidance:
      "Maize needs steady soil moisture most critically during tasseling and silking. Build tied ridges in drier Northern belts to trap rare rainwater, mulch between rows to hold moisture, and open drainage furrows in wet valleys to stop waterlogging.",
  },
  {
    id: "maize-postharvest",
    title: "Maize Drying and Weevil Storage",
    institution: "NAERLS",
    crop: "maize",
    topic: "post_harvest",
    zones: ["all"],
    keywords: [
      "dry",
      "drying",
      "store",
      "storage",
      "weevil",
      "bag",
      "pics",
      "mold",
      "mould",
      "aflatoxin",
      "harvest",
      "moisture",
      "shell",
      "grain",
    ],
    guidance:
      "Dry maize cobs and shelled grain on clean tarpaulins—never bare soil—until grains crack cleanly between teeth. Clean out damaged or moldy kernels to prevent aflatoxin, then store in airtight triple-layer (PICS) bags raised off the floor on wooden pallets.",
  },

  // PEPPER
  {
    id: "pepper-pests-disease",
    title: "Pepper Leaf Curl, Thrips, and Anthracnose",
    institution: "NAERLS",
    crop: "pepper",
    topic: "disease",
    zones: ["all"],
    keywords: [
      "curl",
      "curling",
      "thrips",
      "mite",
      "mites",
      "aphid",
      "anthracnose",
      "rot",
      "sunken",
      "spot",
      "black",
      "yellow",
      "fruit",
      "flower",
      "drop",
    ],
    guidance:
      "Upward or crinkled curling on pepper leaves often points to thrips, mites, or virus spread by sap-sucking insects. Remove infected seedlings early, keep weeds down around borders, avoid moving from sick beds to healthy beds, and pick off sunken spotted fruits promptly.",
  },
  {
    id: "pepper-soil-water",
    title: "Pepper Nutrition and Root Drainage",
    institution: "IITA",
    crop: "pepper",
    topic: "soil_nutrition",
    zones: ["all"],
    keywords: [
      "fertilizer",
      "npk",
      "manure",
      "compost",
      "soil",
      "water",
      "wilt",
      "root",
      "drainage",
      "mulch",
      "flower",
      "drop",
      "pepper",
      "habanero",
      "atarodo",
      "tatashe",
    ],
    guidance:
      "Peppers dislike standing water, which causes fast root rot and sudden wilting. Plant on raised beds or ridges with added organic compost, water consistently during flowering so blossoms do not drop, and split fertilizer feedings across vegetative and fruiting stages.",
  },
  {
    id: "pepper-postharvest",
    title: "Pepper Harvest Grading and Freshness",
    institution: "NAERLS",
    crop: "pepper",
    topic: "post_harvest",
    zones: ["all"],
    keywords: [
      "harvest",
      "spoil",
      "spoilage",
      "dry",
      "drying",
      "grade",
      "sort",
      "basket",
      "crate",
      "bag",
      "store",
      "transport",
    ],
    guidance:
      "Harvest firm, full-colored peppers in cool morning hours leaving short stems intact to slow drying and rot. Keep peppers out of direct afternoon sun, separate bruised fruit immediately, and pack fresh lots loosely in ventilated crates or mesh sacks.",
  },

  // CASSAVA
  {
    id: "cassava-mosaic-mealybug",
    title: "Cassava Mosaic Disease and Mealybug Care",
    institution: "IITA",
    crop: "cassava",
    topic: "disease",
    zones: ["humid", "derived", "guinea", "savanna"],
    keywords: [
      "mosaic",
      "twisted",
      "yellow",
      "pale",
      "mottled",
      "mealybug",
      "white",
      "cotton",
      "mite",
      "stem",
      "cutting",
      "disease",
      "pest",
    ],
    guidance:
      "Twisted yellow-and-green patched cassava leaves indicate cassava mosaic disease, spread by whiteflies and infected stem cuttings. Always plant clean, disease-free cuttings from resistant varieties, rogue infected young stands early, and avoid taking planting sticks from sick plots.",
  },
  {
    id: "cassava-soil-weed",
    title: "Cassava Weed Control and Root Bulking",
    institution: "IITA",
    crop: "cassava",
    topic: "soil_nutrition",
    zones: ["all"],
    keywords: [
      "weed",
      "weeding",
      "soil",
      "fertilizer",
      "npk",
      "ridge",
      "mound",
      "drainage",
      "rot",
      "tuber",
      "root",
      "spacing",
      "yield",
    ],
    guidance:
      "Keep cassava plots weed-free during the first 12 weeks so young roots can bulk well. Plant on mounds or ridges in heavy or wet soils to prevent tuber rot. Apply compost or balanced NPK only if soil is depleted and moist, keeping cuts clean.",
  },
  {
    id: "cassava-postharvest",
    title: "Cassava Post-Harvest Rapid Processing",
    institution: "NAERLS",
    crop: "cassava",
    topic: "post_harvest",
    zones: ["all"],
    keywords: [
      "harvest",
      "spoil",
      "spoilage",
      "process",
      "garri",
      "flour",
      "rot",
      "store",
      "storage",
      "streak",
      "blue",
      "transport",
    ],
    guidance:
      "Fresh cassava roots begin spoiling within 24 to 48 hours after harvest. Harvest only the quantity a buyer or processing mill can handle the same day, avoid deep cuts during digging, and keep lifted roots shaded and cool until transport arrives.",
  },

  // RICE
  {
    id: "rice-water-fertility",
    title: "Rice Bunding, Moisture, and Split Fertilizer",
    institution: "NAERLS",
    crop: "rice",
    topic: "irrigation",
    zones: ["all"],
    keywords: [
      "rice",
      "paddy",
      "bund",
      "water",
      "flood",
      "dry",
      "weed",
      "fertilizer",
      "npk",
      "urea",
      "yellow",
      "tillering",
      "panicle",
    ],
    guidance:
      "Repair field bunds before transplanting or sowing to hold steady shallow water in lowland rice. Weed early at 2 to 3 weeks so grass does not starve seedlings, and split nitrogen fertilizer into tillering and panicle-initiation stages on damp—not deeply flooded—soil.",
  },
  {
    id: "rice-blast-borer",
    title: "Rice Blast and Stem Borer Prevention",
    institution: "IITA",
    crop: "rice",
    topic: "disease",
    zones: ["all"],
    keywords: [
      "blast",
      "spot",
      "diamond",
      "deadheart",
      "whitehead",
      "borer",
      "bird",
      "pest",
      "disease",
      "leaf",
      "panicle",
      "dry",
    ],
    guidance:
      "Diamond-shaped grey spots on rice leaves point to blast, while dried empty white heads signal stem borers. Avoid excess nitrogen fertilizer that softens leaves, space plants evenly for airflow, clear grass weeds along bunds, and choose resistant certified seed next season.",
  },
  {
    id: "rice-postharvest",
    title: "Rice Harvest Moisture and Milling Quality",
    institution: "NAERLS",
    crop: "rice",
    topic: "post_harvest",
    zones: ["all"],
    keywords: [
      "harvest",
      "dry",
      "drying",
      "thresh",
      "stone",
      "broken",
      "mill",
      "bag",
      "store",
      "storage",
      "weevil",
    ],
    guidance:
      "Harvest paddy when most panicles turn golden yellow—delaying too long causes shattering and cracked grains during milling. Thresh on clean tarpaulins to keep stones out, dry slowly in thin layers turned regularly, and bag only after grain feels uniformly dry.",
  },

  // ONION
  {
    id: "onion-care-water",
    title: "Onion Irrigation, Purple Blotch, and Harmattan Care",
    institution: "NAERLS",
    crop: "onion",
    topic: "irrigation",
    zones: ["sahel", "sudan", "guinea", "savanna"],
    keywords: [
      "onion",
      "bulb",
      "water",
      "irrigation",
      "harmattan",
      "dry",
      "purple",
      "blotch",
      "tip",
      "rot",
      "thrips",
      "fungus",
      "spot",
      "disease",
    ],
    guidance:
      "Keep onion beds evenly moist while bulbs expand, then stop watering about 10 to 14 days before harvest so skins tighten and store longer. Space rows cleanly to prevent purple blotch in damp mornings, and scout inner leaf folds regularly for tiny silvery thrips.",
  },
  {
    id: "onion-postharvest",
    title: "Onion Curing and Dry Storage",
    institution: "NAERLS",
    crop: "onion",
    topic: "post_harvest",
    zones: ["all"],
    keywords: [
      "cure",
      "curing",
      "dry",
      "store",
      "storage",
      "rot",
      "spoil",
      "neck",
      "bag",
      "sack",
      "harvest",
    ],
    guidance:
      "Lift onions when tops naturally bend and dry. Cure bulbs in a shaded, airy place until necks close tight and outer skins rustle. Cut tops cleanly leaving a short stub, discard bruised bulbs, and store in breathable mesh bags off bare damp floors.",
  },

  // OKRA
  {
    id: "okra-pests-harvest",
    title: "Okra Mosaic, Flea Beetles, and Frequent Picking",
    institution: "NAERLS",
    crop: "okra",
    topic: "pest",
    zones: ["all"],
    keywords: [
      "okra",
      "hole",
      "holes",
      "beetle",
      "aphid",
      "mosaic",
      "yellow",
      "vein",
      "hard",
      "woody",
      "pod",
      "harvest",
      "pest",
      "leaf",
    ],
    guidance:
      "Small round leaf holes often come from flea beetles, while thick yellow veins signal okra mosaic virus. Remove sick young plants quickly, keep weeds away, pick tender pods every 2 to 3 days so plants keep flowering, and handle pods gently to avoid dark bruises.",
  },

  // YAM
  {
    id: "yam-soil-mulch-storage",
    title: "Yam Mound Care, Mulching, and Barn Storage",
    institution: "IITA",
    crop: "yam",
    topic: "soil_nutrition",
    zones: ["guinea", "derived", "humid", "middle"],
    keywords: [
      "yam",
      "mound",
      "stake",
      "mulch",
      "cap",
      "rot",
      "beetle",
      "nematode",
      "tuber",
      "barn",
      "store",
      "storage",
      "harvest",
      "soil",
    ],
    guidance:
      "Cap yam mounds with dry grass mulch after planting so hot soil does not scorch sprouting setts. Stake vines early to lift leaves off damp ground and boost yield. Avoid bruising tubers when digging, cure slightly in shade, and tie or stack dry tubers in an airy shaded barn.",
  },

  // COWPEA / BEANS
  {
    id: "cowpea-pests-storage",
    title: "Cowpea Pod Borers and Airtight Bean Storage",
    institution: "IITA",
    crop: "cowpea",
    topic: "post_harvest",
    zones: ["all"],
    keywords: [
      "cowpea",
      "bean",
      "beans",
      "pod",
      "borer",
      "weevil",
      "bruchid",
      "hole",
      "holes",
      "pics",
      "bag",
      "store",
      "storage",
      "pest",
      "aphid",
    ],
    guidance:
      "Inspect cowpea buds and young pods early in the morning for aphids and pod borers, clearing old haulms after harvest. To protect harvested beans from weevils without harsh storage poisons, dry seeds thoroughly and seal them inside triple-layer airtight PICS bags.",
  },

  // GROUNDNUT
  {
    id: "groundnut-rosette-aflatoxin",
    title: "Groundnut Rosette and Safe Drying",
    institution: "IITA",
    crop: "groundnut",
    topic: "disease",
    zones: ["sahel", "sudan", "guinea", "savanna"],
    keywords: [
      "groundnut",
      "peanut",
      "rosette",
      "stunted",
      "yellow",
      "leaf",
      "spot",
      "aflatoxin",
      "mold",
      "mould",
      "dry",
      "store",
      "storage",
      "harvest",
    ],
    guidance:
      "Stunted clumps with curled pale leaves point to groundnut rosette spread by aphids. Plant early at close recommended spacing to shade out aphids and reduce disease. Dry lifted pods on clean mats off bare soil and never wet or bag damp nuts to prevent dangerous aflatoxin mold.",
  },

  // GENERAL CROSS-CROP AGRONOMY
  {
    id: "general-soil-health",
    title: "Soil Testing, Composting, and Crop Rotation",
    institution: "FAO",
    crop: "general",
    topic: "soil_nutrition",
    zones: ["all"],
    keywords: [
      "soil",
      "compost",
      "manure",
      "organic",
      "rotation",
      "rotate",
      "exhausted",
      "poor",
      "fertile",
      "fertilizer",
      "ph",
      "acidic",
      "mulch",
      "budget",
      "expensive",
      "cost",
    ],
    guidance:
      "Improve tired soil cheaply by rotating cereals (maize, rice) with legumes (cowpea, groundnut) each season and turning in well-rotted compost or animal manure before rains start. Split fertilizer feedings into smaller doses near active roots so less washes away and costs stretch further.",
  },
  {
    id: "general-irrigation-weather",
    title: "Safe Watering, Mulching, and Rain-Aware Field Timing",
    institution: "FAO",
    crop: "general",
    topic: "irrigation",
    zones: ["all"],
    keywords: [
      "water",
      "watering",
      "irrigate",
      "irrigation",
      "rain",
      "rainy",
      "rainfall",
      "dry",
      "harmattan",
      "flood",
      "flooding",
      "drainage",
      "mulch",
      "morning",
      "evening",
      "spray",
      "spraying",
    ],
    guidance:
      "Water early in the morning or late afternoon so heat does not waste moisture and leaves dry fast before nightfall. Never apply foliar treatments right before heavy rain—wait for a clear dry window. In humid Southern zones, clear drainage ditches to stop standing-water root rot.",
  },
  {
    id: "general-ipm-scouting",
    title: "Integrated Pest Management (IPM) Field Scouting",
    institution: "FAO",
    crop: "general",
    topic: "pest",
    zones: ["all"],
    keywords: [
      "pest",
      "insect",
      "bug",
      "aphid",
      "worm",
      "caterpillar",
      "weed",
      "weeds",
      "weeding",
      "neem",
      "organic",
      "natural",
      "trap",
      "scout",
      "check",
      "disease",
    ],
    guidance:
      "Walk your plot twice a week in a zig-zag path looking under leaves for eggs, insects, or early spots. Remove and bury badly infected leaves away from the farm, weed field borders regularly, and start with low-risk mechanical or neem-based steps before considering any approved spray.",
  },
  {
    id: "general-postharvest-hygiene",
    title: "General Post-Harvest Handling and Clean Storage",
    institution: "NAERLS",
    crop: "general",
    topic: "post_harvest",
    zones: ["all"],
    keywords: [
      "harvest",
      "post-harvest",
      "spoil",
      "spoilage",
      "store",
      "storage",
      "bag",
      "crate",
      "sort",
      "grade",
      "transport",
      "mold",
      "mould",
      "rot",
      "pallet",
      "dry",
    ],
    guidance:
      "Harvest during cool morning hours and keep produce out of direct sun and off bare damp soil. Separate damaged, wet, or bruised produce from clean Grade A lots immediately so rot does not spread. Use ventilated crates for fresh crops and airtight raised bags for dried grains.",
  },
];

const TOPIC_ALIASES: Readonly<Record<AgronomyTopic, readonly string[]>> = {
  pest: [
    "pest",
    "insect",
    "worm",
    "armyworm",
    "borer",
    "aphid",
    "whitefly",
    "beetle",
    "thrips",
    "weevil",
    "weed",
  ],
  disease: [
    "blight",
    "spot",
    "spots",
    "mosaic",
    "streak",
    "virus",
    "fungus",
    "fungal",
    "rust",
    "rot",
    "wilt",
    "rosette",
    "blast",
    "mold",
  ],
  soil_nutrition: [
    "soil",
    "fertilizer",
    "npk",
    "urea",
    "compost",
    "manure",
    "nutrient",
    "top-dress",
    "topdress",
    "stunted",
    "yellow",
  ],
  irrigation: [
    "water",
    "watering",
    "irrigate",
    "irrigation",
    "rain",
    "drought",
    "dry",
    "harmattan",
    "flood",
    "drainage",
    "mulch",
  ],
  post_harvest: [
    "harvest",
    "spoil",
    "spoilage",
    "store",
    "storage",
    "crate",
    "bag",
    "pics",
    "cure",
    "curing",
    "dry",
    "drying",
    "grade",
    "transport",
  ],
};

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, " ")
      .split(/\s+/)
      .filter((token) => token.length >= 3),
  );
}

function normalizeCropHint(cropName?: string | null, queryTokens?: Set<string>): string | null {
  const combined = cropName ? cropName.toLowerCase() : "";
  const known = [
    "tomato",
    "maize",
    "pepper",
    "cassava",
    "rice",
    "onion",
    "okra",
    "yam",
    "cowpea",
    "groundnut",
  ];
  for (const crop of known) {
    if (combined.includes(crop)) return crop;
  }
  if (combined.includes("bean")) return "cowpea";
  if (combined.includes("corn")) return "maize";
  if (combined.includes("peanut")) return "groundnut";
  if (
    combined.includes("atarodo") ||
    combined.includes("tatashe") ||
    combined.includes("habanero")
  ) {
    return "pepper";
  }
  if (queryTokens) {
    for (const crop of known) {
      if (queryTokens.has(crop) || queryTokens.has(`${crop}s`) || queryTokens.has(`${crop}es`)) {
        return crop;
      }
    }
    if (queryTokens.has("bean") || queryTokens.has("beans")) return "cowpea";
    if (queryTokens.has("corn")) return "maize";
    if (queryTokens.has("peanut") || queryTokens.has("peanuts")) return "groundnut";
    if (queryTokens.has("atarodo") || queryTokens.has("tatashe")) return "pepper";
  }
  return null;
}

export interface RetrieveGroundingInput {
  query: string;
  cropName?: string | null;
  agroZone?: string | null;
  limit?: number;
}

export interface RetrieveGroundingResult {
  snippets: string[];
  sources: GroundingSource[];
}

export function retrieveAgronomyGrounding(input: RetrieveGroundingInput): RetrieveGroundingResult {
  const limit = Math.max(1, Math.min(input.limit ?? 3, 5));
  const queryTokens = tokenize(input.query);
  const detectedCrop = normalizeCropHint(input.cropName, queryTokens);
  const zoneLower = (input.agroZone ?? "").toLowerCase();

  const matchedTopics = new Set<AgronomyTopic>();
  for (const [topic, words] of Object.entries(TOPIC_ALIASES) as [
    AgronomyTopic,
    readonly string[],
  ][]) {
    if (words.some((word) => queryTokens.has(word))) {
      matchedTopics.add(topic);
    }
  }

  const scored = AGRONOMY_CORPUS.map((entry) => {
    let score = 0;
    if (detectedCrop && entry.crop === detectedCrop) score += 6;
    if (entry.crop === "general" && score === 0) score += 1;

    for (const keyword of entry.keywords) {
      if (queryTokens.has(keyword)) score += 3;
      else if (queryTokens.size > 0 && keyword.length >= 5) {
        for (const token of queryTokens) {
          if (token.startsWith(keyword.slice(0, 5)) || keyword.startsWith(token.slice(0, 5))) {
            score += 1;
            break;
          }
        }
      }
    }

    if (matchedTopics.has(entry.topic)) score += 2;
    if (zoneLower && entry.zones.some((z) => z !== "all" && zoneLower.includes(z))) {
      score += 1;
    }

    return { entry, score };
  })
    .filter((item) => item.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return {
    snippets: scored.map(({ entry }) => `${entry.title} (${entry.institution}): ${entry.guidance}`),
    sources: scored.map(({ entry }) => ({
      id: entry.id,
      title: entry.title,
      institution: entry.institution,
      topic: entry.topic,
      crop: entry.crop,
    })),
  };
}

export const AGRONOMY_CORPUS_SIZE = AGRONOMY_CORPUS.length;
