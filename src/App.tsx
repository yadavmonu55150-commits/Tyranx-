import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  History,
  Home,
  Menu,
  MessageSquare,
  Monitor,
  Moon,
  Settings,
  SlidersHorizontal,
  Sun,
  User,
  WifiOff,
  X,
} from 'lucide-react';
import { AccountView } from './components/AccountView';
import { BrandLogo } from './components/BrandLogo';
import { ChatView } from './components/ChatView';
import { DashboardView } from './components/DashboardView';
import { HistoryView } from './components/HistoryView';
import { ModesView } from './components/ModesView';
import { NameSetupModal } from './components/NameSetupModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ScreenShareView } from './components/ScreenShareView';
import { SettingsView } from './components/SettingsView';
import { SplashScreen } from './components/SplashScreen';
import { BUILT_IN_MODES } from './data/modes';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useVoiceEngine } from './hooks/useVoiceEngine';
import {
  ActiveTimer,
  AppSettings,
  ChatMessage,
  Citation,
  ConversationThread,
  CustomModeRecord,
  LanguageCode,
  LocalProfile,
  MemoryItem,
  ModeUserConfig,
  NavTab,
  NoteItem,
  OrbState,
  PersonalityMode,
  ProfileStore,
} from './types/tyranx';
import {
  createEmptyStore,
  createGuestProfile,
  deleteProfileStore,
  exportProfileDataJson,
  loadActiveProfileId,
  loadProfiles,
  loadProfileStore,
  saveActiveProfileId,
  saveProfiles,
  saveProfileStore,
} from './utils/storage';
import { playChime, runLocalToolCheck } from './utils/tools';

