import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCw, X } from 'lucide-react';
import { LanguageCode } from '../types/router';

interface RebootModalProps {
  open: boolean;
  lang: LanguageCode;
  autoStart?: boolean;
  reason?: string;
  onClose: () => void;
  onRebootComplete: () => void;
}

export function RebootModal({
  open,
  lang,
  autoStart = false,
  reason,
  onClose,
  onRebootComplete,
}: RebootModalProps) {
  const [phase, setPhase] = useState<'confirm' | 'rebooting' | 'done'>('confirm');
  const [progress, setProgress] = useState(0);
  const onCompleteRef = useRef(onRebootComplete);
  onCompleteRef.current = onRebootComplete;
  const isBn = lang === 'bn';

  useEffect(() => {
    if (!open) {
      setPhase('confirm');
      setProgress(0);
    } else {
      setProgress(0);
      setPhase(autoStart ? 'rebooting' : 'confirm');
    }
  }, [open, autoStart]);

  useEffect(() => {
    if (phase !== 'rebooting') return;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          window.clearInterval(timer);
          setPhase('done');
          onCompleteRef.current();
          return 100;
        }
        return prev + 10;
      });
    }, 320);
    return () => window.clearInterval(timer);
  }, [phase]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 dark:bg-black/75 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reboot-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200/90 dark:border-teal-500/20 bg-white dark:bg-[#0B1317] p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            {phase === 'done' ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-500 dark:text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-amber-500 dark:text-amber-400 shrink-0" />
            )}
            <h2 id="reboot-modal-title" className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              {phase === 'confirm' && (isBn ? 'Tenda F6 রাউটার রিবুট করবেন?' : 'Reboot Tenda F6 Router?')}
              {phase === 'rebooting' && (isBn ? 'রাউটার রিবুট হচ্ছে' : 'Rebooting System')}
              {phase === 'done' && (isBn ? 'রাউটার পুনরায় চালু হয়েছে' : 'Router Online')}
            </h2>
          </div>
          {phase !== 'rebooting' && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.06]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mt-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {phase === 'confirm' && (
            <p>
              {isBn
                ? 'রাউটার রিস্টার্ট করলে আসল হার্ডওয়্যারে প্রায় ৩০ সেকেন্ডের জন্য সব Wi-Fi ও তারযুক্ত সংযোগ বিচ্ছিন্ন থাকবে। সেভ করা সেটিংস অক্ষুণ্ণ থাকবে।'
                : 'Restarting the router interrupts all wired and wireless connections for about 30 seconds on real hardware. Active settings are preserved in flash memory.'}
            </p>
          )}
          {phase === 'rebooting' && (
            <div className="space-y-3">
              <p className="text-slate-500 dark:text-slate-400">
                {reason ||
                  (isBn
                    ? 'WAN সংযোগ, ২.৪ GHz রেডিও এবং DHCP সার্ভার পুনরায় চালু হচ্ছে...'
                    : 'Reinitializing WAN link, wireless radio, and DHCP service...')}
              </p>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full bg-teal-500 dark:bg-teal-400 transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="flex justify-between text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                <span>POST /goform/SysToolReboot</span>
                <span>{progress}%</span>
              </div>
            </div>
          )}
          {phase === 'done' && (
            <p>
              {isBn
                ? 'সিস্টেম রিস্টার্ট সম্পন্ন হয়েছে। ইন্টারনেট ও Wi-Fi সংযোগ আবার সচল রয়েছে।'
                : 'System restart completed successfully. WAN link and 2.4 GHz wireless network are active again.'}
            </p>
          )}
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          {phase === 'confirm' && (
            <>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 dark:border-white/[0.1] px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05] whitespace-nowrap"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => setPhase('rebooting')}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 whitespace-nowrap"
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>{isBn ? 'রিবুট নিশ্চিত করুন' : 'Confirm Reboot'}</span>
              </button>
            </>
          )}
          {phase === 'done' && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-teal-600 hover:bg-teal-500 dark:bg-teal-500 dark:hover:bg-teal-400 px-4 py-2 text-xs font-semibold text-white dark:text-slate-950 whitespace-nowrap"
            >
              {isBn ? 'সম্পন্ন' : 'Done'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
