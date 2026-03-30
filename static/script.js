const canvas = document.getElementById("lavaCanvas");
const context = canvas.getContext("2d");

const blobCountInput = document.getElementById("blobCount");
const blobCountValue = document.getElementById("blobCountValue");
const speedInput = document.getElementById("speed");
const speedValue = document.getElementById("speedValue");
const themeInput = document.getElementById("theme");
const motionPresetInput = document.getElementById("motionPreset");
const toggleButton = document.getElementById("toggleAnimation");
const toggleAmbientButton = document.getElementById("toggleAmbient");
const resetButton = document.getElementById("resetAnimation");
const statusText = document.getElementById("statusText");

const SETTINGS_KEY = "digital-lava-lamp-settings";

const themes = {
    "classic-amber": {
        backgroundTop: [44, 21, 9],
        backgroundBottom: [10, 8, 8],
        core: [255, 228, 152],
        mid: [255, 168, 70],
        edge: [214, 74, 28],
        glow: "rgba(255, 183, 92, 0.28)",
        pageGlow: "rgba(255, 173, 96, 0.14)",
        status: "Classic amber humming softly",
    },
    "sunset-red": {
        backgroundTop: [40, 14, 14],
        backgroundBottom: [11, 7, 9],
        core: [255, 197, 149],
        mid: [255, 113, 86],
        edge: [184, 45, 40],
        glow: "rgba(255, 120, 92, 0.28)",
        pageGlow: "rgba(255, 98, 88, 0.14)",
        status: "Sunset drift in full bloom",
    },
    "golden-glow": {
        backgroundTop: [48, 28, 8],
        backgroundBottom: [12, 10, 6],
        core: [255, 237, 176],
        mid: [255, 194, 84],
        edge: [238, 124, 34],
        glow: "rgba(255, 208, 114, 0.28)",
        pageGlow: "rgba(255, 211, 117, 0.14)",
        status: "Golden hour gently flickering",
    },
    "ember-bloom": {
        backgroundTop: [34, 10, 14],
        backgroundBottom: [9, 5, 7],
        core: [255, 184, 146],
        mid: [240, 94, 92],
        edge: [163, 41, 59],
        glow: "rgba(255, 122, 112, 0.28)",
        pageGlow: "rgba(242, 101, 106, 0.14)",
        status: "Ember bloom glowing low",
    },
};

const motionPresets = {
    calm: {
        rise: 0.04,
        sway: 10,
        swirl: 0.22,
        pulse: 2.6,
        label: "Calm drift settling in",
    },
    dreamy: {
        rise: 0.055,
        sway: 14,
        swirl: 0.3,
        pulse: 3.2,
        label: "Dreamy lift easing upward",
    },
    molten: {
        rise: 0.07,
        sway: 18,
        swirl: 0.38,
        pulse: 4.2,
        label: "Molten pulse warming up",
    },
};

const simulation = {
    blobs: [],
    particles: [],
    running: true,
    speed: Number(window.APP_CONFIG.speed),
    theme: window.APP_CONFIG.theme,
    motionPreset: "calm",
    wobbleTime: 0,
    animationFrameId: null,
    lastTime: 0,
    ambientEnabled: false,
    audioContext: null,
    audioNodes: null,
    offscreenCanvas: document.createElement("canvas"),
    offscreenContext: null,
    renderScale: 0.28,
};

simulation.offscreenContext = simulation.offscreenCanvas.getContext("2d", { alpha: true });

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function lerp(start, end, amount) {
    return start + (end - start) * amount;
}

function mixColor(colorA, colorB, amount) {
    return [
        Math.round(lerp(colorA[0], colorB[0], amount)),
        Math.round(lerp(colorA[1], colorB[1], amount)),
        Math.round(lerp(colorA[2], colorB[2], amount)),
    ];
}

function rgba(color, alpha) {
    return `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha})`;
}

