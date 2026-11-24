import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  marketplaceService,
  type MarketplaceCardItem,
  type CategoryRow,
} from '../../services/marketplaceService';
import type { StorageType } from '@keepspace/shared';
import { PublicLandingSections } from './components/PublicLandingSections';
import { Footer } from '../../components/layout/Footer';
import {
  Search,
  MapPin,
  Box,
  Star,
  ChevronDown,
  RotateCw,
  Package,
  Warehouse,
  Car,
  DoorOpen,
  ArrowRight,
  ShieldCheck,
  Maximize2,
  LayoutGrid,
  Check,
} from 'lucide-react';

const CITIES = ['All Cities', 'Bengaluru', 'Mumbai', 'Gurugram', 'Delhi NCR', 'Hyderabad', 'Pune', 'Chennai'];

const STORAGE_TYPE_OPTIONS = [
  { value: 'all', label: 'All Storage Types' },
  { value: 'warehouse', label: 'Warehouse Storage' },
  { value: 'commercial_unit', label: 'Self Storage Units' },
  { value: 'garage', label: 'Garage Storage' },
  { value: 'room', label: 'Private Rooms' },
  { value: 'basement', label: 'Basement Storage' },
  { value: 'closet', label: 'Closet / Locker' },
];

// The 4 prominent feature categories
const FEATURED_CATEGORIES = [
  {
    id: 'warehouse',
    title: 'Warehouse Storage',
    subtitle: 'Store bulk items in secure warehouses',
    image: '/images/card-warehouse.jpg',
    badge: '★ Top Rated',
    icon: Warehouse,
    storageType: 'warehouse' as StorageType,
  },
  {
    id: 'self_storage',
    title: 'Self Storage Units',
    subtitle: 'Safe & flexible storage units',
    image: '/images/card-self-storage.jpg',
    badge: '🔥 Popular',
    icon: Package,
    storageType: 'commercial_unit' as StorageType,
  },
  {
    id: 'garage',
    title: 'Garage Storage',
    subtitle: 'Park & store with peace of mind',
    image: '/images/card-garage.jpg',
    icon: Car,
    storageType: 'garage' as StorageType,
  },
  {
    id: 'room',
    title: 'Private Rooms',
    subtitle: 'Secure private rooms for your needs',
    image: '/images/card-private-room.jpg',
    icon: DoorOpen,
    storageType: 'room' as StorageType,
  },
];

