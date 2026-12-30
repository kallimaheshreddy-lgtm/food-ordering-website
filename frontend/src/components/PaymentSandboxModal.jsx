import { useState } from 'react';
import { CreditCard, Lock, ShieldCheck, X } from 'lucide-react';
import { formatINR } from '../utils/format';

/**
 * Test-mode / Sandbox Payment Gateway Dialog.
 * Card inputs are strictly simulated locally in UI and NEVER transmitted or stored.
 * Only an opaque client sandbox token is returned to the checkout flow.
 */
export default function PaymentSandboxModal({ open, amount, onClose, onAuthorize }) {
  const [cardHolder, setCardHolder] = useState('Aarav Sharma');
  const [testOption, setTestOption] = useState('success');
  const [processing, setProcessing] = useState(false);

  if (!open) return null;

  const handleConfirm = (e) => {
    e.preventDefault();
    setProcessing(true);
    window.setTimeout(() => {
      const token = `SBX-${Date.now().toString(36).toUpperCase()}-${Math.random()
        .toString(36)
        .slice(2, 8)
        .toUpperCase()}`;
      setProcessing(false);
      onAuthorize({ sandboxToken: token, simulateFailure: testOption === 'fail' });
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-obsidian-950/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-elevated animate-fade-up">
        <div className="flex items-center justify-between bg-obsidian-950 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <CreditCard className="h-5 w-5 text-brand-400" />
            <div>
              <h3 className="font-sans text-sm font-bold">FoodiePay Sandbox Gateway</h3>
              <p className="text-[11px] text-neutral-400">Test Mode — No real money charged</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-neutral-400 hover:bg-white/10 hover:text-white"
            aria-label="Close payment window"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="space-y-4 p-6">
          <div className="flex items-center justify-between rounded-2xl bg-brand-50 px-4 py-3">
            <span className="text-xs font-semibold uppercase tracking-wide text-brand-800">
              Payable Amount
            </span>
            <span className="font-display text-2xl font-bold text-brand-700">
              {formatINR(amount)}
            </span>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900">
            <div className="flex items-center gap-1.5 font-semibold">
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
              Zero Card Storage Guarantee
            </div>
            <p className="mt-1 leading-relaxed text-emerald-800/90">
              This is a secure payment sandbox. Do <strong>not</strong> enter real card details.
              Only a temporary test authorization token is sent to the server.
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-obsidian-800">
              Cardholder Name (Sandbox)
            </label>
            <input
              type="text"
              required
              value={cardHolder}
              onChange={(e) => setCardHolder(e.target.value)}
              className="input-field"
              placeholder="Name on test card"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-obsidian-800">
              Select Sandbox Simulation Outcome
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setTestOption('success')}
                className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-all ${
                  testOption === 'success'
                    ? 'border-brand-600 bg-brand-50 text-brand-800'
                    : 'border-neutral-200 text-neutral-600 hover:border-neutral-300'
                }`}
              >
                Approve Payment
                <span className="mt-0.5 block font-normal text-neutral-500">Test Success</span>
              </button>
              <button
                type="button"
                onClick={() => setTestOption('fail')}
                className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-all ${
                  testOption === 'fail'
                    ? 'border-red-500 bg-red-50 text-red-700'
                    : 'border-neutral-200 text-neutral-600 hover:border-neutral-300'
                }`}
              >
                Decline Payment
                <span className="mt-0.5 block font-normal text-neutral-500">Test Failure</span>
              </button>
            </div>
          </div>

          <button type="submit" disabled={processing} className="btn-primary w-full py-3.5">
            <Lock className="h-4 w-4" />
            {processing ? 'Authorizing Sandbox Payment...' : `Pay ${formatINR(amount)} (Test Mode)`}
          </button>
        </form>
      </div>
    </div>
  );
}
