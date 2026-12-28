import React, { useEffect, useRef, useState } from 'react';
import { Send, X } from 'lucide-react';
import {
  FEEDBACK_CATEGORIES,
  FeedbackCategory,
  isSupabaseConfigured,
  submitFeedback,
} from '../lib/supabase';
import { LS } from '../lib/storage';

interface FeedbackModalProps {
  open: boolean;
  onClose: () => void;
}

const COOLDOWN_MS = 30_000;
const fieldClass =
  'w-full rounded-2xl border-2 border-[var(--border-hairline)] bg-transparent px-3 text-[14.5px] text-[var(--text-primary)] outline-none focus:border-[var(--mango)]';

export function FeedbackModal({ open, onClose }: FeedbackModalProps) {
  const [category, setCategory] = useState<FeedbackCategory>('general');
  const [message, setMessage] = useState('');
  const [name, setName] = useState('');
  const [trap, setTrap] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSent(false);
    const t = window.setTimeout(() => textRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSend = async () => {
    setError(null);
    if (trap) {
      setSent(true);
      return;
    }
    if (Date.now() - LS.get<number>('fbLast', 0) < COOLDOWN_MS) {
      setError('Please wait a few seconds before sending another message.');
      return;
    }
    setBusy(true);
    const res = await submitFeedback({ category, message, name });
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? 'Something went wrong.');
      return;
    }
    LS.set('fbLast', Date.now());
    setMessage('');
    setSent(true);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Send feedback"
        className="sticker-card max-h-[92vh] w-full max-w-[520px] space-y-5 overflow-y-auto p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display text-[24px] font-extrabold leading-tight text-[var(--text-primary)]">
              Send Feedback
            </h2>
            <p className="text-[13.5px] text-[var(--text-secondary)]">
              Ideas, problems, compliments: everything goes privately to the creator.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="btn-tactile btn-surface inline-flex h-9 w-9 shrink-0 items-center justify-center"
          >
            <X className="h-4 w-4" strokeWidth={2.4} />
          </button>
        </div>

        {!isSupabaseConfigured ? (
          <p className="text-[14px] text-[var(--text-secondary)]">Feedback is not available right now.</p>
        ) : sent ? (
          <div className="space-y-4 py-4 text-center">
            <div className="text-[42px]">💛</div>
            <p className="text-[15px] font-bold text-[var(--text-primary)]">
              Thank you! Your feedback has been successfully submitted.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="btn-tactile btn-mango inline-flex h-[44px] items-center px-6 text-[14px]"
            >
              Close
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-[13px] font-extrabold text-[var(--text-primary)]">Name (optional)</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={80}
                className={`${fieldClass} h-[44px]`}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-[13px] font-extrabold text-[var(--text-primary)]">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as FeedbackCategory)}
                className={`${fieldClass} h-[44px]`}
              >
                {FEEDBACK_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-[13px] font-extrabold text-[var(--text-primary)]">Message</span>
              <textarea
                ref={textRef}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={2000}
                rows={6}
                placeholder="Write your message here..."
                className={`${fieldClass} p-3`}
              />
              <span className="block text-right text-[12px] font-bold text-[var(--text-muted)]">
                {message.length} / 2000
              </span>
            </label>

            {/* honeypot: invisible to people, bots tend to fill it */}
            <input
              tabIndex={-1}
              autoComplete="off"
              value={trap}
              onChange={(e) => setTrap(e.target.value)}
              aria-hidden="true"
              className="absolute left-[-9999px] h-0 w-0 opacity-0"
            />

            {error && <p className="text-[13px] font-bold text-[var(--coral)]">{error}</p>}

            <button
              type="button"
              onClick={handleSend}
              disabled={busy || message.trim().length < 3}
              className="btn-tactile btn-mango inline-flex h-[46px] items-center gap-2 px-6 text-[14.5px] disabled:opacity-50"
            >
              <Send className="h-4 w-4" strokeWidth={2.4} />
              <span>{busy ? 'Sending…' : 'Submit'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
