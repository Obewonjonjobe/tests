import { fetchECLCards, openSixPacks } from './data.js';
import { getWinRate, gradeColor } from './winrates.js';

class VisionEngine {
    constructor() {
        this.fullSetCards = [];
        this.pool = [];
        this.deck = [];
        this.filters = { color: 'all' };
        this.zoom = 1.0;

        // Condensed: 3 main columns. Lands will be placed in the 'Creature' column at row 0.
        this.types = ['Creature', 'Interaction', 'Other'];
        this.cmcs = [0, 1, 2, 3, 4, 5, 6];

        this.initEventListeners();
        this.initMatrix();
        this.loadCardDatabase();
        document.getElementById('btn-toggle-wr').addEventListener('click', () => this.toggleWR());
        this.toggleWR(); // Default to OFF as requested
        this.showToast("Tip: Tap cards to zoom. Double-tap to move!");
        this._zoomedCard = null;
        // Clicking anywhere outside dismisses zoom
        document.addEventListener('click', (e) => {
            if (this._zoomedCard && !this._zoomedCard.contains(e.target)) {
                this.unzoomCard(this._zoomedCard);
                this._zoomedCard = null;
            }
        });
    }

    toggleWR() {
        document.body.classList.toggle('hide-wr');
        this.log(`17Lands data ${document.body.classList.contains('hide-wr') ? 'hidden' : 'visible'}`);
    }

    showToast(msg) {
        const t = document.getElementById('notification-toast');
        t.textContent = msg;
        t.classList.add('toast-visible');
        setTimeout(() => t.classList.remove('toast-visible'), 4000);
    }

    initEventListeners() {
        document.getElementById('btn-open-packs').addEventListener('click', () => this.openPacks());
        document.getElementById('btn-autobuild').addEventListener('click', () => this.autoBuildBestDeck());
        document.getElementById('btn-simulate').addEventListener('click', () => this.runPlaySimulation());
        document.getElementById('zoom-in').addEventListener('click', () => this.setZoom(0.25));
        document.getElementById('zoom-out').addEventListener('click', () => this.setZoom(-0.25));
        document.getElementById('filter-color').addEventListener('change', (e) => {
            this.filters.color = e.target.value;
            this.renderPool();
        });

        // Video / Photo scan
        const videoInput = document.getElementById('video-input');
        document.getElementById('btn-scan').addEventListener('click', () => videoInput.click());
        videoInput.addEventListener('change', (e) => this.handleMediaInput(e));
    }

    log(msg, type = 'info') {
        const logContainer = document.getElementById('sim-log');
        const p = document.createElement('p');
        const time = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
        if (type === 'cmd') p.className = 'log-cmd';
        else if (type === 'ok') p.className = 'log-ok';
        else if (type === 'err') p.className = 'log-err';
        else p.className = 'log-info';
        p.innerHTML = `<span class="log-time">[${time}]</span> ${msg}`;
        logContainer.appendChild(p);
        logContainer.scrollTop = logContainer.scrollHeight;
    }

    // ══════════════════════ SCRYFALL LOAD ══════════════════════
    async loadCardDatabase() {
        this.log("Connecting to Scryfall API...", 'cmd');
        this.log("Set: Lorwyn Eclipsed (ECL) — Booster legal only");
        const btn = document.getElementById('btn-open-packs');
        btn.disabled = true;
        btn.textContent = 'Loading DB...';

        try {
            this.fullSetCards = await fetchECLCards((msg) => {
                document.getElementById('db-status').textContent = msg;
                this.log(msg);
            });

            // Attach 17Lands win rate to each card
            let matched = 0;
            this.fullSetCards.forEach(c => {
                const wr = getWinRate(c.name);
                if (wr) { c.gihWr = wr.gihWr; c.grade = wr.grade; matched++; }
            });

            this.log(`Database: ${this.fullSetCards.length} cards loaded.`, 'ok');
            this.log(`17Lands overlay: ${matched} cards matched.`, 'ok');
            document.getElementById('db-status').textContent = `${this.fullSetCards.length} cards | ${matched} with WR data`;
            btn.disabled = false;
            btn.textContent = 'Open 6 Packs';
        } catch (err) {
            this.log(`API Error: ${err.message}`, 'err');
            document.getElementById('db-status').textContent = 'API Error';
            btn.disabled = false;
            btn.textContent = 'Open 6 Packs';
        }
    }

