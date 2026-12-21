import React from 'react';
import { Moon, Play, Sun } from 'lucide-react';
import { languageLabel, VOICE_OPTIONS } from '../data/modes';
import {
  AppSettings,
  LanguageCode,
  ModeUserConfig,
  NavTab,
  PersonalityMode,
} from '../types/tyranx';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: AppSettings;
  activeMode: PersonalityMode;
  activeModeConfig: ModeUserConfig;
  supportsSpeechRecognition: boolean;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUpdateModeConfig: (patch: Partial<ModeUserConfig>) => void;
  onOpenRename: () => void;
  onPreviewVoice: (voiceId: string, language: LanguageCode, style: string) => void;
  onNavigate: (tab: NavTab) => void;
}

const CAPABILITY_MATRIX = [
  { feature: 'Official PRIME TYRANX Logo (Exact PDF Asset)', status: 'Implemented' },
  { feature: '700-Point Fibonacci Dot-Sphere Orb (2D Canvas)', status: 'Implemented' },
  { feature: 'All 6 Standard Modes + Custom Mode Studio', status: 'Implemented' },
  { feature: 'Dynamic Per-Mode AI Naming & Renaming', status: 'Implemented' },
  { feature: 'Streaming Gemini Chat (Hindi / English / Hinglish)', status: 'Implemented' },
  { feature: 'Google Search Grounding with Clickable URLs', status: 'Implemented' },
  { feature: 'Voice Input, Interruption & Neural TTS Voices', status: 'Implemented' },
  { feature: 'Chat History, Search, Rename, Delete & Memory', status: 'Implemented' },
  { feature: 'Black & White Monochrome Theme Switch', status: 'Implemented' },
  { feature: 'Screen Share Troubleshooting (getDisplayMedia / Upload)', status: 'Partial (Browser API)' },
  { feature: 'Wake Word ("Hey Tyranx" / "OK Tyranx")', status: 'Partial (Active Tab Only)' },
  { feature: 'Android APK Build / Vosk Offline Engine', status: 'Native Android Only' },
  { feature: 'AccessibilityService Auto-Tap / Torch / Dialer', status: 'Native Android Only' },
  { feature: 'Google Sign-In & Firestore Cloud Sync', status: 'Optional Setup' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  activeMode,
  activeModeConfig,
  supportsSpeechRecognition,
  onUpdateSettings,
  onUpdateModeConfig,
  onOpenRename,
  onPreviewVoice,
  onNavigate,
}) => {
  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:pb-12 animate-tyranx-in space-y-8">
      <div className="pb-4 border-b border-zinc-200 dark:border-zinc-800/80 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
            Settings & Personalization
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Manage appearance, voice, wake word, privacy, and active mode preferences.
          </p>
        </div>
        <PWAInstallButton compact />
      </div>

      {/* Appearance & Theme */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-zinc-900 dark:text-white">
          Theme
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onUpdateSettings({ theme: 'dark' })}
            className={`min-h-[56px] px-4 rounded-2xl border flex items-center justify-center gap-2.5 text-sm font-semibold cursor-pointer transition-colors ${
              settings.theme === 'dark'
                ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-950 dark:border-white'
                : 'bg-white dark:bg-[#101014] border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
            }`}
          >
            <Moon className="w-4 h-4" />
            <span>Black Theme</span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ theme: 'light' })}
            className={`min-h-[56px] px-4 rounded-2xl border flex items-center justify-center gap-2.5 text-sm font-semibold cursor-pointer transition-colors ${
              settings.theme === 'light'
                ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-950 dark:border-white'
                : 'bg-white dark:bg-[#101014] border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
            }`}
          >
            <Sun className="w-4 h-4" />
            <span>White Theme</span>
          </button>
        </div>
      </section>

      {/* AI Mode & AI Name */}
      <section className="p-5 rounded-2xl bg-white dark:bg-[#101014] border border-zinc-200 dark:border-zinc-800/90 space-y-4">
        <h2 className="font-display text-xl font-semibold text-zinc-900 dark:text-white">
          AI Mode & Name
        </h2>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{activeMode.name}</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              AI Name: {activeModeConfig.aiName || 'Not set'} · Voice: {activeModeConfig.voice} · {languageLabel(activeModeConfig.language)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenRename}
              className="min-h-[40px] px-3.5 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-medium cursor-pointer"
            >
              Rename AI
            </button>
            <button
              type="button"
              onClick={() => onNavigate('modes')}
              className="min-h-[40px] px-3.5 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold cursor-pointer"
            >
              Manage Modes
            </button>
          </div>
        </div>
      </section>

      {/* Voice & Language */}
      <section className="p-5 rounded-2xl bg-white dark:bg-[#101014] border border-zinc-200 dark:border-zinc-800/90 space-y-5">
        <h2 className="font-display text-xl font-semibold text-zinc-900 dark:text-white">
          Voice & Language
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
              Active Mode Voice
            </label>
            <div className="flex gap-2">
              <select
                value={activeModeConfig.voice}
                onChange={(e) => onUpdateModeConfig({ voice: e.target.value })}
                className="flex-1 h-11 px-3 rounded-xl bg-zinc-100 dark:bg-[#18181d] border border-zinc-200 dark:border-zinc-700 text-sm"
              >
                {VOICE_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label} — {v.presentation}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() =>
                  onPreviewVoice(
                    activeModeConfig.voice,
                    activeModeConfig.language,
                    activeMode.voiceStyleHint
                  )
                }
                aria-label="Preview voice"
                className="min-h-[44px] min-w-[44px] rounded-xl border border-zinc-300 dark:border-zinc-700 flex items-center justify-center cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
              Voice Speed ({settings.voiceSpeed.toFixed(2)}x)
            </label>
            <input
              type="range"
              min={0.75}
              max={1.4}
              step={0.05}
              value={settings.voiceSpeed}
              onChange={(e) => onUpdateSettings({ voiceSpeed: Number(e.target.value) })}
              className="w-full accent-[#dc2626] mt-3"
            />
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-zinc-200 dark:border-zinc-800/80">
          <ToggleRow
            label="Speak AI replies automatically"
            description="Plays synthesized audio when a response finishes streaming."
            checked={settings.autoSpeakReplies}
            onChange={(v) => onUpdateSettings({ autoSpeakReplies: v })}
          />
          <ToggleRow
            label="Prefer device built-in voice"
            description="Uses local browser speech synthesis instead of cloud TTS to save quota."
            checked={settings.preferBrowserVoice}
            onChange={(v) => onUpdateSettings({ preferBrowserVoice: v })}
          />
        </div>
      </section>

      {/* Wake Word & Smart Microphone */}
      <section className="p-5 rounded-2xl bg-white dark:bg-[#101014] border border-zinc-200 dark:border-zinc-800/90 space-y-3">
        <h2 className="font-display text-xl font-semibold text-zinc-900 dark:text-white">
          Wake Word & Microphone
        </h2>
        <ToggleRow
          label='Wake Word ("Hey Tyranx" / "OK Tyranx" / "Tyranx")'
          description={
            supportsSpeechRecognition
              ? 'Uses finalized speech results while this tab is open. Pauses automatically during live voice sessions.'
              : 'Speech recognition is not supported in this browser.'
          }
          checked={settings.wakeWordEnabled}
          disabled={!supportsSpeechRecognition}
          onChange={(v) => onUpdateSettings({ wakeWordEnabled: v })}
        />
        <ToggleRow
          label="Noise suppression"
          description="Requests browser microphone noise suppression when listening."
          checked={settings.noiseSuppression}
          onChange={(v) => onUpdateSettings({ noiseSuppression: v })}
        />
        <ToggleRow
          label="Acoustic echo cancellation"
          description="Helps prevent speaker audio from feeding back into the mic."
          checked={settings.echoCancellation}
          onChange={(v) => onUpdateSettings({ echoCancellation: v })}
        />
        <ToggleRow
          label="Automatic gain control"
          description="Balances nearby voice volume automatically."
          checked={settings.autoGainControl}
          onChange={(v) => onUpdateSettings({ autoGainControl: v })}
        />
      </section>

      {/* Search, Context, Memory & Privacy */}
      <section className="p-5 rounded-2xl bg-white dark:bg-[#101014] border border-zinc-200 dark:border-zinc-800/90 space-y-3">
        <h2 className="font-display text-xl font-semibold text-zinc-900 dark:text-white">
          Search, Context & Privacy
        </h2>
        <ToggleRow
          label="Internet search grounding"
          description="Allows Gemini to fetch live web information and attach clickable source URLs."
          checked={settings.webSearchEnabled}
          onChange={(v) => onUpdateSettings({ webSearchEnabled: v })}
        />
        <ToggleRow
          label="Shared conversation context across modes"
          description="Keeps conversation continuity when switching between personality modes."
          checked={settings.sharedContextEnabled}
          onChange={(v) => onUpdateSettings({ sharedContextEnabled: v })}
        />
        <ToggleRow
          label="User-controlled AI memory"
          description="Lets you save, edit, or delete personal preferences under History > AI Memory."
          checked={settings.memoryMasterEnabled}
          onChange={(v) => onUpdateSettings({ memoryMasterEnabled: v })}
        />
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              Chat Retention Limit
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Maximum local threads stored on this device.
            </p>
          </div>
          <select
            value={settings.chatRetentionLimit}
            onChange={(e) => onUpdateSettings({ chatRetentionLimit: Number(e.target.value) })}
            className="h-10 px-3 rounded-xl bg-zinc-100 dark:bg-[#18181d] border border-zinc-200 dark:border-zinc-700 text-sm"
          >
            <option value={20}>20 chats</option>
            <option value={50}>50 chats</option>
            <option value={100}>100 chats</option>
          </select>
        </div>
      </section>

      {/* About TYRANX & Platform Honesty Table */}
      <section className="p-6 rounded-2xl bg-white dark:bg-[#101014] border border-zinc-200 dark:border-zinc-800/90 space-y-5">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 shrink-0">
            <BrandLogo className="w-full h-full" alt="PRIME TYRANX official logo" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-zinc-900 dark:text-white">
              About TYRANX
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Official Brand: PRIME TYRANX · Installable Android Web App (PWA)
            </p>
          </div>
        </div>

        <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
          This web build runs live with server-side Gemini AI, Google Search grounding, neural TTS, screen-share vision analysis, and offline-ready local storage. Native Android OS capabilities (compiled APK, AccessibilityService auto-tap, and Vosk background wake word) require building a native Kotlin/Jetpack Compose project inside Android Studio.
        </p>

        <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80 border-t border-zinc-200 dark:border-zinc-800/80">
          {CAPABILITY_MATRIX.map((row) => (
            <div key={row.feature} className="py-2.5 flex items-center justify-between gap-4 text-xs">
              <span className="text-zinc-700 dark:text-zinc-300">{row.feature}</span>
              <span
                className={`font-medium shrink-0 ${
                  row.status === 'Implemented'
                    ? 'text-zinc-900 dark:text-white'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                {row.status}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({
  label,
  description,
  checked,
  disabled,
  onChange,
}) => (
  <label
    className={`flex items-center justify-between gap-4 py-1.5 ${
      disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
    }`}
  >
    <div className="min-w-0">
      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{label}</p>
      <p className="text-xs text-zinc-500 dark:text-zinc-400">{description}</p>
    </div>
    <input
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
      className="w-5 h-5 accent-[#dc2626] shrink-0"
    />
  </label>
);
