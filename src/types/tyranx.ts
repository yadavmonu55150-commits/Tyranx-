export type OrbState =
  | 'STANDBY'
  | 'LISTENING'
  | 'THINKING'
  | 'SPEAKING'
  | 'CONNECTING'
  | 'OFFLINE'
  | 'ERROR';

export type NavTab =
  | 'home'
  | 'chat'
  | 'modes'
  | 'screen'
  | 'history'
  | 'settings'
  | 'account';

export type LanguageCode = 'auto' | 'en' | 'hi' | 'hinglish';

export type ResponseLength = 'short' | 'balanced' | 'detailed';

export type ThemeMode = 'dark' | 'light';

export type BuiltInModeId =
  | 'girlfriend'
  | 'boyfriend'
  | 'assistant'
  | 'intelligent'
  | 'son'
  | 'father';

export interface VoiceOption {
  id: string;
  label: string;
  style: string;
  presentation: string;
  recommended: string[];
}

export interface PersonalityMode {
  id: string;
  name: string;
  shortLabel: string;
  tagline: string;
  personalityDescription: string;
  defaultVoice: string;
  defaultLanguage: LanguageCode;
  defaultResponseLength: ResponseLength;
  voiceStyleHint: string;
  greetingTemplate: (aiName: string, lang: LanguageCode) => string;
  safetyNote?: string;
  isCustom?: boolean;
  customInstructions?: string;
}

export interface ModeUserConfig {
  aiName: string;
  configured: boolean;
  voice: string;
  language: LanguageCode;
  responseLength: ResponseLength;
  memoryEnabled: boolean;
  greetingOverride?: string;
  customInstructions?: string;
}

export interface CustomModeRecord {
  id: string;
  modeName: string;
  aiName: string;
  personalityDescription: string;
  voice: string;
  language: LanguageCode;
  responseLength: ResponseLength;
  greeting: string;
  customInstructions: string;
  createdAt: number;
}

export interface Citation {
  url: string;
  title?: string;
}

export interface ToolActionCard {
  id: string;
  toolName: string;
  title: string;
  detail: string;
  status: 'done' | 'confirm' | 'info' | 'error';
  actionUrl?: string;
  actionLabel?: string;
  confirmed?: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
  modeId: string;
  aiName: string;
  citations?: Citation[];
  toolActions?: ToolActionCard[];
  error?: boolean;
}

export interface ConversationThread {
  id: string;
  title: string;
  updatedAt: number;
  createdAt: number;
  messages: ChatMessage[];
}

export interface MemoryItem {
  id: string;
  category: 'language' | 'style' | 'interest' | 'mode' | 'preference';
  text: string;
  updatedAt: number;
}

export interface NoteItem {
  id: string;
  text: string;
  createdAt: number;
  type: 'note' | 'reminder';
  dueText?: string;
  done?: boolean;
}

export interface ActiveTimer {
  id: string;
  label: string;
  endsAt: number;
  totalSeconds: number;
  ringing?: boolean;
}

export interface AppSettings {
  theme: ThemeMode;
  globalLanguage: LanguageCode;
  voiceSpeed: number;
  autoSpeakReplies: boolean;
  wakeWordEnabled: boolean;
  noiseSuppression: boolean;
  echoCancellation: boolean;
  autoGainControl: boolean;
  webSearchEnabled: boolean;
  sharedContextEnabled: boolean;
  memoryMasterEnabled: boolean;
  notificationsEnabled: boolean;
  screenShareNoticeAccepted: boolean;
  chatRetentionLimit: number;
  preferBrowserVoice: boolean;
}

export interface LocalProfile {
  id: string;
  displayName: string;
  email: string;
  isGuest: boolean;
  createdAt: number;
}

export interface ProfileStore {
  activeConversationId: string;
  activeModeId: string;
  conversations: ConversationThread[];
  modeConfigs: Record<string, ModeUserConfig>;
  customModes: CustomModeRecord[];
  memories: MemoryItem[];
  notes: NoteItem[];
  settings: AppSettings;
}
