import React, { useEffect, useRef, useState } from 'react';
import { Camera, Monitor, ShieldCheck, Square, Upload, Volume2 } from 'lucide-react';
import { LanguageCode } from '../types/tyranx';
import { SafeMarkdown } from './SafeMarkdown';

interface ScreenShareViewProps {
  aiName: string;
  language: LanguageCode;
  isOnline: boolean;
  onSpeakText: (text: string) => void;
  onAnalysisComplete: (question: string, analysis: string) => void;
}

export const ScreenShareView: React.FC<ScreenShareViewProps> = ({
  aiName,
  language,
  isOnline,
  onSpeakText,
  onAnalysisComplete,
}) => {
  const [isSharing, setIsSharing] = useState(false);
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [uploadedMime, setUploadedMime] = useState<string>('image/jpeg');
  const [question, setQuestion] = useState('Mera screen dekho aur agar koi error hai to one step at a time guide karo.');
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopSharing = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsSharing(false);
  };

  useEffect(() => {
    return () => stopSharing();
  }, []);

  const startLiveShare = async () => {
    setError(null);
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getDisplayMedia !== 'function') {
      setError(
        'Live screen sharing is not supported by this mobile browser. Use "Upload Screenshot" below for instant AI troubleshooting.'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 5 },
        audio: false,
      });
      streamRef.current = stream;
      setUploadedPreview(null);
      setIsSharing(true);

      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.addEventListener('ended', stopSharing);
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('denied') || msg.toLowerCase().includes('cancel')) {
        setError('Screen-sharing permission was denied or cancelled.');
      } else {
        setError('Could not start screen sharing. You can upload a screenshot below instead.');
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Please select a PNG, JPEG, or WebP screenshot.');
      return;
    }
    stopSharing();
    setUploadedMime(file.type);
    const reader = new FileReader();
    reader.onload = () => {
      setUploadedPreview(typeof reader.result === 'string' ? reader.result : null);
    };
    reader.readAsDataURL(file);
  };

  const captureCurrentFrame = (): { base64: string; mime: string } | null => {
    if (uploadedPreview) {
      return { base64: uploadedPreview, mime: uploadedMime };
    }
    const video = videoRef.current;
    if (video && video.videoWidth > 0 && video.videoHeight > 0) {
      const canvas = document.createElement('canvas');
      const scale = Math.min(1, 1280 / video.videoWidth);
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      return { base64: canvas.toDataURL('image/jpeg', 0.82), mime: 'image/jpeg' };
    }
    return null;
  };

  const analyzeFrame = async () => {
    setError(null);
    if (!isOnline) {
      setError('Screen analysis requires an internet connection.');
      return;
    }
    const frame = captureCurrentFrame();
    if (!frame) {
      setError('Start live screen sharing or upload a screenshot first.');
      return;
    }

    setIsAnalyzing(true);
    try {
      const res = await fetch('/api/screen-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: frame.base64,
          mimeType: frame.mime,
          question,
          language,
          aiName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Screen analysis failed.');
        return;
      }
      setAnalysis(data.analysis);
      onAnalysisComplete(question, data.analysis);
    } catch {
      setError('Network error while analyzing the screen frame.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:pb-12 animate-tyranx-in space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800/80">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
            Screen Share & Troubleshooting
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Share your screen or a screenshot. Only the frame you choose to inspect is sent — nothing is recorded.
          </p>
        </div>

        {isSharing && (
          <button
            type="button"
            onClick={stopSharing}
            className="min-h-[44px] px-4 rounded-xl bg-[#dc2626] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Square className="w-4 h-4 fill-current" />
            <span>Stop Sharing</span>
          </button>
        )}
      </div>

      {/* Privacy Notice */}
      <div className="flex items-start gap-3 p-4 rounded-2xl bg-zinc-100/80 dark:bg-[#101014] border border-zinc-200 dark:border-zinc-800/80">
        <ShieldCheck className="w-5 h-5 text-zinc-600 dark:text-zinc-300 shrink-0 mt-0.5" />
        <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
          TYRANX asks permission before every screen capture, shows an active indicator while sharing, and never captures banking passwords, PINs, or OTPs. Stop sharing immediately stops all capture.
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        {!isSharing ? (
          <button
            type="button"
            onClick={startLiveShare}
            className="min-h-[48px] px-5 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-sm font-semibold flex items-center gap-2 hover:opacity-90 cursor-pointer"
          >
            <Monitor className="w-4 h-4" />
            <span>Start Screen Share</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={stopSharing}
            className="min-h-[48px] px-5 rounded-xl bg-[#dc2626] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Square className="w-4 h-4 fill-current" />
            <span>Stop Sharing</span>
          </button>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFileUpload}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[48px] px-5 rounded-xl border border-zinc-300 dark:border-zinc-700 text-sm font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          <span>Upload Screenshot</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-[#dc2626]/10 border border-[#dc2626]/30 text-sm text-[#b91c1c] dark:text-[#fca5a5]">
          {error}
        </div>
      )}

      {/* Preview Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <div className="relative aspect-video rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center">
            {isSharing && (
              <div className="absolute top-3 left-3 z-10 px-3 py-1 rounded-lg bg-[#dc2626] text-white text-xs font-medium">
                Screen Sharing Active
              </div>
            )}

            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className={`w-full h-full object-contain ${isSharing ? 'block' : 'hidden'}`}
            />

            {!isSharing && uploadedPreview && (
              <img
                src={uploadedPreview}
                alt="Uploaded screenshot for troubleshooting"
                className="w-full h-full object-contain"
              />
            )}

            {!isSharing && !uploadedPreview && (
              <div className="text-center px-6 py-8">
                <Camera className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
                <p className="text-sm text-zinc-300">No screen frame active</p>
                <p className="mt-1 text-xs text-zinc-500">
                  Start screen sharing or upload a screenshot to inspect an error.
                </p>
              </div>
            )}
          </div>

          <div className="mt-4 space-y-3">
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              What do you need help with on this screen?
            </label>
            <textarea
              rows={2}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="w-full p-3.5 rounded-xl bg-white dark:bg-[#111115] border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-200"
            />
            <button
              type="button"
              onClick={analyzeFrame}
              disabled={isAnalyzing || (!isSharing && !uploadedPreview)}
              className="min-h-[48px] px-6 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 disabled:opacity-40 text-sm font-semibold cursor-pointer"
            >
              {isAnalyzing ? 'Inspecting frame...' : 'Inspect Screen & Guide Me'}
            </button>
          </div>
        </div>

        {/* Guided Output */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-[#101014] border border-zinc-200 dark:border-zinc-800/90 min-h-[220px] flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-200 dark:border-zinc-800/80">
            <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-white">
              Guided Troubleshooting
            </h2>
            {analysis && (
              <button
                type="button"
                onClick={() => onSpeakText(analysis)}
                className="min-h-[36px] px-2.5 rounded-lg text-xs text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1.5 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Speak</span>
              </button>
            )}
          </div>

          <div className="flex-1 pt-4">
            {analysis ? (
              <SafeMarkdown text={analysis} />
            ) : (
              <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
                Your step-by-step troubleshooting guidance in Hindi, English, or Hinglish will appear here after inspecting a frame.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
