import React from 'react';
import {
  History,
  MessageSquare,
  Mic,
  MicOff,
  Monitor,
  Settings,
  SlidersHorizontal,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { languageLabel } from '../data/modes';
import {
  ActiveTimer,
  ChatMessage,
  LanguageCode,
  NavTab,
  OrbState,
  PersonalityMode,
  ThemeMode,
} from '../types/tyranx';
import { BrandLogo } from './BrandLogo';
import { TyranxOrb } from './TyranxOrb';

interface DashboardViewProps {
  activeMode: PersonalityMode;
  aiName: string;
  activeVoice: string;
  activeLanguage: LanguageCode;
  orbState: OrbState;
  audioLevel: number;
  theme: ThemeMode;
  isOnline: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  isWakeActive: boolean;
  interimTranscript: string;
  errorText: string | null;
  timers: ActiveTimer[];
  nowTick: number;
  recentMessages: ChatMessage[];
  onToggleMic: () => void;
  onStopSpeaking: () => void;
  onNavigate: (tab: NavTab) => void;
  onDismissTimer: (id: string) => void;
  onOpenRename: () => void;
  onQuickPrompt: (prompt: string) => void;
}

function statusCaption(state: OrbState): string {
  switch (state) {
    case 'LISTENING':
      return 'Listening for your voice...';
    case 'THINKING':
      return 'Thinking through your request...';
    case 'SPEAKING':
      return 'Speaking response — tap to interrupt';
    case 'CONNECTING':
      return 'Connecting to AI service...';
    case 'OFFLINE':
      return 'Offline — local tools and history remain available';
    case 'ERROR':
      return 'Attention needed — check the message below';
    default:
      return 'Tap the orb or microphone to speak';
  }
}

function formatCountdown(msRemaining: number): string {
  const clamped = Math.max(0, Math.ceil(msRemaining / 1000));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  activeMode,
  aiName,
  activeVoice,
  activeLanguage,
  orbState,
  audioLevel,
  theme,
  isOnline,
  isListening,
  isSpeaking,
  isWakeActive,
  interimTranscript,
  errorText,
  timers,
  nowTick,
  recentMessages,
  onToggleMic,
  onStopSpeaking,
  onNavigate,
  onDismissTimer,
  onOpenRename,
  onQuickPrompt,
}) => {
  const statusColor =
    orbState === 'ERROR'
      ? 'text-[#dc2626] dark:text-[#ef4444]'
      : orbState === 'LISTENING' || orbState === 'SPEAKING'
      ? 'text-[#dc2626] dark:text-[#ef4444]'
      : orbState === 'OFFLINE'
      ? 'text-zinc-500'
      : 'text-zinc-900 dark:text-zinc-100';

  const quickActions = [
    { label: 'Chat', icon: MessageSquare, onClick: () => onNavigate('chat') },
    { label: 'Screen Share', icon: Monitor, onClick: () => onNavigate('screen') },
    { label: 'Modes', icon: SlidersHorizontal, onClick: () => onNavigate('modes') },
    { label: 'History', icon: History, onClick: () => onNavigate('history') },
    { label: 'Settings', icon: Settings, onClick: () => onNavigate('settings') },
  ];

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-24 lg:pb-10 animate-tyranx-in">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Focal Stage: 700-Point Fibonacci Orb & Primary Voice Control */}
        <section className="lg:col-span-7 flex flex-col items-center text-center pt-2 lg:pt-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 shrink-0">
              <BrandLogo className="w-full h-full" alt="PRIME TYRANX logo" />
            </div>
            <div className="text-left">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                PRIME TYRANX
              </p>
              <button
                type="button"
                onClick={onOpenRename}
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-white leading-none hover:underline underline-offset-4 cursor-pointer"
                title="Click to rename active AI"
              >
                {aiName || activeMode.shortLabel}
              </button>
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
            <span>{activeMode.name}</span>
            <span aria-hidden="true">·</span>
            <span>{activeVoice}</span>
            <span aria-hidden="true">·</span>
            <span>{languageLabel(activeLanguage)}</span>
            {isWakeActive && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#dc2626] dark:text-[#ef4444]">Wake word ready</span>
              </>
            )}
          </div>

          {/* Dominant 700-point Fibonacci Dot-Sphere Orb */}
          <div className="mt-5 sm:mt-7 flex items-center justify-center">
            <div className="sm:hidden">
              <TyranxOrb
                state={orbState}
                audioLevel={audioLevel}
                theme={theme}
                size={252}
                onClick={isSpeaking ? onStopSpeaking : onToggleMic}
                ariaLabel={isSpeaking ? 'Stop AI speech' : isListening ? 'Stop listening' : 'Start voice input'}
              />
            </div>
            <div className="hidden sm:block">
              <TyranxOrb
                state={orbState}
                audioLevel={audioLevel}
                theme={theme}
                size={320}
                onClick={isSpeaking ? onStopSpeaking : onToggleMic}
                ariaLabel={isSpeaking ? 'Stop AI speech' : isListening ? 'Stop listening' : 'Start voice input'}
              />
            </div>
          </div>

          {/* Accurate Live Status Readout */}
          <div className="mt-3 min-h-[56px] flex flex-col items-center justify-center px-2">
            <div className={`font-mono text-xs tracking-[0.22em] font-medium ${statusColor}`}>
              {orbState}
            </div>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 max-w-md">
              {interimTranscript ? `"${interimTranscript}"` : errorText || statusCaption(orbState)}
            </p>
          </div>

          {/* Primary Voice Action Controls */}
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={onToggleMic}
              className={`min-h-[56px] px-7 rounded-2xl flex items-center justify-center gap-2.5 text-sm font-semibold transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap ${
                isListening
                  ? 'bg-[#dc2626] text-white shadow-lg shadow-[#dc2626]/25'
                  : 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 hover:opacity-90'
              }`}
            >
              {isListening ? (
                <>
                  <MicOff className="w-5 h-5" />
                  <span>Stop Listening</span>
                </>
              ) : (
                <>
                  <Mic className="w-5 h-5" />
                  <span>Speak to {aiName || 'TYRANX'}</span>
                </>
              )}
            </button>

            {isSpeaking && (
              <button
                type="button"
                onClick={onStopSpeaking}
                aria-label="Interrupt speech"
                className="min-h-[56px] px-4 rounded-2xl border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <Square className="w-4 h-4 fill-current" />
                <span>Stop</span>
              </button>
            )}
          </div>

          {/* Active Timers Row (real countdowns) */}
          {timers.length > 0 && (
            <div className="mt-6 w-full max-w-md space-y-2">
              {timers.map((timer) => {
                const remaining = timer.endsAt - nowTick;
                const finished = remaining <= 0;
                return (
                  <div
                    key={timer.id}
                    className={`flex items-center justify-between px-4 py-3 rounded-xl border ${
                      finished
                        ? 'border-[#dc2626] bg-[#dc2626]/10 text-[#dc2626] dark:text-[#ef4444]'
                        : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#101014]'
                    }`}
                  >
                    <div className="flex items-center gap-3 text-left">
                      <Volume2 className="w-4 h-4 shrink-0" />
                      <div>
                        <p className="text-xs font-medium">{timer.label}</p>
                        <p className="font-mono text-sm font-semibold tabular-nums">
                          {finished ? 'Time is up' : formatCountdown(remaining)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDismissTimer(timer.id)}
                      aria-label={`Dismiss ${timer.label}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Secondary Column: Quick Access, Suggested Prompts, Recent Activity */}
        <aside className="lg:col-span-5 space-y-8 lg:pt-8">
          {/* Quick Actions */}
          <div>
            <h2 className="font-display text-lg font-semibold tracking-wide text-zinc-900 dark:text-zinc-100 mb-3">
              Quick Access
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2.5">
              {quickActions.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={item.onClick}
                    className="min-h-[52px] px-4 rounded-xl bg-white dark:bg-[#101014] border border-zinc-200 dark:border-zinc-800/90 hover:border-zinc-400 dark:hover:border-zinc-600 flex items-center gap-3 text-sm font-medium text-zinc-800 dark:text-zinc-100 transition-colors cursor-pointer text-left"
                  >
                    <Icon className="w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Try Saying / Quick Commands */}
          <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800/80">
            <h2 className="font-display text-lg font-semibold tracking-wide text-zinc-900 dark:text-zinc-100 mb-3">
              Try a Command
            </h2>
            <div className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
              {[
                { label: 'Switch to Intelligent Mode', prompt: 'Switch to Intelligent Mode' },
                { label: 'Set a 5 minute timer', prompt: 'Set a 5 minute timer' },
                { label: 'Mera app install nahi ho raha — guide me', prompt: 'Mera app install nahi ho raha hai, step by step guide karo' },
                { label: 'Search latest Android security update', prompt: 'Search latest Android security update and share official links' },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => onQuickPrompt(item.prompt)}
                  className="w-full min-h-[48px] py-2.5 flex items-center justify-between gap-3 text-left text-sm text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <span>{item.label}</span>
                  <span className="text-zinc-400 shrink-0" aria-hidden="true">→</span>
                </button>
              ))}
            </div>
          </div>

          {/* Recent Conversation Preview */}
          <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800/80">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-semibold tracking-wide text-zinc-900 dark:text-zinc-100">
                Recent Conversation
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('chat')}
                className="text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
              >
                Open Chat
              </button>
            </div>

            {recentMessages.length === 0 ? (
              <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
                {isOnline
                  ? 'No messages yet in this thread. Speak to the orb or start typing in Chat.'
                  : 'You are currently offline. Local notes, timers, and saved chats remain accessible.'}
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentMessages.slice(-3).map((msg) => (
                  <button
                    key={msg.id}
                    type="button"
                    onClick={() => onNavigate('chat')}
                    className="w-full text-left p-3.5 rounded-xl bg-white dark:bg-[#101014] border border-zinc-200 dark:border-zinc-800/80 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                      <span>{msg.role === 'user' ? 'You' : msg.aiName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-sm text-zinc-800 dark:text-zinc-200 line-clamp-2">
                      {msg.text}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
