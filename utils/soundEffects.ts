
// Web Audio API helper to generate sounds without external assets

let audioCtx: AudioContext | null = null;

const initAudio = () => {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    return audioCtx;
};

// Realistic Card "Flip/Place" (Softer than snap)
export const playCardSnap = () => {
    try {
        const ctx = initAudio();
        const t = ctx.currentTime;
        
        // 1. Swish / Air (High freq filter sweep)
        const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < noiseBuffer.length; i++) {
            output[i] = Math.random() * 2 - 1;
        }

        const noiseSrc = ctx.createBufferSource();
        noiseSrc.buffer = noiseBuffer;
        
        const noiseFilter = ctx.createBiquadFilter();
        noiseFilter.type = 'lowpass';
        noiseFilter.frequency.setValueAtTime(800, t);
        noiseFilter.frequency.linearRampToValueAtTime(0, t + 0.1);

        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.4, t);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

        noiseSrc.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(ctx.destination);
        noiseSrc.start(t);

        // 2. The "Tap" (Card hitting table - Low freq)
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(80, t);
        osc.frequency.exponentialRampToValueAtTime(20, t + 0.1);
        
        const oscGain = ctx.createGain();
        oscGain.gain.setValueAtTime(0.3, t);
        oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

        osc.connect(oscGain);
        oscGain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.1);

    } catch (e) {
        console.error("Audio error", e);
    }
};

// Realistic Continuous Shuffle (Riffle - Sarsarahat)
export const playShuffleSound = () => {
    try {
        const ctx = initAudio();
        const t = ctx.currentTime;
        const duration = 2.5;

        // Create Pink Noise for "Paper" texture
        const bufferSize = ctx.sampleRate * duration;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let b0, b1, b2, b3, b4, b5, b6;
        b0 = b1 = b2 = b3 = b4 = b5 = b6 = 0.0;
        
        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            b0 = 0.99886 * b0 + white * 0.0555179;
            b1 = 0.99332 * b1 + white * 0.0750759;
            b2 = 0.96900 * b2 + white * 0.1538520;
            b3 = 0.86650 * b3 + white * 0.3104856;
            b4 = 0.55000 * b4 + white * 0.5329522;
            b5 = -0.7616 * b5 - white * 0.0168980;
            data[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
            data[i] *= 0.11; // Normalize roughly
            b6 = white * 0.115926;
        }

        const src = ctx.createBufferSource();
        src.buffer = buffer;

        // Amplitude Envelope to simulate "Zip... Zip... Zip..."
        const gain = ctx.createGain();
        const now = t;
        
        // 4 Riffle Bursts
        for(let i=0; i<4; i++) {
            const start = now + (i * 0.6);
            gain.gain.setValueAtTime(0, start);
            gain.gain.linearRampToValueAtTime(0.5, start + 0.1); // Rise
            gain.gain.linearRampToValueAtTime(0.2, start + 0.3); // Sustain texture
            gain.gain.linearRampToValueAtTime(0, start + 0.5);   // Fall
        }

        src.connect(gain);
        gain.connect(ctx.destination);
        src.start(now);
        src.stop(now + duration + 0.2);

    } catch (e) {
        console.error("Audio error", e);
    }
};

export const vibrateDevice = (pattern: number | number[]) => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(pattern);
    }
};
