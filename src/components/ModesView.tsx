import React, { useState } from 'react';
import { Check, Edit3, Play, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { languageLabel, VOICE_OPTIONS } from '../data/modes';
import {
  CustomModeRecord,
  LanguageCode,
  ModeUserConfig,
  PersonalityMode,
  ResponseLength,
} from '../types/tyranx';

interface ModesViewProps {
  allModes: PersonalityMode[];
  activeModeId: string;
  modeConfigs: Record<string, ModeUserConfig>;
  customModes: CustomModeRecord[];
  onActivateMode: (modeId: string) => void;
  onUpdateModeConfig: (modeId: string, patch: Partial<ModeUserConfig>) => void;
  onOpenRename: (modeId: string) => void;
  onPreviewVoice: (voiceId: string, language: LanguageCode, style: string) => void;
  onSaveCustomMode: (mode: Omit<CustomModeRecord, 'id' | 'createdAt'>, editId?: string) => void;
  onDeleteCustomMode: (id: string) => void;
}

export const ModesView: React.FC<ModesViewProps> = ({
  allModes,
  activeModeId,
  modeConfigs,
  customModes,
  onActivateMode,
  onUpdateModeConfig,
  onOpenRename,
  onPreviewVoice,
  onSaveCustomMode,
  onDeleteCustomMode,
}) => {
  const [selectedConfigId, setSelectedConfigId] = useState<string>(activeModeId);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [editingCustomId, setEditingCustomId] = useState<string | undefined>(undefined);

  const [formModeName, setFormModeName] = useState('');
  const [formAiName, setFormAiName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formVoice, setFormVoice] = useState('Kore');
  const [formLang, setFormLang] = useState<LanguageCode>('hinglish');
  const [formLen, setFormLen] = useState<ResponseLength>('balanced');
  const [formGreeting, setFormGreeting] = useState('');
  const [formInstructions, setFormInstructions] = useState('');

  const selectedMode = allModes.find((m) => m.id === selectedConfigId) || allModes[0];
  const selectedConfig: ModeUserConfig = modeConfigs[selectedMode.id] || {
    aiName: '',
    configured: false,
    voice: selectedMode.defaultVoice,
    language: selectedMode.defaultLanguage,
    responseLength: selectedMode.defaultResponseLength,
    memoryEnabled: true,
  };

  const openCreateCustom = () => {
    setEditingCustomId(undefined);
    setFormModeName('');
    setFormAiName('');
    setFormDesc('Friendly, clear, and helpful custom companion.');
    setFormVoice('Kore');
    setFormLang('hinglish');
    setFormLen('balanced');
    setFormGreeting('');
    setFormInstructions('');
    setShowCustomForm(true);
  };

  const openEditCustom = (cm: CustomModeRecord) => {
    setEditingCustomId(cm.id);
    setFormModeName(cm.modeName);
    setFormAiName(cm.aiName);
    setFormDesc(cm.personalityDescription);
    setFormVoice(cm.voice);
    setFormLang(cm.language);
    setFormLen(cm.responseLength);
    setFormGreeting(cm.greeting);
    setFormInstructions(cm.customInstructions);
    setShowCustomForm(true);
  };

  const handleSaveCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formModeName.trim()) return;
    onSaveCustomMode(
      {
        modeName: formModeName.trim(),
        aiName: formAiName.trim(),
        personalityDescription: formDesc.trim() || 'Helpful custom AI personality.',
        voice: formVoice,
        language: formLang,
        responseLength: formLen,
        greeting: formGreeting.trim(),
        customInstructions: formInstructions.trim(),
      },
      editingCustomId
    );
    setShowCustomForm(false);
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:pb-12 animate-tyranx-in">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800/80">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
            Personality Modes
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Configure an independent name, voice, language, and style for each mode without losing chat history.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateCustom}
          className="min-h-[44px] px-4 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-sm font-semibold flex items-center gap-2 hover:opacity-90 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>New Custom Mode</span>
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Mode Cards */}
        <div className="lg:col-span-6 space-y-2.5">
          {allModes.map((mode) => {
            const isActive = mode.id === activeModeId;
            const isSelected = mode.id === selectedMode.id;
            const cfg = modeConfigs[mode.id];
            const aiLabel = cfg?.aiName || 'Name not set';

            return (
              <div
                key={mode.id}
                onClick={() => setSelectedConfigId(mode.id)}
                className={`p-4 rounded-2xl border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-white dark:bg-[#131318] border-zinc-900 dark:border-zinc-200'
                    : 'bg-white dark:bg-[#0e0e12] border-zinc-200 dark:border-zinc-800/90 hover:border-zinc-400 dark:hover:border-zinc-600'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-semibold text-zinc-900 dark:text-white truncate">
                        {mode.name}
                      </h2>
                      {isActive && (
                        <span className="text-xs font-medium text-[#dc2626] dark:text-[#ef4444]">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                      {aiLabel} · {cfg?.voice || mode.defaultVoice} · {languageLabel(cfg?.language || mode.defaultLanguage)}
                    </p>
                    <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-300">
                      {mode.tagline}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onActivateMode(mode.id);
                      setSelectedConfigId(mode.id);
                    }}
                    className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold shrink-0 cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200'
                        : 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 hover:opacity-90'
                    }`}
                  >
                    {isActive ? 'In Use' : 'Activate'}
                  </button>
                </div>

                {mode.safetyNote && (
                  <p className="mt-2.5 text-[11px] text-zinc-500 dark:text-zinc-500">
                    {mode.safetyNote}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Right: Configuration Panel for Selected Mode */}
        <div className="lg:col-span-6 p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#101014] border border-zinc-200 dark:border-zinc-800/90 space-y-6">
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800/80">
            <div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Configuring Mode</p>
              <h2 className="mt-0.5 font-display text-2xl font-bold text-zinc-900 dark:text-white">
                {selectedMode.name}
              </h2>
            </div>

            {selectedMode.isCustom && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    const found = customModes.find((c) => c.id === selectedMode.id);
                    if (found) openEditCustom(found);
                  }}
                  aria-label="Edit custom mode"
                  className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteCustomMode(selectedMode.id)}
                  aria-label="Delete custom mode"
                  className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#dc2626] hover:bg-[#dc2626]/10 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* AI Name */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">AI Name</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {selectedConfig.aiName || 'Not configured yet (will prompt on activation)'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenRename(selectedMode.id)}
              className="min-h-[40px] px-4 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer whitespace-nowrap"
            >
              {selectedConfig.aiName ? 'Rename' : 'Set Name'}
            </button>
          </div>

          {/* Language Preference */}
          <div>
            <label className="block text-sm font-medium text-zinc-900 dark:text-zinc-100 mb-2">
              Language Preference
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['auto', 'hi', 'en', 'hinglish'] as LanguageCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onUpdateModeConfig(selectedMode.id, { language: code })}
                  className={`min-h-[42px] px-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                    selectedConfig.language === code
                      ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-950 dark:border-white'
                      : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400'
                  }`}
                >
                  {code === 'auto' ? 'Auto' : code === 'hi' ? 'Hindi' : code === 'en' ? 'English' : 'Hinglish'}
                </button>
              ))}
            </div>
          </div>

          {/* Response Style / Length */}
          <div>
            <label className="block text-sm font-medium text-zinc-900 dark:text-zinc-100 mb-2">
              Response Style
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['short', 'balanced', 'detailed'] as ResponseLength[]).map((len) => (
                <button
                  key={len}
                  type="button"
                  onClick={() => onUpdateModeConfig(selectedMode.id, { responseLength: len })}
                  className={`min-h-[42px] px-3 rounded-xl text-xs font-medium capitalize border transition-colors cursor-pointer ${
                    selectedConfig.responseLength === len
                      ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-950 dark:border-white'
                      : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400'
                  }`}
                >
                  {len}
                </button>
              ))}
            </div>
          </div>

          {/* Voice Picker with Preview */}
          <div>
            <label className="block text-sm font-medium text-zinc-900 dark:text-zinc-100 mb-2">
              Voice Selection
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {VOICE_OPTIONS.map((v) => {
                const chosen = selectedConfig.voice === v.id;
                return (
                  <div
                    key={v.id}
                    className={`flex items-center justify-between gap-2 p-3 rounded-xl border transition-colors ${
                      chosen
                        ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-50 dark:bg-[#17171c]'
                        : 'border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onUpdateModeConfig(selectedMode.id, { voice: v.id })}
                      className="flex-1 text-left min-w-0 cursor-pointer"
                    >
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                        <span>{v.label}</span>
                        {chosen && <Check className="w-3.5 h-3.5 text-[#dc2626] dark:text-[#ef4444]" />}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                        {v.presentation} · {v.style}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onPreviewVoice(v.id, selectedConfig.language, selectedMode.voiceStyleHint)
                      }
                      aria-label={`Preview ${v.label} voice`}
                      className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800 cursor-pointer shrink-0"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Memory Toggle + Reset */}
          <div className="flex items-center justify-between gap-4 pt-3 border-t border-zinc-200 dark:border-zinc-800/80">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedConfig.memoryEnabled}
                onChange={(e) =>
                  onUpdateModeConfig(selectedMode.id, { memoryEnabled: e.target.checked })
                }
                className="w-4 h-4 accent-[#dc2626]"
              />
              <span className="text-sm text-zinc-700 dark:text-zinc-300">
                Use saved AI memory in this mode
              </span>
            </label>

            <button
              type="button"
              onClick={() =>
                onUpdateModeConfig(selectedMode.id, {
                  voice: selectedMode.defaultVoice,
                  language: selectedMode.defaultLanguage,
                  responseLength: selectedMode.defaultResponseLength,
                  memoryEnabled: true,
                })
              }
              className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>

      {/* Custom Mode Modal */}
      {showCustomForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveCustom}
            className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-zinc-900 dark:text-white">
                {editingCustomId ? 'Edit Custom Mode' : 'Create Custom Mode'}
              </h2>
              <button
                type="button"
                onClick={() => setShowCustomForm(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Mode Name
                </label>
                <input
                  required
                  value={formModeName}
                  onChange={(e) => setFormModeName(e.target.value)}
                  placeholder="e.g. Study Coach"
                  className="w-full h-11 px-3 rounded-xl bg-zinc-100 dark:bg-[#18181d] border border-zinc-200 dark:border-zinc-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  AI Name
                </label>
                <input
                  value={formAiName}
                  onChange={(e) => setFormAiName(e.target.value)}
                  placeholder="Leave blank to prompt later"
                  className="w-full h-11 px-3 rounded-xl bg-zinc-100 dark:bg-[#18181d] border border-zinc-200 dark:border-zinc-700 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Personality Description
              </label>
              <textarea
                rows={2}
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                className="w-full p-3 rounded-xl bg-zinc-100 dark:bg-[#18181d] border border-zinc-200 dark:border-zinc-700 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Voice
                </label>
                <select
                  value={formVoice}
                  onChange={(e) => setFormVoice(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-zinc-100 dark:bg-[#18181d] border border-zinc-200 dark:border-zinc-700 text-sm"
                >
                  {VOICE_OPTIONS.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label} ({v.presentation})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Language
                </label>
                <select
                  value={formLang}
                  onChange={(e) => setFormLang(e.target.value as LanguageCode)}
                  className="w-full h-11 px-3 rounded-xl bg-zinc-100 dark:bg-[#18181d] border border-zinc-200 dark:border-zinc-700 text-sm"
                >
                  <option value="auto">Auto</option>
                  <option value="hinglish">Hinglish</option>
                  <option value="hi">Hindi</option>
                  <option value="en">English</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Length
                </label>
                <select
                  value={formLen}
                  onChange={(e) => setFormLen(e.target.value as ResponseLength)}
                  className="w-full h-11 px-3 rounded-xl bg-zinc-100 dark:bg-[#18181d] border border-zinc-200 dark:border-zinc-700 text-sm"
                >
                  <option value="short">Short</option>
                  <option value="balanced">Balanced</option>
                  <option value="detailed">Detailed</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Greeting (optional)
              </label>
              <input
                value={formGreeting}
                onChange={(e) => setFormGreeting(e.target.value)}
                placeholder="e.g. Hey! Ready to crush today's goals?"
                className="w-full h-11 px-3 rounded-xl bg-zinc-100 dark:bg-[#18181d] border border-zinc-200 dark:border-zinc-700 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Custom Instructions
              </label>
              <textarea
                rows={2}
                value={formInstructions}
                onChange={(e) => setFormInstructions(e.target.value)}
                placeholder="Any specific habits, tone, or topics..."
                className="w-full p-3 rounded-xl bg-zinc-100 dark:bg-[#18181d] border border-zinc-200 dark:border-zinc-700 text-sm"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCustomForm(false)}
                className="min-h-[44px] px-5 rounded-xl text-sm font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-6 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-sm font-semibold cursor-pointer"
              >
                Save Mode
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