export function MarketplaceBrowsePage() {
  const { isAuthenticated, isHost } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [listings, setListings] = useState<MarketplaceCardItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>(
    searchParams.get('category') || 'all'
  );
  const [selectedCity, setSelectedCity] = useState<string>(
    searchParams.get('city') || 'All Cities'
  );
  const [selectedStorageType, setSelectedStorageType] = useState<string>(
    searchParams.get('storageType') || 'all'
  );
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);

  useEffect(() => {
    loadCategories();
  }, []);

  // Fetch live listings only when user is authenticated
  useEffect(() => {
    if (isAuthenticated) {
      fetchListings();
    } else {
      setListings([]);
      setLoading(false);
    }
  }, [isAuthenticated, selectedCategory, selectedCity, selectedStorageType]);

  const loadCategories = async () => {
    try {
      const cats = await marketplaceService.getCategories();
      setCategories(cats);
    } catch (err) {
      console.error('Error loading categories:', err);
    }
  };

  const fetchListings = async () => {
    if (!isAuthenticated) return;
    try {
      setLoading(true);
      const filters: Parameters<typeof marketplaceService.searchListings>[0] = {};
      if (selectedStorageType !== 'all') {
        filters.storageType = selectedStorageType as StorageType;
      }
      if (selectedCity !== 'All Cities') {
        filters.city = selectedCity;
      }

      const results = await marketplaceService.searchListings(filters);

      let filtered = results;
      if (selectedCategory !== 'all') {
        const cat = categories.find((c) => c.slug === selectedCategory);
        if (cat) {
          filtered = results.filter((item) => item.categoryName === cat.name);
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        filtered = filtered.filter(
          (i) =>
            i.title.toLowerCase().includes(q) ||
            i.city.toLowerCase().includes(q) ||
            i.description.toLowerCase().includes(q)
        );
      }

      setListings(filtered);
    } catch (err: unknown) {
      console.error(
        'Error fetching marketplace listings:',
        err instanceof Error ? err.message : err
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      const params = new URLSearchParams();
      if (selectedCity !== 'All Cities') params.set('city', selectedCity);
      if (selectedStorageType !== 'all') params.set('storageType', selectedStorageType);
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      const queryStr = params.toString() ? `?${params.toString()}` : '';
      navigate(`/login?redirect=${encodeURIComponent('/browse' + queryStr)}`);
      return;
    }
    fetchListings();
  };

  const handleExploreCategory = (storageType: StorageType) => {
    if (!isAuthenticated) {
      navigate(`/login?redirect=${encodeURIComponent(`/browse?storageType=${storageType}`)}`);
      return;
    }
    setSelectedStorageType(storageType);
    window.scrollTo({ top: 580, behavior: 'smooth' });
  };

  const selectedCategoryLabel =
    selectedCategory === 'all'
      ? 'All Categories'
      : categories.find((c) => c.slug === selectedCategory)?.name || 'All Categories';

  return (
    <div className="min-h-screen bg-[#FEF9F6] text-[#1A1D20] flex flex-col justify-between">
      <div>
        {/* Hero Section with Artwork as Background extending seamlessly behind header */}
        <section
          className="relative overflow-hidden bg-no-repeat -mt-18 pt-28 pb-24 sm:pt-36 sm:pb-32 border-b border-rose-100/60 min-h-[500px] sm:min-h-[560px] lg:min-h-[600px] flex items-center"
          style={{
            backgroundImage: 'url(/images/keepspace-hero-bg.jpg)',
            backgroundPosition: 'right bottom',
            backgroundSize: 'cover',
          }}
        >
          {/* Subtle left-side readability scrim for headline while preserving warehouse artwork on right */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#FFF5F0]/85 via-[#FFF5F0]/30 to-transparent w-full md:w-3/5 pointer-events-none" />

          <div className="container mx-auto px-4 sm:px-8 relative z-10">
            <div className="max-w-xl space-y-4 text-left bg-white/60 md:bg-transparent backdrop-blur-[2px] md:backdrop-blur-none p-4 sm:p-0 rounded-2xl">
              {/* Verified Marketplace Pill */}
              <div className="inline-flex items-center gap-1.5 rounded-full border border-rose-300/70 bg-white/90 backdrop-blur-xs px-3.5 py-1 text-xs font-semibold text-[#780000] shadow-xs">
                <ShieldCheck className="h-4 w-4 text-[#780000]" />
                <span>Verified Marketplace</span>
              </div>

              {/* Main Headline */}
              <h1 className="text-3xl sm:text-5xl lg:text-[3.6rem] font-black tracking-tight text-[#111827] leading-[1.08]">
                Find Storage Space
                <span className="block text-[#111827]">Near You</span>
              </h1>

              {/* Subtitle */}
              <p className="text-xs sm:text-base text-gray-700 font-normal leading-relaxed max-w-md pt-1 drop-shadow-2xs">
                Discover secure, hyper-local storage units, warehouses, garages, and private rooms across India.
              </p>
            </div>
          </div>
        </section>

        {/* Floating Combined Search Bar */}
        <section className="relative -mt-10 sm:-mt-12 z-30 px-4">
          <div className="container mx-auto max-w-5xl">
            <form
              onSubmit={handleSearchSubmit}
              className="rounded-2xl md:rounded-full bg-white p-2 sm:p-2.5 pl-4 sm:pl-7 shadow-xl shadow-black/6 border border-gray-100 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3"
            >
              {/* Part 1: Search Keywords */}
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <Search className="h-4 w-4 text-gray-400 shrink-0" />
                <input
                  type="text"
                  placeholder="Search by keywords, landmarks, or neighborhood..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-transparent text-xs sm:text-sm font-medium text-gray-800 placeholder-gray-400 focus:outline-hidden"
                />
              </div>

              <div className="hidden md:block w-px h-8 bg-gray-200" />

              {/* Part 2: City Selector */}
              <div className="flex items-center gap-2 px-1">
                <MapPin className="h-4 w-4 text-[#C1121F] shrink-0" />
                <select
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  className="bg-transparent text-xs sm:text-sm font-semibold text-gray-800 focus:outline-hidden cursor-pointer pr-4"
                >
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="hidden md:block w-px h-8 bg-gray-200" />

              {/* Part 3: Storage Type Selector */}
              <div className="flex items-center gap-2 px-1">
                <Box className="h-4 w-4 text-[#C1121F] shrink-0" />
                <select
                  value={selectedStorageType}
                  onChange={(e) => setSelectedStorageType(e.target.value)}
                  className="bg-transparent text-xs sm:text-sm font-semibold text-gray-800 focus:outline-hidden cursor-pointer pr-4"
                >
                  {STORAGE_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Part 4: Search Action Button */}
              <button
                type="submit"
                className="rounded-full bg-[#780000] hover:bg-[#600000] text-white px-7 sm:px-8 py-3.5 text-xs font-bold tracking-wide flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all shrink-0 cursor-pointer"
              >
                <Search className="h-4 w-4" />
                <span>{isAuthenticated ? 'Search' : 'Search Spaces'}</span>
              </button>
            </form>

            {/* Category Filter Pills / Dropdown */}
            {isAuthenticated && (
              <div className="relative mt-4 px-2">
                <button
                  type="button"
                  onClick={() => setIsCategoryMenuOpen(!isCategoryMenuOpen)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#780000] hover:bg-[#600000] text-white px-5 py-2 text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span>{selectedCategoryLabel}</span>
                  <ChevronDown
                    className={`h-3 w-3 transition-transform ${isCategoryMenuOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {/* Dropdown Menu */}
                {isCategoryMenuOpen && (
                  <div className="absolute left-2 top-full mt-2 w-64 rounded-2xl border border-gray-100 bg-white p-2 shadow-xl z-40 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory('all');
                        setIsCategoryMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                        selectedCategory === 'all'
                          ? 'bg-rose-50 text-[#780000]'
                          : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <span>All Categories</span>
                      {selectedCategory === 'all' && (
                        <Check className="h-3.5 w-3.5 text-[#780000]" />
                      )}
                    </button>
                    {categories.map((c) => (
                      <button
                        type="button"
                        key={c.id}
                        onClick={() => {
                          setSelectedCategory(c.slug);
                          setIsCategoryMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                          selectedCategory === c.slug
                            ? 'bg-rose-50 text-[#780000]'
                            : 'text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        <span>{c.name}</span>
                        {selectedCategory === c.slug && (
                          <Check className="h-3.5 w-3.5 text-[#780000]" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* LOGGED OUT VIEW: Public Landing Page Sections (Brand intro, categories, how it works, trust, become a host) */}
        {!isAuthenticated && (
          <PublicLandingSections onSelectCategory={handleExploreCategory} />
        )}

        {/* LOGGED IN VIEW: Full Marketplace Listings Grid */}
        {isAuthenticated && (
          <main className="container mx-auto max-w-6xl px-4 sm:px-8 pt-8 pb-16 space-y-8">
            {/* Count Header & Refresh */}
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-1.5 h-5 bg-[#780000] rounded-full" />
                <h2 className="text-sm font-semibold text-gray-800">
                  Showing <span className="font-bold text-[#780000]">{listings.length}</span> available storage spaces
                </h2>
              </div>

              <button
                type="button"
                onClick={fetchListings}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-[#780000] transition-colors cursor-pointer"
              >
                <RotateCw className="h-3.5 w-3.5 text-gray-500" />
                <span>Refresh</span>
              </button>
            </div>

            {/* 4 Feature / Category Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {FEATURED_CATEGORIES.map((card) => {
                const Icon = card.icon;
                const isSelected = selectedStorageType === card.storageType;

                return (
                  <div
                    key={card.id}
                    onClick={() => handleExploreCategory(card.storageType)}
                    className={`group rounded-2xl border bg-white overflow-hidden shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between cursor-pointer ${
                      isSelected ? 'border-[#780000] ring-2 ring-[#780000]/15' : 'border-gray-100'
                    }`}
                  >
                    <div>
                      {/* Card Image */}
                      <div className="relative h-44 sm:h-48 w-full bg-stone-100 overflow-hidden">
                        <img
                          src={card.image}
                          alt={card.title}
                          className="h-full w-full object-cover block transition-transform duration-500 group-hover:scale-105"
                          loading="eager"
                        />

                        {/* Top Right Badge if present */}
                        {card.badge && (
                          <div className="absolute top-2.5 right-2.5">
                            <span className="rounded-full bg-white/95 backdrop-blur-xs px-2.5 py-0.5 text-[10px] font-bold text-[#780000] shadow-xs">
                              {card.badge}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Card Body */}
                      <div className="p-4 space-y-2">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-[#780000] shrink-0">
                            <Icon className="h-4 w-4" />
                          </div>
                          <h3 className="font-bold text-sm text-gray-900 group-hover:text-[#780000] transition-colors leading-tight">
                            {card.title}
                          </h3>
                        </div>

                        <p className="text-xs text-gray-500 leading-relaxed pl-0.5">
                          {card.subtitle}
                        </p>
                      </div>
                    </div>

                    {/* Explore Link at Bottom */}
                    <div className="px-4 pb-4 pt-1 flex items-center justify-center border-t border-gray-50">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#780000] group-hover:gap-1.5 transition-all">
                        <span>Explore</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Live Marketplace Spaces Grid */}
            <div className="space-y-6 pt-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-900">
                  {selectedStorageType !== 'all'
                    ? `Spaces matching "${STORAGE_TYPE_OPTIONS.find((s) => s.value === selectedStorageType)?.label}"`
                    : 'All Verified Spaces Across India'}
                </h3>
                {selectedStorageType !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedStorageType('all')}
                    className="text-xs font-semibold text-[#780000] hover:underline"
                  >
                    Clear storage filter
                  </button>
                )}
              </div>

              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-80 rounded-2xl border border-gray-100 bg-white animate-pulse"
                    />
                  ))}
                </div>
              ) : listings.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-white p-12 text-center space-y-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-[#780000] mx-auto">
                    <Box className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-bold text-base text-gray-900">No storage spaces published in this view</h4>
                    <p className="text-xs text-gray-500 max-w-sm mx-auto">
                      {isHost
                        ? 'Be the first to list an available room, garage, or commercial warehouse in this location!'
                        : 'Try adjusting your filters, city selection, or search keywords to discover available spaces.'}
                    </p>
                  </div>
                  <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory('all');
                        setSelectedCity('All Cities');
                        setSelectedStorageType('all');
                        setSearchQuery('');
                      }}
                      className="rounded-full bg-gray-100 px-5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-200 transition-colors"
                    >
                      Reset Filters
                    </button>
                    {isHost && (
                      <Link
                        to="/host/listings/new"
                        className="rounded-full bg-[#780000] px-5 py-2 text-xs font-semibold text-white hover:bg-[#600000] transition-colors shadow-xs"
                      >
                        List a Storage Space
                      </Link>
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {listings.map((item) => {
                    const monthlyRate = item.monthlyRatePaise
                      ? Math.round(item.monthlyRatePaise / 100)
                      : 0;
                    const dailyRate = item.dailyRatePaise
                      ? Math.round(item.dailyRatePaise / 100)
                      : 0;

                    return (
                      <Link
                        key={item.id}
                        to={`/listings/${item.id}`}
                        className="group rounded-2xl border border-gray-100 bg-white overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col justify-between"
                      >
                        <div>
                          {/* Photo Header */}
                          <div className="relative h-48 w-full bg-stone-100 overflow-hidden">
                            {item.coverImageUrl ? (
                              <img
                                src={item.coverImageUrl}
                                alt={item.title}
                                className="h-full w-full object-cover block transition-transform duration-500 group-hover:scale-105"
                                loading="eager"
                              />
                            ) : (
                              <div className="h-full w-full flex items-center justify-center text-gray-400 text-xs">
                                KeepSpace Verified Space
                              </div>
                            )}

                            <div className="absolute top-3 left-3">
                              <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold text-gray-800 backdrop-blur-xs shadow-xs capitalize">
                                {item.categoryName || item.storageType}
                              </span>
                            </div>

                            {item.hostRating ? (
                              <div className="absolute top-3 right-3 flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-bold text-gray-800 backdrop-blur-xs shadow-xs">
                                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                <span>{item.hostRating.toFixed(1)}</span>
                              </div>
                            ) : null}
                          </div>

                          {/* Card Content */}
                          <div className="p-5 space-y-2.5">
                            <div className="flex items-center gap-1 text-xs text-gray-500">
                              <MapPin className="h-3.5 w-3.5 text-[#780000] shrink-0" />
                              <span className="truncate">
                                {item.city}, {item.state}
                              </span>
                              <span className="text-[10px] text-sky-700 bg-sky-50 px-1.5 py-0.2 rounded font-mono">
                                ~1km zone
                              </span>
                            </div>

                            <h4 className="font-bold text-base text-gray-900 line-clamp-1 group-hover:text-[#780000] transition-colors">
                              {item.title}
                            </h4>

                            <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">
                              {item.description}
                            </p>

                            <div className="flex items-center gap-4 text-xs text-gray-700 pt-2 border-t border-gray-100">
                              <div className="flex items-center gap-1.5">
                                <Box className="h-3.5 w-3.5 text-[#780000]" />
                                <span className="font-semibold">{item.totalVolumeCuft} cu. ft.</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <Maximize2 className="h-3.5 w-3.5 text-[#780000]" />
                                <span className="font-semibold">{item.totalAreaSqft} sq. ft.</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Rates Footer */}
                        <div className="p-4 bg-gray-50/70 border-t border-gray-100 flex items-center justify-between">
                          <div>
                            <span className="text-[11px] text-gray-500 block">Starting at</span>
                            <span className="text-base font-black text-gray-900">
                              ₹{monthlyRate.toLocaleString()}
                            </span>
                            <span className="text-xs text-gray-500"> / month</span>
                          </div>

                          {dailyRate > 0 && (
                            <div className="text-right">
                              <span className="text-[11px] text-gray-500 block">or per day</span>
                              <span className="text-xs font-bold text-[#780000]">
                                ₹{dailyRate}
                              </span>
                              <span className="text-[11px] text-gray-500"> / day</span>
                            </div>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </main>
        )}
      </div>

      {/* Global Footer with Animated Forklift */}
      <Footer />
    </div>
  );
}

export default MarketplaceBrowsePage;
