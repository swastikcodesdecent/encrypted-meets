export const ICE_SERVERS = {
  iceServers: [
    {
      urls: [
        "stun:stun.l.google.com:19302",
        "stun:stun1.l.google.com:19302",
        "stun:stun2.l.google.com:19302",
        "stun:stun3.l.google.com:19302",
        "stun:stun4.l.google.com:19302",
      ],
    },
  ],
};

export class ActiveSpeakerDetector {
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private intervalId: any = null;
  private isSpeaking = false;

  constructor(
    private stream: MediaStream,
    private onSpeakingChange: (speaking: boolean) => void,
    private threshold = -55, // decibels threshold for speaking
    private interval = 250 // check interval in ms
  ) {
    this.start();
  }

  private start() {
    try {
      const audioTracks = this.stream.getAudioTracks();
      if (audioTracks.length === 0 || typeof window === "undefined") return;

      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;

      this.audioContext = new AudioContextClass();
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      this.source = this.audioContext.createMediaStreamSource(this.stream);
      this.source.connect(this.analyser);

      const bufferLength = this.analyser.frequencyBinCount;
      const dataArray = new Float32Array(bufferLength);

      this.intervalId = setInterval(() => {
        if (!this.analyser || !this.audioContext) return;
        
        // If audio context is suspended (browser autoplay policy), try resuming
        if (this.audioContext.state === "suspended") {
          this.audioContext.resume();
          return;
        }

        this.analyser.getFloatTimeDomainData(dataArray);
        
        // Calculate RMS (Root Mean Square) volume
        let sumSquares = 0.0;
        for (const amplitude of dataArray) {
          sumSquares += amplitude * amplitude;
        }
        const rms = Math.sqrt(sumSquares / bufferLength);
        
        // Convert to dB
        const db = rms > 0 ? 20 * Math.log10(rms) : -100;
        
        // Check if exceeding speaking threshold
        const speaking = db > this.threshold;
        if (speaking !== this.isSpeaking) {
          this.isSpeaking = speaking;
          this.onSpeakingChange(speaking);
        }
      }, this.interval);
    } catch (e) {
      console.error("Failed to initialize ActiveSpeakerDetector:", e);
    }
  }

  public stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.source) {
      this.source.disconnect();
      this.source = null;
    }
    if (this.analyser) {
      this.analyser.disconnect();
      this.analyser = null;
    }
    if (this.audioContext) {
      if (this.audioContext.state !== "closed") {
        this.audioContext.close();
      }
      this.audioContext = null;
    }
    this.isSpeaking = false;
  }
}
