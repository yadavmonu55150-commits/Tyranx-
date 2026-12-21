import { ActiveTimer, NoteItem, PersonalityMode, ToolActionCard } from '../types/tyranx';

export interface ToolExecutionOutcome {
  handledDirectly: boolean;
  replyText?: string;
  switchModeId?: string;
  openRenameModal?: boolean;
  openScreenShare?: boolean;
  openSettings?: boolean;
  newVoice?: string;
  newTimer?: ActiveTimer;
  newNote?: NoteItem;
  toolCards: ToolActionCard[];
}

const VALID_VOICES = ['Aoede', 'Leda', 'Kore', 'Zephyr', 'Puck', 'Charon', 'Orus', 'Fenrir'];

export function detectModeSwitch(input: string, allModes: PersonalityMode[]): PersonalityMode | null {
  const lower = input.toLowerCase();
  const hasSwitchIntent =
    /\b(switch to|activate|enable|turn on|change to|mode on|karo|chalao|lagao|start)\b/.test(lower) ||
    lower.includes('mode');
  if (!hasSwitchIntent) return null;

  for (const mode of allModes) {
    const nameLower = mode.name.toLowerCase();
    const shortLower = mode.shortLabel.toLowerCase();
    if (lower.includes(nameLower) || (shortLower.length >= 3 && new RegExp(`\\b${escapeRegex(shortLower)}\\s*mode\\b`).test(lower))) {
      return mode;
    }
    if (hasSwitchIntent && shortLower.length >= 3 && new RegExp(`\\b${escapeRegex(shortLower)}\\b`).test(lower)) {
      return mode;
    }
  }
  return null;
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isSafeHttpUrl(raw: string): string | null {
  try {
    const candidate = raw.startsWith('http://') || raw.startsWith('https://') ? raw : `https://${raw}`;
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // invalid url
  }
  return null;
}

function parseTimerSeconds(text: string): number | null {
  const lower = text.toLowerCase();
  const match = lower.match(/(\d+)\s*(sec|secs|second|seconds|min|mins|minute|minutes|hour|hours|hr|hrs|ghanta|minute)/i);
  if (!match) return null;
  const value = Number(match[1]);
  if (!Number.isFinite(value) || value <= 0 || value > 86400) return null;
  const unit = match[2].toLowerCase();
  if (unit.startsWith('h') || unit.startsWith('gh')) return value * 3600;
  if (unit.startsWith('m')) return value * 60;
  return value;
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export async function runLocalToolCheck(
  rawInput: string,
  allModes: PersonalityMode[],
  isOnline: boolean
): Promise<ToolExecutionOutcome> {
  const text = rawInput.trim();
  const lower = text.toLowerCase();

  // 1. Rename AI command
  if (/\b(change|rename|edit|update)\b.*\b(ai\s*name|your\s*name|my\s*ai\s*name|naam)\b/i.test(lower)) {
    return {
      handledDirectly: true,
      openRenameModal: true,
      replyText: 'Opening the AI naming prompt so you can choose a new name.',
      toolCards: [
        {
          id: makeId('tool'),
          toolName: 'rename_ai',
          title: 'AI Naming',
          detail: 'Opened name configuration dialog for the active mode.',
          status: 'done',
        },
      ],
    };
  }

  // 2. Mode switching command
  const matchedMode = detectModeSwitch(text, allModes);
  if (matchedMode) {
    return {
      handledDirectly: true,
      switchModeId: matchedMode.id,
      replyText: `Switching to ${matchedMode.name}.`,
      toolCards: [
        {
          id: makeId('tool'),
          toolName: 'switch_mode',
          title: 'Mode Activated',
          detail: `Switched to ${matchedMode.name} without clearing your chat history.`,
          status: 'done',
        },
      ],
    };
  }

  // 3. Voice switching command
  if (/\b(change|set|switch)\b.*\bvoice\b/i.test(lower)) {
    const voiceMatch = VALID_VOICES.find((v) => new RegExp(`\\b${v.toLowerCase()}\\b`).test(lower));
    if (voiceMatch) {
      return {
        handledDirectly: true,
        newVoice: voiceMatch,
        replyText: `Voice changed to ${voiceMatch} for the current mode.`,
        toolCards: [
          {
            id: makeId('tool'),
            toolName: 'set_voice',
            title: 'Voice Updated',
            detail: `Active voice set to ${voiceMatch}.`,
            status: 'done',
          },
        ],
      };
    }
  }

  // 4. Screen share trigger
  if (/\b(share|start|open)\b.*\bscreen\b|\bscreen\s*share\b/i.test(lower)) {
    return {
      handledDirectly: true,
      openScreenShare: true,
      replyText: 'Opening Screen Share. You will be asked for permission before capturing.',
      toolCards: [
        {
          id: makeId('tool'),
          toolName: 'inspect_screen',
          title: 'Screen Share',
          detail: 'Opened guided screen troubleshooting view.',
          status: 'info',
        },
      ],
    };
  }

  // 5. Open Settings
  if (/^(open|show|go to)\s+settings\b/i.test(lower)) {
    return {
      handledDirectly: true,
      openSettings: true,
      replyText: 'Opening Settings.',
      toolCards: [
        {
          id: makeId('tool'),
          toolName: 'open_settings',
          title: 'Settings Opened',
          detail: 'Navigated to TYRANX Settings.',
          status: 'done',
        },
      ],
    };
  }

  // 6. Current time / date (works offline!)
  if (/\b(what time|current time|time kya|kitne baje|today'?s date|aaj ki date)\b/i.test(lower)) {
    const now = new Date();
    const formattedTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const formattedDate = now.toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    return {
      handledDirectly: true,
      replyText: `Current time is ${formattedTime} (${formattedDate}).`,
      toolCards: [
        {
          id: makeId('tool'),
          toolName: 'get_current_time',
          title: 'Current Time',
          detail: `${formattedTime} · ${formattedDate}`,
          status: 'done',
        },
      ],
    };
  }

  // 7. Battery status (real Browser Battery API where available)
  if (/\b(battery|charge|charging)\b/i.test(lower) && /\b(status|level|kitni|check|how much|percent|%)\b/i.test(lower)) {
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{ level: number; charging: boolean }>;
    };
    if (typeof nav.getBattery === 'function') {
      try {
        const battery = await nav.getBattery();
        const pct = Math.round(battery.level * 100);
        const stateText = battery.charging ? 'Charging' : 'On battery';
        return {
          handledDirectly: true,
          replyText: `Battery is at ${pct}% (${stateText}).`,
          toolCards: [
            {
              id: makeId('tool'),
              toolName: 'get_battery_status',
              title: 'Battery Status',
              detail: `${pct}% · ${stateText}`,
              status: 'done',
            },
          ],
        };
      } catch {
        // Fallback below
      }
    }
    return {
      handledDirectly: true,
      replyText: 'Your browser does not expose the Battery Status API on this device.',
      toolCards: [
        {
          id: makeId('tool'),
          toolName: 'get_battery_status',
          title: 'Battery API Unavailable',
          detail: 'This browser restricts battery level access for privacy. Check your Android status bar.',
          status: 'info',
        },
      ],
    };
  }

  // 8. Device information (real navigator metadata)
  if (/\b(device info|device information|phone info|my device|system info)\b/i.test(lower)) {
    const onlineText = isOnline ? 'Online' : 'Offline';
    const lang = navigator.language || 'Unknown';
    const cores = navigator.hardwareConcurrency ? `${navigator.hardwareConcurrency} cores` : 'Unknown CPU';
    const platform = navigator.platform || 'Unknown platform';
    const details = `${platform} · ${cores} · ${lang} · ${onlineText}`;
    return {
      handledDirectly: true,
      replyText: `Device info: ${details}.`,
      toolCards: [
        {
          id: makeId('tool'),
          toolName: 'get_device_information',
          title: 'Device Information',
          detail: details,
          status: 'done',
        },
      ],
    };
  }

  // 9. Set timer (real live countdown!)
  if (/\b(set|start|lagao)\b.*\btimer\b|\btimer\b.*\b(set|start|lagao)\b/i.test(lower)) {
    const secs = parseTimerSeconds(text);
    if (secs) {
      const label = secs >= 60 ? `${Math.round((secs / 60) * 10) / 10} min timer` : `${secs}s timer`;
      const timer: ActiveTimer = {
        id: makeId('timer'),
        label,
        totalSeconds: secs,
        endsAt: Date.now() + secs * 1000,
      };
      return {
        handledDirectly: true,
        newTimer: timer,
        replyText: `Started a ${label}. You'll see the countdown on the dashboard and hear a chime when it finishes.`,
        toolCards: [
          {
            id: makeId('tool'),
            toolName: 'set_timer',
            title: 'Timer Started',
            detail: `${label} · Ends at ${new Date(timer.endsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`,
            status: 'done',
          },
        ],
      };
    }
  }

  // 10. Create note or save reminder (works offline!)
  const noteMatch = text.match(/^(?:create|add|save|take)\s+(?:a\s+)?note\s*:?\s+(.+)$/i);
  if (noteMatch && noteMatch[1]) {
    const note: NoteItem = {
      id: makeId('note'),
      type: 'note',
      text: noteMatch[1].trim(),
      createdAt: Date.now(),
    };
    return {
      handledDirectly: true,
      newNote: note,
      replyText: `Saved note: "${note.text}". You can view it under History > Notes.`,
      toolCards: [
        {
          id: makeId('tool'),
          toolName: 'create_note',
          title: 'Note Saved',
          detail: note.text,
          status: 'done',
        },
      ],
    };
  }

  const reminderMatch = text.match(/^(?:remind me to|save (?:a )?reminder(?: to)?|set (?:a )?reminder(?: to)?)\s*:?\s+(.+)$/i);
  if (reminderMatch && reminderMatch[1]) {
    const note: NoteItem = {
      id: makeId('rem'),
      type: 'reminder',
      text: reminderMatch[1].trim(),
      createdAt: Date.now(),
    };
    return {
      handledDirectly: true,
      newNote: note,
      replyText: `Reminder saved: "${note.text}". You can review it under History > Notes.`,
      toolCards: [
        {
          id: makeId('tool'),
          toolName: 'save_reminder',
          title: 'Reminder Saved',
          detail: note.text,
          status: 'done',
        },
      ],
    };
  }

  // 11. Open URL (requires explicit user click confirmation per safety rules!)
  const urlMatch = text.match(/^(?:open|visit|go to)\s+(https?:\/\/\S+|[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(?:\/\S*)?)$/i);
  if (urlMatch && urlMatch[1]) {
    const safeUrl = isSafeHttpUrl(urlMatch[1]);
    if (safeUrl) {
      return {
        handledDirectly: true,
        replyText: `Please confirm to open ${safeUrl}. For safety, external links open only when you click the button.`,
        toolCards: [
          {
            id: makeId('tool'),
            toolName: 'open_url',
            title: 'Confirm External Link',
            detail: safeUrl,
            status: 'confirm',
            actionUrl: safeUrl,
            actionLabel: 'Open Link',
          },
        ],
      };
    }
  }

  // 12. Native Android-only system actions (honest disclosure — never fake success!)
  if (/\b(turn on|turn off|toggle)\s+(the\s+)?(flashlight|torch)\b/i.test(lower)) {
    return {
      handledDirectly: true,
      replyText: 'Flashlight control requires the native Android app with camera/torch permission. Web browsers cannot toggle the device flashlight.',
      toolCards: [
        {
          id: makeId('tool'),
          toolName: 'set_flashlight',
          title: 'Native Android Required',
          detail: 'Hardware flashlight control is not available inside a web browser or PWA.',
          status: 'info',
        },
      ],
    };
  }

  if (/\b(call|dial|phone)\s+[a-zA-Z]{2,}/i.test(lower) && /^(call|dial)\b/i.test(lower)) {
    return {
      handledDirectly: true,
      replyText: 'Direct contact calling requires the native Android dialer permission and explicit confirmation. It is not performed automatically from the web app.',
      toolCards: [
        {
          id: makeId('tool'),
          toolName: 'call_contact',
          title: 'Confirmation & Native App Required',
          detail: 'Automated calling is disabled for safety in the web/PWA build.',
          status: 'info',
        },
      ],
    };
  }

  return { handledDirectly: false, toolCards: [] };
}

export function playChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.16);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.46);
  } catch {
    // Ignore audio context autoplay errors
  }
}
