// src/utils/ttsService.ts
// High-quality Google TTS Audio Service with fallback to browser Web Speech API

class TTSService {
  private currentAudio: HTMLAudioElement | null = null;
  private queue: string[] = [];
  private isPlaying: boolean = false;
  private onStateChangeCb: ((talking: boolean) => void) | null = null;

  /**
   * Split long text into manageable chunks (under 180 chars) for Google TTS
   */
  private splitTextIntoChunks(text: string): string[] {
    const cleanText = text.trim();
    if (cleanText.length <= 180) return [cleanText];

    // Split by punctuation (. ! ? \n)
    const sentences = cleanText.split(/(?<=[.!?\n])\s+/);
    const chunks: string[] = [];
    let currentChunk = '';

    for (const sentence of sentences) {
      if ((currentChunk + ' ' + sentence).trim().length <= 180) {
        currentChunk = (currentChunk + ' ' + sentence).trim();
      } else {
        if (currentChunk) chunks.push(currentChunk);
        if (sentence.length > 180) {
          // Fallback split for long sentences without punctuation
          const words = sentence.split(' ');
          currentChunk = '';
          for (const word of words) {
            if ((currentChunk + ' ' + word).trim().length <= 180) {
              currentChunk = (currentChunk + ' ' + word).trim();
            } else {
              if (currentChunk) chunks.push(currentChunk);
              currentChunk = word;
            }
          }
        } else {
          currentChunk = sentence;
        }
      }
    }
    if (currentChunk) chunks.push(currentChunk);

    return chunks.length > 0 ? chunks : [cleanText.slice(0, 180)];
  }

  /**
   * Play text using Google TTS, with fallbacks
   */
  public speak(
    text: string,
    isMuted: boolean = false,
    onTalkingStateChange?: (isTalking: boolean) => void
  ): void {
    this.stop();
    if (isMuted || !text || !text.trim()) return;

    if (onTalkingStateChange) {
      this.onStateChangeCb = onTalkingStateChange;
    }

    const chunks = this.splitTextIntoChunks(text);
    this.queue = chunks;
    this.playNextChunk();
  }

  private setTalking(talking: boolean) {
    this.isPlaying = talking;
    if (this.onStateChangeCb) {
      this.onStateChangeCb(talking);
    }
  }

  private playNextChunk(): void {
    if (this.queue.length === 0) {
      this.setTalking(false);
      return;
    }

    const nextChunk = this.queue.shift()!;
    const googleTtsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q=${encodeURIComponent(nextChunk)}`;

    this.setTalking(true);

    const audio = new Audio(googleTtsUrl);
    this.currentAudio = audio;

    audio.onended = () => {
      this.playNextChunk();
    };

    audio.onerror = () => {
      // Fallback to browser SpeechSynthesis if Google TTS audio fails/offline
      this.fallbackSpeechSynthesis(nextChunk);
    };

    audio.play().catch(() => {
      // Browser autoplay policy or error fallback
      this.fallbackSpeechSynthesis(nextChunk);
    });
  }

  private fallbackSpeechSynthesis(text: string): void {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);

      // Try to pick Google / Natural female or friendly voice if available
      const voices = window.speechSynthesis.getVoices();
      const preferredVoice = voices.find(
        (v) =>
          v.name.includes('Google') ||
          v.name.includes('Natural') ||
          v.name.includes('Samantha') ||
          v.name.includes('Karen') ||
          v.name.includes('Victoria')
      );
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      utterance.pitch = 1.3;
      utterance.rate = 0.95;

      utterance.onstart = () => this.setTalking(true);
      utterance.onend = () => this.playNextChunk();
      utterance.onerror = () => this.setTalking(false);

      window.speechSynthesis.speak(utterance);
    } else {
      this.setTalking(false);
    }
  }

  /**
   * Stop any currently playing audio or speech synthesis
   */
  public stop(): void {
    this.queue = [];
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.setTalking(false);
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }
}

export const ttsService = new TTSService();
