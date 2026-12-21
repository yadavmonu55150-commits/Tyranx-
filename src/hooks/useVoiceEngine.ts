import { useCallback, useEffect, useRef, useState } from 'react';
import { LanguageCode } from '../types/tyranx';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function getSpeechLang(lang: LanguageCode): string {
  switch (lang) {
    case 'hi':
      return 'hi-IN';
    case 'hinglish':
      return 'en-IN';
    case 'en':
      return 'en-US';
    default:
      return 'en-IN';
  }
}

export interface UseVoiceEngineOptions {
  language: LanguageCode;
  voiceId: string;
  voiceSpeed: number;
  voiceStyleHint?: string;
  wakeWordEnabled: boolean;
  noiseSuppression: boolean;
  echoCancellation: boolean;
  autoGainControl: boolean;
  preferBrowserVoice: boolean;
  isOnline: boolean;
  onFinalTranscript: (text: string) => void;
  onWakeWordDetected: (commandText?: string) => void;
  onError: (message: string) => void;
}

export function useVoiceEngine(options: UseVoiceEngineOptions) {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isWakeActive, setIsWakeActive] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [audioLevel, setAudioLevel] = useState(0);
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);
  const [supportsSpeechRecognition] = useState(() =>
    typeof window !== 'undefined' ? Boolean(getSpeechRecognitionCtor()) : false
  );

  const optionsRef = useRef(options);
  optionsRef.current = options;

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const wakeRecognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const currentAudioElRef = useRef<HTMLAudioElement | null>(null);
  const currentAudioUrlRef = useRef<string | null>(null);
  const speakingPulseRef = useRef<number | null>(null);
  const isListeningRef = useRef(false);
  const isSpeakingRef = useRef(false);
  const stopWakeRef = useRef<() => void>(() => {});
  const startWakeRef = useRef<() => void>(() => {});

  const stopMeter = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const stopSpeaking = useCallback(() => {
    if (speakingPulseRef.current !== null) {
      cancelAnimationFrame(speakingPulseRef.current);
      speakingPulseRef.current = null;
    }
    if (currentAudioElRef.current) {
      currentAudioElRef.current.pause();
      currentAudioElRef.current.src = '';
      currentAudioElRef.current = null;
    }
    if (currentAudioUrlRef.current) {
      URL.revokeObjectURL(currentAudioUrlRef.current);
      currentAudioUrlRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    isSpeakingRef.current = false;
    setIsSpeaking(false);
    setAudioLevel(0);
  }, []);

  const startMicMeter = useCallback(async () => {
    try {
      const opts = optionsRef.current;
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          noiseSuppression: opts.noiseSuppression,
          echoCancellation: opts.echoCancellation,
          autoGainControl: opts.autoGainControl,
        },
      });
      micStreamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        if (!micStreamRef.current) return;
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length / 180;
        setAudioLevel(Math.min(1, avg));
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      // Meter is optional visual feedback; recognition can report permission errors cleanly
    }
  }, []);

  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    setIsListening(false);
    setInterimTranscript('');
    if (recognitionRef.current) {
      const rec = recognitionRef.current;
      recognitionRef.current = null;
      rec.onend = null;
      rec.onerror = null;
      rec.onresult = null;
      try {
        rec.stop();
      } catch {
        // Ignore
      }
    }
    stopMeter();
    if (optionsRef.current.wakeWordEnabled && !isSpeakingRef.current) {
      setTimeout(() => startWakeRef.current(), 300);
    }
  }, [stopMeter]);

  const startListening = useCallback(async () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      optionsRef.current.onError(
        'Voice recognition is not supported in this browser. Try Chrome on Android or use text chat.'
      );
      return;
    }

    // Enforce single mic owner: stop wake word & TTS immediately (voice interruption)
    stopWakeRef.current();
    stopSpeaking();

    if (recognitionRef.current) {
      stopListening();
      return;
    }

    setInterimTranscript('');
    await startMicMeter();

    const rec = new Ctor();
    rec.lang = getSpeechLang(optionsRef.current.language);
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    recognitionRef.current = rec;

    let finalCollected = '';

    rec.onstart = () => {
      isListeningRef.current = true;
      setIsListening(true);
    };

    rec.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const best = res[0];
        if (!best) continue;
        if (res.isFinal) {
          finalCollected += `${best.transcript} `;
        } else {
          interim += best.transcript;
        }
      }
      setInterimTranscript((finalCollected + interim).trim());
    };

    rec.onerror = (event) => {
      if (event.error === 'no-speech' || event.error === 'aborted') {
        return;
      }
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        optionsRef.current.onError(
          'Microphone permission denied. Please allow microphone access in your browser settings.'
        );
      } else {
        optionsRef.current.onError(`Voice recognition error: ${event.error}`);
      }
    };

    rec.onend = () => {
      const text = finalCollected.trim();
      recognitionRef.current = null;
      isListeningRef.current = false;
      setIsListening(false);
      setInterimTranscript('');
      stopMeter();
      if (text) {
        optionsRef.current.onFinalTranscript(text);
      }
      if (optionsRef.current.wakeWordEnabled && !isSpeakingRef.current) {
        setTimeout(() => startWakeRef.current(), 400);
      }
    };

    try {
      rec.start();
    } catch {
      stopListening();
    }
  }, [startMicMeter, stopListening, stopMeter, stopSpeaking]);

  // Wake-word listener (only when user explicitly toggles Wake Word ON)
  const stopWakeWord = useCallback(() => {
    setIsWakeActive(false);
    if (wakeRecognitionRef.current) {
      const rec = wakeRecognitionRef.current;
      wakeRecognitionRef.current = null;
      rec.onend = null;
      rec.onerror = null;
      rec.onresult = null;
      try {
        rec.abort();
      } catch {
        // Ignore
      }
    }
  }, []);

  const startWakeWord = useCallback(() => {
    if (!optionsRef.current.wakeWordEnabled || isListeningRef.current || isSpeakingRef.current) {
      return;
    }
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor || wakeRecognitionRef.current) return;

    const rec = new Ctor();
    rec.lang = 'en-IN';
    rec.continuous = true;
    rec.interimResults = false; // Finalized results only (per PDF spec!)
    rec.maxAlternatives = 1;
    wakeRecognitionRef.current = rec;

    rec.onstart = () => setIsWakeActive(true);

    rec.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (!res.isFinal) continue;
        const phrase = (res[0]?.transcript || '').trim();
        const wakeMatch = phrase.match(/\b(?:hey|ok|okay)?\s*tyranx\b[,.!\s]*(.*)$/i);
        if (wakeMatch) {
          const trailingCommand = wakeMatch[1]?.trim();
          stopWakeWord();
          optionsRef.current.onWakeWordDetected(trailingCommand || undefined);
          return;
        }
      }
    };

    rec.onerror = () => {
      setIsWakeActive(false);
    };

    rec.onend = () => {
      wakeRecognitionRef.current = null;
      setIsWakeActive(false);
      if (optionsRef.current.wakeWordEnabled && !isListeningRef.current && !isSpeakingRef.current) {
        setTimeout(() => startWakeRef.current(), 600);
      }
    };

    try {
      rec.start();
    } catch {
      wakeRecognitionRef.current = null;
      setIsWakeActive(false);
    }
  }, [stopWakeWord]);

  stopWakeRef.current = stopWakeWord;
  startWakeRef.current = startWakeWord;

  useEffect(() => {
    if (options.wakeWordEnabled && !isListening && !isSpeaking) {
      startWakeWord();
    } else if (!options.wakeWordEnabled) {
      stopWakeWord();
    }
  }, [options.wakeWordEnabled, isListening, isSpeaking, startWakeWord, stopWakeWord]);

  const speakWithBrowserFallback = useCallback(
    (text: string, speed: number, lang: LanguageCode) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
      }
      window.speechSynthesis.cancel();
      const cleaned = text.replace(/https?:\/\/\S+/g, 'link').replace(/[*_`#]+/g, '').trim();
      if (!cleaned) return;
      const utter = new SpeechSynthesisUtterance(cleaned);
      utter.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
      utter.rate = Math.max(0.7, Math.min(1.5, speed));

      utter.onstart = () => {
        isSpeakingRef.current = true;
        setIsSpeaking(true);
        const animate = () => {
          if (!isSpeakingRef.current) return;
          const t = performance.now() * 0.008;
          setAudioLevel(0.28 + Math.abs(Math.sin(t)) * 0.45 + Math.abs(Math.sin(t * 2.1)) * 0.18);
          speakingPulseRef.current = requestAnimationFrame(animate);
        };
        speakingPulseRef.current = requestAnimationFrame(animate);
      };

      const finish = () => {
        if (speakingPulseRef.current !== null) {
          cancelAnimationFrame(speakingPulseRef.current);
          speakingPulseRef.current = null;
        }
        isSpeakingRef.current = false;
        setIsSpeaking(false);
        setAudioLevel(0);
      };

      utter.onend = finish;
      utter.onerror = finish;
      window.speechSynthesis.speak(utter);
    },
    []
  );

  const speakText = useCallback(
    async (
      text: string,
      override?: { voice?: string; language?: LanguageCode; style?: string }
    ) => {
      stopSpeaking();
      setTtsNotice(null);
      const cleaned = text.replace(/https?:\/\/\S+/g, '').replace(/[*_`#>]+/g, '').trim().slice(0, 900);
      if (!cleaned) return;

      const opts = optionsRef.current;
      const lang = override?.language ?? opts.language;
      const voice = override?.voice ?? opts.voiceId;
      const style = override?.style ?? opts.voiceStyleHint ?? 'Natural conversational assistant';

      if (opts.preferBrowserVoice || !opts.isOnline) {
        speakWithBrowserFallback(cleaned, opts.voiceSpeed, lang);
        return;
      }

      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: cleaned,
            voice,
            language: lang,
            style,
          }),
        });

        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          setTtsNotice(payload.error ? `Neural voice unavailable (${payload.error}). Using device voice.` : 'Using device voice.');
          speakWithBrowserFallback(cleaned, opts.voiceSpeed, lang);
          return;
        }

        const data = await res.json();
        if (!data.audioBase64) {
          speakWithBrowserFallback(cleaned, opts.voiceSpeed, lang);
          return;
        }

        const binary = atob(data.audioBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
        const url = URL.createObjectURL(blob);
        currentAudioUrlRef.current = url;

        const audioEl = new Audio(url);
        audioEl.playbackRate = Math.max(0.75, Math.min(1.5, opts.voiceSpeed));
        currentAudioElRef.current = audioEl;

        audioEl.onplay = () => {
          isSpeakingRef.current = true;
          setIsSpeaking(true);
          try {
            const AudioCtx =
              window.AudioContext ||
              (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            const ctx = new AudioCtx();
            const src = ctx.createMediaElementSource(audioEl);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 128;
            src.connect(analyser);
            analyser.connect(ctx.destination);
            const buf = new Uint8Array(analyser.frequencyBinCount);
            const pump = () => {
              if (!isSpeakingRef.current || !currentAudioElRef.current) {
                ctx.close().catch(() => {});
                return;
              }
              analyser.getByteFrequencyData(buf);
              let sum = 0;
              for (let i = 0; i < buf.length; i++) sum += buf[i];
              setAudioLevel(Math.min(1, sum / buf.length / 130));
              speakingPulseRef.current = requestAnimationFrame(pump);
            };
            speakingPulseRef.current = requestAnimationFrame(pump);
          } catch {
            const pulse = () => {
              if (!isSpeakingRef.current) return;
              const t = performance.now() * 0.009;
              setAudioLevel(0.28 + Math.abs(Math.sin(t)) * 0.5);
              speakingPulseRef.current = requestAnimationFrame(pulse);
            };
            speakingPulseRef.current = requestAnimationFrame(pulse);
          }
        };

        const cleanup = () => {
          stopSpeaking();
          if (optionsRef.current.wakeWordEnabled && !isListeningRef.current) {
            setTimeout(() => startWakeRef.current(), 350);
          }
        };

        audioEl.onended = cleanup;
        audioEl.onerror = () => {
          cleanup();
          speakWithBrowserFallback(cleaned, opts.voiceSpeed, lang);
        };

        await audioEl.play();
      } catch {
        speakWithBrowserFallback(cleaned, opts.voiceSpeed, lang);
      }
    },
    [speakWithBrowserFallback, stopSpeaking]
  );

  useEffect(() => {
    return () => {
      stopListening();
      stopWakeWord();
      stopSpeaking();
    };
  }, [stopListening, stopWakeWord, stopSpeaking]);

  return {
    isListening,
    isSpeaking,
    isWakeActive,
    interimTranscript,
    audioLevel,
    ttsNotice,
    supportsSpeechRecognition,
    startListening,
    stopListening,
    speakText,
    stopSpeaking,
  };
}
