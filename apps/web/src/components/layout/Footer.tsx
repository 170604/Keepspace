import { Link } from 'react-router-dom';
import { KeepSpaceLogo } from './Header';
import { AnimatedForklift } from '../common/AnimatedForklift';
import { ShieldCheck, MapPin, Phone, Mail, Award, CheckCircle2 } from 'lucide-react';
import { APP_NAME } from '@keepspace/shared';

export function Footer() {
  return (
    <footer className="bg-stone-900 text-stone-300 relative border-t border-stone-800">
      {/* Decorative Animated Forklift Patrol at the Entrance of Footer */}
      <div className="bg-[#FEF9F6] border-b border-rose-100/70">
        <AnimatedForklift />
      </div>

      <div className="container mx-auto px-4 sm:px-8 pt-12 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 pb-12 border-b border-stone-800">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="flex items-center gap-2.5">
              <KeepSpaceLogo className="h-7 w-7 text-rose-500" />
              <span className="font-extrabold text-xl tracking-tight text-white">
                {APP_NAME}
              </span>
            </Link>
            
            <p className="text-xs text-stone-400 leading-relaxed max-w-sm">
              India's premier peer-to-peer and commercial storage rental network.
              Connecting individuals, households, and businesses with safe, affordable,
              and hyper-local storage capacity across top metropolitan centers.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-stone-800/80 px-3 py-1 text-[11px] font-medium text-stone-300 border border-stone-700/60">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                <span>₹50,000 Booking Protection</span>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-stone-800/80 px-3 py-1 text-[11px] font-medium text-stone-300 border border-stone-700/60">
                <Award className="h-3.5 w-3.5 text-amber-400" />
                <span>100% KYC Verified Hosts</span>
              </div>
            </div>
          </div>

          {/* Column 2: Storage Types */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Storage Types</h4>
            <ul className="space-y-2 text-xs text-stone-400">
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Warehouse Storage
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Self Storage Units
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Garage Storage
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Private Lockable Rooms
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Commercial Bays
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: For Hosts */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">For Hosts</h4>
            <ul className="space-y-2 text-xs text-stone-400">
              <li>
                <Link to="/host/onboarding" className="hover:text-white transition-colors">
                  List Your Storage Space
                </Link>
              </li>
              <li>
                <Link to="/host/onboarding" className="hover:text-white transition-colors">
                  Host Earnings Calculator
                </Link>
              </li>
              <li>
                <span className="text-stone-400">Host Standards & Safety</span>
              </li>
              <li>
                <span className="text-stone-400">Host Protection Policy</span>
              </li>
              <li>
                <span className="text-stone-400">Host Payout Schedule</span>
              </li>
            </ul>
          </div>

          {/* Column 4: Top Metros & Contact */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Locations & Contact</h4>
            <ul className="space-y-2 text-xs text-stone-400">
              <li className="flex items-center gap-1.5">
                <MapPin className="h-3 w-3 text-rose-500 shrink-0" />
                <span>Bengaluru &bull; Mumbai &bull; NCR</span>
              </li>
              <li className="flex items-center gap-1.5">
                <MapPin className="h-3 w-3 text-rose-500 shrink-0" />
                <span>Hyderabad &bull; Pune &bull; Chennai</span>
              </li>
              <li className="flex items-center gap-1.5 pt-1">
                <Mail className="h-3 w-3 text-stone-400 shrink-0" />
                <span>support@keepspace.in</span>
              </li>
              <li className="flex items-center gap-1.5">
                <Phone className="h-3 w-3 text-stone-400 shrink-0" />
                <span>+91 80 4567 8900</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500">
          <p>© {new Date().getFullYear()} KeepSpace Technologies Pvt. Ltd. All rights reserved.</p>
          <div className="flex items-center gap-4 text-[11px]">
            <span className="hover:text-stone-400 transition-colors cursor-pointer">Terms of Service</span>
            <span>&bull;</span>
            <span className="hover:text-stone-400 transition-colors cursor-pointer">Privacy Policy</span>
            <span>&bull;</span>
            <span className="hover:text-stone-400 transition-colors cursor-pointer">Security Standards</span>
            <span>&bull;</span>
            <span className="inline-flex items-center gap-1 text-emerald-400">
              <CheckCircle2 className="h-3 w-3" />
              <span>Systems Operational</span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
