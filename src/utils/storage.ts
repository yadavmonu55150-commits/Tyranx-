import { createDefaultModeConfigs } from '../data/modes';
import { AppSettings, LocalProfile, ProfileStore } from '../types/tyranx';

const PROFILES_KEY = 'tyranx_profiles_v1';
const ACTIVE_PROFILE_KEY = 'tyranx_active_profile_v1';
const STORE_PREFIX = 'tyranx_store_v1_';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  globalLanguage: 'auto',
  voiceSpeed: 1.0,
  autoSpeakReplies: true,
  wakeWordEnabled: false,
  noiseSuppression: true,
  echoCancellation: true,
  autoGainControl: true,
  webSearchEnabled: true,
  sharedContextEnabled: true,
  memoryMasterEnabled: true,
  notificationsEnabled: false,
  screenShareNoticeAccepted: false,
  chatRetentionLimit: 50,
  preferBrowserVoice: false,
};

export function createGuestProfile(): LocalProfile {
  return {
    id: 'guest',
    displayName: 'Guest User',
    email: 'Local device storage only',
    isGuest: true,
    createdAt: Date.now(),
  };
}

export function createEmptyStore(): ProfileStore {
  const firstId = `chat_${Date.now()}`;
  return {
    activeConversationId: firstId,
    activeModeId: 'assistant',
    conversations: [
      {
        id: firstId,
        title: 'New Conversation',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        messages: [],
      },
    ],
    modeConfigs: createDefaultModeConfigs(),
    customModes: [],
    memories: [],
    notes: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function loadProfiles(): LocalProfile[] {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (!raw) return [createGuestProfile()];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // Ignore storage read errors
  }
  return [createGuestProfile()];
}

export function saveProfiles(profiles: LocalProfile[]): void {
  try {
    localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
  } catch {
    // Ignore quota errors
  }
}

export function loadActiveProfileId(): string {
  try {
    return localStorage.getItem(ACTIVE_PROFILE_KEY) || 'guest';
  } catch {
    return 'guest';
  }
}

export function saveActiveProfileId(profileId: string): void {
  try {
    localStorage.setItem(ACTIVE_PROFILE_KEY, profileId);
  } catch {
    // Ignore
  }
}

export function loadProfileStore(profileId: string): ProfileStore {
  try {
    const raw = localStorage.getItem(`${STORE_PREFIX}${profileId}`);
    if (!raw) return createEmptyStore();
    const parsed = JSON.parse(raw) as Partial<ProfileStore>;
    const defaults = createEmptyStore();
    return {
      activeConversationId: parsed.activeConversationId || defaults.activeConversationId,
      activeModeId: parsed.activeModeId || 'assistant',
      conversations:
        Array.isArray(parsed.conversations) && parsed.conversations.length > 0
          ? parsed.conversations
          : defaults.conversations,
      modeConfigs: {
        ...createDefaultModeConfigs(),
        ...(parsed.modeConfigs || {}),
      },
      customModes: Array.isArray(parsed.customModes) ? parsed.customModes : [],
      memories: Array.isArray(parsed.memories) ? parsed.memories : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
      },
    };
  } catch {
    return createEmptyStore();
  }
}

export function saveProfileStore(profileId: string, store: ProfileStore): void {
  try {
    localStorage.setItem(`${STORE_PREFIX}${profileId}`, JSON.stringify(store));
  } catch {
    // Ignore quota errors
  }
}

export function deleteProfileStore(profileId: string): void {
  try {
    localStorage.removeItem(`${STORE_PREFIX}${profileId}`);
  } catch {
    // Ignore
  }
}

export function exportProfileDataJson(profile: LocalProfile, store: ProfileStore): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'TYRANX',
    profile,
    data: store,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tyranx-backup-${profile.id}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
