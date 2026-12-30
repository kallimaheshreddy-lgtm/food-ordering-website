import { useEffect, useState } from 'react';
import { UserProfile } from '@clerk/react';
import { Lock, MapPin, Plus, Star, Trash2, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/authService';
import { addressService } from '../services/addressService';
import { isClerkEnabled } from '../config/clerk';

const BLANK_ADDRESS = {
  label: 'Home',
  recipientName: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  landmark: '',
  city: 'Bengaluru',
  state: 'Karnataka',
  pincode: '',
  isDefault: false,
};

export default function ProfilePage() {
  const { user, updateUserState } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState('profile');

  // Profile form
  const [profileForm, setProfileForm] = useState({
    fullName: user?.full_name || '',
    phone: user?.phone || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Password form
  const [passForm, setPassForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPass, setSavingPass] = useState(false);

  // Addresses
  const [addresses, setAddresses] = useState([]);
  const [addrForm, setAddrForm] = useState(BLANK_ADDRESS);
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [savingAddr, setSavingAddr] = useState(false);

  const loadAddresses = () => {
    addressService.list().then(setAddresses).catch(() => {});
  };

  useEffect(() => {
    setProfileForm({ fullName: user?.full_name || '', phone: user?.phone || '' });
  }, [user]);

  useEffect(() => {
    loadAddresses();
  }, []);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await authService.updateProfile({
        fullName: profileForm.fullName.trim(),
        phone: profileForm.phone.trim() || undefined,
      });
      updateUserState(res.data.user);
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    if (passForm.newPassword !== passForm.confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    setSavingPass(true);
    try {
      const res = await authService.changePassword({
        currentPassword: passForm.currentPassword,
        newPassword: passForm.newPassword,
      });
      setPassForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingPass(false);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    setSavingAddr(true);
    try {
      const res = await addressService.create(addrForm);
      showToast(res.message);
      setAddrForm(BLANK_ADDRESS);
      setShowAddrForm(false);
      loadAddresses();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingAddr(false);
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      const res = await addressService.remove(id);
      showToast(res.message, 'info');
      loadAddresses();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSetDefault = async (id) => {
    try {
      const res = await addressService.setDefault(id);
      showToast(res.message);
      loadAddresses();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="min-h-[80vh] bg-neutral-50/50 py-10">
      <div className="section-container max-w-5xl">
        <div className="mb-8 flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-obsidian-950 font-display text-2xl font-extrabold text-brand-500">
            {user?.full_name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div>
            <h1 className="font-display text-3xl font-extrabold text-obsidian-950">
              {user?.full_name}
            </h1>
            <p className="text-sm text-neutral-500">{user?.email}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-6 flex flex-wrap gap-2">
          {[
            { id: 'profile', label: isClerkEnabled ? 'Account & Security' : 'Profile Details', icon: User },
            { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
            ...(!isClerkEnabled ? [{ id: 'security', label: 'Security & Password', icon: Lock }] : []),
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all ${
                  tab === item.id
                    ? 'bg-obsidian-950 text-white shadow-sm'
                    : 'border border-neutral-200 bg-white text-obsidian-800 hover:border-brand-500'
                }`}
              >
                <Icon className="h-4 w-4" /> {item.label}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Profile */}
        {tab === 'profile' &&
          (isClerkEnabled ? (
            <div className="overflow-x-auto">
              <UserProfile routing="hash" />
            </div>
          ) : (
            <form
              onSubmit={handleProfileSave}
              className="max-w-xl space-y-4 rounded-3xl border border-neutral-200 bg-white p-6 shadow-card sm:p-8"
            >
            <h2 className="font-display text-2xl font-bold text-obsidian-950">Personal Information</h2>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-obsidian-800">Full Name</label>
              <input
                required
                value={profileForm.fullName}
                onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-obsidian-800">Email Address</label>
              <input disabled value={user?.email || ''} className="input-field bg-neutral-100 text-neutral-500" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-obsidian-800">Mobile Number</label>
              <input
                maxLength={10}
                value={profileForm.phone}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, phone: e.target.value.replace(/\D/g, '') })
                }
                className="input-field"
                placeholder="10-digit Indian mobile number"
              />
            </div>
            <button type="submit" disabled={savingProfile} className="btn-primary">
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
          ))}

        {/* Tab 2: Addresses */}
        {tab === 'addresses' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-obsidian-950">
                Delivery Addresses ({addresses.length})
              </h2>
              <button
                type="button"
                onClick={() => setShowAddrForm((s) => !s)}
                className="btn-primary py-2 text-xs"
              >
                <Plus className="h-4 w-4" /> Add New Address
              </button>
            </div>

            {showAddrForm && (
              <form
                onSubmit={handleAddAddress}
                className="grid gap-4 rounded-3xl border border-brand-200 bg-white p-6 shadow-card sm:grid-cols-2"
              >
                <div>
                  <label className="mb-1 block text-xs font-bold">Label</label>
                  <select
                    value={addrForm.label}
                    onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                    className="input-field"
                  >
                    <option value="Home">Home</option>
                    <option value="Work">Work</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Recipient Name *</label>
                  <input
                    required
                    value={addrForm.recipientName}
                    onChange={(e) => setAddrForm({ ...addrForm, recipientName: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Mobile Number *</label>
                  <input
                    required
                    maxLength={10}
                    value={addrForm.phone}
                    onChange={(e) =>
                      setAddrForm({ ...addrForm, phone: e.target.value.replace(/\D/g, '') })
                    }
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Pincode *</label>
                  <input
                    required
                    maxLength={6}
                    value={addrForm.pincode}
                    onChange={(e) =>
                      setAddrForm({ ...addrForm, pincode: e.target.value.replace(/\D/g, '') })
                    }
                    className="input-field"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold">Address Line 1 *</label>
                  <input
                    required
                    value={addrForm.addressLine1}
                    onChange={(e) => setAddrForm({ ...addrForm, addressLine1: e.target.value })}
                    className="input-field"
                    placeholder="House/Flat No., Building, Street"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Landmark (Optional)</label>
                  <input
                    value={addrForm.landmark}
                    onChange={(e) => setAddrForm({ ...addrForm, landmark: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">City *</label>
                  <input
                    required
                    value={addrForm.city}
                    onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                    className="input-field"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={addrForm.isDefault}
                    onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })}
                    className="h-4 w-4 rounded accent-brand-600"
                  />
                  Set as default delivery address
                </label>
                <div className="flex gap-2 sm:col-span-2">
                  <button type="submit" disabled={savingAddr} className="btn-primary">
                    {savingAddr ? 'Saving...' : 'Save Address'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddrForm(false)}
                    className="btn-outline"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-5 shadow-card"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-obsidian-950 px-3 py-0.5 text-[10px] font-bold uppercase text-white">
                        {addr.label}
                      </span>
                      {Boolean(addr.is_default) && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-600">
                          <Star className="h-3.5 w-3.5 fill-brand-500" /> Default
                        </span>
                      )}
                    </div>
                    <p className="mt-3 text-sm font-bold text-obsidian-950">{addr.recipient_name}</p>
                    <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                      {addr.address_line1}
                      {addr.landmark ? `, Near ${addr.landmark}` : ''}
                      <br />
                      {addr.city}, {addr.state} - {addr.pincode}
                    </p>
                    <p className="mt-2 text-xs font-semibold text-obsidian-800">Phone: {addr.phone}</p>
                  </div>

                  <div className="mt-4 flex items-center gap-3 border-t border-neutral-100 pt-3">
                    {!addr.is_default && (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(addr.id)}
                        className="text-xs font-bold text-brand-600 hover:underline"
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </div>
              ))}
              {!addresses.length && !showAddrForm && (
                <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-500 sm:col-span-2">
                  No saved addresses yet. Add one for lightning-fast checkout!
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Security */}
        {tab === 'security' && (
          <form
            onSubmit={handlePasswordSave}
            className="max-w-xl space-y-4 rounded-3xl border border-neutral-200 bg-white p-6 shadow-card sm:p-8"
          >
            <h2 className="font-display text-2xl font-bold text-obsidian-950">Change Password</h2>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-obsidian-800">
                Current Password
              </label>
              <input
                type="password"
                required
                value={passForm.currentPassword}
                onChange={(e) => setPassForm({ ...passForm, currentPassword: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-obsidian-800">New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={passForm.newPassword}
                onChange={(e) => setPassForm({ ...passForm, newPassword: e.target.value })}
                className="input-field"
                placeholder="Min 8 characters with a number"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-obsidian-800">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                value={passForm.confirmPassword}
                onChange={(e) => setPassForm({ ...passForm, confirmPassword: e.target.value })}
                className="input-field"
              />
            </div>
            <button type="submit" disabled={savingPass} className="btn-primary">
              {savingPass ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
