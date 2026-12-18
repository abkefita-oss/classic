import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { ArrowRight, CheckCircle2, ClipboardList, Coins, UtensilsCrossed } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { DISH_IMAGES } from '../constants/validation';

export function AuthGate() {
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSignIn = async () => {
    setSigningIn(true);
    setErrorMsg(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/unauthorized-domain') {
        setErrorMsg(
          `Add "${window.location.hostname}" to Firebase Console → Authentication → Settings → Authorized domains to sign in on this URL.`
        );
      } else {
        const msg = err instanceof Error ? err.message : 'Unable to sign in.';
        setErrorMsg(msg);
      }
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF5E8] flex flex-col justify-between">
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-8 border-b border-[#E7DEC8]">
        <span className="text-lg font-bold tracking-tight text-[#171412] whitespace-nowrap shrink-0">
          Classic Fast Food & Shiro
        </span>
        <nav className="hidden sm:flex items-center gap-6 text-sm font-medium text-[#5C5449]">
          <span className="whitespace-nowrap shrink-0">Menu & Prices</span>
          <span className="whitespace-nowrap shrink-0">Pay-After-Eat Tabs</span>
          <span className="whitespace-nowrap shrink-0">Telebirr & CBE</span>
          <span className="whitespace-nowrap shrink-0">Pantry & Cashbook</span>
        </nav>
        <button
          type="button"
          onClick={handleSignIn}
          disabled={signingIn}
          className="px-4 py-2 text-xs font-semibold text-[#171412] bg-[#F4B41A] rounded-lg hover:bg-[#E5A714] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
        >
          {signingIn ? 'Signing in...' : 'Open Workspace'}
        </button>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-12 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#991B1B]">
                Classic Fast Food & Shiro · Delicious & Fresh
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#171412] leading-tight">
                Fast counter orders, open dining tabs, and full price control.
              </h1>
              <p className="text-base text-[#5C5449] leading-relaxed max-w-xl">
                Take table orders quickly during rush hour, keep tabs open until guests finish eating, and settle bills via Cash, Telebirr, or CBE.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl p-4 space-y-1.5">
                <UtensilsCrossed className="w-4 h-4 text-[#171412]" />
                <p className="text-sm font-semibold text-[#171412]">78-Item Menu</p>
                <p className="text-xs text-[#5C5449]">
                  Edit Shiro, Ertib, and drink prices inline in seconds.
                </p>
              </div>
              <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl p-4 space-y-1.5">
                <Coins className="w-4 h-4 text-[#B45309]" />
                <p className="text-sm font-semibold text-[#171412]">Pay After Eating</p>
                <p className="text-xs text-[#5C5449]">
                  Settle open tabs anytime with Cash, Telebirr, or CBE.
                </p>
              </div>
              <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl p-4 space-y-1.5">
                <ClipboardList className="w-4 h-4 text-[#991B1B]" />
                <p className="text-sm font-semibold text-[#171412]">Stock & Cashbook</p>
                <p className="text-xs text-[#5C5449]">
                  Track kitchen pantry levels and daily expenses.
                </p>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-[#991B1B]">
                {errorMsg}
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={handleSignIn}
                disabled={signingIn}
                className="inline-flex items-center gap-2.5 px-5 py-2.5 text-sm font-semibold text-[#FFFDF7] bg-[#171412] rounded-lg hover:bg-[#2C2623] transition-colors whitespace-nowrap disabled:opacity-60"
              >
                <span>{signingIn ? 'Connecting to Workspace...' : 'Sign in with Google'}</span>
                <ArrowRight className="w-4 h-4 text-[#F4B41A]" />
              </button>
              <span className="inline-flex items-center gap-1.5 text-xs text-[#5C5449]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                Synced in real time
              </span>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl overflow-hidden flex flex-col">
              <img
                src={DISH_IMAGES.shiro_claypot.src}
                alt="Traditional Tegamino Shiro in claypot"
                referrerPolicy="no-referrer"
                className="w-full h-44 object-cover bg-[#F3ECDA]"
              />
              <div className="p-4 flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[#171412]">ተጋቢኖ (Tegamino)</p>
                  <p className="text-xs text-[#5C5449]">Shiro Kitchen · Claypot</p>
                </div>
                <span className="font-mono text-sm font-semibold text-[#171412] tabular-nums">
                  300 ብር
                </span>
              </div>
            </div>

            <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl overflow-hidden flex flex-col">
              <img
                src={DISH_IMAGES.classic_burger.src}
                alt="Classic Sandwich and Special Ertib"
                referrerPolicy="no-referrer"
                className="w-full h-44 object-cover bg-[#F3ECDA]"
              />
              <div className="p-4 flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[#171412]">እርጥብ ስፔሻል</p>
                  <p className="text-xs text-[#5C5449]">Grill & Fry · Bread</p>
                </div>
                <span className="font-mono text-sm font-semibold text-[#171412] tabular-nums">
                  250 ብር
                </span>
              </div>
            </div>

            <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl overflow-hidden flex flex-col">
              <img
                src={DISH_IMAGES.spiced_fries.src}
                alt="Ertib Fries Wrap"
                referrerPolicy="no-referrer"
                className="w-full h-44 object-cover bg-[#F3ECDA]"
              />
              <div className="p-4 flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[#171412]">እርጥብ ኖርማል</p>
                  <p className="text-xs text-[#5C5449]">Wraps · Bread</p>
                </div>
                <span className="font-mono text-sm font-semibold text-[#171412] tabular-nums">
                  140 ብር
                </span>
              </div>
            </div>

            <div className="bg-[#FFFDF7] border border-[#E7DEC8] rounded-xl overflow-hidden flex flex-col">
              <img
                src={DISH_IMAGES.spiced_drinks.src}
                alt="Spiced Tea and Soft Drinks"
                referrerPolicy="no-referrer"
                className="w-full h-44 object-cover bg-[#F3ECDA]"
              />
              <div className="p-4 flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[#171412]">ስፔሻል ሻይ</p>
                  <p className="text-xs text-[#5C5449]">Beverage Bar · Cup</p>
                </div>
                <span className="font-mono text-sm font-semibold text-[#171412] tabular-nums">
                  40 ብር
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full max-w-6xl mx-auto px-6 py-4 border-t border-[#E7DEC8] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C5449]">
        <span>Classic Fast Food & Shiro · 0966926560 | 0939496400</span>
        <span>Cash · Telebirr · CBE</span>
      </footer>
    </div>
  );
}
