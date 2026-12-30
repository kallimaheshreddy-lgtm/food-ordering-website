import { Link } from 'react-router-dom';
import { Clock, Flame, Mail, MapPin, Phone, Shield } from 'lucide-react';

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-obsidian-950 text-neutral-300">
      <div className="section-container py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white">
                <Flame className="h-5 w-5 fill-white" />
              </span>
              <span className="font-display text-2xl font-extrabold text-white">
                FOODIE <span className="text-brand-500">HUB</span>
              </span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-neutral-400">
              Hand-crafted recipes, authentic Indian spices, and piping-hot doorstep delivery.
              Prepared fresh in our hygienic kitchens every single day.
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              {[
                { label: 'Instagram', href: 'https://instagram.com' },
                { label: 'Facebook', href: 'https://facebook.com' },
                { label: 'X', href: 'https://x.com' },
                { label: 'YouTube', href: 'https://youtube.com' },
              ].map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full border border-neutral-800 px-3 py-1.5 text-xs font-semibold text-neutral-300 transition-colors hover:border-brand-500 hover:bg-brand-600 hover:text-white"
                >
                  {social.label}
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="mb-4 font-sans text-xs font-bold uppercase tracking-[0.2em] text-white">
              Explore
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/menu" className="hover:text-brand-400">Full Food Menu</Link></li>
              <li><Link to="/menu?category=biryani" className="hover:text-brand-400">Royal Biryani</Link></li>
              <li><Link to="/menu?category=pizza" className="hover:text-brand-400">Wood-Fired Pizza</Link></li>
              <li><Link to="/menu?category=south-indian" className="hover:text-brand-400">South Indian Tiffins</Link></li>
              <li><Link to="/track-order" className="hover:text-brand-400">Track Your Order</Link></li>
            </ul>
          </div>

          {/* Account */}
          <div>
            <h4 className="mb-4 font-sans text-xs font-bold uppercase tracking-[0.2em] text-white">
              Customer Care
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/profile" className="hover:text-brand-400">My Profile & Addresses</Link></li>
              <li><Link to="/orders" className="hover:text-brand-400">Order History</Link></li>
              <li><Link to="/wishlist" className="hover:text-brand-400">Saved Wishlist</Link></li>
              <li><Link to="/cart" className="hover:text-brand-400">Shopping Cart</Link></li>
              <li>
                <Link to="/admin/login" className="inline-flex items-center gap-1.5 text-brand-400 hover:text-brand-300">
                  <Shield className="h-3.5 w-3.5" /> Admin Dashboard
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="mb-4 font-sans text-xs font-bold uppercase tracking-[0.2em] text-white">
              Kitchen & Contact
            </h4>
            <ul className="space-y-3 text-sm text-neutral-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                <span>100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-brand-500" />
                <span>+91 98765 43210</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-brand-500" />
                <span>care@foodiehub.in</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-brand-500" />
                <span>Open Daily: 10:00 AM – 11:30 PM</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-neutral-800 pt-6 text-xs text-neutral-500 sm:flex-row">
          <p>© {year} FOODIE HUB. All rights reserved.</p>
          <p>Crafted with fresh ingredients • Payments secured in test sandbox mode</p>
        </div>
      </div>
    </footer>
  );
}