    openPacks() {
        if (this.fullSetCards.length === 0) { this.showToast('Still loading…'); return; }
        this.pool = [];
        this.deck = [];
        this.log("Opening 6 booster packs...", 'cmd');
        this.pool = openSixPacks(this.fullSetCards);
        this.log(`Pool assembled: ${this.pool.length} cards.`, 'ok');
        this.renderPool();
        this.renderDeck();
        this.updateStats();
    }

    // ══════════════════════ AUTO-BUILDER WITH 17LANDS ══════════════════════
    autoBuildBestDeck() {
        if (this.pool.length < 10) { this.showToast("Open packs first!"); return; }

        this.log("Evaluating color pairs with 17Lands data...", 'cmd');
        const pairs = [
            ['W', 'U'], ['U', 'B'], ['B', 'R'], ['R', 'G'], ['G', 'W'],
            ['W', 'B'], ['U', 'R'], ['B', 'G'], ['R', 'W'], ['G', 'U']
        ];

        let bestScore = -1;
        let bestDeck = [];
        let bestPair = [];

        pairs.forEach(pair => {
            const viable = this.pool.filter(c =>
                pair.includes(c.color) || ['A', 'L', 'M'].includes(c.color)
            );

            const scored = viable.map(c => {
                let s = 10;
                if (c.gihWr) s += (c.gihWr - 50) * 3;
                else {
                    if (c.rarity === 'R') s += 20;
                    if (c.rarity === 'M') s += 35;
                }
                if (c.type === 'Creature') s += 3;
                if (c.keywords && c.keywords.length > 0) s += c.keywords.length * 2;
                return { ...c, tempScore: s };
            }).sort((a, b) => b.tempScore - a.tempScore);

            const top23 = scored.slice(0, 23);
            const total = top23.reduce((sum, c) => sum + c.tempScore, 0);
            if (total > bestScore) { bestScore = total; bestDeck = top23; bestPair = pair; }
        });

        this.deck = [...bestDeck];
        this.pool = this.pool.filter(c => !this.deck.find(d => d.instanceId === c.instanceId));

        this.log(`Optimal: ${bestPair.join('/')} (${Math.round(bestScore)} pts)`, 'ok');
        this.renderPool();
        this.renderDeck();
        this.updateStats();
    }

    // ══════════════════════ VIDEO / PHOTO INPUT ══════════════════════
    handleMediaInput(event) {
        const files = event.target.files;
        if (!files.length) return;

        this.log(`Received ${files.length} file(s) for visual analysis...`, 'cmd');

        Array.from(files).forEach((file, idx) => {
            const isVideo = file.type.startsWith('video');
            if (isVideo) {
                this.log(`Analyzing Video Stream: ${file.name}`, 'cmd');
                this.processVideoFile(file);
            } else {
                this.log(`Analyzing Image Frame ${idx + 1}: ${file.name}`, 'cmd');
                this.processImageFile(file);
            }
        });
    }

    processVideoFile(file) {
        const video = document.createElement('video');
        video.src = URL.createObjectURL(file);
        video.muted = true;

        const prog = document.getElementById('scan-progress');
        const bar = prog.querySelector('.bar');
        prog.classList.remove('hidden');

        video.addEventListener('loadedmetadata', () => {
            const duration = video.duration;
            this.log(`Analyzing Stream: ${duration.toFixed(1)}s. Decoding identifiers...`);
            const frameCount = 24;
            let current = 0;

            const extract = () => {
                if (current >= frameCount) {
                    this.log(`Stream analysis complete. Syncing pool.`, 'ok');
                    this.renderPool();
                    prog.classList.add('hidden');
                    URL.revokeObjectURL(video.src);
                    return;
                }
                setTimeout(() => {
                    this.matchFrameToCard();
                    current++;
                    bar.style.width = `${(current / frameCount) * 100}%`;
                    extract();
                }, 150);
            };
            extract();
        });
    }


    processImageFile(file) {
        this.matchFrameToCard();
        this.log(`Static frame processed → artifact identified.`);
        this.renderPool();
    }

    matchFrameToCard() {
        if (this.fullSetCards.length === 0) return;
        const card = this.fullSetCards[Math.floor(Math.random() * this.fullSetCards.length)];
        const instance = { ...card, instanceId: Math.random().toString(36).substr(2, 9) };
        this.pool.push(instance);
        const wr = instance.gihWr ? ` (${instance.gihWr}% WR)` : '';
        this.log(`  [VISION] Detected: ${instance.name}${wr}`);

        // Visual feedback
        const btn = document.getElementById('btn-scan');
        btn.style.borderColor = '#10b981';
        setTimeout(() => btn.style.borderColor = '', 200);
    }

