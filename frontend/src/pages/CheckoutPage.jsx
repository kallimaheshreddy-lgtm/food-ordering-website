import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { addressService } from '../services/addressService';
import { orderService } from '../services/orderService';
import { formatINR } from '../utils/format';
import PaymentSandboxModal from '../components/PaymentSandboxModal';

export default function CheckoutPage() {
  const { user } = useAuth();
  const {
    items,
    subtotal,
    deliveryCharge,
    discountAmount,
    grandTotal,
    coupon,
    clearCart,
  } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [form, setForm] = useState({
    customerName: user?.full_name || '',
    customerPhone: user?.phone || '',
    deliveryAddress: '',
    city: 'Bengaluru',
    pincode: '',
    specialInstructions: '',
  });
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [upiId, setUpiId] = useState('');
  const [sandboxModalOpen, setSandboxModalOpen] = useState(false);
  const [placing, setPlacing] = useState(false);

  // Email OTP Verification state (Resend)
  const [otpEmail, setOtpEmail] = useState(user?.email || '');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpVerificationToken, setOtpVerificationToken] = useState('');
  const [otpCooldown, setOtpCooldown] = useState(0);

  useEffect(() => {
    if (user?.email && !otpEmail) setOtpEmail(user.email);
  }, [user?.email]);

  useEffect(() => {
    if (otpCooldown <= 0) return undefined;
    const t = window.setInterval(() => setOtpCooldown((c) => Math.max(c - 1, 0)), 1000);
    return () => window.clearInterval(t);
  }, [otpCooldown]);

  const handleSendOtp = async () => {
    const cleanEmail = otpEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      showToast('Please enter a valid email address for OTP.', 'error');
      return;
    }
    setOtpSending(true);
    try {
      const res = await orderService.sendOtp({ email: cleanEmail, orderTotal: grandTotal });
      setOtpSent(true);
      setOtpVerificationToken('');
      setOtpCode('');
      setOtpCooldown(60);
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyOtp = async () => {
    const cleanOtp = otpCode.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      showToast('Please enter the 6-digit OTP sent to your email.', 'error');
      return;
    }
    setOtpVerifying(true);
    try {
      const res = await orderService.verifyOtp({
        email: otpEmail.trim().toLowerCase(),
        otp: cleanOtp,
      });
      setOtpVerificationToken(res.data.otpVerificationToken);
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setOtpVerifying(false);
    }
  };

  useEffect(() => {
    if (!items.length) {
      navigate('/cart', { replace: true });
      return;
    }
    addressService
      .list()
      .then((list) => {
        setSavedAddresses(list);
        const def = list.find((a) => a.is_default) || list[0];
        if (def) selectAddress(def);
      })
      .catch(() => {});
  }, []);

  const selectAddress = (addr) => {
    setSelectedAddressId(addr.id);
    const fullAddr = [addr.address_line1, addr.address_line2, addr.landmark]
      .filter(Boolean)
      .join(', ');
    setForm((prev) => ({
      ...prev,
      customerName: addr.recipient_name,
      customerPhone: addr.phone,
      deliveryAddress: fullAddr,
      city: addr.city,
      pincode: addr.pincode,
    }));
  };

  const submitOrderToServer = async (extraPayment = {}) => {
    setPlacing(true);
    try {
      const payload = {
        otpVerificationToken,
        addressId: selectedAddressId || undefined,
        customerName: form.customerName.trim(),
        customerPhone: form.customerPhone.trim(),
        deliveryAddress: form.deliveryAddress.trim(),
        city: form.city.trim(),
        pincode: form.pincode.trim(),
        specialInstructions: form.specialInstructions.trim() || undefined,
        couponCode: coupon?.code || undefined,
        paymentMethod,
        upiId: paymentMethod === 'UPI' ? upiId.trim() : undefined,
        items: items.map((i) => ({ foodItemId: i.food_item_id, quantity: i.quantity })),
        ...extraPayment,
      };
      const res = await orderService.placeOrder(payload);
      await clearCart(true);
      showToast(res.message);
      navigate(`/order-success/${res.data.order_number}`, { state: { order: res.data } });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setPlacing(false);
    }
  };

  const handleCheckoutSubmit = (e) => {
    e.preventDefault();
    if (!otpVerificationToken) {
      showToast('Please verify your email with the 6-digit OTP before placing your order.', 'error');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(form.customerPhone.trim())) {
      showToast('Please enter a valid 10-digit Indian mobile number.', 'error');
      return;
    }
    if (!/^\d{6}$/.test(form.pincode.trim())) {
      showToast('Please enter a valid 6-digit pincode.', 'error');
      return;
    }
    if (paymentMethod === 'UPI' && !/^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/.test(upiId.trim())) {
      showToast('Please enter a valid UPI ID (e.g. aarav@okaxis).', 'error');
      return;
    }
    if (paymentMethod === 'ONLINE') {
      setSandboxModalOpen(true);
      return;
    }
    submitOrderToServer();
  };

  return (
    <div className="min-h-[80vh] bg-neutral-50/50 py-10">
      <div className="section-container">
        <div className="mb-8">
          <span className="eyebrow">Final Step</span>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-obsidian-950 sm:text-4xl">
            Checkout & Payment
          </h1>
        </div>

        <form onSubmit={handleCheckoutSubmit} className="grid gap-8 lg:grid-cols-12">
          {/* Left: Details + Payment */}
          <div className="space-y-6 lg:col-span-7">
            {/* Saved Addresses */}
            {savedAddresses.length > 0 && (
              <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-card">
                <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-bold text-obsidian-950">
                  <MapPin className="h-5 w-5 text-brand-600" /> Saved Addresses
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {savedAddresses.map((addr) => {
                    const active = selectedAddressId === addr.id;
                    return (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => selectAddress(addr)}
                        className={`rounded-2xl border p-4 text-left transition-all ${
                          active
                            ? 'border-brand-600 bg-brand-50/70 ring-2 ring-brand-100'
                            : 'border-neutral-200 hover:border-neutral-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="rounded-full bg-obsidian-950 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                            {addr.label}
                          </span>
                          {active && <CheckCircle2 className="h-4 w-4 text-brand-600" />}
                        </div>
                        <p className="mt-2 text-sm font-bold text-obsidian-950">{addr.recipient_name}</p>
                        <p className="mt-0.5 text-xs text-neutral-600">
                          {addr.address_line1}, {addr.city} - {addr.pincode}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Delivery Form */}
            <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-card">
              <h2 className="mb-5 font-display text-xl font-bold text-obsidian-950">
                Delivery Details
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-obsidian-800">Full Name *</label>
                  <input
                    required
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                    className="input-field"
                    placeholder="Enter your full name"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-obsidian-800">
                    Mobile Number *
                  </label>
                  <input
                    required
                    maxLength={10}
                    value={form.customerPhone}
                    onChange={(e) =>
                      setForm({ ...form, customerPhone: e.target.value.replace(/\D/g, '') })
                    }
                    className="input-field"
                    placeholder="10-digit mobile number"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-bold text-obsidian-800">
                    Delivery Address *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={form.deliveryAddress}
                    onChange={(e) => setForm({ ...form, deliveryAddress: e.target.value })}
                    className="input-field"
                    placeholder="House / Flat no., building, street, landmark"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-obsidian-800">City *</label>
                  <input
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="input-field"
                    placeholder="e.g. Bengaluru"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-obsidian-800">Pincode *</label>
                  <input
                    required
                    maxLength={6}
                    value={form.pincode}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '') })}
                    className="input-field"
                    placeholder="6-digit pincode"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-bold text-obsidian-800">
                    Cooking / Delivery Instructions (Optional)
                  </label>
                  <input
                    value={form.specialInstructions}
                    onChange={(e) => setForm({ ...form, specialInstructions: e.target.value })}
                    className="input-field"
                    placeholder="e.g. Make it less spicy, ring the doorbell twice"
                  />
                </div>
              </div>
            </div>

            {/* Payment Method */}
            <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-card">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-obsidian-950">Payment Method</h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" /> Test Sandbox Mode
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { id: 'COD', label: 'Cash on Delivery', desc: 'Pay at doorstep', icon: Banknote },
                  { id: 'UPI', label: 'UPI Payment', desc: 'Instant test UPI', icon: Smartphone },
                  { id: 'ONLINE', label: 'Online Gateway', desc: 'Card sandbox', icon: CreditCard },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = paymentMethod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentMethod(opt.id)}
                      className={`flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-all ${
                        active
                          ? 'border-brand-600 bg-brand-50 ring-2 ring-brand-100'
                          : 'border-neutral-200 hover:border-neutral-300'
                      }`}
                    >
                      <Icon className={`h-5 w-5 ${active ? 'text-brand-600' : 'text-neutral-500'}`} />
                      <div>
                        <p className="text-sm font-bold text-obsidian-950">{opt.label}</p>
                        <p className="text-[11px] text-neutral-500">{opt.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {paymentMethod === 'UPI' && (
                <div className="mt-4 rounded-2xl bg-neutral-50 p-4">
                  <label className="mb-1.5 block text-xs font-bold text-obsidian-800">
                    Enter UPI ID (Test Mode)
                  </label>
                  <input
                    required
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="example: aarav@okaxis"
                    className="input-field"
                  />
                  <p className="mt-1.5 text-[11px] text-neutral-500">
                    Only a masked UPI reference is stored. No real amount is debited in sandbox mode.
                  </p>
                </div>
              )}

              {paymentMethod === 'ONLINE' && (
                <p className="mt-4 rounded-2xl bg-brand-50 p-3.5 text-xs text-brand-900">
                  Clicking <strong>Place Order</strong> opens the secure FoodiePay Sandbox dialog.
                  Card numbers and CVVs are never sent to or stored by our server.
                </p>
              )}
            </div>
          </div>

          {/* Right: Summary */}
          <aside className="lg:col-span-5">
            <div className="sticky top-28 rounded-3xl border border-neutral-200 bg-white p-6 shadow-elevated">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold text-obsidian-950">Order Summary</h2>
                <Link to="/cart" className="text-xs font-bold text-brand-600 hover:underline">
                  Edit Cart
                </Link>
              </div>

              <div className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div
                    key={item.food_item_id}
                    className="flex items-center justify-between gap-3 border-b border-neutral-100 pb-3 text-sm"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-obsidian-950">{item.name}</p>
                      <p className="text-xs text-neutral-500">
                        Qty {item.quantity} × {formatINR(item.price)}
                      </p>
                    </div>
                    <span className="font-bold text-obsidian-950">
                      {formatINR(Number(item.price) * Number(item.quantity))}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-5 space-y-2.5 text-sm">
                <div className="flex justify-between text-neutral-600">
                  <span>Subtotal</span>
                  <span className="font-semibold text-obsidian-950">{formatINR(subtotal)}</span>
                </div>
                <div className="flex justify-between text-neutral-600">
                  <span>Delivery Charges</span>
                  <span className="font-semibold text-obsidian-950">
                    {deliveryCharge === 0 ? (
                      <span className="text-emerald-600">FREE</span>
                    ) : (
                      formatINR(deliveryCharge)
                    )}
                  </span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Coupon ({coupon?.code})</span>
                    <span className="font-bold">−{formatINR(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-neutral-200 pt-3.5 text-base font-extrabold text-obsidian-950">
                  <span>Total Payable</span>
                  <span className="font-display text-2xl text-brand-600">{formatINR(grandTotal)}</span>
                </div>
              </div>

              {/* Email OTP Verification Box (Powered by Resend) */}
              <div className="mt-5 rounded-2xl border border-brand-200 bg-brand-50/60 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-800">
                    <Mail className="h-4 w-4 text-brand-600" /> Email OTP Verification
                  </p>
                  {otpVerificationToken && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                      <CheckCircle2 className="h-3 w-3" /> Verified
                    </span>
                  )}
                </div>

                {otpVerificationToken ? (
                  <p className="mt-2 text-xs font-medium text-emerald-800">
                    <strong>{otpEmail}</strong> is verified via Resend OTP. You can now place your order!
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    <div className="flex gap-2">
                      <input
                        type="email"
                        value={otpEmail}
                        onChange={(e) => {
                          setOtpEmail(e.target.value);
                          setOtpSent(false);
                          setOtpVerificationToken('');
                        }}
                        placeholder="Enter email to receive OTP"
                        className="input-field py-2 text-xs"
                      />
                      <button
                        type="button"
                        disabled={otpSending || otpCooldown > 0}
                        onClick={handleSendOtp}
                        className="btn-dark shrink-0 rounded-xl px-4 py-2 text-xs"
                      >
                        {otpSending
                          ? 'Sending...'
                          : otpCooldown > 0
                            ? `Resend (${otpCooldown}s)`
                            : otpSent
                              ? 'Resend OTP'
                              : 'Send OTP'}
                      </button>
                    </div>

                    {otpSent && (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                          placeholder="Enter 6-digit OTP"
                          className="input-field py-2 text-center font-mono text-sm font-bold tracking-[0.35em]"
                        />
                        <button
                          type="button"
                          disabled={otpVerifying || otpCode.length !== 6}
                          onClick={handleVerifyOtp}
                          className="btn-primary shrink-0 rounded-xl px-4 py-2 text-xs"
                        >
                          {otpVerifying ? 'Checking...' : 'Verify OTP'}
                        </button>
                      </div>
                    )}

                    <p className="text-[11px] text-brand-900/80">
                      A 6-digit OTP will be emailed via Resend before order confirmation.
                    </p>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={placing || !otpVerificationToken}
                className="btn-primary mt-5 w-full py-3.5 text-base"
              >
                <Lock className="h-4 w-4" />
                {placing
                  ? 'Placing Your Order...'
                  : !otpVerificationToken
                    ? 'Verify Email OTP to Place Order'
                    : paymentMethod === 'ONLINE'
                      ? `Proceed to Pay ${formatINR(grandTotal)}`
                      : `Place Order • ${formatINR(grandTotal)}`}
              </button>

              <p className="mt-3 text-center text-[11px] text-neutral-500">
                Prices are securely re-verified by our server before order confirmation.
              </p>
            </div>
          </aside>
        </form>
      </div>

      <PaymentSandboxModal
        open={sandboxModalOpen}
        amount={grandTotal}
        onClose={() => setSandboxModalOpen(false)}
        onAuthorize={(authResult) => {
          setSandboxModalOpen(false);
          submitOrderToServer(authResult);
        }}
      />
    </div>
  );
}
