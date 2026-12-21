import React, { useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  MessageSquare,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { ConversationThread, MemoryItem, NoteItem } from '../types/tyranx';

interface HistoryViewProps {
  conversations: ConversationThread[];
  activeConversationId: string;
  memories: MemoryItem[];
  memoryEnabled: boolean;
  notes: NoteItem[];
  onOpenConversation: (id: string) => void;
  onRenameConversation: (id: string, title: string) => void;
  onDeleteConversation: (id: string) => void;
  onDeleteAllConversations: () => void;
  onAddMemory: (category: MemoryItem['category'], text: string) => void;
  onEditMemory: (id: string, text: string) => void;
  onDeleteMemory: (id: string) => void;
  onClearMemories: () => void;
  onToggleMemoryEnabled: (val: boolean) => void;
  onAddNote: (type: 'note' | 'reminder', text: string) => void;
  onToggleNoteDone: (id: string) => void;
  onDeleteNote: (id: string) => void;
}

type HistoryTab = 'chats' | 'memory' | 'notes';

export const HistoryView: React.FC<HistoryViewProps> = ({
  conversations,
  activeConversationId,
  memories,
  memoryEnabled,
  notes,
  onOpenConversation,
  onRenameConversation,
  onDeleteConversation,
  onDeleteAllConversations,
  onAddMemory,
  onEditMemory,
  onDeleteMemory,
  onClearMemories,
  onToggleMemoryEnabled,
  onAddNote,
  onToggleNoteDone,
  onDeleteNote,
}) => {
  const [tab, setTab] = useState<HistoryTab>('chats');
  const [query, setQuery] = useState('');
  const [editingChatId, setEditingChatId] = useState<string | null>(null);
  const [editingChatTitle, setEditingChatTitle] = useState('');
  const [confirmClearChats, setConfirmClearChats] = useState(false);

  const [newMemText, setNewMemText] = useState('');
  const [newMemCat, setNewMemCat] = useState<MemoryItem['category']>('preference');
  const [editingMemId, setEditingMemId] = useState<string | null>(null);
  const [editingMemText, setEditingMemText] = useState('');

  const [newNoteText, setNewNoteText] = useState('');
  const [newNoteType, setNewNoteType] = useState<'note' | 'reminder'>('note');

  const filteredChats = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...conversations]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .filter((c) => {
        if (!q) return true;
        return (
          c.title.toLowerCase().includes(q) ||
          c.messages.some((m) => m.text.toLowerCase().includes(q))
        );
      });
  }, [conversations, query]);

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:pb-12 animate-tyranx-in space-y-6">
      <div className="pb-4 border-b border-zinc-200 dark:border-zinc-800/80">
        <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
          History, Memory & Notes
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Everything here is stored locally in your active profile. Deletions remove data immediately.
        </p>

        <div className="mt-4 inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-200/70 dark:bg-[#141418]">
          {[
            { id: 'chats', label: `Chats (${conversations.length})` },
            { id: 'memory', label: `AI Memory (${memories.length})` },
            { id: 'notes', label: `Notes (${notes.length})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as HistoryTab)}
              className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                tab === item.id
                  ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chats Tab */}
      {tab === 'chats' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search chats..."
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-white dark:bg-[#111115] border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-200"
              />
            </div>

            {!confirmClearChats ? (
              <button
                type="button"
                onClick={() => setConfirmClearChats(true)}
                className="min-h-[44px] px-4 rounded-xl border border-[#dc2626]/40 text-[#dc2626] dark:text-[#ef4444] text-xs font-semibold hover:bg-[#dc2626]/10 cursor-pointer whitespace-nowrap"
              >
                Delete All Chats
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#dc2626]">Confirm delete all?</span>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteAllConversations();
                    setConfirmClearChats(false);
                  }}
                  className="min-h-[38px] px-3 rounded-lg bg-[#dc2626] text-white text-xs font-semibold cursor-pointer"
                >
                  Yes, Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearChats(false)}
                  className="min-h-[38px] px-3 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80 rounded-2xl bg-white dark:bg-[#101014] border border-zinc-200 dark:border-zinc-800/90">
            {filteredChats.length === 0 ? (
              <p className="p-8 text-center text-sm text-zinc-500">
                No conversations match your search.
              </p>
            ) : (
              filteredChats.map((chat) => (
                <div
                  key={chat.id}
                  className="p-4 flex items-center justify-between gap-3"
                >
                  {editingChatId === chat.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (editingChatTitle.trim()) {
                          onRenameConversation(chat.id, editingChatTitle.trim());
                        }
                        setEditingChatId(null);
                      }}
                      className="flex-1 flex items-center gap-2"
                    >
                      <input
                        autoFocus
                        value={editingChatTitle}
                        onChange={(e) => setEditingChatTitle(e.target.value)}
                        className="flex-1 h-10 px-3 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm"
                      />
                      <button
                        type="submit"
                        className="min-h-[40px] min-w-[40px] rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 flex items-center justify-center cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingChatId(null)}
                        className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-zinc-500 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </form>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenConversation(chat.id)}
                        className="flex-1 text-left min-w-0 cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <MessageSquare className="w-4 h-4 text-zinc-400 shrink-0" />
                          <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                            {chat.title}
                          </span>
                          {chat.id === activeConversationId && (
                            <span className="text-[11px] text-[#dc2626] dark:text-[#ef4444]">
                              Current
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
                          {chat.messages.length} messages · {new Date(chat.updatedAt).toLocaleDateString()}
                        </p>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingChatId(chat.id);
                            setEditingChatTitle(chat.title);
                          }}
                          aria-label="Rename conversation"
                          className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteConversation(chat.id)}
                          aria-label="Delete conversation"
                          className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-[#dc2626] hover:bg-[#dc2626]/10 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* AI Memory Tab */}
      {tab === 'memory' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-white dark:bg-[#101014] border border-zinc-200 dark:border-zinc-800/90">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={memoryEnabled}
                onChange={(e) => onToggleMemoryEnabled(e.target.checked)}
                className="w-4 h-4 accent-[#dc2626]"
              />
              <div>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Enable user-controlled AI memory
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Only preferences you explicitly save here are shared with the AI. Never store passwords or sensitive data.
                </p>
              </div>
            </label>

            {memories.length > 0 && (
              <button
                type="button"
                onClick={onClearMemories}
                className="min-h-[40px] px-3.5 rounded-xl border border-[#dc2626]/40 text-[#dc2626] text-xs font-semibold cursor-pointer"
              >
                Clear All
              </button>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newMemText.trim()) return;
              onAddMemory(newMemCat, newMemText.trim());
              setNewMemText('');
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <select
              value={newMemCat}
              onChange={(e) => setNewMemCat(e.target.value as MemoryItem['category'])}
              className="h-11 px-3 rounded-xl bg-white dark:bg-[#111115] border border-zinc-200 dark:border-zinc-800 text-sm"
            >
              <option value="preference">Preference</option>
              <option value="language">Language</option>
              <option value="style">Response Style</option>
              <option value="interest">Interest</option>
              <option value="mode">Preferred Mode</option>
            </select>
            <input
              value={newMemText}
              onChange={(e) => setNewMemText(e.target.value)}
              placeholder="e.g. Prefer short Hinglish explanations for Android tips"
              className="flex-1 h-11 px-4 rounded-xl bg-white dark:bg-[#111115] border border-zinc-200 dark:border-zinc-800 text-sm"
            />
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Save</span>
            </button>
          </form>

          <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80 rounded-2xl bg-white dark:bg-[#101014] border border-zinc-200 dark:border-zinc-800/90">
            {memories.length === 0 ? (
              <p className="p-8 text-center text-sm text-zinc-500">
                No saved memories yet.
              </p>
            ) : (
              memories.map((m) => (
                <div key={m.id} className="p-4 flex items-center justify-between gap-3">
                  {editingMemId === m.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (editingMemText.trim()) onEditMemory(m.id, editingMemText.trim());
                        setEditingMemId(null);
                      }}
                      className="flex-1 flex gap-2"
                    >
                      <input
                        autoFocus
                        value={editingMemText}
                        onChange={(e) => setEditingMemText(e.target.value)}
                        className="flex-1 h-10 px-3 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm"
                      />
                      <button
                        type="submit"
                        className="min-h-[40px] px-3 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold cursor-pointer"
                      >
                        Save
                      </button>
                    </form>
                  ) : (
                    <>
                      <div className="min-w-0">
                        <p className="text-xs text-zinc-500 capitalize">{m.category}</p>
                        <p className="text-sm text-zinc-900 dark:text-zinc-100 break-words">
                          {m.text}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMemId(m.id);
                            setEditingMemText(m.text);
                          }}
                          className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteMemory(m.id)}
                          className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-[#dc2626] hover:bg-[#dc2626]/10 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Notes & Reminders Tab */}
      {tab === 'notes' && (
        <div className="space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newNoteText.trim()) return;
              onAddNote(newNoteType, newNoteText.trim());
              setNewNoteText('');
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <select
              value={newNoteType}
              onChange={(e) => setNewNoteType(e.target.value as 'note' | 'reminder')}
              className="h-11 px-3 rounded-xl bg-white dark:bg-[#111115] border border-zinc-200 dark:border-zinc-800 text-sm"
            >
              <option value="note">Note</option>
              <option value="reminder">Reminder</option>
            </select>
            <input
              value={newNoteText}
              onChange={(e) => setNewNoteText(e.target.value)}
              placeholder="Write a quick note or reminder..."
              className="flex-1 h-11 px-4 rounded-xl bg-white dark:bg-[#111115] border border-zinc-200 dark:border-zinc-800 text-sm"
            />
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </form>

          <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80 rounded-2xl bg-white dark:bg-[#101014] border border-zinc-200 dark:border-zinc-800/90">
            {notes.length === 0 ? (
              <p className="p-8 text-center text-sm text-zinc-500">
                No notes or reminders saved. You can also say "Create a note..." or "Remind me to..." in chat.
              </p>
            ) : (
              notes.map((n) => (
                <div key={n.id} className="p-4 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleNoteDone(n.id)}
                    className="flex items-center gap-3 flex-1 text-left cursor-pointer min-w-0"
                  >
                    <div
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                        n.done
                          ? 'bg-zinc-900 border-zinc-900 text-white dark:bg-white dark:border-white dark:text-zinc-950'
                          : 'border-zinc-400'
                      }`}
                    >
                      {n.done && <Check className="w-3.5 h-3.5" />}
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`text-sm break-words ${
                          n.done
                            ? 'line-through text-zinc-400'
                            : 'text-zinc-900 dark:text-zinc-100'
                        }`}
                      >
                        {n.text}
                      </p>
                      <p className="text-[11px] text-zinc-500 capitalize">
                        {n.type} · {new Date(n.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteNote(n.id)}
                    aria-label="Delete note"
                    className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-[#dc2626] hover:bg-[#dc2626]/10 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
