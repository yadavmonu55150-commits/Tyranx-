import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Mic,
  MicOff,
  Plus,
  RotateCcw,
  Send,
  Square,
  Volume2,
} from 'lucide-react';
import {
  ChatMessage,
  PersonalityMode,
} from '../types/tyranx';
import { SafeMarkdown } from './SafeMarkdown';

interface ChatViewProps {
  messages: ChatMessage[];
  conversationTitle: string;
  activeMode: PersonalityMode;
  aiName: string;
  isGenerating: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  isOnline: boolean;
  webSearchEnabled: boolean;
  interimTranscript: string;
  onSendMessage: (text: string) => void;
  onStopGeneration: () => void;
  onRetryMessage: (messageId: string) => void;
  onSpeakMessage: (text: string) => void;
  onStopSpeaking: () => void;
  onToggleMic: () => void;
  onToggleSearch: () => void;
  onNewChat: () => void;
  onOpenModes: () => void;
}

export const ChatView: React.FC<ChatViewProps> = ({
  messages,
  conversationTitle,
  activeMode,
  aiName,
  isGenerating,
  isListening,
  isSpeaking,
  isOnline,
  webSearchEnabled,
  interimTranscript,
  onSendMessage,
  onStopGeneration,
  onRetryMessage,
  onSpeakMessage,
  onStopSpeaking,
  onToggleMic,
  onToggleSearch,
  onNewChat,
  onOpenModes,
}) => {
  const [draft, setDraft] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isGenerating, messages[messages.length - 1]?.text]);

  useEffect(() => {
    if (interimTranscript) {
      setDraft(interimTranscript);
    }
  }, [interimTranscript]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || isGenerating) return;
    setDraft('');
    onSendMessage(cleaned);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-56px-68px)] lg:h-[calc(100dvh-56px)] max-w-4xl mx-auto w-full animate-tyranx-in">
      {/* Compact Chat Toolbar */}
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-zinc-200 dark:border-zinc-800/80 shrink-0">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
            {conversationTitle}
          </h2>
          <button
            type="button"
            onClick={onOpenModes}
            className="text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
          >
            {aiName || activeMode.shortLabel} · {activeMode.name}
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleSearch}
            className={`min-h-[40px] px-3 rounded-xl text-xs font-medium flex items-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
              webSearchEnabled
                ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-950 dark:border-white'
                : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
            title="Toggle Google Search grounding"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Search</span>
          </button>

          <button
            type="button"
            onClick={onNewChat}
            aria-label="Start new chat"
            className="min-h-[40px] min-w-[40px] rounded-xl border border-zinc-300 dark:border-zinc-700 flex items-center justify-center text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Messages */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
            <h3 className="font-display text-2xl font-bold text-zinc-900 dark:text-white">
              Start chatting with {aiName || activeMode.shortLabel}
            </h3>
            <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400 max-w-md leading-relaxed">
              Ask in Hindi, English, or Hinglish. Switch modes anytime without losing this conversation context.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2 max-w-lg">
              {[
                'Aaj ka weather ya tech news search karo',
                'Set a 2 minute timer',
                'Save a reminder to study at 7 PM',
                'Check my battery status',
              ].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onSendMessage(s)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#101014] text-xs text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors cursor-pointer"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400 mb-1 px-1">
                  <span>{isUser ? 'You' : msg.aiName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <div
                  className={`max-w-[90%] sm:max-w-[80%] rounded-2xl px-4 py-3 ${
                    isUser
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                      : msg.error
                      ? 'bg-[#dc2626]/10 border border-[#dc2626]/40 text-[#b91c1c] dark:text-[#fca5a5]'
                      : 'bg-white dark:bg-[#111115] border border-zinc-200 dark:border-zinc-800/90 text-zinc-900 dark:text-zinc-100'
                  }`}
                >
                  {isUser ? (
                    <p className="text-[15px] leading-relaxed whitespace-pre-wrap break-words">
                      {msg.text}
                    </p>
                  ) : msg.text ? (
                    <SafeMarkdown text={msg.text} />
                  ) : (
                    <p className="text-sm text-zinc-500">Thinking...</p>
                  )}

                  {/* Tool Action Cards */}
                  {msg.toolActions && msg.toolActions.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {msg.toolActions.map((card) => (
                        <div
                          key={card.id}
                          className="rounded-xl p-3 bg-zinc-100/90 dark:bg-[#18181d] border border-zinc-200 dark:border-zinc-700/70"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                                {card.title}
                              </p>
                              <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400 break-words">
                                {card.detail}
                              </p>
                            </div>
                            {card.status === 'confirm' && card.actionUrl && (
                              <a
                                href={card.actionUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="min-h-[36px] px-3 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-medium flex items-center gap-1.5 shrink-0"
                              >
                                <span>{card.actionLabel || 'Open'}</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Verified Search Citations */}
                  {msg.citations && msg.citations.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-zinc-200/80 dark:border-zinc-800 space-y-1.5">
                      <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                        Verified Sources
                      </p>
                      <div className="space-y-1.5">
                        {msg.citations.map((src) => {
                          let hostname = src.url;
                          try {
                            hostname = new URL(src.url).hostname.replace(/^www\./, '');
                          } catch {
                            // keep raw
                          }
                          return (
                            <a
                              key={src.url}
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-zinc-50 dark:bg-[#17171c] hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200/70 dark:border-zinc-800 transition-colors"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                                  {src.title || hostname}
                                </p>
                                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                                  {hostname}
                                </p>
                              </div>
                              <ExternalLink className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Message Action Row */}
                {!isUser && msg.text && (
                  <div className="flex items-center gap-1 mt-1 px-1">
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.id, msg.text)}
                      className="min-h-[36px] px-2 rounded-lg text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white flex items-center gap-1 cursor-pointer"
                      title="Copy message"
                    >
                      {copiedId === msg.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => (isSpeaking ? onStopSpeaking() : onSpeakMessage(msg.text))}
                      className="min-h-[36px] px-2 rounded-lg text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white flex items-center gap-1 cursor-pointer"
                      title="Read aloud"
                    >
                      {isSpeaking ? <Square className="w-3 h-3 fill-current" /> : <Volume2 className="w-3.5 h-3.5" />}
                      <span>{isSpeaking ? 'Stop' : 'Speak'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onRetryMessage(msg.id)}
                      className="min-h-[36px] px-2 rounded-lg text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white flex items-center gap-1 cursor-pointer"
                      title="Retry response"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Retry</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="px-3 sm:px-6 py-3 border-t border-zinc-200 dark:border-zinc-800/80 bg-[#fafafa] dark:bg-[#070708] shrink-0"
      >
        {!isOnline && (
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-2 px-1">
            Offline mode: AI chat needs internet, but local commands (timer, note, reminder, time) still work.
          </p>
        )}

        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={onToggleMic}
            aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
            className={`min-h-[48px] min-w-[48px] rounded-xl flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
              isListening
                ? 'bg-[#dc2626] text-white'
                : 'bg-zinc-200/80 dark:bg-[#141418] text-zinc-800 dark:text-zinc-200 hover:bg-zinc-300 dark:hover:bg-zinc-800'
            }`}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (draft.trim() && !isGenerating) {
                  const text = draft.trim();
                  setDraft('');
                  onSendMessage(text);
                }
              }
            }}
            rows={1}
            placeholder={
              isListening
                ? 'Listening...'
                : `Message ${aiName || activeMode.shortLabel} in Hindi, English, or Hinglish...`
            }
            className="flex-1 min-h-[48px] max-h-32 py-3 px-4 rounded-xl bg-white dark:bg-[#111115] border border-zinc-200 dark:border-zinc-800 text-[15px] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-200 resize-none"
          />

          {isGenerating ? (
            <button
              type="button"
              onClick={onStopGeneration}
              aria-label="Stop generation"
              className="min-h-[48px] min-w-[48px] rounded-xl bg-[#dc2626] text-white flex items-center justify-center hover:opacity-90 shrink-0 cursor-pointer"
            >
              <Square className="w-4 h-4 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Send message"
              className="min-h-[48px] min-w-[48px] rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 disabled:opacity-35 flex items-center justify-center hover:opacity-90 shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
