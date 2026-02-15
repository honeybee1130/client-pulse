'use client';

import { useState, useEffect } from 'react';

const TRIAL_HOURS = 72; // 3 days
const PRICE = '$10';
const DEFAULT_STRIPE_LINK = 'https://buy.stripe.com/3cI9ASboO2dH1TS6Ir5AQ00';

interface PaywallProps {
  appName: string;
  children: React.ReactNode;
  bookingUrl?: string;
  stripeLink?: string;
}

export default function Paywall({ appName, children, bookingUrl, stripeLink }: PaywallProps) {
  const [status, setStatus] = useState<'loading' | 'trial' | 'expired' | 'paid'>('loading');
  const [hoursLeft, setHoursLeft] = useState(0);
  const [dataGraceHours, setDataGraceHours] = useState(48);

  useEffect(() => {
    const paid = localStorage.getItem(`${appName}_paid`);
    if (paid === 'true') {
      setStatus('paid');
      return;
    }

    let trialStart = localStorage.getItem(`${appName}_trial_start`);
    if (!trialStart) {
      trialStart = Date.now().toString();
      localStorage.setItem(`${appName}_trial_start`, trialStart);
    }

    const elapsed = Date.now() - parseInt(trialStart);
    const trialMs = TRIAL_HOURS * 60 * 60 * 1000;
    const graceMs = (TRIAL_HOURS + 48) * 60 * 60 * 1000;

    if (elapsed < trialMs) {
      setStatus('trial');
      setHoursLeft(Math.ceil((trialMs - elapsed) / (60 * 60 * 1000)));
    } else {
      setStatus('expired');
      const graceLeft = Math.max(0, Math.ceil((graceMs - elapsed) / (60 * 60 * 1000)));
      setDataGraceHours(graceLeft);
    }
  }, [appName]);

  if (status === 'loading') return null;

  if (status === 'expired') {
    return (
      <div className="relative min-h-screen">
        {/* Blurred content behind */}
        <div className="blur-md pointer-events-none opacity-40">
          {children}
        </div>
        
        {/* Paywall overlay */}
        <div className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="max-w-md w-full bg-gray-900 rounded-2xl p-8 text-center border border-gray-800 shadow-2xl">
            <div className="text-5xl mb-4">⏰</div>
            <h2 className="text-2xl font-bold text-white mb-2">Your free trial ended</h2>
            <p className="text-gray-400 mb-4">
              Keep everything you&apos;ve built. Lifetime access for just {PRICE}.
            </p>
            
            {dataGraceHours > 0 && (
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 mb-6">
                <p className="text-amber-400 text-sm font-medium">
                  Your data is saved for {dataGraceHours} more hours
                </p>
              </div>
            )}

            <a
              href={stripeLink || DEFAULT_STRIPE_LINK}
              className="block w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3.5 px-6 rounded-xl transition-all hover:scale-[1.02] active:scale-[0.98] mb-3 shadow-lg shadow-indigo-600/20"
            >
              Keep it forever — {PRICE}
            </a>
            
            <p className="text-gray-600 text-xs mb-6">Less than a coffee. Yours forever.</p>

            {bookingUrl && (
              <div className="pt-6 border-t border-gray-800">
                <p className="text-gray-500 text-sm mb-2">Need something more custom?</p>
                <a
                  href={bookingUrl}
                  className="text-indigo-400 hover:text-indigo-300 text-sm font-medium transition-colors"
                >
                  Book a free call →
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {status === 'trial' && (
        <div className="fixed top-0 left-0 right-0 bg-indigo-600/90 backdrop-blur-sm text-white text-center py-2 px-4 text-sm z-50">
          <span className="font-medium">Free trial</span> — {hoursLeft}h remaining
          <span className="mx-2">·</span>
          <a href={stripeLink || DEFAULT_STRIPE_LINK} className="underline hover:no-underline font-medium">
            Keep it forever for {PRICE}
          </a>
        </div>
      )}
      <div className={status === 'trial' ? 'pt-10' : ''}>
        {children}
      </div>
    </>
  );
}
