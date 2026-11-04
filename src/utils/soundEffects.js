// Web Audio API Sound Generator (No external audio files needed!)
class SoundManager {
  constructor() {
    this.ctx = null;
    
    // 볼륨 로드 (기본 70%)
    let savedVol = 0.7;
    try {
      const v = localStorage.getItem('cheesepot_volume');
      if (v !== null) savedVol = Math.max(0, Math.min(1, parseFloat(v)));
    } catch {}

    this.volume = savedVol;
    this.enabled = savedVol > 0;
    this.prevVolume = savedVol > 0 ? savedVol : 0.7;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // 볼륨 설정 (0.0 ~ 1.0)
  setVolume(val) {
    const clamped = Math.max(0, Math.min(1, val));
    this.volume = clamped;
    this.enabled = clamped > 0;
    if (clamped > 0) {
      this.prevVolume = clamped;
    }
    try {
      localStorage.setItem('cheesepot_volume', clamped.toString());
    } catch {}
  }

  getVolume() {
    return this.volume;
  }

  // 음소거 토글
  toggleMute() {
    if (this.volume > 0) {
      this.prevVolume = this.volume;
      this.setVolume(0);
      return false; // muted
    } else {
      this.setVolume(this.prevVolume || 0.7);
      return true; // unmuted
    }
  }

  playTone(freq, type = 'sine', duration = 0.1, gainVal = 0.15) {
    if (!this.enabled || this.volume <= 0) return;
    try {
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      
      // 마스터 볼륨 곱연산 적용
      const actualGain = gainVal * this.volume;
      gain.gain.setValueAtTime(actualGain, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {
      // Audio might be blocked by browser policy until user interacts
    }
  }

  playClick() {
    this.playTone(800, 'triangle', 0.05, 0.1);
  }

  playPop() {
    this.playTone(520, 'sine', 0.08, 0.15);
  }

  playTick() {
    // Mechanical click for roulette wheel tick
    this.playTone(1100, 'square', 0.025, 0.08);
  }

  playSpin() {
    this.playTone(440, 'triangle', 0.15, 0.15);
  }

  playTickDeep() {
    this.playTone(640, 'triangle', 0.04, 0.12);
  }

  playCorrect() {
    // 3-note ascending chord arpeggio
    this.init();
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        this.playTone(freq, 'sine', 0.25, 0.2);
      }, idx * 75);
    });
  }

  playWin() {
    // Fanfare chords
    this.init();
    const melody = [
      { f: 587.33, t: 0 },
      { f: 783.99, t: 100 },
      { f: 987.77, t: 200 },
      { f: 1174.66, t: 350 }
    ];
    melody.forEach(({ f, t }) => {
      setTimeout(() => {
        this.playTone(f, 'triangle', 0.4, 0.22);
      }, t);
    });
  }

  playCountdown() {
    this.playTone(880, 'sine', 0.12, 0.2);
  }

  playTimeOver() {
    this.init();
    this.playTone(300, 'sawtooth', 0.35, 0.15);
    setTimeout(() => this.playTone(220, 'sawtooth', 0.45, 0.18), 150);
  }

  playTrash() {
    this.playTone(280, 'sawtooth', 0.08, 0.12);
  }

  playVote() {
    this.playTone(659.25, 'sine', 0.07, 0.14);
  }

  playDonation() {
    this.playJackpot();
  }

  playJackpot() {
    this.init();
    const chords = [523.25, 659.25, 783.99, 1046.50, 1318.51];
    chords.forEach((freq, idx) => {
      setTimeout(() => {
        this.playTone(freq, 'triangle', 0.3, 0.2);
      }, idx * 60);
    });
  }
}

export const sounds = new SoundManager();
