/**
 * MOOD-SYNTH PRO (Multi-Touch Edition)
 */

let audioCtx;
let analyser;
let dataArray;
let bufferLength;
let isPaused = false;
let currentWave = 'sawtooth';

const canvas = document.getElementById('visualizer');
const ctx = canvas.getContext('2d');
const titleDisplay = document.getElementById('title');

// 1. INITIALISIERUNG
function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 2048;
        bufferLength = analyser.frequencyBinCount;
        dataArray = new Uint8Array(bufferLength);
    }
}

// 2. CANVAS SKALIERUNG
function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// 3. UI LOGIK (Waveform Switcher)
const buttons = document.querySelectorAll('.wave-selector button');
buttons.forEach(btn => {
    btn.addEventListener('touchstart', (e) => {
        e.stopPropagation(); // Verhindert Sound-Trigger bei UI-Interaktion
        updateWaveform(btn);
    }, {passive: false});
    
    btn.addEventListener('mousedown', (e) => {
        e.stopPropagation();
        updateWaveform(btn);
    });
});

function updateWaveform(btn) {
    buttons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentWave = btn.getAttribute('data-wave');
    if (navigator.vibrate) navigator.vibrate(10);
}

// 4. SYNTHESIZER LOGIK
class SynthVoice {
    constructor(x, y) {
        this.osc = audioCtx.createOscillator();
        this.gain = audioCtx.createGain();
        
        // Frequenzberechnung
        const freq = (x / window.innerWidth) * 500 + 80;
        this.osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        this.osc.type = currentWave; 

        // Sanfterer Gain für Multi-Touch (0.1 statt 0.2, um Clipping zu vermeiden)
        this.gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
        this.gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1.5);

        this.osc.connect(this.gain);
        this.gain.connect(analyser);
        analyser.connect(audioCtx.destination);

        this.osc.start();
        this.osc.stop(audioCtx.currentTime + 1.5);
    }
}

// 5. MULTI-TOUCH & MOUSE HANDLING
function triggerSound(x, y) {
    if (isPaused) return;
    initAudio();
    new SynthVoice(x, y);
    
    // Visuelles Feedback (Hintergrund)
    const hue = (x / window.innerWidth) * 360;
    document.body.style.backgroundColor = `hsl(${hue}, 25%, 12%)`;
}

// Mouse Event
canvas.addEventListener('mousedown', (e) => {
    triggerSound(e.clientX, e.clientY);
});

// Multi-Touch Event (Das Herzstück)
canvas.addEventListener('touchstart', (e) => {
    e.preventDefault(); // Verhindert Zoom/Scroll
    // Iteriert über alle aktiven Finger auf dem Display
    for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i];
        triggerSound(touch.clientX, touch.clientY);
    }
}, { passive: false });

// 6. FREEZE FUNKTION
window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        isPaused = !isPaused;
        titleDisplay.innerText = isPaused ? "PAUSED" : "Mood-Synth";
        titleDisplay.style.color = isPaused ? "#ff4757" : "white";
    }
});

// 7. VISUALIZER (Animation Loop)
function draw() {
    requestAnimationFrame(draw);
    if (!analyser || isPaused) return;

    analyser.getByteTimeDomainData(dataArray);

    ctx.fillStyle = 'rgba(15, 15, 27, 0.2)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const activeHue = (performance.now() / 15) % 360;
    ctx.lineWidth = 3;
    ctx.strokeStyle = `hsla(${activeHue}, 100%, 60%, 0.9)`;
    ctx.shadowBlur = 15;
    ctx.shadowColor = `hsla(${activeHue}, 100%, 60%, 0.5)`;
    
    ctx.beginPath();
    const sliceWidth = canvas.width / bufferLength;
    let x = 0;

    for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0;
        const y = (v * canvas.height) / 2;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        x += sliceWidth;
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
}

draw();