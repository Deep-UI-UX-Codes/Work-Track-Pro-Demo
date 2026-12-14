import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, X } from 'lucide-react';
import { PLAN_OPTIONS } from '../data/initialData';
import { FIELD_LIMITS, type PlanOption } from '../types/worktrack';

interface PremiumModalProps {
  open: boolean;
  onClose: () => void;
  defaultName?: string;
  defaultEmail?: string;
  isCloudSignedIn: boolean;
  onSubmitPayment: (payload: {
    name: string;
    email: string;
    plan: PlanOption['id'];
    amount: number;
    utr: string;
  }) => Promise<void>;
}

export const PremiumModal: React.FC<PremiumModalProps> = ({
  open,
  onClose,
  defaultName = '',
  defaultEmail = '',
  isCloudSignedIn,
  onSubmitPayment,
}) => {
  const [selectedPlan, setSelectedPlan] = useState<PlanOption['id']>('monthly');
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [utr, setUtr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const activePlan = PLAN_OPTIONS.find((p) => p.id === selectedPlan) || PLAN_OPTIONS[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!FIELD_LIMITS.UTR_REGEX.test(utr.trim())) {
      setError('UTR reference must be 8 to 30 alphanumeric characters.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitPayment({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        plan: activePlan.id,
        amount: activePlan.amount,
        utr: utr.trim(),
      });
      setSuccessMsg(
        isCloudSignedIn
          ? 'Payment verification request submitted to Firestore. Your subscription will activate upon verification.'
          : 'Demo payment request recorded locally. Sign in with Google to submit live verification requests.'
      );
      setUtr('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit payment request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6 text-slate-900 dark:text-slate-100"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold">WorkTrack Pro Plans</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Select a billing cycle and submit your payment UTR reference for activation.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close plans dialog"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PLAN_OPTIONS.map((plan) => {
                const selected = plan.id === selectedPlan;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => setSelectedPlan(plan.id)}
                    className={`text-left p-4 rounded-xl border transition-colors ${
                      selected
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold">{plan.label}</span>
                      {selected && <Check className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {plan.audience}
                    </p>
                    <div className="mt-3 flex items-baseline gap-1 font-mono tabular-nums">
                      <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                        ₹{plan.amount.toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        / {plan.days} days
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-2">
                      {plan.limitNote}
                    </p>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.NAME_MAX}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Deepak Sharma"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Account Email</label>
                  <input
                    type="email"
                    required
                    maxLength={FIELD_LIMITS.EMAIL_MAX}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  UTR / Transaction Reference (8–30 alphanumeric chars)
                </label>
                <input
                  type="text"
                  required
                  value={utr}
                  onChange={(e) => setUtr(e.target.value)}
                  placeholder="e.g. UTR4120987654"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              {error && (
                <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
              )}
              {successMsg && (
                <p className="text-xs text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-lg px-3 py-2">
                  {successMsg}
                </p>
              )}

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-10 px-5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors disabled:opacity-60"
                >
                  {submitting
                    ? 'Submitting...'
                    : `Submit ₹${activePlan.amount.toLocaleString('en-IN')} Request`}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