function loadSettings() {
    try {
        const saved = JSON.parse(window.localStorage.getItem(SETTINGS_KEY));
        if (!saved) {
            return;
        }

        if (saved.blobCount) {
            blobCountInput.value = String(saved.blobCount);
        }
        if (saved.speed) {
            speedInput.value = String(saved.speed);
        }
        if (saved.theme && themes[saved.theme]) {
            themeInput.value = saved.theme;
        }
        if (saved.motionPreset && motionPresets[saved.motionPreset]) {
            motionPresetInput.value = saved.motionPreset;
        }
        if (typeof saved.ambientEnabled === "boolean") {
            simulation.ambientEnabled = saved.ambientEnabled;
        }
    } catch (error) {
        console.warn("Could not load saved lava lamp settings.", error);
    }
}

function saveSettings() {
    const settings = {
        blobCount: Number(blobCountInput.value),
        speed: Number(speedInput.value),
        theme: themeInput.value,
        motionPreset: motionPresetInput.value,
        ambientEnabled: simulation.ambientEnabled,
    };

    try {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (error) {
        console.warn("Could not save lava lamp settings.", error);
    }
}

function createBlob(index, total) {
    const width = canvas.width;
    const height = canvas.height;
    const preset = motionPresets[simulation.motionPreset];
    const lane = (index + 0.8) / (total + 0.6);
    const sizeBias = Math.sin(index * 1.73) * 0.5 + 0.5;
    const minDimension = Math.min(width, height);
    const radius = minDimension * (0.14 + sizeBias * 0.1 + Math.random() * 0.03);
    const direction = Math.random() > 0.5 ? 1 : -1;
    const verticalMargin = radius * 0.62;
    const minimumSpawnRange = height * 0.08;
    const spawnRange = Math.max(minimumSpawnRange, height - verticalMargin * 2);

    return {
        x: width * (0.24 + lane * 0.52) + (Math.random() - 0.5) * width * 0.05,
        y: verticalMargin + Math.random() * spawnRange,
        radius,
        verticalVelocity: (preset.rise + Math.random() * preset.rise * 0.6) * direction,
        horizontalVelocity: (Math.random() - 0.5) * 0.18,
        swayAmplitude: Math.min(width * 0.18, preset.sway + Math.random() * 12),
        swaySpeed: 0.18 + Math.random() * 0.24,
        pulseAmplitude: preset.pulse + Math.random() * 2,
        pulseSpeed: 0.45 + Math.random() * 0.28,
        phase: Math.random() * Math.PI * 2,
        mass: 0.7 + Math.random() * 0.9,
    };
}

function createParticles(count) {
    const width = canvas.width;
    const height = canvas.height;

    simulation.particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 0.7 + Math.random() * 1.9,
        speed: 0.12 + Math.random() * 0.3,
        alpha: 0.08 + Math.random() * 0.14,
        phase: Math.random() * Math.PI * 2,
    }));
}

function rebuildBlobs(count) {
    simulation.blobs = Array.from({ length: count }, (_, index) => createBlob(index, count));
    createParticles(Math.round(count * 5.5));
}

function resizeCanvas() {
    canvas.width = Math.round(canvas.clientWidth);
    canvas.height = Math.round(canvas.clientHeight);

    simulation.offscreenCanvas.width = Math.max(88, Math.round(canvas.width * simulation.renderScale));
    simulation.offscreenCanvas.height = Math.max(124, Math.round(canvas.height * simulation.renderScale));
}

function updateStatus(message) {
    statusText.textContent = simulation.running ? message : "Paused for a quieter moment";
}

function applyTheme(themeName) {
    const theme = themes[themeName];
    simulation.theme = themeName;

    document.documentElement.style.setProperty("--accent", `rgb(${theme.mid.join(", ")})`);
    document.documentElement.style.setProperty("--accent-strong", `rgb(${theme.edge.join(", ")})`);
    document.documentElement.style.setProperty("--button-bg", rgba(theme.mid, 0.08));

    updateStatus(`${theme.status} / ${motionPresets[simulation.motionPreset].label}`);

    if (!simulation.running) {
        renderScene();
    }
}

