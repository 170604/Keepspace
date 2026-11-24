import { Link } from 'react-router-dom';
import type { StorageType } from '@keepspace/shared';
import {
  ShieldCheck,
  MapPin,
  Lock,
  ArrowRight,
  Warehouse,
  Package,
  Car,
  DoorOpen,
  Search,
  CreditCard,
  QrCode,
  Award,
  CheckCircle2,
  Building2,
  Coins,
  Sparkles,
} from 'lucide-react';

interface PublicLandingSectionsProps {
  onSelectCategory: (storageType: StorageType) => void;
}

export function PublicLandingSections({ onSelectCategory }: PublicLandingSectionsProps) {
  const featuredCategories = [
    {
      id: 'warehouse',
      title: 'Warehouse Storage',
      subtitle: 'Store bulk goods, commercial pallets & business inventory in secure industrial hubs.',
      image: '/images/card-warehouse.jpg',
      badge: '★ Top Rated',
      icon: Warehouse,
      storageType: 'warehouse' as StorageType,
      metric: 'Industrial & B2B',
    },
    {
      id: 'self_storage',
      title: 'Self Storage Units',
      subtitle: 'Safe, private, and flexible lockable units for household items and personal belongings.',
      image: '/images/card-self-storage.jpg',
      badge: '🔥 Popular',
      icon: Package,
      storageType: 'commercial_unit' as StorageType,
      metric: 'Household & Personal',
    },
    {
      id: 'garage',
      title: 'Garage Storage',
      subtitle: 'Covered and lockable vehicle parking, seasonal gear, sports equipment, and tools.',
      image: '/images/card-garage.jpg',
      icon: Car,
      storageType: 'garage' as StorageType,
      metric: 'Vehicles & Equipment',
    },
    {
      id: 'room',
      title: 'Private Rooms',
      subtitle: 'Clean, lockable residential rooms for excess furniture, study boxes, and luggage.',
      image: '/images/card-private-room.jpg',
      icon: DoorOpen,
      storageType: 'room' as StorageType,
      metric: 'Furniture & Boxes',
    },
  ];

  const steps = [
    {
      number: '01',
      title: 'Search & Choose',
      description:
        'Select your preferred city, storage type, and required dimensions (sq. ft. & cu. ft.). Filter spaces located in your immediate neighborhood.',
      icon: Search,
    },
    {
      number: '02',
      title: 'Reserve & Pay in INR',
      description:
        'Instant reservations with transparent daily and monthly rates. Secure checkout via UPI, Cards, or NetBanking with zero hidden commissions.',
      icon: CreditCard,
    },
    {
      number: '03',
      title: 'Digital QR Handover',
      description:
        'Complete photo-documented inventory inspection at check-in with our digital protocol. Access your space with verified host coordination.',
      icon: QrCode,
    },
  ];

  const trustPillars = [
    {
      title: '100% Identity-Verified Hosts',
      description:
        'Every host undergoes mandatory government Aadhaar and PAN verification prior to listing any physical premises.',
      icon: Award,
    },
    {
      title: '₹50,000 Protection Guarantee',
      description:
        'Every confirmed reservation includes complimentary property damage and loss protection for your total peace of mind.',
      icon: ShieldCheck,
    },
    {
      title: 'Documented QR Handover',
      description:
        'Digital check-in and check-out logs photographic condition reports and timestamps to eliminate disputes.',
      icon: CheckCircle2,
    },
    {
      title: 'Transparent, No-Surprise Rates',
      description:
        'Clear daily and monthly rates in Indian Rupees. What you see is what you pay—no surprise lock-in penalties.',
      icon: Coins,
    },
  ];

  return (
    <div className="space-y-20 pt-6 pb-12">
      {/* 1. Brand Introduction Section */}
      <section className="container mx-auto max-w-6xl px-4 sm:px-8">
        <div className="rounded-3xl bg-gradient-to-br from-white via-[#FFF9F5] to-rose-50/50 border border-rose-100/80 p-8 sm:p-12 shadow-sm space-y-8">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200/80 px-3.5 py-1 text-xs font-semibold text-[#780000]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>India's Modern Storage Network</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-gray-900 tracking-tight leading-tight">
              Physical Storage Made Simple, Affordable & Hyper-Local
            </h2>
            <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
              KeepSpace is India's dedicated peer-to-peer and commercial storage rental platform.
              We connect individuals, families, and businesses with verified local hosts who have
              underutilized space—delivering safe storage right in your neighborhood at up to 50%
              lower cost than commercial facilities.
            </p>
          </div>

          {/* 3 Value Pillars */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            <div className="rounded-2xl bg-white p-5 border border-gray-100 shadow-xs space-y-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-[#780000]">
                <MapPin className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-sm text-gray-900">Hyper-Local Convenience</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Units located within 1–5 km of your home or office in Bengaluru, Mumbai, Delhi NCR,
                and top hubs. No remote industrial drives.
              </p>
            </div>

            <div className="rounded-2xl bg-white p-5 border border-gray-100 shadow-xs space-y-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-[#780000]">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-sm text-gray-900">Bank-Grade Verification</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Multi-tier Aadhaar and PAN verification for every host, paired with complimentary
                ₹50,000 damage coverage on every booking.
              </p>
            </div>

            <div className="rounded-2xl bg-white p-5 border border-gray-100 shadow-xs space-y-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-[#780000]">
                <Coins className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-sm text-gray-900">Flexible Rental Terms</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Rent by the day or month with zero rigid lock-ins. Pay only for the exact space and
                duration you require.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Storage Category Introduction */}
      <section className="container mx-auto max-w-6xl px-4 sm:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#780000]">
              <Package className="h-3.5 w-3.5" />
              <span>Explore Categories</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
              Storage Spaces Tailored for Every Need
            </h2>
          </div>
          <Link
            to="/login?redirect=/browse"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#780000] hover:underline shrink-0"
          >
            <span>Sign in to browse all listings</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featuredCategories.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.id}
                onClick={() => onSelectCategory(card.storageType)}
                className="group rounded-2xl border border-gray-100 bg-white overflow-hidden shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="relative h-44 sm:h-48 w-full bg-stone-100 overflow-hidden">
                    <img
                      src={card.image}
                      alt={card.title}
                      className="h-full w-full object-cover block transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                    {card.badge && (
                      <div className="absolute top-2.5 right-2.5">
                        <span className="rounded-full bg-white/95 backdrop-blur-xs px-2.5 py-0.5 text-[10px] font-bold text-[#780000] shadow-xs">
                          {card.badge}
                        </span>
                      </div>
                    )}
                    <div className="absolute bottom-2.5 left-2.5">
                      <span className="rounded-full bg-black/60 backdrop-blur-xs px-2 py-0.5 text-[9px] font-medium text-white">
                        {card.metric}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-[#780000] shrink-0">
                        <Icon className="h-4 w-4" />
                      </div>
                      <h3 className="font-bold text-sm text-gray-900 group-hover:text-[#780000] transition-colors leading-tight">
                        {card.title}
                      </h3>
                    </div>
                    <p className="text-xs text-gray-500 leading-relaxed">
                      {card.subtitle}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-1 flex items-center justify-between border-t border-gray-50 text-xs font-bold text-[#780000]">
                  <span>Explore Spaces</span>
                  <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. How KeepSpace Works */}
      <section className="container mx-auto max-w-6xl px-4 sm:px-8 space-y-10">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3.5 py-1 text-xs font-semibold text-[#780000]">
            <span>Simple 3-Step Process</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
            How KeepSpace Works
          </h2>
          <p className="text-xs sm:text-sm text-gray-500">
            From search to digital move-in, rent verified storage without unnecessary paperwork.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                className="relative rounded-2xl bg-white border border-gray-100 p-6 sm:p-7 shadow-xs hover:shadow-md transition-shadow space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-[#780000]">
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="text-2xl font-black text-rose-200/90 font-mono">
                      {step.number}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-gray-900">{step.title}</h3>
                  <p className="text-xs text-gray-500 leading-relaxed">{step.description}</p>
                </div>

                {idx < steps.length - 1 && (
                  <div className="hidden lg:block absolute -right-3 top-1/2 -translate-y-1/2 z-20">
                    <div className="h-6 w-6 rounded-full bg-rose-100 flex items-center justify-center text-[#780000]">
                      <ArrowRight className="h-3 w-3" />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Trust & Security Section */}
      <section className="container mx-auto max-w-6xl px-4 sm:px-8">
        <div className="rounded-3xl bg-stone-900 text-white p-8 sm:p-12 shadow-xl space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-800 pb-8">
            <div className="space-y-2 max-w-lg">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-stone-800 border border-stone-700 px-3 py-1 text-xs font-semibold text-rose-400">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>KeepSpace Safety Standard</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                Your Goods Are Safe & Backed by India's Trusted Network
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-stone-400 max-w-sm leading-relaxed">
              We eliminate risks in peer-to-peer storage with mandatory identity checks, insurance,
              and cryptographic inventory logging.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {trustPillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div key={pillar.title} className="space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-800 text-rose-400 border border-stone-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-bold text-sm text-white">{pillar.title}</h3>
                  <p className="text-xs text-stone-400 leading-relaxed">{pillar.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Become a Host Section */}
      <section className="container mx-auto max-w-6xl px-4 sm:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#780000] via-[#8B0000] to-[#500000] text-white p-8 sm:p-12 shadow-xl">
          <div className="relative z-10 max-w-2xl space-y-5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-xs px-3.5 py-1 text-xs font-semibold text-rose-100 border border-white/20">
              <Building2 className="h-3.5 w-3.5 text-rose-200" />
              <span>Host Opportunities Across India</span>
            </div>

            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-tight">
              Have Extra Space? Earn Up to ₹1,50,000/Month as a Host
            </h2>

            <p className="text-xs sm:text-sm text-rose-100/90 leading-relaxed">
              Monetize your vacant warehouse bay, empty garage, basement, or spare room. Join over
              1,200 verified property owners in Bengaluru, Mumbai, and Delhi earning passive income
              with guaranteed payouts and host protection.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-3">
              <Link
                to="/host/onboarding"
                className="rounded-full bg-white hover:bg-stone-100 text-[#780000] px-7 py-3 text-xs font-bold tracking-wide shadow-lg hover:shadow-xl transition-all cursor-pointer inline-flex items-center gap-2"
              >
                <span>List Your Space Now</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/login?redirect=/host/dashboard"
                className="rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/25 px-6 py-3 text-xs font-semibold transition-colors"
              >
                Host Sign In
              </Link>
            </div>
          </div>

          {/* Decorative Background Accents */}
          <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white to-transparent pointer-events-none" />
        </div>
      </section>
    </div>
  );
}

export default PublicLandingSections;
