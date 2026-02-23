/**
 * Scryfall API Loader — Lorwyn Eclipsed (ECL)
 * Fetches all booster-legal cards from the real ECL set.
 * Handles Scryfall's paginated API automatically.
 */

const ECL_SEARCH_URL = 'https://api.scryfall.com/cards/search?q=set%3Aecl+is%3Abooster&order=cmc&unique=prints';

/**
 * Normalize a raw Scryfall card object into our app's card schema.
 */
function normalizeCard(raw) {
    // Handle dual-faced cards (use front face data)
    const face = raw.card_faces ? raw.card_faces[0] : raw;
    const imageUris = raw.image_uris || (raw.card_faces ? raw.card_faces[0].image_uris : null);

    // Determine primary color code for our UI
    const colors = raw.colors || face.colors || [];
    let colorCode = 'A'; // Artifact/colorless default
    if (colors.length > 1) {
        colorCode = 'M'; // Multicolor
    } else if (colors.length === 1) {
        colorCode = colors[0];
    } else if ((raw.type_line || '').toLowerCase().includes('land')) {
        colorCode = 'L';
    }

    // Determine primary card type for matrix X-axis
    const typeLine = raw.type_line || '';
    let primaryType = 'Other';
    if (typeLine.includes('Creature')) primaryType = 'Creature';
    else if (typeLine.includes('Instant')) primaryType = 'Instant';
    else if (typeLine.includes('Sorcery')) primaryType = 'Sorcery';
    else if (typeLine.includes('Enchantment')) primaryType = 'Enchantment';
    else if (typeLine.includes('Artifact')) primaryType = 'Artifact';
    else if (typeLine.includes('Land')) primaryType = 'Land';

    return {
        id: raw.id,
        name: raw.name,
        // Cost display — collapse long hybrid notations a bit
        cost: (raw.mana_cost || face.mana_cost || '').replace(/[{}]/g, '').replace(/\//g, ''),
        cmc: raw.cmc || 0,
        color: colorCode,
        type: primaryType,
        typeLine: typeLine,
        subtype: typeLine.split('—')[1]?.trim() || '',
        rarity: raw.rarity ? raw.rarity.charAt(0).toUpperCase() : 'C',
        text: raw.oracle_text || face.oracle_text || '',
        power: raw.power || face.power || null,
        toughness: raw.toughness || face.toughness || null,
        keywords: raw.keywords || [],
        // Images from Scryfall CDN
        imageSmall: imageUris?.small || null,
        imageNormal: imageUris?.normal || null,
        imageArt: imageUris?.art_crop || null,
        price: raw.prices?.usd || null,
        scryfallUri: raw.scryfall_uri || null,
    };
}

/**
 * Fetch ALL booster-legal ECL cards across all pages.
 * Scryfall paginates at 175 cards per page.
 * Returns array of normalized card objects.
 */
export async function fetchECLCards(onProgress) {
    let allCards = [];
    let nextUrl = ECL_SEARCH_URL;
    let page = 1;

    while (nextUrl) {
        if (onProgress) onProgress(`Fetching page ${page} from Scryfall API...`);

        const resp = await fetch(nextUrl);
        if (!resp.ok) throw new Error(`Scryfall API error: ${resp.status}`);
        const json = await resp.json();

        const normalized = json.data.map(normalizeCard);
        allCards = allCards.concat(normalized);

        if (onProgress) onProgress(`Loaded ${allCards.length} cards...`);

        nextUrl = json.has_more ? json.next_page : null;
        page++;

        // Scryfall rate limit: wait 100ms between requests
        if (nextUrl) await new Promise(r => setTimeout(r, 100));
    }

    return allCards;
}

/**
 * Simulates opening 6 booster packs (90 cards) by random sampling from the pool.
 * Respects realistic rarity distribution per pack (ECL booster):
 *   1 Rare/Mythic, 3 Uncommons, 10 Commons + 1 Land per pack.
 */
export function openSixPacks(fullSetCards) {
    const commons = fullSetCards.filter(c => c.rarity === 'C');
    const uncommons = fullSetCards.filter(c => c.rarity === 'U');
    const raresMths = fullSetCards.filter(c => c.rarity === 'R' || c.rarity === 'M');
    const lands = fullSetCards.filter(c => c.type === 'Land');

    const pick = (arr) => ({ ...arr[Math.floor(Math.random() * arr.length)], instanceId: Math.random().toString(36).substr(2, 9) });

    const pool = [];
    for (let pack = 0; pack < 6; pack++) {
        // 1 Rare or Mythic (1-in-8 chance of mythic)
        const rarePick = Math.random() < 0.125
            ? fullSetCards.filter(c => c.rarity === 'M')
            : fullSetCards.filter(c => c.rarity === 'R');
        pool.push(pick(rarePick.length > 0 ? rarePick : raresMths));

        // 3 Uncommons
        for (let i = 0; i < 3; i++) pool.push(pick(uncommons.length > 0 ? uncommons : fullSetCards));

        // 10 Commons
        for (let i = 0; i < 10; i++) pool.push(pick(commons.length > 0 ? commons : fullSetCards));

        // 1 Basic Land
        pool.push(pick(lands.length > 0 ? lands : fullSetCards));
    }

    return pool; // 84 cards (6 packs × 14 per pack)
}
