/**
 * 17Lands Win Rate Data — Lorwyn Eclipsed (ECL)
 * Source: 17lands.com/card_data  |  Format: PremierDraft  |  Metric: GIH WR%
 * Scraped: 2026-02-22
 * 
 * This is a lookup table keyed by card name.
 * Values: { gihWr: number, grade: string }
 */

function gradeFromWr(wr) {
    if (wr >= 63) return 'A+';
    if (wr >= 61) return 'A';
    if (wr >= 59) return 'A-';
    if (wr >= 57) return 'B+';
    if (wr >= 55) return 'B';
    if (wr >= 53) return 'B-';
    if (wr >= 51) return 'C+';
    if (wr >= 49) return 'C';
    if (wr >= 47) return 'C-';
    return 'D';
}

const RAW = {
    // WHITE
    "Adept Watershaper": 57.7,
    "Ajani, Outland Chaperone": 60.8,
    "Appeal to Eirdu": 50.0,
    "Bark of Doran": 49.4,
    "Brigid, Clachan's Heart": 61.0,
    "Burdened Stoneback": 53.0,
    "Champion of the Clachan": 55.7,
    "Clachan Festival": 56.5,
    "Crib Swap": 49.7,
    "Curious Colossus": 63.1,
    "Eirdu, Carrier of Dawn": 61.2,
    "Encumbered Reejerey": 56.4,
    "Evershrike's Gift": 53.3,
    "Flock Impostor": 55.1,
    "Gallant Fowlknight": 54.2,
    "Goldmeadow Nomad": 52.6,
    "Keep Out": 52.6,
    "Kinbinding": 64.3,
    "Kinsbaile Aspirant": 58.1,
    "Kinscaer Sentry": 59.0,
    "Kithkeeper": 53.8,
    "Liminal Hold": 55.9,
    "Meanders Guide": 53.9,
    "Moonlit Lamenter": 55.4,
    "Morningtide's Light": 53.9,
    "Personify": 55.0,
    "Protective Response": 57.2,
    "Pyrrhic Strike": 58.4,
    "Reluctant Dounguard": 51.5,
    "Rhys, the Evermore": 52.6,
    "Riverguard's Reflexes": 52.8,
    "Rooftop Percher": 55.1,
    "Shore Lurker": 53.6,
    "Slumbering Walker": 59.5,

    // BLUE
    "Flitterwing Nuisance": 60.0,
    "Glamer Gifter": 56.6,
    "Glamermite": 53.2,
    "Glen Elendra Guardian": 56.3,
    "Glen Elendra's Answer": 59.2,
    "Gravelgill Scoundrel": 55.7,
    "Harmonized Crescendo": 53.2,
    "Illusion Spinners": 51.1,
    "Kulrath Mystic": 54.0,
    "Loch Mare": 61.9,
    "Lofty Dreams": 55.3,
    "Mirrorform": 55.7,
    "Noggle the Mind": 55.1,
    "Oko, Lorwyn Liege": 56.6,
    "Omni-Changeling": 56.0,
    "Pestered Wellguard": 54.4,
    "Rime Chill": 52.3,
    "Rimefire Torque": 39.9,
    "Rimekin Recluse": 60.2,
    "Run Away Together": 51.0,
    "Shinestriker": 58.5,
    "Silvergill Mentor": 60.0,
    "Silvergill Peddler": 54.9,
    "Spell Snare": 48.8,
    "Stratosoarer": 54.7,
    "Summit Sentinel": 53.8,
    "Sunderflock": 64.0,

    // BLACK
    "Bile-Vial Boggart": 51.9,
    "Bitterbloom Bearer": 58.2,
    "Blight Rot": 55.4,
    "Blighted Blackthorn": 50.7,
    "Bloodline Bidding": 58.8,
    "Boggart Mischief": 57.1,
    "Boggart Prankster": 52.5,
    "Bogslither's Embrace": 56.0,
    "Champion of the Weird": 59.6,
    "Creakwood Safewright": 57.3,
    "Darkness Descends": 49.0,
    "Dawnhand Dissident": 59.0,
    "Dawnhand Eulogist": 57.9,
    "Dose of Dawnglow": 50.9,
    "Dream Seizer": 51.2,
    "Gloom Ripper": 66.2,
    "Gnarlbark Elm": 54.0,
    "Graveshifter": 54.0,
    "Grub, Storied Matriarch": 57.6,
    "Gutsplitter Gang": 51.8,
    "Heirloom Auntie": 48.5,
    "Iron-Shield Elf": 57.7,
    "Moonglove Extractor": 52.1,
    "Moonshadow": 57.0,

    // RED
    "Soul Immolation": 63.0,
    "Spinerock Tyrant": 62.2,
    "Ashling, Rekindled": 60.3,
    "Goblin Sharpshooter": 60.3,
    "End-Blaze Epiphany": 60.2,
    "Taster of Wares": 60.5,
    "Bristlebane Battler": 59.8,

    // GREEN
    "Changeling Wayfinder": 53.6,
    "Champions of the Shoal": 62.2,
    "Aurora Awakener": 60.7,

    // MULTICOLOR
    "Ashling's Command": 66.2,
    "Trystan's Command": 63.8,
    "Figure of Fable": 63.6,
    "Deepchannel Duelist": 63.1,
    "Eclipsed Elf": 63.0,
    "Grub's Command": 62.9,
    "Eclipsed Kithkin": 62.3,
    "Chronicle of Victory": 62.1,
    "High Perfect Morcant": 62.0,
    "Eclipsed Merrow": 61.8,
    "Vibrance": 61.4,
    "Morcant's Loyalist": 61.3,
    "Risen Reef": 61.3,
    "Champions of the Perfect": 61.0,
    "Wistfulness": 60.8,
    "Sanar, Innovative First-Year": 60.6,
    "Morcant's Eyes": 60.6,
    "Maralen, Fae Ascendant": 60.3,
    "Brigid's Command": 59.9,
    "Eclipsed Flamekin": 59.9,
    "Eclipsed Boggart": 58.9,

    // ARTIFACTS / COLORLESS
    "Abigale, Eloquent First-Year": 57.0,
};

export const WINRATE_DATA = {};
for (const [name, wr] of Object.entries(RAW)) {
    WINRATE_DATA[name] = { gihWr: wr, grade: gradeFromWr(wr) };
}

/**
 * Lookup the GIH WR% for a card by name.
 * Returns { gihWr: number, grade: string } or null if not found.
 */
export function getWinRate(cardName) {
    return WINRATE_DATA[cardName] || null;
}

/**
 * Grade color for UI rendering.
 */
export function gradeColor(grade) {
    if (grade.startsWith('A')) return '#10b981'; // green
    if (grade.startsWith('B')) return '#3b82f6'; // blue
    if (grade.startsWith('C')) return '#f59e0b'; // amber
    return '#ef4444'; // red
}
