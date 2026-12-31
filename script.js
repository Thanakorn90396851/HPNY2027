const screens = document.querySelectorAll(".screen");
const startScreen = document.querySelector(".start-screen");
const clockScreen = document.querySelector(".clock-screen");
const countdownElement = document.querySelector("#countdown");
const backgroundMusic = document.querySelector("#backgroundMusic");
const vinylRecord = document.querySelector("#vinylRecord");
const musicHint = document.querySelector("#musicHint");
const sky = document.querySelector("#sky");
const context = sky.getContext("2d");
const fireworksScreen = document.querySelector(".fireworks-screen");
const fireworksTitle = document.querySelector(".fireworks-title");
const restartButton = document.querySelector("#restartButton");
const puzzleScreen = document.querySelector(".puzzle-screen");
const memoryScreen = document.querySelector(".memory-screen");
const puzzleBoard = document.querySelector("#puzzle-board");
const puzzleStatus = document.querySelector("#puzzle-status");
const shufflePuzzleButton = document.querySelector("#shufflePuzzleButton");
const puzzleContent = document.querySelector(".puzzle-content");
const photoMorph = document.querySelector("#photo-morph");

let clockTimer;
let fireworksTimer;
let animationFrame;
let lastFrame = 0;
let fireworksRunning = false;
let revealTitleAfterOpeningBurst = false;
let openingBurstStarted = false;
let openingBurstParticlesRemaining = 0;
let rockets = [];
let particles = [];
let shockwaves = [];
let puzzleOrder = [];
let selectedPuzzleSlot = null;
let pieceEntranceTimer;

const palettes = [
    ["#ff416c", "#ff9f1c", "#fff2b2"],
    ["#35d0ff", "#3478ff", "#e6fbff"],
    ["#ff5ec4", "#b967ff", "#fff0fb"],
    ["#45e091", "#00a8a8", "#e5fff2"],
    ["#ff6b35", "#ffd166", "#fff7da"],
    ["#8b7bff", "#55c8ff", "#f5edff"],
    ["#ff4d4d", "#ffb703", "#ffffff"],
];
function resizeSky() {
    sky.width = window.innerWidth;
    sky.height = window.innerHeight;
}

window.addEventListener("resize", resizeSky);
resizeSky();

function showScreen(index) {
    const nextScreen = screens[index];
    const currentScreen = document.querySelector(".screen.active");

    if (!nextScreen || currentScreen === nextScreen) return;

    if (currentScreen) {
        currentScreen.classList.remove("active");
        currentScreen.classList.add("leaving");
        window.setTimeout(() => currentScreen.classList.remove("leaving"), 700);
    }

    nextScreen.classList.remove("leaving");
    nextScreen.classList.add("active");
}

function enterFireworks() {
    if (!clockScreen.classList.contains("active")) return;

    clearInterval(clockTimer);
    showScreen(2);
    startFireworks();
}

function startCountdown() {
    let remaining = 3;
    countdownElement.textContent = String(remaining);
    clearInterval(clockTimer);
    clockTimer = window.setInterval(() => {
        remaining -= 1;
        if (remaining === 0) {
            enterFireworks();
            return;
        }

        countdownElement.textContent = String(remaining);
    }, 1000);
}

function playBackgroundMusic() {
    backgroundMusic.play().then(() => {
        musicHint.hidden = true;
    }).catch((error) => {
        if (error.name === "NotAllowedError") {
            musicHint.textContent = "แตะแผ่นเสียงเพื่อเปิดเพลง";
            musicHint.hidden = false;
            return;
        }

        if (error.name === "AbortError" && backgroundMusic.paused) return;

        console.error("Background music playback failed.", error);
        musicHint.textContent = "เล่นเพลงไม่สำเร็จ";
        musicHint.hidden = false;
    });
}

function updateVinylState(isPlaying) {
    vinylRecord.classList.toggle("is-playing", isPlaying);
    vinylRecord.setAttribute("aria-pressed", String(isPlaying));
    vinylRecord.setAttribute("aria-label", isPlaying ? "หยุดเพลง" : "เล่นเพลง");

    if (isPlaying) {
        musicHint.hidden = true;
    }
}

function randomItem(items) {
    return items[Math.floor(Math.random() * items.length)];
}