function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const isOnline = useOnlineStatus();

  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [profiles, setProfiles] = useState<LocalProfile[]>(() => loadProfiles());
  const [activeProfileId, setActiveProfileId] = useState<string>(() => loadActiveProfileId());
  const [store, setStore] = useState<ProfileStore>(() => loadProfileStore(loadActiveProfileId()));

  const [isGenerating, setIsGenerating] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);

  // Dynamic AI naming modal state
  const [namingTargetModeId, setNamingTargetModeId] = useState<string | null>(null);
  const [activateAfterNaming, setActivateAfterNaming] = useState(false);

  // Real live countdown timers
  const [timers, setTimers] = useState<ActiveTimer[]>([]);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const alertedTimersRef = useRef<Set<string>>(new Set());

  // Abort controller for stopping streaming AI requests
  const abortRef = useRef<AbortController | null>(null);

  // Persist profiles & store
  useEffect(() => {
    saveProfiles(profiles);
  }, [profiles]);

  useEffect(() => {
    saveActiveProfileId(activeProfileId);
  }, [activeProfileId]);

  useEffect(() => {
    saveProfileStore(activeProfileId, store);
  }, [activeProfileId, store]);

  // Apply dual theme class on <html>
  useEffect(() => {
    const html = document.documentElement;
    if (store.settings.theme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', store.settings.theme === 'dark' ? '#070708' : '#fafafa');
    }
  }, [store.settings.theme]);

  // Check backend health once on load
  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => setAiConfigured(Boolean(d.aiConfigured)))
      .catch(() => setAiConfigured(null));
  }, []);

  // Tick active timers every second
  useEffect(() => {
    if (timers.length === 0) return;
    const id = setInterval(() => {
      const now = Date.now();
      setNowTick(now);
      for (const t of timers) {
        if (now >= t.endsAt && !alertedTimersRef.current.has(t.id)) {
          alertedTimersRef.current.add(t.id);
          playChime();
        }
      }
    }, 500);
    return () => clearInterval(id);
  }, [timers]);

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) || profiles[0] || createGuestProfile(),
    [profiles, activeProfileId]
  );

  // Merge built-in + custom modes
  const allModes: PersonalityMode[] = useMemo(() => {
    const customMapped: PersonalityMode[] = store.customModes.map((cm) => ({
      id: cm.id,
      name: cm.modeName,
      shortLabel: cm.modeName.split(' ')[0] || cm.modeName,
      tagline: cm.personalityDescription.slice(0, 72),
      personalityDescription: cm.personalityDescription,
      defaultVoice: cm.voice,
      defaultLanguage: cm.language,
      defaultResponseLength: cm.responseLength,
      voiceStyleHint: 'Natural, expressive custom AI assistant',
      greetingTemplate: (aiName) =>
        cm.greeting || `Hello! I'm ${aiName}, ready to help in ${cm.modeName}.`,
      isCustom: true,
      customInstructions: cm.customInstructions,
    }));
    return [...BUILT_IN_MODES, ...customMapped];
  }, [store.customModes]);

  const activeMode = useMemo(
    () => allModes.find((m) => m.id === store.activeModeId) || allModes[0],
    [allModes, store.activeModeId]
  );

  const activeModeConfig: ModeUserConfig = useMemo(() => {
    return (
      store.modeConfigs[activeMode.id] || {
        aiName: activeMode.id === 'assistant' ? 'Alex' : '',
        configured: activeMode.id === 'assistant',
        voice: activeMode.defaultVoice,
        language: activeMode.defaultLanguage,
        responseLength: activeMode.defaultResponseLength,
        memoryEnabled: true,
      }
    );
  }, [store.modeConfigs, activeMode]);

  const activeAiName = activeModeConfig.aiName || activeMode.shortLabel;

  const activeConversation: ConversationThread = useMemo(() => {
    const found = store.conversations.find((c) => c.id === store.activeConversationId);
    return found || store.conversations[0];
  }, [store.conversations, store.activeConversationId]);

  const appendMessageToActive = useCallback((msg: ChatMessage) => {
    setStore((prev) => {
      const targetId = prev.activeConversationId;
      const conversations = prev.conversations.map((conv) => {
        if (conv.id !== targetId) return conv;
        const shouldAutoTitle =
          conv.messages.length === 0 && msg.role === 'user' && conv.title === 'New Conversation';
        return {
          ...conv,
          title: shouldAutoTitle ? msg.text.slice(0, 44) : conv.title,
          updatedAt: Date.now(),
          messages: [...conv.messages, msg],
        };
      });
      return { ...prev, conversations };
    });
  }, []);

  const updateMessageById = useCallback(
    (msgId: string, updater: (prev: ChatMessage) => ChatMessage) => {
      setStore((prev) => ({
        ...prev,
        conversations: prev.conversations.map((conv) =>
          conv.id === prev.activeConversationId
            ? {
                ...conv,
                updatedAt: Date.now(),
                messages: conv.messages.map((m) => (m.id === msgId ? updater(m) : m)),
              }
            : conv
        ),
      }));
    },
    []
  );

  // Ref holder to avoid circular reference with voice engine callback
  const handleSendRef = useRef<(text: string) => void>(() => {});
  const startVoiceAfterWakeRef = useRef<() => void>(() => {});

  const voice = useVoiceEngine({
    language: activeModeConfig.language,
    voiceId: activeModeConfig.voice,
    voiceSpeed: store.settings.voiceSpeed,
    voiceStyleHint: activeMode.voiceStyleHint,
    wakeWordEnabled: store.settings.wakeWordEnabled,
    noiseSuppression: store.settings.noiseSuppression,
    echoCancellation: store.settings.echoCancellation,
    autoGainControl: store.settings.autoGainControl,
    preferBrowserVoice: store.settings.preferBrowserVoice,
    isOnline,
    onFinalTranscript: (text) => {
      handleSendRef.current(text);
    },
    onWakeWordDetected: (trailingCommand) => {
      playChime();
      if (trailingCommand) {
        handleSendRef.current(trailingCommand);
      } else {
        startVoiceAfterWakeRef.current();
      }
    },
    onError: (msg) => {
      setRuntimeError(msg);
    },
  });

  startVoiceAfterWakeRef.current = () => {
    voice.startListening();
  };

  // Compute accurate OrbState
  const orbState: OrbState = useMemo(() => {
    if (voice.isListening) return 'LISTENING';
    if (voice.isSpeaking) return 'SPEAKING';
    if (isConnecting) return 'CONNECTING';
    if (isGenerating) return 'THINKING';
    if (runtimeError) return 'ERROR';
    if (!isOnline) return 'OFFLINE';
    return 'STANDBY';
  }, [voice.isListening, voice.isSpeaking, isConnecting, isGenerating, runtimeError, isOnline]);

  // Mode activation with mandatory first-time dynamic naming check (§4.1)
  const requestActivateMode = useCallback(
    (modeId: string) => {
      const mode = allModes.find((m) => m.id === modeId);
      if (!mode) return;
      const cfg = store.modeConfigs[modeId];
      if (!cfg || !cfg.configured || !cfg.aiName.trim()) {
        setNamingTargetModeId(modeId);
        setActivateAfterNaming(true);
        return;
      }
      setStore((prev) => ({ ...prev, activeModeId: modeId }));
      setRuntimeError(null);
      const greet = mode.greetingTemplate(cfg.aiName, cfg.language);
      appendMessageToActive({
        id: uid('msg'),
        role: 'assistant',
        text: greet,
        timestamp: Date.now(),
        modeId: mode.id,
        aiName: cfg.aiName,
      });
      if (store.settings.autoSpeakReplies) {
        voice.speakText(greet, {
          voice: cfg.voice,
          language: cfg.language,
          style: mode.voiceStyleHint,
        });
      }
    },
    [allModes, store.modeConfigs, store.settings.autoSpeakReplies, appendMessageToActive, voice]
  );

  const handleSaveAiName = useCallback(
    (newName: string) => {
      if (!namingTargetModeId) return;
      const mode = allModes.find((m) => m.id === namingTargetModeId);
      if (!mode) {
        setNamingTargetModeId(null);
        return;
      }
      const existingCfg = store.modeConfigs[mode.id] || {
        aiName: '',
        configured: false,
        voice: mode.defaultVoice,
        language: mode.defaultLanguage,
        responseLength: mode.defaultResponseLength,
        memoryEnabled: true,
      };
      const updatedCfg: ModeUserConfig = {
        ...existingCfg,
        aiName: newName,
        configured: true,
      };

      setStore((prev) => ({
        ...prev,
        activeModeId: activateAfterNaming ? mode.id : prev.activeModeId,
        modeConfigs: {
          ...prev.modeConfigs,
          [mode.id]: updatedCfg,
        },
      }));

      setNamingTargetModeId(null);
      setActivateAfterNaming(false);

      const intro = mode.greetingTemplate(newName, updatedCfg.language);
      appendMessageToActive({
        id: uid('msg'),
        role: 'assistant',
        text: intro,
        timestamp: Date.now(),
        modeId: mode.id,
        aiName: newName,
      });
      if (store.settings.autoSpeakReplies) {
        voice.speakText(intro, {
          voice: updatedCfg.voice,
          language: updatedCfg.language,
          style: mode.voiceStyleHint,
        });
      }
    },
    [
      namingTargetModeId,
      activateAfterNaming,
      allModes,
      store.modeConfigs,
      store.settings.autoSpeakReplies,
      appendMessageToActive,
      voice,
    ]
  );

  const handleStopGeneration = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setIsGenerating(false);
    setIsConnecting(false);
  }, []);

  // Main message pipeline: Local tools -> Server-side Gemini SSE streaming
  const handleSendMessage = useCallback(
    async (rawText: string, options?: { skipUserAppend?: boolean }) => {
      const text = rawText.trim();
      if (!text) return;

      setRuntimeError(null);
      voice.stopSpeaking();

      if (!options?.skipUserAppend) {
        appendMessageToActive({
          id: uid('user'),
          role: 'user',
          text,
          timestamp: Date.now(),
          modeId: activeMode.id,
          aiName: activeAiName,
        });
      }

      // 1. Run local direct tool check first (cheapest reliable tool rule §10!)
      const toolOutcome = await runLocalToolCheck(text, allModes, isOnline);
      if (toolOutcome.handledDirectly) {
        if (toolOutcome.newTimer) {
          setTimers((prev) => [...prev, toolOutcome.newTimer!]);
        }
        if (toolOutcome.newNote) {
          setStore((prev) => ({
            ...prev,
            notes: [toolOutcome.newNote!, ...prev.notes],
          }));
        }
        if (toolOutcome.newVoice) {
          setStore((prev) => ({
            ...prev,
            modeConfigs: {
              ...prev.modeConfigs,
              [activeMode.id]: {
                ...activeModeConfig,
                voice: toolOutcome.newVoice!,
              },
            },
          }));
        }
        if (toolOutcome.openRenameModal) {
          setNamingTargetModeId(activeMode.id);
          setActivateAfterNaming(false);
        }
        if (toolOutcome.openScreenShare) {
          setActiveTab('screen');
        }
        if (toolOutcome.openSettings) {
          setActiveTab('settings');
        }
        if (toolOutcome.switchModeId) {
          requestActivateMode(toolOutcome.switchModeId);
          return;
        }

        const reply = toolOutcome.replyText || 'Done.';
        appendMessageToActive({
          id: uid('asst'),
          role: 'assistant',
          text: reply,
          timestamp: Date.now(),
          modeId: activeMode.id,
          aiName: activeAiName,
          toolActions: toolOutcome.toolCards,
        });
        if (store.settings.autoSpeakReplies) {
          voice.speakText(reply);
        }
        return;
      }

      // 2. Check connectivity honestly before calling Gemini backend
      if (!isOnline) {
        const offlineMsg =
          'No internet connection. Online AI responses require connectivity, but timers, notes, reminders, and local chat history still work offline.';
        appendMessageToActive({
          id: uid('err'),
          role: 'assistant',
          text: offlineMsg,
          timestamp: Date.now(),
          modeId: activeMode.id,
          aiName: activeAiName,
          error: true,
        });
        return;
      }

      // 3. Stream from /api/chat (SSE)
      const assistantMsgId = uid('asst');
      appendMessageToActive({
        id: assistantMsgId,
        role: 'assistant',
        text: '',
        timestamp: Date.now(),
        modeId: activeMode.id,
        aiName: activeAiName,
      });

      setIsConnecting(true);
      setIsGenerating(true);

      const controller = new AbortController();
      abortRef.current = controller;

      const historyPayload = store.settings.sharedContextEnabled
        ? activeConversation.messages
            .filter((m) => !m.error && m.text.trim().length > 0)
            .slice(-14)
            .map((m) => ({ role: m.role, text: m.text }))
        : [];

      const memoryFacts =
        store.settings.memoryMasterEnabled && activeModeConfig.memoryEnabled
          ? store.memories.map((m) => `[${m.category}] ${m.text}`)
          : [];

      let accumulatedText = '';
      let receivedCitations: Citation[] = [];
      let hadError = false;

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            message: text,
            history: historyPayload,
            modeId: activeMode.id,
            modeLabel: activeMode.name,
            aiName: activeAiName,
            personalityDescription: activeMode.personalityDescription,
            language: activeModeConfig.language,
            responseLength: activeModeConfig.responseLength,
            customInstructions: activeMode.customInstructions,
            memoryFacts,
            enableSearch: store.settings.webSearchEnabled,
          }),
        });

        setIsConnecting(false);

        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          const msg = payload.error || `Server returned error ${res.status}.`;
          hadError = true;
          setRuntimeError(msg);
          updateMessageById(assistantMsgId, (prev) => ({
            ...prev,
            text: msg,
            error: true,
          }));
          return;
        }

        const reader = res.body?.getReader();
        if (!reader) {
          throw new Error('Streaming response body unavailable.');
        }

        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const chunks = buffer.split('\n\n');
          buffer = chunks.pop() || '';

          for (const chunk of chunks) {
            const lines = chunk.split('\n');
            let eventType = 'message';
            let dataRaw = '';
            for (const line of lines) {
              if (line.startsWith('event:')) eventType = line.slice(6).trim();
              else if (line.startsWith('data:')) dataRaw += line.slice(5).trim();
            }
            if (!dataRaw) continue;

            try {
              const parsed = JSON.parse(dataRaw);
              if (eventType === 'delta' && typeof parsed.text === 'string') {
                accumulatedText += parsed.text;
                updateMessageById(assistantMsgId, (prev) => ({
                  ...prev,
                  text: accumulatedText,
                }));
              } else if (eventType === 'citations' && Array.isArray(parsed.citations)) {
                receivedCitations = parsed.citations;
                updateMessageById(assistantMsgId, (prev) => ({
                  ...prev,
                  citations: receivedCitations,
                }));
              } else if (eventType === 'error') {
                hadError = true;
                const errMsg = parsed.message || 'AI generation failed.';
                setRuntimeError(errMsg);
                updateMessageById(assistantMsgId, (prev) => ({
                  ...prev,
                  text: accumulatedText ? `${accumulatedText}\n\n[${errMsg}]` : errMsg,
                  error: true,
                }));
              }
            } catch {
              // Skip malformed chunk
            }
          }
        }

        if (!hadError && accumulatedText && store.settings.autoSpeakReplies) {
          voice.speakText(accumulatedText);
        }
      } catch (err) {
        if ((err as Error).name === 'AbortError') {
          if (!accumulatedText) {
            updateMessageById(assistantMsgId, (prev) => ({
              ...prev,
              text: 'Generation stopped.',
            }));
          }
        } else {
          const msg = err instanceof Error ? err.message : 'Network error occurred.';
          setRuntimeError(msg);
          updateMessageById(assistantMsgId, (prev) => ({
            ...prev,
            text: msg,
            error: true,
          }));
        }
      } finally {
        setIsConnecting(false);
        setIsGenerating(false);
        abortRef.current = null;
      }
    },
    [
      voice,
      appendMessageToActive,
      activeMode,
      activeAiName,
      allModes,
      isOnline,
      activeModeConfig,
      requestActivateMode,
      store.settings.autoSpeakReplies,
      store.settings.sharedContextEnabled,
      store.settings.memoryMasterEnabled,
      store.settings.webSearchEnabled,
      store.memories,
      activeConversation.messages,
      updateMessageById,
    ]
  );

  handleSendRef.current = handleSendMessage;

  const handleRetryMessage = useCallback(
    (assistantMsgId: string) => {
      const idx = activeConversation.messages.findIndex((m) => m.id === assistantMsgId);
      if (idx <= 0) return;
      for (let i = idx - 1; i >= 0; i--) {
        if (activeConversation.messages[i].role === 'user') {
          handleSendMessage(activeConversation.messages[i].text, { skipUserAppend: true });
          return;
        }
      }
    },
    [activeConversation.messages, handleSendMessage]
  );

  const handleNewChat = useCallback(() => {
    const newId = uid('chat');
    setStore((prev) => {
      const updated = [
        {
          id: newId,
          title: 'New Conversation',
          createdAt: Date.now(),
          updatedAt: Date.now(),
          messages: [],
        },
        ...prev.conversations,
      ].slice(0, prev.settings.chatRetentionLimit);
      return {
        ...prev,
        activeConversationId: newId,
        conversations: updated,
      };
    });
    setActiveTab('chat');
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<AppSettings>) => {
    setStore((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const handleUpdateModeConfig = useCallback((modeId: string, patch: Partial<ModeUserConfig>) => {
    setStore((prev) => {
      const mode = allModes.find((m) => m.id === modeId);
      const base = prev.modeConfigs[modeId] || {
        aiName: '',
        configured: false,
        voice: mode?.defaultVoice || 'Kore',
        language: mode?.defaultLanguage || 'auto',
        responseLength: mode?.defaultResponseLength || 'balanced',
        memoryEnabled: true,
      };
      return {
        ...prev,
        modeConfigs: {
          ...prev.modeConfigs,
          [modeId]: { ...base, ...patch },
        },
      };
    });
  }, [allModes]);

  const handleSaveCustomMode = useCallback(
    (payload: Omit<CustomModeRecord, 'id' | 'createdAt'>, editId?: string) => {
      const id = editId || uid('custom');
      setStore((prev) => {
        const exists = prev.customModes.some((c) => c.id === id);
        const nextCustomModes = exists
          ? prev.customModes.map((c) => (c.id === id ? { ...c, ...payload } : c))
          : [{ id, createdAt: Date.now(), ...payload }, ...prev.customModes];
        return {
          ...prev,
          customModes: nextCustomModes,
          modeConfigs: {
            ...prev.modeConfigs,
            [id]: {
              aiName: payload.aiName,
              configured: Boolean(payload.aiName.trim()),
              voice: payload.voice,
              language: payload.language,
              responseLength: payload.responseLength,
              memoryEnabled: true,
            },
          },
        };
      });
    },
    []
  );

  const handleDeleteCustomMode = useCallback((id: string) => {
    setStore((prev) => {
      const nextModeConfigs = { ...prev.modeConfigs };
      delete nextModeConfigs[id];
      return {
        ...prev,
        activeModeId: prev.activeModeId === id ? 'assistant' : prev.activeModeId,
        customModes: prev.customModes.filter((c) => c.id !== id),
        modeConfigs: nextModeConfigs,
      };
    });
  }, []);

  const handleSwitchProfile = useCallback((id: string) => {
    voice.stopListening();
    voice.stopSpeaking();
    setActiveProfileId(id);
    setStore(loadProfileStore(id));
    setTimers([]);
    setRuntimeError(null);
  }, [voice]);

  const handleCreateProfile = useCallback((displayName: string) => {
    const newProfile: LocalProfile = {
      id: uid('profile'),
      displayName,
      email: 'Isolated local profile',
      isGuest: false,
      createdAt: Date.now(),
    };
    setProfiles((prev) => [...prev, newProfile]);
    handleSwitchProfile(newProfile.id);
  }, [handleSwitchProfile]);

  const handleDeleteActiveProfile = useCallback(() => {
    deleteProfileStore(activeProfileId);
    if (profiles.length <= 1) {
      const freshGuest = createGuestProfile();
      setProfiles([freshGuest]);
      setActiveProfileId(freshGuest.id);
      setStore(createEmptyStore());
      return;
    }
    const remaining = profiles.filter((p) => p.id !== activeProfileId);
    const next = remaining[0];
    setProfiles(remaining);
    setActiveProfileId(next.id);
    setStore(loadProfileStore(next.id));
  }, [activeProfileId, profiles]);

  const handlePreviewVoice = useCallback(
    (voiceId: string, language: LanguageCode, style: string) => {
      const sample =
        language === 'hi'
          ? 'नमस्ते! यह टायरैक्स वॉइस प्रीव्यू है।'
          : language === 'hinglish'
          ? 'Hi! Main TYRANX hoon. Yeh voice preview kaisi lag rahi hai?'
          : `Hello! I'm using the ${voiceId} voice in TYRANX.`;
      voice.speakText(sample, { voice: voiceId, language, style });
    },
    [voice]
  );

  const toggleTheme = useCallback(() => {
    handleUpdateSettings({ theme: store.settings.theme === 'dark' ? 'light' : 'dark' });
  }, [handleUpdateSettings, store.settings.theme]);

  const navItems: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'chat', label: 'Chat', icon: MessageSquare },
    { id: 'modes', label: 'Modes', icon: SlidersHorizontal },
    { id: 'screen', label: 'Screen Share', icon: Monitor },
    { id: 'history', label: 'History', icon: History },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'account', label: 'Account', icon: User },
  ];

  const namingTargetMode = namingTargetModeId
    ? allModes.find((m) => m.id === namingTargetModeId) || null
    : null;

  return (
    <div className="min-h-[100dvh] bg-[#fafafa] text-[#09090b] dark:bg-[#070708] dark:text-[#f4f4f5] flex flex-col lg:flex-row transition-colors duration-150">
      {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}

      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:fixed lg:inset-y-0 lg:left-0 bg-white dark:bg-[#0b0b0e] border-r border-zinc-200 dark:border-zinc-800/80 z-30">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-zinc-200 dark:border-zinc-800/80">
          <div className="w-9 h-9 shrink-0">
            <BrandLogo className="w-full h-full" alt="PRIME TYRANX logo" />
          </div>
          <span className="font-display text-2xl font-bold tracking-[0.12em] text-zinc-900 dark:text-white">
            TYRANX
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-zinc-200 dark:border-zinc-800/80 space-y-2.5">
          <PWAInstallButton />
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full min-h-[42px] px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <span>{store.settings.theme === 'dark' ? 'Black Theme' : 'White Theme'}</span>
            {store.settings.theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
          <p className="text-[11px] text-zinc-500 px-1 truncate">
            {activeProfile.displayName} · {isOnline ? (aiConfigured === false ? 'Key missing' : 'Online') : 'Offline'}
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-[100dvh] w-full">
        {/* Compact Top Bar */}
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 bg-[#fafafa]/90 dark:bg-[#070708]/90 backdrop-blur-md border-b border-zinc-200/80 dark:border-zinc-800/70 pt-safe">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 lg:hidden shrink-0">
              <BrandLogo className="w-full h-full" alt="PRIME TYRANX logo" />
            </div>
            <span className="font-display text-xl font-bold tracking-[0.12em] text-zinc-900 dark:text-white whitespace-nowrap shrink-0 lg:hidden">
              TYRANX
            </span>
            <span className="hidden lg:inline text-sm font-medium text-zinc-500 dark:text-zinc-400 truncate">
              {navItems.find((n) => n.id === activeTab)?.label}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isOnline && (
              <span className="text-xs font-medium text-[#dc2626] flex items-center gap-1 whitespace-nowrap">
                <WifiOff className="w-3.5 h-3.5" />
                <span>Offline</span>
              </span>
            )}
            <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums whitespace-nowrap hidden sm:inline">
              {orbState}
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle black or white theme"
              className="lg:hidden min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 cursor-pointer"
            >
              {store.settings.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Active View */}
        <main className="flex-1 w-full">
          {activeTab === 'home' && (
            <DashboardView
              activeMode={activeMode}
              aiName={activeAiName}
              activeVoice={activeModeConfig.voice}
              activeLanguage={activeModeConfig.language}
              orbState={orbState}
              audioLevel={voice.audioLevel}
              theme={store.settings.theme}
              isOnline={isOnline}
              isListening={voice.isListening}
              isSpeaking={voice.isSpeaking}
              isWakeActive={voice.isWakeActive}
              interimTranscript={voice.interimTranscript}
              errorText={runtimeError || voice.ttsNotice}
              timers={timers}
              nowTick={nowTick}
              recentMessages={activeConversation.messages}
              onToggleMic={() => {
                setRuntimeError(null);
                if (voice.isListening) voice.stopListening();
                else voice.startListening();
              }}
              onStopSpeaking={voice.stopSpeaking}
              onNavigate={setActiveTab}
              onDismissTimer={(id) => {
                alertedTimersRef.current.delete(id);
                setTimers((prev) => prev.filter((t) => t.id !== id));
              }}
              onOpenRename={() => {
                setNamingTargetModeId(activeMode.id);
                setActivateAfterNaming(false);
              }}
              onQuickPrompt={(prompt) => {
                setActiveTab('chat');
                handleSendMessage(prompt);
              }}
            />
          )}

          {activeTab === 'chat' && (
            <ChatView
              messages={activeConversation.messages}
              conversationTitle={activeConversation.title}
              activeMode={activeMode}
              aiName={activeAiName}
              isGenerating={isGenerating}
              isListening={voice.isListening}
              isSpeaking={voice.isSpeaking}
              isOnline={isOnline}
              webSearchEnabled={store.settings.webSearchEnabled}
              interimTranscript={voice.interimTranscript}
              onSendMessage={handleSendMessage}
              onStopGeneration={handleStopGeneration}
              onRetryMessage={handleRetryMessage}
              onSpeakMessage={(t) => voice.speakText(t)}
              onStopSpeaking={voice.stopSpeaking}
              onToggleMic={() => {
                if (voice.isListening) voice.stopListening();
                else voice.startListening();
              }}
              onToggleSearch={() =>
                handleUpdateSettings({ webSearchEnabled: !store.settings.webSearchEnabled })
              }
              onNewChat={handleNewChat}
              onOpenModes={() => setActiveTab('modes')}
            />
          )}

          {activeTab === 'modes' && (
            <ModesView
              allModes={allModes}
              activeModeId={activeMode.id}
              modeConfigs={store.modeConfigs}
              customModes={store.customModes}
              onActivateMode={requestActivateMode}
              onUpdateModeConfig={handleUpdateModeConfig}
              onOpenRename={(id) => {
                setNamingTargetModeId(id);
                setActivateAfterNaming(false);
              }}
              onPreviewVoice={handlePreviewVoice}
              onSaveCustomMode={handleSaveCustomMode}
              onDeleteCustomMode={handleDeleteCustomMode}
            />
          )}

          {activeTab === 'screen' && (
            <ScreenShareView
              aiName={activeAiName}
              language={activeModeConfig.language}
              isOnline={isOnline}
              onSpeakText={(t) => voice.speakText(t)}
              onAnalysisComplete={(q, a) => {
                appendMessageToActive({
                  id: uid('user'),
                  role: 'user',
                  text: `[Screen Share] ${q}`,
                  timestamp: Date.now(),
                  modeId: activeMode.id,
                  aiName: activeAiName,
                });
                appendMessageToActive({
                  id: uid('asst'),
                  role: 'assistant',
                  text: a,
                  timestamp: Date.now(),
                  modeId: activeMode.id,
                  aiName: activeAiName,
                });
              }}
            />
          )}

          {activeTab === 'history' && (
            <HistoryView
              conversations={store.conversations}
              activeConversationId={activeConversation.id}
              memories={store.memories}
              memoryEnabled={store.settings.memoryMasterEnabled}
              notes={store.notes}
              onOpenConversation={(id) => {
                setStore((prev) => ({ ...prev, activeConversationId: id }));
                setActiveTab('chat');
              }}
              onRenameConversation={(id, title) =>
                setStore((prev) => ({
                  ...prev,
                  conversations: prev.conversations.map((c) =>
                    c.id === id ? { ...c, title } : c
                  ),
                }))
              }
              onDeleteConversation={(id) =>
                setStore((prev) => {
                  const remaining = prev.conversations.filter((c) => c.id !== id);
                  if (remaining.length === 0) {
                    const freshId = uid('chat');
                    return {
                      ...prev,
                      activeConversationId: freshId,
                      conversations: [
                        {
                          id: freshId,
                          title: 'New Conversation',
                          createdAt: Date.now(),
                          updatedAt: Date.now(),
                          messages: [],
                        },
                      ],
                    };
                  }
                  return {
                    ...prev,
                    activeConversationId:
                      prev.activeConversationId === id ? remaining[0].id : prev.activeConversationId,
                    conversations: remaining,
                  };
                })
              }
              onDeleteAllConversations={() => {
                const freshId = uid('chat');
                setStore((prev) => ({
                  ...prev,
                  activeConversationId: freshId,
                  conversations: [
                    {
                      id: freshId,
                      title: 'New Conversation',
                      createdAt: Date.now(),
                      updatedAt: Date.now(),
                      messages: [],
                    },
                  ],
                }));
              }}
              onAddMemory={(category, text) =>
                setStore((prev) => ({
                  ...prev,
                  memories: [{ id: uid('mem'), category, text, updatedAt: Date.now() }, ...prev.memories],
                }))
              }
              onEditMemory={(id, text) =>
                setStore((prev) => ({
                  ...prev,
                  memories: prev.memories.map((m) =>
                    m.id === id ? { ...m, text, updatedAt: Date.now() } : m
                  ),
                }))
              }
              onDeleteMemory={(id) =>
                setStore((prev) => ({
                  ...prev,
                  memories: prev.memories.filter((m) => m.id !== id),
                }))
              }
              onClearMemories={() => setStore((prev) => ({ ...prev, memories: [] }))}
              onToggleMemoryEnabled={(val) => handleUpdateSettings({ memoryMasterEnabled: val })}
              onAddNote={(type, text) =>
                setStore((prev) => ({
                  ...prev,
                  notes: [{ id: uid('note'), type, text, createdAt: Date.now() }, ...prev.notes],
                }))
              }
              onToggleNoteDone={(id) =>
                setStore((prev) => ({
                  ...prev,
                  notes: prev.notes.map((n) => (n.id === id ? { ...n, done: !n.done } : n)),
                }))
              }
              onDeleteNote={(id) =>
                setStore((prev) => ({
                  ...prev,
                  notes: prev.notes.filter((n) => n.id !== id),
                }))
              }
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={store.settings}
              activeMode={activeMode}
              activeModeConfig={activeModeConfig}
              supportsSpeechRecognition={voice.supportsSpeechRecognition}
              onUpdateSettings={handleUpdateSettings}
              onUpdateModeConfig={(patch) => handleUpdateModeConfig(activeMode.id, patch)}
              onOpenRename={() => {
                setNamingTargetModeId(activeMode.id);
                setActivateAfterNaming(false);
              }}
              onPreviewVoice={handlePreviewVoice}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'account' && (
            <AccountView
              profiles={profiles}
              activeProfile={activeProfile}
              onSwitchProfile={handleSwitchProfile}
              onCreateProfile={handleCreateProfile}
              onExportData={() => exportProfileDataJson(activeProfile, store)}
              onDeleteActiveProfile={handleDeleteActiveProfile}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0b0b0e]/95 backdrop-blur-md border-t border-zinc-200 dark:border-zinc-800/80 pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {[
            { id: 'home' as NavTab, label: 'Home', icon: Home },
            { id: 'chat' as NavTab, label: 'Chat', icon: MessageSquare },
            { id: 'modes' as NavTab, label: 'Modes', icon: SlidersHorizontal },
            { id: 'screen' as NavTab, label: 'Screen', icon: Monitor },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex flex-col items-center justify-center min-h-[48px] transition-colors cursor-pointer ${
                  active
                    ? 'text-[#dc2626] dark:text-[#ef4444]'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium mt-1">{item.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className={`flex flex-col items-center justify-center min-h-[48px] transition-colors cursor-pointer ${
              mobileMenuOpen || ['history', 'settings', 'account'].includes(activeTab)
                ? 'text-[#dc2626] dark:text-[#ef4444]'
                : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            <Menu className="w-5 h-5" />
            <span className="text-[10px] font-medium mt-1">More</span>
          </button>
        </div>
      </nav>

      {/* Mobile "More" Bottom Sheet */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl bg-white dark:bg-[#111114] border-t border-zinc-200 dark:border-zinc-800 p-5 pb-safe space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700 mx-auto mb-3" />
            <div className="flex items-center justify-between pb-2">
              <span className="font-display text-lg font-bold">More</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-zinc-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {[
              { id: 'history' as NavTab, label: 'History, Memory & Notes', icon: History },
              { id: 'settings' as NavTab, label: 'Settings & About TYRANX', icon: Settings },
              { id: 'account' as NavTab, label: 'Account & Guest Mode', icon: User },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className="w-full min-h-[52px] px-4 rounded-xl flex items-center gap-3 text-sm font-medium text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <Icon className="w-5 h-5 text-zinc-500" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <div className="pt-2">
              <PWAInstallButton />
            </div>
          </div>
        </div>
      )}

      {/* Dynamic AI Naming System Modal */}
      <NameSetupModal
        mode={namingTargetMode}
        initialName={namingTargetMode ? store.modeConfigs[namingTargetMode.id]?.aiName || '' : ''}
        isOpen={Boolean(namingTargetMode)}
        onSave={handleSaveAiName}
        onCancel={() => {
          setNamingTargetModeId(null);
          setActivateAfterNaming(false);
        }}
      />
    </div>
  );
}
