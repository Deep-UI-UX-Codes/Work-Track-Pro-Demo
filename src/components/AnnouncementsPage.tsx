import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Megaphone, Send } from 'lucide-react';
import { FIELD_LIMITS, type Announcement, type UserRole } from '../types/worktrack';

interface AnnouncementsPageProps {
  role: UserRole;
  userName: string;
  announcements: Announcement[];
  onPublish: (title: string, message: string, authorName: string) => Promise<void>;
}

export const AnnouncementsPage: React.FC<AnnouncementsPageProps> = ({
  role,
  userName,
  announcements,
  onPublish,
}) => {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [publishing, setPublishing] = useState(false);

  const canPublish = role === 'HR' || role === 'Management';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setPublishing(true);
    try {
      await onPublish(title.trim(), message.trim(), `${userName} · ${role}`);
      setTitle('');
      setMessage('');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Company Announcements</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Broadcast policy updates, shift reminders, and payroll schedules.
        </p>
      </div>

      {canPublish && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <h2 className="text-base font-semibold">Publish Announcement</h2>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Headline</label>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Announcement title..."
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Message</label>
            <textarea
              required
              rows={3}
              maxLength={FIELD_LIMITS.MESSAGE_MAX}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write announcement details for the team..."
              className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={publishing}
              className="h-10 px-5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors inline-flex items-center gap-2 disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{publishing ? 'Publishing...' : 'Publish'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {announcements.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No announcements published yet.
          </div>
        ) : (
          announcements.map((a) => (
            <article
              key={a.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2"
            >
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-base font-semibold flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span>{a.title}</span>
                </h3>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400 shrink-0">
                  {a.createdAtLabel}
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {a.message}
              </p>
              <div className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                Posted by {a.authorName}
              </div>
            </article>
          ))
        )}
      </div>
    </motion.div>
  );
};
