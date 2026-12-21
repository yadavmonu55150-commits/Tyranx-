import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { SUGGESTED_NAMES } from '../data/modes';
import { PersonalityMode } from '../types/tyranx';

interface NameSetupModalProps {
  mode: PersonalityMode | null;
  initialName?: string;
  isOpen: boolean;
  onSave: (name: string) => void;
  onCancel: () => void;
}

export const NameSetupModal: React.FC<NameSetupModalProps> = ({
  mode,
  initialName = '',
  isOpen,
  onSave,
  onCancel,
}) => {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && mode) {
      setName(initialName || '');
      setError('');
    }
  }, [isOpen, mode, initialName]);

  if (!isOpen || !mode) return null;

  const suggestion = SUGGESTED_NAMES[mode.id] || 'Tyranx';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a name to continue.');
      return;
    }
    if (trimmed.length > 32) {
      setError('Name must be 32 characters or fewer.');
      return;
    }
    onSave(trimmed);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tyranx-name-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 p-6 shadow-2xl animate-tyranx-in"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">{mode.name}</p>
            <h2
              id="tyranx-name-title"
              className="mt-1 font-display text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50"
            >
              Choose a name for your TYRANX AI.
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close naming dialog"
            className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
          {mode.tagline}. This name is saved for {mode.name} only and you can rename it anytime in Settings.
        </p>

        <div className="mt-5">
          <label
            htmlFor="ai-name-input"
            className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2"
          >
            AI Name
          </label>
          <input
            id="ai-name-input"
            type="text"
            autoFocus
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            placeholder={`e.g. ${suggestion}`}
            maxLength={32}
            className="w-full h-12 px-4 rounded-xl bg-zinc-100 dark:bg-[#18181d] border border-zinc-200 dark:border-zinc-700/80 text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
          />
          {error ? (
            <p className="mt-2 text-xs text-[#dc2626] dark:text-[#ef4444]">{error}</p>
          ) : (
            <button
              type="button"
              onClick={() => setName(suggestion)}
              className="mt-2 text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white underline underline-offset-4 cursor-pointer"
            >
              Use suggestion: {suggestion}
            </button>
          )}
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] px-5 rounded-xl text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[44px] px-6 rounded-xl text-sm font-semibold bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
          >
            Save
          </button>
        </div>
      </form>
    </div>
  );
};
