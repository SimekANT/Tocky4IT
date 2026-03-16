document.addEventListener('DOMContentLoaded', () => {

    // --- State ---
    let namesPool = JSON.parse(localStorage.getItem('casinoNames')) || [];
    let spinCount = 0;

    function getRandomSpins() {
        return Math.floor(Math.random() * 10) + 1; // 1 to 10
    }

    let spinsUntilJackpot = getRandomSpins();
    let isSpinning = false;

    // --- DOM Elements ---
    // Instead of 5 slots, we now have 15 in a 5x3 CSS Grid.
    // They are in the DOM sequentially. 0-4 is Row 1, 5-9 is Row 2, 10-14 is Row 3.
    const slotEls = Array.from(document.querySelectorAll('.slot'));
    const slotContents = slotEls.map(slot => slot.querySelector('.slot-content'));
    const slotMachineEl = document.getElementById('slotGrid');

    const spinBtn = document.getElementById('spinBtn');
    const spinCounterEl = document.getElementById('spinCounter');
    const systemStatusEl = document.getElementById('systemStatus');

    const newNameInput = document.getElementById('newNameInput');
    const addNameBtn = document.getElementById('addNameBtn');
    const nameListEl = document.getElementById('nameList');
    const clearAllBtn = document.getElementById('clearAllBtn');
    const loadDemoBtn = document.getElementById('loadDemoBtn');

    const jackpotOverlay = document.getElementById('jackpotOverlay');
    const jackpotTitleText = document.getElementById('jackpotTitleText');
    const jackpotNameEl = document.getElementById('jackpotName');

    // Effects Containers
    const moneyEffectEl = document.getElementById('moneyEffect');

    const appContainerEl = document.querySelector('.app-container');

    const WILD = "WILD";

    // Array of possible winning paths (indices of the 5 slots that make up the line)
    const PAYLINES = [
        [0, 1, 2, 3, 4],       // Row 1
        [5, 6, 7, 8, 9],       // Row 2
        [10, 11, 12, 13, 14],  // Row 3
        [0, 6, 12, 8, 4],      // 'V' Shape
        [10, 6, 2, 8, 14]      // '^' Shape
    ];

    // Create Payline Overlay Elements in CSS/DOM
    const paylineOverlays = [];
    PAYLINES.forEach((line, index) => {
        const lineEl = document.createElement('div');
        lineEl.className = 'payline';
        slotMachineEl.appendChild(lineEl);
        paylineOverlays.push(lineEl);
    });

    // --- initialization ---
    renderNameList();
    updateSpinCounterUI();

    // --- Event Listeners ---
    addNameBtn.addEventListener('click', addName);
    newNameInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') addName(); });

    clearAllBtn.addEventListener('click', () => {
        if (confirm("Erase all students from the board?")) {
            namesPool = [];
            saveNames();
            renderNameList();
        }
    });

    loadDemoBtn.addEventListener('click', () => {
        namesPool = [
            { id: Date.now() + 1, text: "Antonín Šimek", active: true },
            { id: Date.now() + 2, text: "Tomáš Obermajer", active: true },
            { id: Date.now() + 3, text: "Jakub Sokolovski", active: true },
            { id: Date.now() + 4, text: "Aleš Nádvorník", active: true },
            { id: Date.now() + 5, text: "Filip Rambousek", active: true },
            { id: Date.now() + 6, text: "Trčka Václav", active: true },
            { id: Date.now() + 7, text: "Jiří Moravec", active: true },
            { id: Date.now() + 8, text: "Štěpán Petrák", active: true },
            { id: Date.now() + 9, text: "Václav Vlček", active: true },
            { id: Date.now() + 10, text: "Lukáš Vrátný", active: true }
        ];
        saveNames();
        renderNameList();
    });

    spinBtn.addEventListener('click', handleSpinClick);

    // --- Functions ---

    function saveNames() {
        localStorage.setItem('casinoNames', JSON.stringify(namesPool));
    }

    function addName() {
        const text = newNameInput.value.trim();
        if (text) {
            namesPool.push({ id: Date.now(), text: text, active: true });
            newNameInput.value = '';
            saveNames();
            renderNameList();
        }
    }

    function removeName(id) {
        namesPool = namesPool.filter(n => n.id !== id);
        saveNames();
        renderNameList();
    }

    function toggleNameActive(id) {
        const nameObj = namesPool.find(n => n.id === id);
        if (nameObj) {
            nameObj.active = !nameObj.active;
            saveNames();
            renderNameList();
        }
    }

    function renderNameList() {
        if (namesPool.length === 0) {
            nameListEl.innerHTML = `<li style="color:#aaa; text-align:center; padding: 20px 0;">Empty class.</li>`;
            return;
        }

        nameListEl.innerHTML = '';
        namesPool.forEach(nameObj => {
            const li = document.createElement('li');
            li.className = `name-item ${nameObj.active ? '' : 'inactive'}`;

            li.innerHTML = `
                <span class="name-text" title="Toggle Active State" onclick="window.toggleFunc(${nameObj.id})">${nameObj.text}</span>
                <div class="name-actions">
                    <button class="toggle-btn" onclick="window.toggleFunc(${nameObj.id})">${nameObj.active ? '👀' : '🙈'}</button>
                    <button class="remove-btn" onclick="window.removeFunc(${nameObj.id})">❌</button>
                </div>
            `;
            nameListEl.appendChild(li);
        });
    }

    window.toggleFunc = toggleNameActive;
    window.removeFunc = removeName;

    function updateSpinCounterUI() {
        // UI spin counter has been hidden.
    }

    function splitNameInto5Parts(fullName) {
        if (!fullName) fullName = "EMPTY";
        let paddedName = fullName;
        while (paddedName.length < 5) paddedName += " ";

        const len = paddedName.length;
        const partSize = Math.max(1, Math.floor(len / 5));

        let parts = [];
        let currentIndex = 0;

        for (let i = 0; i < 4; i++) {
            parts.push(paddedName.substring(currentIndex, currentIndex + partSize).trim() || "\u00A0");
            currentIndex += partSize;
        }
        parts.push(paddedName.substring(currentIndex).trim() || "\u00A0");

        return parts;
    }

    function getActiveNames() {
        return namesPool.filter(n => n.active);
    }

    function applyTextToSlot(slotIndex, text) {
        const slotEl = slotContents[slotIndex];
        slotEl.classList.remove('wild-symbol', 'long-text');

        if (text === WILD) {
            slotEl.textContent = "WILD";
            slotEl.classList.add('wild-symbol');
        } else {
            slotEl.textContent = text;
            if (text.length > 5) { // Threshold for reducing font size
                slotEl.classList.add('long-text');
            }
        }
    }

    function drawPayline(paylineIndex) {
        // We will just highlight the winning slots by adding a class.
        // It looks better and is more reliable than absolute positioned SVG lines.
        const line = PAYLINES[paylineIndex];
        line.forEach(slotIndex => {
            slotEls[slotIndex].classList.add('winner');
        });
    }

    function clearWinningHighlights() {
        slotEls.forEach(el => {
            el.classList.remove('winner', 'near-miss');
        });
        paylineOverlays.forEach(line => line.classList.remove('active'));
    }

    function resetAllEffects() {
        jackpotTitleText.textContent = "Dnes bude zkoušený:";
        jackpotTitleText.classList.remove('ultra-win');
        appContainerEl.classList.remove('heavy-fall', 'it-theme', 'toxic-theme', 'primo-shake', 'wedding-theme');
        jackpotOverlay.classList.remove('it-theme', 'toxic-theme', 'sleep-theme', 'wedding-theme');

        moneyEffectEl.innerHTML = '';
        moneyEffectEl.classList.add('hidden');
    }

    function spawnMoney(types = ['💵', '💶', '💰', '💸', '🤑']) {
        moneyEffectEl.classList.remove('hidden');
        moneyEffectEl.innerHTML = ''; // clear old
        for (let i = 0; i < 50; i++) {
            const bill = document.createElement('div');
            bill.className = 'money-drop';
            bill.textContent = types[Math.floor(Math.random() * types.length)];
            bill.style.left = `${Math.random() * 100}%`;
            bill.style.animationDelay = `${Math.random() * 3}s`;
            bill.style.animationDuration = `${2 + Math.random() * 2}s`;
            moneyEffectEl.appendChild(bill);
        }
    }

    async function handleSpinClick() {
        if (isSpinning) return;

        const activeNames = getActiveNames();
        if (activeNames.length === 0) {
            alert("No active students! Add someone to the board first.");
            return;
        }

        isSpinning = true;
        spinBtn.disabled = true;
        clearWinningHighlights();
        jackpotOverlay.classList.add('hidden');
        resetAllEffects();

        spinCount++;

        const isJackpotSpin = (spinCount >= spinsUntilJackpot);

        if (isJackpotSpin) {
            systemStatusEl.textContent = "FINAL EXAM...";
        } else {
            systemStatusEl.textContent = "TESTING...";
        }

        startSpinAnimation();
        const spinTimeMs = 1500 + Math.random() * 1000;

        if (isJackpotSpin) {
            // GUARANTEED WIN on a specific payline
            await handleJackpotStop(activeNames, spinTimeMs);
        } else if (Math.random() < 0.35) {
            // 35% CHANCE OF A NEAR MISS on any non-jackpot spin!
            await handleNearMissStop(activeNames, spinTimeMs);
            resetAfterNormalSpin();
        } else {
            // ALL RANDOM MIX (all 15 slots)
            await handleRandomStop(activeNames, spinTimeMs);
            resetAfterNormalSpin();
        }
    }

    function resetAfterNormalSpin() {
        systemStatusEl.textContent = "RECESS";
        setTimeout(() => {
            isSpinning = false;
            spinBtn.disabled = false;
        }, 500);
    }

    let spinIntervalId = null;

    function startSpinAnimation() {
        const activeNames = getActiveNames();

        slotContents.forEach(slot => {
            slot.parentElement.classList.add('spinning-fast');
        });

        spinIntervalId = setInterval(() => {
            for (let i = 0; i < 15; i++) {
                const randName = activeNames[Math.floor(Math.random() * activeNames.length)].text;
                const parts = splitNameInto5Parts(randName);
                slotContents[i].textContent = parts[Math.floor(Math.random() * 5)];
            }
        }, 80);
    }

    function generateRandomGrid(activeNames, skipIndices = []) {
        const grid = new Array(15).fill(null);
        for (let i = 0; i < 15; i++) {
            if (skipIndices.includes(i)) continue; // Keep reserved slots empty

            if (Math.random() < 0.05) { // 5% chance of wild filler
                grid[i] = WILD;
            } else {
                const randomName = activeNames[Math.floor(Math.random() * activeNames.length)].text;
                const parts = splitNameInto5Parts(randomName);
                // Try to put a part corresponding to the column to look natural
                const col = i % 5;
                grid[i] = parts[col] + (Math.random() < 0.2 ? "." : ""); // slight variation
            }
        }
        return grid;
    }

    function stopSpinByColumns(gridMap, delayMs) {
        return new Promise(resolve => {
            setTimeout(() => {
                clearInterval(spinIntervalId);

                let currentCol = 0;
                // Stop column by column (a column is indices: col, col+5, col+10)
                const stopInterval = setInterval(() => {
                    if (currentCol >= 5) {
                        clearInterval(stopInterval);
                        resolve();
                        return;
                    }

                    const indices = [currentCol, currentCol + 5, currentCol + 10];
                    indices.forEach(idx => {
                        const el = slotContents[idx];
                        el.parentElement.classList.remove('spinning-fast');
                        applyTextToSlot(idx, gridMap[idx]);
                    });

                    currentCol++;
                }, 250);

            }, delayMs);
        });
    }

    function handleRandomStop(activeNames, delayMs) {
        const fullGrid = generateRandomGrid(activeNames);
        return stopSpinByColumns(fullGrid, delayMs);
    }

    function handleNearMissStop(activeNames, delayMs) {
        // Pick a random payline for the near miss
        const lineIndex = Math.floor(Math.random() * PAYLINES.length);
        const targetLine = PAYLINES[lineIndex];

        const targetNameObj = activeNames[Math.floor(Math.random() * activeNames.length)];
        const targetParts = splitNameInto5Parts(targetNameObj.text);

        // Pick one to ruin
        const ruinCol = Math.floor(Math.random() * 5);

        // Fill grid with randoms first
        const gridMap = generateRandomGrid(activeNames, targetLine);

        // Inject the near miss line
        targetLine.forEach((gridIndex, i) => {
            if (i === ruinCol) {
                // Something else entirely
                let wrongName = activeNames[Math.floor(Math.random() * activeNames.length)].text;
                const wrongParts = splitNameInto5Parts(wrongName);
                gridMap[gridIndex] = wrongParts[i] + "?";
            } else {
                // Real part or Wild (random wild chance)
                gridMap[gridIndex] = Math.random() < 0.2 ? WILD : targetParts[i];
            }
        });

        return stopSpinByColumns(gridMap, delayMs).then(() => {
            // Briefly highlight the near miss slots just to show they were close
            targetLine.forEach((gridIndex, i) => {
                if (i !== ruinCol) slotEls[gridIndex].classList.add('near-miss');
            });
            setTimeout(clearWinningHighlights, 1000);
        });
    }

    function handleJackpotStop(activeNames, delayMs) {
        // Pick Winner
        const isMegaWild = Math.random() < 0.05;
        let winnerObj = null;
        let nameParts = [];
        let finalParts = [];
        let jackpotTitle = "";

        if (isMegaWild) {
            jackpotTitle = "ALL WILD PERFECT!";
        } else {
            winnerObj = activeNames[Math.floor(Math.random() * activeNames.length)];
            jackpotTitle = winnerObj.text;
            nameParts = splitNameInto5Parts(winnerObj.text);
        }

        // --- Petrák logic override (ULTRA BIG WIN - ALL PAYLINES) ---
        let targetLines = [];
        if (jackpotTitle === "Štěpán Petrák") {
            // Include ALL 5 paylines
            targetLines = PAYLINES;
        } else {
            // Standard: Select random payline
            targetLines = [PAYLINES[Math.floor(Math.random() * PAYLINES.length)]];
        }

        // Fill background with randoms
        const gridMap = generateRandomGrid(activeNames, targetLines.flat());

        // Inject win on target lines!
        targetLines.forEach(targetLine => {
            // Generate parts per line (so each line can have its own wild distribution)
            let lineFinalParts = [];
            if (isMegaWild) {
                lineFinalParts = [WILD, WILD, WILD, WILD, WILD];
            } else {
                lineFinalParts = nameParts.map(p => Math.random() < 0.25 ? WILD : p);
            }

            targetLine.forEach((gridIndex, i) => {
                gridMap[gridIndex] = lineFinalParts[i];
            });
        });

        // Track final applied parts for the transformation logic
        const transformMap = {}; // gridIndex -> correct part string
        targetLines.forEach(targetLine => {
            targetLine.forEach((gridIndex, i) => {
                transformMap[gridIndex] = isMegaWild ? WILD : nameParts[i];
            });
        });

        return stopSpinByColumns(gridMap, delayMs).then(() => {
            // Draw Paylines
            targetLines.forEach(line => {
                line.forEach(idx => slotEls[idx].classList.add('winner'));
            });

            // Animate wildly transforming
            setTimeout(() => {
                Object.keys(transformMap).forEach(idx => {
                    const gridIndex = parseInt(idx);
                    // If it displaying wild, but it's not a mega wild win, transform it
                    if (gridMap[gridIndex] === WILD && !isMegaWild) {
                        applyTextToSlot(gridIndex, transformMap[gridIndex]);
                        slotEls[gridIndex].classList.add('wild-transform-pop');
                    }
                });

                setTimeout(() => {
                    resetAllEffects(); // Force clean slate before showing the new win

                    jackpotNameEl.textContent = jackpotTitle;
                    jackpotOverlay.classList.remove('hidden');

                    if (winnerObj && !isMegaWild) {
                        if (winnerObj.active) toggleNameActive(winnerObj.id);
                    }

                    if (jackpotTitle === "Václav Vlček") {
                        // Skunk fart effect instead of money
                        moneyEffectEl.classList.remove('hidden');
                        moneyEffectEl.innerHTML = '';
                        jackpotOverlay.classList.add('toxic-theme');

                        const skunkContainer = document.createElement('div');
                        skunkContainer.className = 'skunk-container';

                        const skunk = document.createElement('div');
                        skunk.className = 'giant-skunk';
                        skunk.textContent = '🦨';

                        const farts = ['fart-1', 'fart-2', 'fart-3'].map(c => {
                            const f = document.createElement('div');
                            f.className = `giant-fart ${c}`;
                            f.textContent = '💨';
                            return f;
                        });

                        skunkContainer.appendChild(skunk);
                        farts.forEach(f => skunkContainer.appendChild(f));

                        moneyEffectEl.appendChild(skunkContainer);
                    } else if (jackpotTitle === "Lukáš Vrátný") {
                        moneyEffectEl.classList.remove('hidden');
                        moneyEffectEl.innerHTML = `
                            <div class="police-chase-container">
                                <div class="formula-car">🏎️</div>
                                <div class="police-car">🚓</div>
                            </div>
                        `;
                    } else if (jackpotTitle === "Aleš Nádvorník") {
                        jackpotOverlay.classList.add('sleep-theme');
                        moneyEffectEl.classList.remove('hidden');
                        moneyEffectEl.innerHTML = '';
                        for (let i = 0; i < 30; i++) {
                            const z = document.createElement('div');
                            z.className = 'sleep-z';
                            z.textContent = 'Z';
                            z.style.left = `${Math.random() * 100}%`;
                            z.style.animationDelay = `${Math.random() * 4}s`;
                            z.style.fontSize = `${2 + Math.random() * 5}rem`;
                            moneyEffectEl.appendChild(z);
                        }
                    } else if (jackpotTitle === "Trčka Václav") {
                        moneyEffectEl.classList.remove('hidden');
                        moneyEffectEl.innerHTML = `
                            <div class="el-primo-container">
                                <div class="primo-guy">🤼‍♂️</div>
                                <div class="primo-text">EEEEEEL PRIMOOOOOO!</div>
                            </div>
                        `;
                        // Trigger screen shake slightly after he lands
                        setTimeout(() => appContainerEl.classList.add('primo-shake'), 1200);
                    } else if (jackpotTitle === "Tomáš Obermajer") {
                        moneyEffectEl.classList.remove('hidden');
                        moneyEffectEl.innerHTML = `
                            <div class="bonus-slots-container">
                                <div class="bonus-slot win">🎰 <div class="slot-coins">🪙🪙🪙</div></div>
                                <div class="bonus-slot win" style="animation-delay: 0.3s">🎰 <div class="slot-coins">🪙🪙🪙</div></div>
                                <div class="bonus-slot win" style="animation-delay: 0.6s">🎰 <div class="slot-coins">🪙🪙🪙</div></div>
                            </div>
                        `;
                        spawnMoney(); // Add normal money too
                    } else if (jackpotTitle === "Jiří Moravec") {
                        moneyEffectEl.classList.remove('hidden');
                        moneyEffectEl.innerHTML = `
                            <div class="bonus-slots-container">
                                <div class="bonus-slot lose">🎰 <div class="slot-cross">❌</div> <div class="slot-laugh">😂</div></div>
                                <div class="bonus-slot lose" style="animation-delay: 0.2s">🎰 <div class="slot-cross">❌</div> <div class="slot-laugh">😂</div></div>
                                <div class="bonus-slot lose" style="animation-delay: 0.4s">🎰 <div class="slot-cross">❌</div> <div class="slot-laugh">😂</div></div>
                            </div>
                        `;
                    } else if (jackpotTitle === "Štěpán Petrák") {
                        jackpotTitleText.classList.add('ultra-win');
                        spawnMoney();
                    } else if (jackpotTitle === "Eva Matějů") {
                        moneyEffectEl.classList.remove('hidden');
                        moneyEffectEl.innerHTML = `
                            <div class="wedding-container">
                                <div class="wedding-rings">💍💍</div>
                                <div class="pets">
                                    <div class="pet dorota">🐈‍⬛ <span>Dorota</span></div>
                                    <div class="pet micour">🐱 <span>Micour</span></div>
                                    <div class="pet quentin">🦮 <span>Quentin</span></div>
                                </div>
                                <div class="love-text">Miláček! Mazlíček!</div>
                            </div>
                        `;
                        appContainerEl.classList.add('wedding-theme');
                        jackpotOverlay.classList.add('wedding-theme');

                        for (let i = 0; i < 40; i++) {
                            const kiss = document.createElement('div');
                            kiss.className = 'kiss';
                            kiss.textContent = ['💋', '❤️', '💕', '🥰'][Math.floor(Math.random() * 4)];
                            kiss.style.left = `${Math.random() * 100}%`;
                            kiss.style.animationDelay = `${Math.random() * 3}s`;
                            moneyEffectEl.appendChild(kiss);
                        }
                    } else if (jackpotTitle === "Antonín Šimek") {
                        appContainerEl.classList.add('it-theme');
                        jackpotOverlay.classList.add('it-theme');
                        jackpotTitleText.textContent = "SYSTEM_BREACHED//";
                        // This will overwrite the default money HTML with IT stuff
                        spawnMoney(['💾', '📟', '💻', '🔋', '0', '1']);
                    } else if (jackpotTitle === "Jakub Sokolovski") {
                        spawnMoney();
                        // Wait a sec then drop
                        setTimeout(() => appContainerEl.classList.add('heavy-fall'), 1500);
                    } else if (jackpotTitle === "Filip Rambousek") {
                        spawnMoney(['k', 'o', 'k', 'o', 't']);
                    } else {
                        // EVERYONE gets money by default
                        spawnMoney();
                    }


                    spinCount = 0;
                    spinsUntilJackpot = getRandomSpins();
                    systemStatusEl.textContent = "RECESS";
                    isSpinning = false;
                    spinBtn.disabled = false;

                }, 800); // Wait 800ms to let the pop animation play out

            }, 600); // Wait 600ms after slots stop before transforming wilds
        });
    }

    jackpotOverlay.addEventListener('click', () => {
        if (appContainerEl.classList.contains('heavy-fall')) return;

        jackpotOverlay.classList.add('hidden');
        resetAllEffects();
        clearWinningHighlights();
        slotEls.forEach(el => el.classList.remove('wild-transform-pop'));
    });

});