function applyMotionPreset(presetName) {
    simulation.motionPreset = presetName;
    updateStatus(`${themes[simulation.theme].status} / ${motionPresets[presetName].label}`);

    // Rebuilding blobs here lets the preset affect their personalities,
    // not just the global speed multiplier.
    rebuildBlobs(Number(blobCountInput.value));

    if (!simulation.running) {
        renderScene();
    }
}

function updateBlobs(deltaSeconds) {
    const width = canvas.width;
    const height = canvas.height;
    const preset = motionPresets[simulation.motionPreset];
    simulation.wobbleTime += deltaSeconds * simulation.speed;

    for (const blob of simulation.blobs) {
        const topLimit = blob.radius * 0.58;
        const bottomLimit = height - blob.radius * 0.58;
        const swayWave = Math.sin(simulation.wobbleTime * blob.swaySpeed + blob.phase);
        const swirlWave = Math.cos(simulation.wobbleTime * (blob.swaySpeed * 0.85) + blob.phase * 0.8);
        const buoyancy = Math.sin(simulation.wobbleTime * 0.4 + blob.phase) * 0.0042;

        // This gently changes each blob's rise speed over time so motion feels
        // more like heated wax breathing than balls following a fixed path.
        blob.verticalVelocity += buoyancy * blob.mass;
        blob.verticalVelocity = clamp(blob.verticalVelocity, -0.12, 0.12);
        blob.y += blob.verticalVelocity * simulation.speed * 60 * deltaSeconds;

        blob.horizontalVelocity += swayWave * 0.0042 * preset.swirl;
        blob.horizontalVelocity *= 0.982;
        blob.x += (blob.horizontalVelocity + swirlWave * 0.1 * preset.swirl) * simulation.speed;

        const centerTarget = width * 0.5 + swayWave * blob.swayAmplitude;
        blob.x = lerp(blob.x, centerTarget, 0.012 + preset.swirl * 0.01);

        if (blob.y < topLimit) {
            blob.y = topLimit;
            blob.verticalVelocity = Math.abs(blob.verticalVelocity) * 0.92;
        } else if (blob.y > bottomLimit) {
            blob.y = bottomLimit;
            blob.verticalVelocity = -Math.abs(blob.verticalVelocity) * 0.92;
        }

        blob.x = clamp(blob.x, width * 0.17, width * 0.83);
    }
}

function updateParticles(deltaSeconds) {
    const height = canvas.height;

    for (const particle of simulation.particles) {
        particle.y -= particle.speed * simulation.speed * 18 * deltaSeconds;
        particle.x += Math.sin(simulation.wobbleTime * 0.6 + particle.phase) * 0.12;

        if (particle.y < -4) {
            particle.y = height + 4;
        }
    }
}

function renderMetaballsToBuffer() {
    const ctx = simulation.offscreenContext;
    const width = simulation.offscreenCanvas.width;
    const height = simulation.offscreenCanvas.height;
    const theme = themes[simulation.theme];
    const imageData = ctx.createImageData(width, height);
    const pixels = imageData.data;

    for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
            let field = 0;

            for (const blob of simulation.blobs) {
                const pulse = Math.sin(simulation.wobbleTime * blob.pulseSpeed + blob.phase) * blob.pulseAmplitude;
                const renderedRadius = blob.radius + pulse;
                const scaledX = blob.x * simulation.renderScale;
                const scaledY = blob.y * simulation.renderScale;
                const scaledRadius = renderedRadius * simulation.renderScale;
                const dx = x - scaledX;
                const dy = y - scaledY;
                const distanceSq = dx * dx + dy * dy + 1;

                // Field strength falls off with distance, so nearby blobs
                // merge into one soft shape instead of keeping hard edges.
                field += (scaledRadius * scaledRadius * 1.85) / distanceSq;
            }

            // Using a soft threshold instead of a hard cut keeps the edges
            // creamy and makes the center glow feel deeper.
            const melt = clamp((field - 1.02) / 0.75, 0, 1);
            const innerHeat = clamp((field - 1.28) / 0.68, 0, 1);
            const backgroundBlend = y / height;
            const background = mixColor(theme.backgroundTop, theme.backgroundBottom, backgroundBlend);
            const warmCore = mixColor(theme.edge, theme.mid, melt);
            const radiantCore = mixColor(warmCore, theme.core, innerHeat);
            const finalColor = mixColor(background, radiantCore, melt);
            const alpha = Math.round(255 * (0.94 + melt * 0.06));
            const offset = (y * width + x) * 4;

            pixels[offset] = finalColor[0];
            pixels[offset + 1] = finalColor[1];
            pixels[offset + 2] = finalColor[2];
            pixels[offset + 3] = alpha;
        }
    }

    ctx.putImageData(imageData, 0, 0);
}

