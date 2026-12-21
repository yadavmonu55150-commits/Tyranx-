import React, { useState } from 'react';
import { Download, Plus, Trash2, User } from 'lucide-react';
import { LocalProfile } from '../types/tyranx';
import { BrandLogo } from './BrandLogo';

interface AccountViewProps {
  profiles: LocalProfile[];
  activeProfile: LocalProfile;
  onSwitchProfile: (id: string) => void;
  onCreateProfile: (displayName: string) => void;
  onExportData: () => void;
  onDeleteActiveProfile: () => void;
}

export const AccountView: React.FC<AccountViewProps> = ({
  profiles,
  activeProfile,
  onSwitchProfile,
  onCreateProfile,
  onExportData,
  onDeleteActiveProfile,
}) => {
  const [newName, setNewName] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:pb-12 animate-tyranx-in space-y-6">
      <div className="pb-4 border-b border-zinc-200 dark:border-zinc-800/80">
        <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
          Account & Guest Mode
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          TYRANX never asks for your Gmail password. Local profiles stay completely isolated on this device.
        </p>
      </div>

      {/* Active Profile Card */}
      <div className="p-6 rounded-2xl bg-white dark:bg-[#101014] border border-zinc-200 dark:border-zinc-800/90 flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 shrink-0">
            <BrandLogo className="w-full h-full" alt="PRIME TYRANX profile logo" />
          </div>
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {activeProfile.isGuest ? 'Guest Mode (Local Only)' : 'Local Profile'}
            </p>
            <h2 className="font-display text-2xl font-bold text-zinc-900 dark:text-white">
              {activeProfile.displayName}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {activeProfile.email}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onExportData}
          className="min-h-[44px] px-4 rounded-xl border border-zinc-300 dark:border-zinc-700 text-sm font-medium flex items-center gap-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Export Backup</span>
        </button>
      </div>

      {/* Cloud Sync Transparency */}
      <div className="p-5 rounded-2xl bg-zinc-100/80 dark:bg-[#101014] border border-zinc-200 dark:border-zinc-800/80">
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Cross-Device Cloud Sync
        </h3>
        <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
          You are using Guest / Local Mode. Conversations, mode names, voices, custom modes, notes, and AI memories are stored privately on this browser/device. Cross-device Google Sign-In synchronization requires connecting a Firebase project.
        </p>
      </div>

      {/* Switch or Create Isolated Local Profiles */}
      <div className="p-5 rounded-2xl bg-white dark:bg-[#101014] border border-zinc-200 dark:border-zinc-800/90 space-y-4">
        <h3 className="font-display text-xl font-semibold text-zinc-900 dark:text-white">
          Switch Profile
        </h3>
        <div className="space-y-2">
          {profiles.map((p) => {
            const isActive = p.id === activeProfile.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSwitchProfile(p.id)}
                className={`w-full min-h-[54px] px-4 rounded-xl border flex items-center justify-between text-left transition-colors cursor-pointer ${
                  isActive
                    ? 'border-zinc-900 dark:border-zinc-200 bg-zinc-50 dark:bg-[#16161b]'
                    : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-400'
                }`}
              >
                <div className="flex items-center gap-3">
                  <User className="w-4 h-4 text-zinc-500" />
                  <div>
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      {p.displayName}
                    </p>
                    <p className="text-[11px] text-zinc-500">{p.email}</p>
                  </div>
                </div>
                {isActive && (
                  <span className="text-xs font-medium text-[#dc2626] dark:text-[#ef4444]">
                    Active
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newName.trim()) return;
            onCreateProfile(newName.trim());
            setNewName('');
          }}
          className="flex flex-col sm:flex-row gap-2.5 pt-2"
        >
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Create an isolated local profile (e.g. Gaming, Study)"
            className="flex-1 h-11 px-4 rounded-xl bg-zinc-100 dark:bg-[#18181d] border border-zinc-200 dark:border-zinc-700 text-sm"
          />
          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Profile</span>
          </button>
        </form>
      </div>

      {/* Delete Account / Local Data */}
      <div className="p-5 rounded-2xl bg-white dark:bg-[#101014] border border-[#dc2626]/30 space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-[#dc2626] dark:text-[#ef4444]">
              Delete Profile & Local Data
            </h3>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              This permanently clears all chat history, custom modes, AI names, notes, reminders, and saved memories for <strong>{activeProfile.displayName}</strong>. Export a backup first if needed.
            </p>
          </div>
          <Trash2 className="w-5 h-5 text-[#dc2626] shrink-0" />
        </div>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="min-h-[44px] px-4 rounded-xl border border-[#dc2626]/50 text-[#dc2626] dark:text-[#ef4444] text-sm font-semibold hover:bg-[#dc2626]/10 cursor-pointer"
          >
            Delete {activeProfile.isGuest ? 'Guest Data' : 'This Profile'}
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                onDeleteActiveProfile();
                setConfirmDelete(false);
              }}
              className="min-h-[44px] px-5 rounded-xl bg-[#dc2626] text-white text-sm font-semibold cursor-pointer"
            >
              Confirm Permanent Deletion
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="min-h-[44px] px-4 rounded-xl border border-zinc-300 dark:border-zinc-700 text-sm cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
