import { Boxes, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          {/* Brand */}
          <div className="md:col-span-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-600 text-white">
                <Boxes className="h-5 w-5" />
              </div>
              <span className="text-lg font-extrabold tracking-tight text-white">STOCKWISE</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Smart E-Commerce Inventory &amp; Order System engineered for accurate stock control
              and reliable order processing.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-slate-800 px-2.5 py-1 text-xs text-teal-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Smart Inventory Platform
            </div>
          </div>

          {/* Storefront Links */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Storefront</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/" className="transition-colors hover:text-teal-400">Home</Link>
              </li>
              <li>
                <Link to="/shop" className="transition-colors hover:text-teal-400">Product Catalogue</Link>
              </li>
              <li>
                <Link to="/categories" className="transition-colors hover:text-teal-400">Categories</Link>
              </li>
              <li>
                <Link to="/cart" className="transition-colors hover:text-teal-400">Shopping Cart</Link>
              </li>
            </ul>
          </div>

          {/* Account & Admin */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Platform</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/orders" className="transition-colors hover:text-teal-400">Order History</Link>
              </li>
              <li>
                <Link to="/account" className="transition-colors hover:text-teal-400">Customer Account</Link>
              </li>
              <li>
                <Link to="/admin" className="transition-colors hover:text-teal-400">Admin Dashboard</Link>
              </li>
              <li>
                <Link to="/admin/concurrency" className="transition-colors hover:text-teal-400">Concurrency Control</Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Contact</h4>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                <span>Sector I-8, Islamabad</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-teal-400" />
                <span>stockwise@gmail.com</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-teal-400" />
                <span>+92 300 1234567</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} STOCKWISE. Smart E-Commerce Inventory &amp; Order System.</p>
          <p>Sector I-8, Islamabad · stockwise@gmail.com</p>
        </div>
      </div>
    </footer>
  );
}