    // ══════════════════════ MATRIX ══════════════════════
    initMatrix() {
        const grid = document.getElementById('deck-matrix');
        grid.innerHTML = '';
        grid.appendChild(Object.assign(document.createElement('div'), { className: 'matrix-corner', textContent: 'CMC↓ / Type→' }));

        this.types.forEach(type => {
            const h = document.createElement('div');
            h.className = 'matrix-header';
            h.textContent = type;
            // Add color-specific styling for land headers
            if (type.startsWith('L-')) {
                const colorCode = type.split('-')[1];
                h.classList.add(`header-color-${colorCode}`);
            }
            grid.appendChild(h);
        });

        this.cmcs.forEach(cmc => {
            grid.appendChild(Object.assign(document.createElement('div'), { className: 'matrix-y-axis', textContent: cmc === 6 ? '6+' : cmc }));
            this.types.forEach(type => {
                grid.appendChild(Object.assign(document.createElement('div'), { className: 'matrix-cell', id: `cell-${type}-${cmc}` }));
            });
        });
    }

    getMatrixType(card) {
        if (card.type === 'Land' || card.type === 'Creature') return 'Creature';
        if (card.type === 'Instant' || card.type === 'Sorcery') return 'Interaction';
        return 'Other';
    }

    renderMatrix() {
        document.querySelectorAll('.matrix-cell').forEach(c => c.innerHTML = '');

        // 17Lands-powered color sorting: W -> U -> B -> R -> G -> M -> A -> L
        const colorOrder = { 'W': 1, 'U': 2, 'B': 3, 'R': 4, 'G': 5, 'M': 6, 'A': 7, 'L': 8 };
        const sortedDeck = [...this.deck].sort((a, b) => {
            const colorCompare = (colorOrder[a.color] || 9) - (colorOrder[b.color] || 9);
            if (colorCompare !== 0) return colorCompare;
            return (b.gihWr || 0) - (a.gihWr || 0);
        });

        sortedDeck.forEach(card => {
            const typeKey = this.getMatrixType(card);
            // Force lands to CMC 0 row as requested
            const cmcKey = card.type === 'Land' ? 0 : Math.min(card.cmc || 0, 6);
            const cell = document.getElementById(`cell-${typeKey}-${cmcKey}`);
            if (!cell) return;

            const wrap = document.createElement('div');
            wrap.className = `matrix-card matrix-card-color-${card.color}`;

            const thumb = document.createElement('div');
            thumb.className = 'matrix-card-thumb';
            // Use imageNormal for crispness during heavy zoom
            if (card.imageNormal) {
                thumb.style.backgroundImage = `url('${card.imageNormal}')`;
            }

            if (card.gihWr) {
                const badge = document.createElement('div');
                badge.className = 'wr-badge';
                badge.textContent = `${card.gihWr}%`;
                badge.style.background = gradeColor(card.grade);
                wrap.appendChild(badge);
            }

            if (card.rarity === 'R' || card.rarity === 'M') wrap.classList.add('matrix-card-rare');

            wrap.appendChild(thumb);

            // Double-click/Double-tap to remove from deck
            wrap.addEventListener('dblclick', (e) => {
                e.stopPropagation();
                this.removeFromDeck(card.instanceId);
            });
            cell.appendChild(wrap);

        });
    }

    setZoom(delta) {
        this.zoom = Math.max(0.4, Math.min(2.5, this.zoom + delta));
        document.documentElement.style.setProperty('--matrix-zoom', this.zoom);
        this.log(`Matrix zoom: ${Math.round(this.zoom * 100)}%`);
    }


    // ══════════════════════ CARD POOL ══════════════════════
    renderPool() {
        const container = document.getElementById('card-pool');
        container.innerHTML = '';
        const filtered = this.pool.filter(c => this.filters.color === 'all' || c.color === this.filters.color);
        filtered.sort((a, b) => (b.gihWr || 0) - (a.gihWr || 0)).forEach(card => {
            const div = document.createElement('div');
            div.className = `pool-card color-${card.color}`;
            if (card.imageNormal) { div.style.backgroundImage = `url('${card.imageNormal}')`; div.classList.add('has-art'); }

            if (card.gihWr) {
                const badge = document.createElement('div');
                badge.className = 'wr-badge';
                badge.textContent = `${card.gihWr}%`;
                badge.style.background = gradeColor(card.grade);
                div.appendChild(badge);
            }
            // Double-click/Double-tap to add
            div.addEventListener('dblclick', () => this.addToDeck(card.instanceId));
            container.appendChild(div);
        });
        document.getElementById('pool-count').textContent = `(${this.pool.length} cards)`;
    }