function drawParticles() {
    context.save();
    context.globalCompositeOperation = "screen";

    for (const particle of simulation.particles) {
        context.fillStyle = `rgba(255, 235, 210, ${particle.alpha})`;
        context.beginPath();
        context.arc(
            particle.x,
            particle.y + Math.sin(simulation.wobbleTime * 0.8 + particle.phase) * 3,
            particle.radius,
            0,
            Math.PI * 2,
        );
        context.fill();
    }

    context.restore();
}

function drawLampGlow() {
    const theme = themes[simulation.theme];
    const width = canvas.width;
    const height = canvas.height;

    context.save();
    context.globalCompositeOperation = "screen";
    context.fillStyle = theme.glow;
    context.beginPath();
    context.ellipse(width * 0.5, height * 0.48, width * 0.34, height * 0.44, 0, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = "rgba(255, 240, 214, 0.045)";
    context.beginPath();
    context.ellipse(width * 0.5, height * 0.2, width * 0.18, height * 0.08, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
}

function drawGlassDistortion() {
    const width = canvas.width;
    const height = canvas.height;

    context.save();
    context.globalCompositeOperation = "screen";

    // These narrow translucent bands fake refraction by brightening tiny
    // vertical slices, which makes the glass feel curved without heavy math.
    for (let index = 0; index < 4; index += 1) {
        const x = width * (0.15 + index * 0.18);
        const bandWidth = 10 + index * 3;
        const alpha = 0.016 + index * 0.006;

        context.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        context.fillRect(x, height * 0.08, bandWidth, height * 0.78);
    }

    context.restore();
}

function renderScene() {
    context.clearRect(0, 0, canvas.width, canvas.height);
    renderMetaballsToBuffer();

    context.save();
    context.imageSmoothingEnabled = true;
    context.filter = "blur(8px) saturate(1.12)";
    context.drawImage(simulation.offscreenCanvas, 0, 0, canvas.width, canvas.height);
    context.restore();

    context.save();
    context.globalCompositeOperation = "lighter";
    context.filter = "blur(18px)";
    context.globalAlpha = 0.28;
    context.drawImage(simulation.offscreenCanvas, 0, 0, canvas.width, canvas.height);
    context.restore();

    drawParticles();
    drawLampGlow();
    drawGlassDistortion();
}

function animate(timestamp) {
    if (!simulation.running) {
        return;
    }

    if (!simulation.lastTime) {
        simulation.lastTime = timestamp;
    }

    const deltaSeconds = Math.min((timestamp - simulation.lastTime) / 1000, 0.033);
    simulation.lastTime = timestamp;

    updateBlobs(deltaSeconds);
    updateParticles(deltaSeconds);
    renderScene();

    simulation.animationFrameId = window.requestAnimationFrame(animate);
}

function buildAmbientSound() {
    if (simulation.audioContext) {
        return;
    }

    const audioContext = new window.AudioContext();
    const masterGain = audioContext.createGain();
    const lowOscillator = audioContext.createOscillator();
    const highOscillator = audioContext.createOscillator();
    const lfo = audioContext.createOscillator();
    const lfoGain = audioContext.createGain();
    const filter = audioContext.createBiquadFilter();

    lowOscillator.type = "sine";
    lowOscillator.frequency.value = 46;
    highOscillator.type = "triangle";
    highOscillator.frequency.value = 92;

    filter.type = "lowpass";
    filter.frequency.value = 220;
    filter.Q.value = 0.3;

    lfo.type = "sine";
    lfo.frequency.value = 0.07;
    lfoGain.gain.value = 0.012;
    masterGain.gain.value = 0.0001;

    lowOscillator.connect(filter);
    highOscillator.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(audioContext.destination);
    lfo.connect(lfoGain);
    lfoGain.connect(masterGain.gain);

    lowOscillator.start();
    highOscillator.start();
    lfo.start();

    simulation.audioContext = audioContext;
    simulation.audioNodes = {
        masterGain,
        lowOscillator,
        highOscillator,
        lfo,
    };
}

async function toggleAmbientSound() {
    if (!simulation.audioContext) {
        buildAmbientSound();
    }

    if (simulation.audioContext.state === "suspended") {
        await simulation.audioContext.resume();
    }

    simulation.ambientEnabled = !simulation.ambientEnabled;
    const targetGain = simulation.ambientEnabled ? 0.028 : 0.0001;
    simulation.audioNodes.masterGain.gain.linearRampToValueAtTime(
        targetGain,
        simulation.audioContext.currentTime + 0.4,
    );

    toggleAmbientButton.textContent = simulation.ambientEnabled ? "Ambient Off" : "Ambient On";
    saveSettings();
}

function startAnimation() {
    if (simulation.running) {
        return;
    }

    simulation.running = true;
    simulation.lastTime = 0;
    toggleButton.textContent = "Pause";
    updateStatus(`${themes[simulation.theme].status} / ${motionPresets[simulation.motionPreset].label}`);
    simulation.animationFrameId = window.requestAnimationFrame(animate);
}

function pauseAnimation() {
    simulation.running = false;
    toggleButton.textContent = "Resume";
    updateStatus("Paused for a quieter moment");

    if (simulation.animationFrameId) {
        window.cancelAnimationFrame(simulation.animationFrameId);
        simulation.animationFrameId = null;
    }
}

function resetSimulation() {
    rebuildBlobs(Number(blobCountInput.value));
    simulation.wobbleTime = 0;
    simulation.lastTime = 0;
    renderScene();
}

blobCountInput.addEventListener("input", () => {
    blobCountValue.textContent = blobCountInput.value;
    rebuildBlobs(Number(blobCountInput.value));
    saveSettings();

    if (!simulation.running) {
        renderScene();
    }
});

speedInput.addEventListener("input", () => {
    simulation.speed = Number(speedInput.value);
    speedValue.textContent = Number(speedInput.value).toFixed(2);
    saveSettings();
});

themeInput.addEventListener("change", () => {
    applyTheme(themeInput.value);
    saveSettings();
});

motionPresetInput.addEventListener("change", () => {
    applyMotionPreset(motionPresetInput.value);
    saveSettings();
});

toggleButton.addEventListener("click", () => {
    if (simulation.running) {
        pauseAnimation();
    } else {
        startAnimation();
    }
});

toggleAmbientButton.addEventListener("click", () => {
    toggleAmbientSound().catch((error) => {
        console.warn("Ambient audio could not start.", error);
    });
});

resetButton.addEventListener("click", () => {
    resetSimulation();
    saveSettings();
});

window.addEventListener("resize", () => {
    resizeCanvas();
    resetSimulation();
});

loadSettings();

blobCountValue.textContent = blobCountInput.value;
speedValue.textContent = Number(speedInput.value).toFixed(2);
simulation.speed = Number(speedInput.value);
resizeCanvas();
applyTheme(themeInput.value);
applyMotionPreset(motionPresetInput.value);

if (simulation.ambientEnabled) {
    toggleAmbientButton.textContent = "Ambient Resume";
    simulation.ambientEnabled = false;
}

renderScene();
simulation.animationFrameId = window.requestAnimationFrame(animate);