function launchRocket(delay = 0, opening = false) {
    window.setTimeout(() => {
        if (!fireworksRunning) return;
        if (rockets.length >= 5) return;

        const startX = opening
            ? window.innerWidth / 2
            : window.innerWidth * (0.12 + Math.random() * 0.76);
        rockets.push({
            x: startX,
            y: window.innerHeight + 12,
            targetX: opening ? startX : startX + (Math.random() - 0.5) * 140,
            targetY: opening
                ? window.innerHeight / 2
                : window.innerHeight * (0.18 + Math.random() * 0.32),
            vx: opening ? 0 : (Math.random() - 0.5) * 0.5,
            vy: -7 - Math.random() * 1.8,
            palette: randomItem(palettes),
            trail: [],
        });
    }, delay);
}

function createParticle(x, y, angle, speed, color, options = {}) {
    const life = options.life || 65 + Math.random() * 35;

    return {
        x,
        y,
        oldX: x,
        oldY: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: options.gravity || 0.045,
        friction: options.friction || 0.986,
        life,
        maxLife: life,
        color,
        size: options.size || 1.2 + Math.random() * 1.3,
        flicker: Math.random() * Math.PI * 2,
    };
}

function createBurst(x, y, palette) {
    const mobile = window.innerWidth < 600;
    const style = Math.floor(Math.random() * 6);
    const count = mobile ? 54 : 86;
    const ringCount = mobile ? 34 : 52;
    const glowColor = palette[1];
    const isOpeningBurst = revealTitleAfterOpeningBurst && !openingBurstStarted;

    if (isOpeningBurst) {
        openingBurstStarted = true;
        openingBurstParticlesRemaining = style === 2 ? ringCount : count;
        launchRocket(300);
        launchRocket(650);
    }

    shockwaves.push({
        x,
        y,
        radius: 5,
        life: 18,
        maxLife: 18,
        color: glowColor,
    });

    for (let index = 0; index < (style === 2 ? ringCount : count); index += 1) {
        let angle;
        let speed;
        let gravity = 0.045;
        let friction = 0.986;
        let life = 65 + Math.random() * 35;
        let color = index % 8 === 0
            ? palette[2]
            : index % 3 === 0
                ? palette[1]
                : palette[0];

        if (style === 0) {
            angle = (index / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
            speed = 3.2 + Math.random() * 3.2;
        } else if (style === 1) {
            angle = (index / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
            speed = 2.5 + Math.random() * 4.5;
            friction = 0.99;
        } else if (style === 2) {
            angle = (index / ringCount) * Math.PI * 2;
            speed = 4.6 + Math.random() * 0.45;
            color = index % 2 === 0 ? palette[0] : palette[2];
            life = 72 + Math.random() * 18;
        } else if (style === 3) {
            angle = Math.random() * Math.PI * 2;
            speed = 2.2 + Math.random() * 4.2;
            gravity = 0.075;
            friction = 0.991;
            life = 90 + Math.random() * 35;
        } else if (style === 4) {
            angle = (index / count) * Math.PI * 2;
            speed = index % 4 === 0 ? 6.4 : 4.2 + Math.random() * 1.2;
            color = index % 4 === 0 ? palette[2] : palette[index % 2];
        } else {
            const point = (index / count) * Math.PI * 2;
            const heartX = 16 * Math.pow(Math.sin(point), 3);
            const heartY = 13 * Math.cos(point) - 5 * Math.cos(2 * point)
                - 2 * Math.cos(3 * point) - Math.cos(4 * point);
            angle = Math.atan2(-heartY, heartX);
            speed = 3.1 + Math.random() * 0.35;
            color = index % 5 === 0 ? palette[2] : palette[0];
        }

        const particle = createParticle(x, y, angle, speed, color, {
            gravity,
            friction,
            life,
        });
        particle.isOpeningBurst = isOpeningBurst;
        particles.push(particle);
    }

    const maxParticles = mobile ? 320 : 520;
    if (particles.length > maxParticles) {
        particles.splice(0, particles.length - maxParticles);
    }
}

function drawSky() {
    context.globalCompositeOperation = "destination-out";
    context.globalAlpha = 0.1;
    context.fillStyle = "#000";
    context.fillRect(0, 0, window.innerWidth, window.innerHeight);
    context.globalAlpha = 1;
    context.globalCompositeOperation = "source-over";
}

function animateFireworks(timestamp = 0) {
    if (!fireworksRunning) return;

    if (timestamp - lastFrame < 1000 / 30) {
        animationFrame = window.requestAnimationFrame(animateFireworks);
        return;
    }
    lastFrame = timestamp;

    drawSky();

    context.globalCompositeOperation = "lighter";

    for (let index = rockets.length - 1; index >= 0; index -= 1) {
        const rocket = rockets[index];
        rocket.vx += (rocket.targetX - rocket.x) * 0.0015;
        rocket.vx *= 0.94;
        rocket.vy *= 0.995;
        rocket.x += rocket.vx;
        rocket.y += rocket.vy;

        rocket.trail.push({ x: rocket.x, y: rocket.y });
        if (rocket.trail.length > 10) rocket.trail.shift();

        for (let trailIndex = 1; trailIndex < rocket.trail.length; trailIndex += 1) {
            const previous = rocket.trail[trailIndex - 1];
            const point = rocket.trail[trailIndex];
            const trailProgress = trailIndex / rocket.trail.length;

            context.beginPath();
            context.moveTo(previous.x, previous.y);
            context.lineTo(point.x, point.y);
            context.strokeStyle = rocket.palette[1];
            context.lineWidth = 0.7 + trailProgress * 1.5;
            context.globalAlpha = trailProgress * 0.8;
            context.stroke();
        }

        context.beginPath();
        context.arc(rocket.x, rocket.y, 2.5, 0, Math.PI * 2);
        context.fillStyle = "#fffbd6";
        context.fill();

        if (rocket.y <= rocket.targetY || rocket.vy > -1.2) {
            createBurst(rocket.x, rocket.y, rocket.palette);
            rockets.splice(index, 1);
        }
    }

    for (let index = particles.length - 1; index >= 0; index -= 1) {
        const particle = particles[index];
        particle.oldX = particle.x;
        particle.oldY = particle.y;
        particle.vx *= particle.friction;
        particle.vy = particle.vy * particle.friction + particle.gravity;
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.life -= 1;

        if (particle.life <= 0) {
            particles.splice(index, 1);
            if (particle.isOpeningBurst) {
                openingBurstParticlesRemaining -= 1;
                if (openingBurstParticlesRemaining === 0) {
                    fireworksTitle.classList.add("is-visible");
                }
            }
            continue;
        }

        context.beginPath();
        context.moveTo(particle.oldX, particle.oldY);
        context.lineTo(particle.x, particle.y);
        context.strokeStyle = particle.color;
        context.lineWidth = particle.size * Math.max(0.35, particle.life / particle.maxLife);
        context.globalAlpha = Math.min(1, particle.life / (particle.maxLife * 0.55))
            * (0.78 + Math.sin(particle.flicker += 0.8) * 0.22);
        context.stroke();
    }

    for (let index = shockwaves.length - 1; index >= 0; index -= 1) {
        const wave = shockwaves[index];
        wave.radius += 6;
        wave.life -= 1;

        if (wave.life <= 0) {
            shockwaves.splice(index, 1);
            continue;
        }

        context.beginPath();
        context.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
        context.strokeStyle = wave.color;
        context.lineWidth = 1.5;
        context.globalAlpha = wave.life / wave.maxLife * 0.7;
        context.stroke();
    }

    context.globalAlpha = 1;
    context.globalCompositeOperation = "source-over";
    animationFrame = window.requestAnimationFrame(animateFireworks);
}

function startFireworks() {
    fireworksRunning = true;
    revealTitleAfterOpeningBurst = fireworksScreen.classList.contains("active");
    openingBurstStarted = !revealTitleAfterOpeningBurst;
    openingBurstParticlesRemaining = 0;
    rockets = [];
    particles = [];
    shockwaves = [];
    context.clearRect(0, 0, window.innerWidth, window.innerHeight);
    clearInterval(fireworksTimer);

    if (revealTitleAfterOpeningBurst) {
        fireworksTitle.classList.remove("is-visible");
        launchRocket(0, true);
    } else {
        launchRocket();
        launchRocket(300);
        launchRocket(650);
    }

    fireworksTimer = window.setInterval(() => {
        if (revealTitleAfterOpeningBurst && !openingBurstStarted) return;
        launchRocket();
        if (Math.random() > 0.65) launchRocket(160);
    }, 1500);

    cancelAnimationFrame(animationFrame);
    animateFireworks();
}

function stopFireworks() {
    fireworksRunning = false;
    clearInterval(fireworksTimer);
    cancelAnimationFrame(animationFrame);
    rockets = [];
    particles = [];
    shockwaves = [];
    context.clearRect(0, 0, sky.width, sky.height);
}

function moveFireworksTo(screen, screenClass) {
    sky.classList.remove("puzzle-sky", "memory-sky");
    sky.classList.add(screenClass);
    screen.prepend(sky);
}

function getPuzzlePath(row, column) {
    const edgeSign = (edgeRow, edgeColumn) =>
        (edgeRow + edgeColumn) % 2 === 0 ? 1 : -1;
    const top = row === 0 ? 0 : -edgeSign(row - 1, column);
    const right = column === 2 ? 0 : edgeSign(row, column);
    const bottom = row === 2 ? 0 : edgeSign(row, column);
    const left = column === 0 ? 0 : -edgeSign(row, column - 1);
    const topTab = top === 0
        ? "L 65 0"
        : `C 40 0 40 ${-top * 14} 50 ${-top * 14} C 60 ${-top * 14} 60 0 65 0`;
    const rightTab = right === 0
        ? "L 100 65"
        : `C 100 40 ${100 + right * 14} 40 ${100 + right * 14} 50 C ${100 + right * 14} 60 100 60 100 65`;
    const bottomTab = bottom === 0
        ? "L 35 100"
        : `C 60 100 60 ${100 + bottom * 14} 50 ${100 + bottom * 14} C 40 ${100 + bottom * 14} 40 100 35 100`;
    const leftTab = left === 0
        ? "L 0 35"
        : `C 0 60 ${-left * 14} 60 ${-left * 14} 50 C ${-left * 14} 40 0 40 0 35`;

    return `M 0 0 L 35 0 ${topTab} L 100 0 L 100 35 ${rightTab} L 100 100 L 65 100 ${bottomTab} L 0 100 L 0 65 ${leftTab} Z`;
}

function createPuzzlePiece(pieceIndex) {
    const namespace = "http://www.w3.org/2000/svg";
    const row = Math.floor(pieceIndex / 3);
    const column = pieceIndex % 3;
    const pathData = getPuzzlePath(row, column);
    const clipId = `puzzle-piece-clip-${pieceIndex}`;
    const svg = document.createElementNS(namespace, "svg");
    const definitions = document.createElementNS(namespace, "defs");
    const clip = document.createElementNS(namespace, "clipPath");
    const clipPath = document.createElementNS(namespace, "path");
    const image = document.createElementNS(namespace, "image");
    const outline = document.createElementNS(namespace, "path");

    svg.setAttribute("viewBox", "-12 -12 124 124");
    svg.setAttribute("aria-hidden", "true");
    clip.setAttribute("id", clipId);
    clip.setAttribute("clipPathUnits", "userSpaceOnUse");
    clipPath.setAttribute("d", pathData);
    clip.appendChild(clipPath);
    definitions.appendChild(clip);
    image.setAttribute("href", "image/meandyou.png");
    image.setAttribute("x", String(-column * 100));
    image.setAttribute("y", String(-row * 100));
    image.setAttribute("width", "300");
    image.setAttribute("height", "300");
    image.setAttribute("preserveAspectRatio", "none");
    image.setAttribute("clip-path", `url(#${clipId})`);
    outline.setAttribute("d", pathData);
    outline.setAttribute("fill", "none");
    outline.setAttribute("stroke", "rgba(220, 247, 255, 0.9)");
    outline.setAttribute("stroke-width", "1.25");
    outline.setAttribute("stroke-linejoin", "round");

    svg.append(definitions, image, outline);
    return svg;
}

function renderPuzzle() {
    puzzleBoard.replaceChildren();

    puzzleOrder.forEach((pieceIndex, slotIndex) => {
        const piece = document.createElement("button");
        piece.type = "button";
        piece.className = "puzzle-piece";
        piece.dataset.slot = String(slotIndex);
        piece.style.setProperty("--piece-index", String(slotIndex));
        piece.style.setProperty("--piece-delay", `${slotIndex * 55}ms`);
        piece.style.setProperty("--piece-x", `${(Math.random() - 0.5) * 150}px`);
        piece.style.setProperty("--piece-y", `${(Math.random() - 0.5) * 150}px`);
        piece.style.setProperty("--piece-rotation", `${(Math.random() - 0.5) * 50}deg`);
        piece.setAttribute("aria-label", `เลือกจิ๊กซอชิ้นที่ ${slotIndex + 1}`);
        piece.setAttribute("aria-pressed", String(selectedPuzzleSlot === slotIndex));

        if (selectedPuzzleSlot === slotIndex) {
            piece.classList.add("selected");
        }

        piece.appendChild(createPuzzlePiece(pieceIndex));
        puzzleBoard.appendChild(piece);
    });

    puzzleBoard.appendChild(photoMorph);
}

function shufflePuzzle() {
    puzzleOrder = Array.from({ length: 9 }, (_, index) => index);

    do {
        for (let index = puzzleOrder.length - 1; index > 0; index -= 1) {
            const randomIndex = Math.floor(Math.random() * (index + 1));
            [puzzleOrder[index], puzzleOrder[randomIndex]] =
                [puzzleOrder[randomIndex], puzzleOrder[index]];
        }
    } while (puzzleOrder.every((pieceIndex, slotIndex) => pieceIndex === slotIndex));

    selectedPuzzleSlot = null;
    puzzleBoard.classList.remove("is-assembled");
    puzzleContent.classList.remove("is-completing");
    puzzleBoard.classList.add("pieces-entering");
    clearTimeout(pieceEntranceTimer);
    pieceEntranceTimer = window.setTimeout(
        () => puzzleBoard.classList.remove("pieces-entering"),
        1200,
    );
    puzzleStatus.textContent = "แตะชิ้นหนึ่ง แล้วแตะอีกชิ้นเพื่อสลับตำแหน่ง";
    renderPuzzle();
}

function openPuzzle() {
    stopFireworks();
    moveFireworksTo(puzzleScreen, "puzzle-sky");
    showScreen(3);
    shufflePuzzle();
    startFireworks();
}

function handlePuzzleSelection(event) {
    const piece = event.target.closest(".puzzle-piece");
    if (!piece) return;

    const slotIndex = Number(piece.dataset.slot);
    if (selectedPuzzleSlot === null) {
        selectedPuzzleSlot = slotIndex;
        renderPuzzle();
        return;
    }

    if (selectedPuzzleSlot === slotIndex) {
        selectedPuzzleSlot = null;
        renderPuzzle();
        return;
    }

    [puzzleOrder[selectedPuzzleSlot], puzzleOrder[slotIndex]] =
        [puzzleOrder[slotIndex], puzzleOrder[selectedPuzzleSlot]];
    selectedPuzzleSlot = null;
    renderPuzzle();

    if (puzzleOrder.every((pieceIndex, index) => pieceIndex === index)) {
        puzzleStatus.textContent = "ต่อสำเร็จแล้ว ♡";
        puzzleContent.classList.add("is-completing");
        puzzleBoard.classList.add("is-assembled");
        window.setTimeout(() => {
            if (
                puzzleScreen.classList.contains("active") &&
                puzzleOrder.every((pieceIndex, index) => pieceIndex === index)
            ) {
                stopFireworks();
                moveFireworksTo(memoryScreen, "memory-sky");
                showScreen(4);
                startFireworks();
            }
        }, 1250);
    }
}

startScreen.addEventListener("pointerup", () => {
    playBackgroundMusic();
    showScreen(1);
    startCountdown();
});

vinylRecord.addEventListener("click", () => {
    if (vinylRecord.getAttribute("aria-pressed") !== "true") {
        playBackgroundMusic();
        return;
    }

    backgroundMusic.pause();
});

backgroundMusic.addEventListener("playing", () => updateVinylState(true));
backgroundMusic.addEventListener("pause", () => updateVinylState(false));
backgroundMusic.addEventListener("ended", () => updateVinylState(false));
backgroundMusic.addEventListener("error", () => {
    console.error("Could not load the background music.", backgroundMusic.error);
    musicHint.textContent = "เล่นไฟล์เพลงไม่ได้ในเบราว์เซอร์นี้";
    musicHint.hidden = false;
});

if (document.querySelector(".fireworks-screen.active")) {
    startFireworks();
}

restartButton.addEventListener("click", openPuzzle);
puzzleBoard.addEventListener("click", handlePuzzleSelection);
shufflePuzzleButton.addEventListener("click", shufflePuzzle);

playBackgroundMusic();