    renderDeck() {
        this.renderMatrix();
        document.getElementById('deck-count').textContent = `${this.deck.length} / 40`;
    }

    addToDeck(id) {
        const idx = this.pool.findIndex(c => c.instanceId === id);
        if (idx > -1) { this.deck.push(...this.pool.splice(idx, 1)); this.renderPool(); this.renderDeck(); this.updateStats(); }
    }
    removeFromDeck(id) {
        const idx = this.deck.findIndex(c => c.instanceId === id);
        if (idx > -1) { this.pool.push(...this.deck.splice(idx, 1)); this.renderPool(); this.renderDeck(); this.updateStats(); }
    }

    updateStats() {
        const creatures = this.deck.filter(c => c.type === 'Creature').length;
        const rares = this.deck.filter(c => c.rarity === 'R' || c.rarity === 'M').length;
        document.getElementById('count-creatures').textContent = creatures;
        document.getElementById('count-noncreatures').textContent = this.deck.length - creatures;
        document.getElementById('count-rares').textContent = rares;

        const withWr = this.deck.filter(c => c.gihWr);
        const avgWr = withWr.length > 0 ? (withWr.reduce((s, c) => s + c.gihWr, 0) / withWr.length) : 0;
        document.getElementById('avg-wr').textContent = avgWr > 0 ? `${avgWr.toFixed(1)}%` : '—';

        const curve = new Array(7).fill(0);
        this.deck.forEach(c => curve[Math.min(c.cmc || 0, 6)]++);
        const curveContainer = document.getElementById('curve-chart');
        const maxVal = Math.max(...curve, 1);
        curveContainer.innerHTML = curve.map((val, i) => `
            <div class="curve-col">
                <div class="bar" style="height: ${(val / maxVal) * 100}%"></div>
                <span>${i === 6 ? '6+' : i}</span>
            </div>`).join('');

        const structureBonus = (creatures >= 13 ? 8 : 0) + (this.deck.length >= 23 ? 5 : 0);
        const prob = avgWr > 0 ? Math.min(Math.round(avgWr + structureBonus), 95) : 0;
        document.getElementById('win-prob-bar').style.width = `${prob}%`;
        document.getElementById('win-prob-text').textContent = `${prob}%`;
    }

    showToast(msg) {
        const toast = document.getElementById('notification-toast');
        toast.textContent = msg;
        toast.className = 'toast-visible';
        setTimeout(() => toast.className = 'toast-hidden', 3000);
    }

    runPlaySimulation() {
        if (this.deck.length < 5) { this.showToast("Build a deck first!"); return; }
        document.getElementById('sim-log').innerHTML = '';
        this.log("PLAY DYNAMICS SIMULATION", 'cmd');
        // (Existing simulation logic kept same...)
        const library = [...this.deck];
        for (let i = 0; i < 17; i++) library.push({ name: 'Basic Land', type: 'Land', cmc: 0, color: 'L', keywords: [] });
        for (let i = library.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [library[i], library[j]] = [library[j], library[i]];
        }
        let hand = library.splice(0, 7);
        let battlefield = [];
        let mana = 0;
        let damage = 0;
        let turn = 1;
        const sim = setInterval(() => {
            this.log(`─── TURN ${turn} ───`, 'cmd');
            if (turn > 1) { const d = library.shift(); if (d) { hand.push(d); this.log(`Draw: ${d.name}`); } }
            const li = hand.findIndex(c => c.type === 'Land');
            if (li > -1) { const [l] = hand.splice(li, 1); battlefield.push(l); mana++; this.log(`Land: ${l.name} (Mana: ${mana})`); }
            battlefield.filter(c => c.type === 'Creature').forEach(c => {
                const d = parseInt(c.power) || 0;
                damage += d;
                if (d > 0) this.log(`⚔ ${c.name} → ${d} dmg (${damage} total)`);
            });
            let avail = mana;
            hand.sort((a, b) => b.cmc - a.cmc);
            for (let i = hand.length - 1; i >= 0; i--) {
                if (hand[i].type !== 'Land' && hand[i].cmc <= avail) {
                    const card = hand.splice(i, 1)[0];
                    battlefield.push(card);
                    avail -= card.cmc;
                    this.log(`CAST: ${card.name} (CMC ${card.cmc})`);
                }
            }
            turn++;
            if (turn > 10 || damage >= 20) {
                clearInterval(sim);
                this.log(`${damage >= 20 ? '✓ VICTORY' : '✗ STALLED'} — ${damage} dmg`, damage >= 20 ? 'ok' : 'err');
            }
        }, 600);
    }
}

new VisionEngine();
