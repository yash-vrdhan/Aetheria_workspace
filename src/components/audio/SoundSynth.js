// Procedural Ambient Nature & Lo-Fi Audio Engine using Web Audio API

class SoundSynth {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.channels = {};
    this.isInitialized = false;
    this.lofiInterval = null;
    this.isLofiPlaying = false;
  }

  init() {
    if (this.isInitialized && this.ctx) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    this.ctx = new AudioContext();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.8, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);
    this.isInitialized = true;
  }

  resume() {
    if (!this.ctx) this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // Generate buffer of white noise
  createNoiseBuffer(duration = 5) {
    if (!this.ctx) return null;
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  // Generate Pink Noise
  createPinkNoiseBuffer(duration = 5) {
    if (!this.ctx) return null;
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  // 1. Rain Channel
  startRain(volume = 0.5) {
    this.resume();
    if (this.channels.rain) {
      this.channels.rain.gain.gain.setValueAtTime(volume, this.ctx.currentTime);
      return;
    }

    const noiseBuffer = this.createPinkNoiseBuffer(6);
    const source = this.ctx.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, this.ctx.currentTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    source.start();

    this.channels.rain = { source, gain, filter };
  }

  // 2. Wind Channel
  startWind(volume = 0.5) {
    this.resume();
    if (this.channels.wind) {
      this.channels.wind.gain.gain.setValueAtTime(volume, this.ctx.currentTime);
      return;
    }

    const noiseBuffer = this.createPinkNoiseBuffer(6);
    const source = this.ctx.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(450, this.ctx.currentTime);
    filter.Q.setValueAtTime(3.0, this.ctx.currentTime);

    // LFO for swaying breeze
    const lfo = this.ctx.createOscillator();
    lfo.frequency.setValueAtTime(0.15, this.ctx.currentTime);
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(250, this.ctx.currentTime);

    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    source.start();

    this.channels.wind = { source, gain, filter, lfo };
  }

  // 3. Forest Stream / River
  startStream(volume = 0.5) {
    this.resume();
    if (this.channels.stream) {
      this.channels.stream.gain.gain.setValueAtTime(volume, this.ctx.currentTime);
      return;
    }

    const noiseBuffer = this.createPinkNoiseBuffer(5);
    const source = this.ctx.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(750, this.ctx.currentTime);
    filter.Q.setValueAtTime(1.5, this.ctx.currentTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    source.start();

    this.channels.stream = { source, gain, filter };
  }

  // 4. Forest Birds
  startBirds(volume = 0.5) {
    this.resume();
    if (this.channels.birds) {
      this.channels.birds.gain.gain.setValueAtTime(volume, this.ctx.currentTime);
      return;
    }

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.connect(this.masterGain);

    const playBirdChirp = () => {
      if (!this.channels.birds || gain.gain.value <= 0.01) return;

      const osc = this.ctx.createOscillator();
      const chirpGain = this.ctx.createGain();
      const baseFreq = 2200 + Math.random() * 1200;
      const now = this.ctx.currentTime;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq + 600, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(baseFreq - 300, now + 0.18);

      chirpGain.gain.setValueAtTime(0, now);
      chirpGain.gain.linearRampToValueAtTime(0.15, now + 0.03);
      chirpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      osc.connect(chirpGain);
      chirpGain.connect(gain);

      osc.start(now);
      osc.stop(now + 0.25);

      // Repeat with random jitter
      const nextDelay = (1.5 + Math.random() * 3.5) * 1000;
      this.birdTimeout = setTimeout(playBirdChirp, nextDelay);
    };

    playBirdChirp();
    this.channels.birds = { gain };
  }

  // 5. Night Crickets
  startCrickets(volume = 0.5) {
    this.resume();
    if (this.channels.crickets) {
      this.channels.crickets.gain.gain.setValueAtTime(volume, this.ctx.currentTime);
      return;
    }

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(4600, this.ctx.currentTime);

    const modOsc = this.ctx.createOscillator();
    modOsc.frequency.setValueAtTime(14, this.ctx.currentTime);

    const modGain = this.ctx.createGain();
    modGain.gain.setValueAtTime(0.6, this.ctx.currentTime);
    modOsc.connect(modGain);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume * 0.2, this.ctx.currentTime);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start();
    modOsc.start();

    this.channels.crickets = { osc, modOsc, gain };
  }

  // 6. Campfire Crackle
  startCampfire(volume = 0.5) {
    this.resume();
    if (this.channels.campfire) {
      this.channels.campfire.gain.gain.setValueAtTime(volume, this.ctx.currentTime);
      return;
    }

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.connect(this.masterGain);

    const playPop = () => {
      if (!this.channels.campfire || gain.gain.value <= 0.01) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const popGain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(100 + Math.random() * 200, now);

      popGain.gain.setValueAtTime(0.3, now);
      popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03 + Math.random() * 0.04);

      osc.connect(popGain);
      popGain.connect(gain);

      osc.start(now);
      osc.stop(now + 0.08);

      const delay = (50 + Math.random() * 350);
      this.fireTimeout = setTimeout(playPop, delay);
    };

    playPop();
    this.channels.campfire = { gain };
  }

  // 7. Thunder Rumble
  startThunder(volume = 0.5) {
    this.resume();
    if (this.channels.thunder) {
      this.channels.thunder.gain.gain.setValueAtTime(volume, this.ctx.currentTime);
      return;
    }

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.connect(this.masterGain);

    const triggerThunder = () => {
      if (!this.channels.thunder || gain.gain.value <= 0.01) return;
      const now = this.ctx.currentTime;
      const noise = this.createPinkNoiseBuffer(4);
      const source = this.ctx.createBufferSource();
      source.buffer = noise;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(140, now);

      const tGain = this.ctx.createGain();
      tGain.gain.setValueAtTime(0.01, now);
      tGain.gain.linearRampToValueAtTime(0.6, now + 0.4);
      tGain.gain.exponentialRampToValueAtTime(0.001, now + 3.8);

      source.connect(filter);
      filter.connect(tGain);
      tGain.connect(gain);

      source.start(now);
      source.stop(now + 4);

      const nextDelay = (15 + Math.random() * 30) * 1000;
      this.thunderTimeout = setTimeout(triggerThunder, nextDelay);
    };

    triggerThunder();
    this.channels.thunder = { gain };
  }

  // 8. White / Pink Noise
  startNoise(volume = 0.5) {
    this.resume();
    if (this.channels.noise) {
      this.channels.noise.gain.gain.setValueAtTime(volume, this.ctx.currentTime);
      return;
    }

    const buffer = this.createPinkNoiseBuffer(6);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume * 0.4, this.ctx.currentTime);

    source.connect(gain);
    gain.connect(this.masterGain);
    source.start();

    this.channels.noise = { source, gain };
  }

  // Stop a specific channel
  stopChannel(name) {
    if (!this.channels[name]) return;
    const ch = this.channels[name];
    if (ch.gain) {
      ch.gain.gain.setValueAtTime(0, this.ctx.currentTime);
    }
    if (ch.source) {
      try { ch.source.stop(); } catch (e) {}
    }
    if (ch.osc) {
      try { ch.osc.stop(); } catch (e) {}
    }
    if (ch.lfo) {
      try { ch.lfo.stop(); } catch (e) {}
    }
    delete this.channels[name];
  }

  // Set individual channel volume (0.0 to 1.0)
  setChannelVolume(name, volume) {
    if (volume <= 0) {
      this.stopChannel(name);
      return;
    }
    switch (name) {
      case 'rain': this.startRain(volume); break;
      case 'wind': this.startWind(volume); break;
      case 'stream': this.startStream(volume); break;
      case 'birds': this.startBirds(volume); break;
      case 'crickets': this.startCrickets(volume); break;
      case 'campfire': this.startCampfire(volume); break;
      case 'thunder': this.startThunder(volume); break;
      case 'noise': this.startNoise(volume); break;
    }
  }

  // Generative Warm Lo-Fi Ambient Chords with Channel Selection
  startGenerativeLofi(volume = 0.5, channelId = 'lofi') {
    this.resume();
    this.stopGenerativeLofi();
    this.isLofiPlaying = true;

    // Distinct harmonic progressions per channel
    const progressions = {
      lofi: [
        [174.61, 220.00, 261.63, 329.63], // Fmaj7 (F3, A3, C4, E4)
        [164.81, 196.00, 246.94, 293.66], // Em7 (E3, G3, B3, D4)
        [146.83, 174.61, 220.00, 261.63], // Dm7 (D3, F3, A3, C4)
        [130.81, 164.81, 196.00, 246.94]  // Cmaj7 (C3, E3, G3, B3)
      ],
      piano: [
        [220.00, 261.63, 329.63, 440.00], // Am (A3, C4, E4, A4)
        [174.61, 220.00, 261.63, 349.23], // F (F3, A3, C4, F4)
        [130.81, 164.81, 196.00, 261.63], // C (C3, E3, G3, C4)
        [196.00, 246.94, 293.66, 392.00]  // G (G3, B3, D4, G4)
      ],
      synth: [
        [155.56, 196.00, 233.08, 293.66], // Ebmaj7 (Eb3, G3, Bb3, D4)
        [116.54, 146.83, 174.61, 233.08], // Bb (Bb2, D3, F3, Bb3)
        [103.83, 130.81, 155.56, 207.65], // Abmaj7 (Ab2, C3, Eb3, Ab3)
        [98.00, 116.54, 146.83, 196.00]   // Gm7 (G2, Bb2, D3, G3)
      ],
      zen: [
        [108.00, 216.00, 432.00, 648.00], // 432Hz Solfeggio harmonic drone
        [144.00, 288.00, 432.00, 576.00], // 4th harmonic
        [162.00, 324.00, 486.00, 648.00], // 5th harmonic
        [108.00, 216.00, 432.00, 864.00]  // Root octave
      ]
    };

    const chords = progressions[channelId] || progressions.lofi;
    let chordIdx = 0;

    const playNextChord = () => {
      if (!this.isLofiPlaying || !this.ctx) return;
      const chord = chords[chordIdx % chords.length];
      chordIdx++;
      const now = this.ctx.currentTime;

      chord.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const noteGain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        if (channelId === 'zen') {
          osc.type = 'sine';
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(800, now);
        } else if (channelId === 'synth') {
          osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(500, now);
          filter.frequency.exponentialRampToValueAtTime(1200, now + 1.2);
          filter.frequency.exponentialRampToValueAtTime(450, now + 3.8);
        } else if (channelId === 'piano') {
          osc.type = 'sine';
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(900, now);
        } else {
          osc.type = i === 0 ? 'triangle' : 'sine';
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(650, now);
        }

        // Gentle envelope
        const delay = i * 0.08;
        noteGain.gain.setValueAtTime(0, now + delay);
        noteGain.gain.linearRampToValueAtTime(volume * 0.12, now + delay + 0.5);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 4.4);

        osc.connect(filter);
        filter.connect(noteGain);
        noteGain.connect(this.masterGain);

        osc.start(now + delay);
        osc.stop(now + delay + 4.8);
      });
    };

    playNextChord();
    this.lofiInterval = setInterval(playNextChord, 4200);
  }

  stopGenerativeLofi() {
    this.isLofiPlaying = false;
    if (this.lofiInterval) {
      clearInterval(this.lofiInterval);
      this.lofiInterval = null;
    }
  }

  // Play Pomodoro Chime / Tibetan Singing Bowl Sound
  playChime() {
    this.resume();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = [432, 864, 1296]; // Solfeggio / harmonic chime

    freqs.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.3 / (idx + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.5);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 3.6);
    });
  }
}

export const soundSynth = new SoundSynth();
