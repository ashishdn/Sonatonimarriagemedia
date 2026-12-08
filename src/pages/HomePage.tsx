import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Globe,
  HeartHandshake,
  Lock,
  MapPin,
  Search,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { BiodataCard } from '../components/BiodataCard';
import { PUBLIC_SEED_BIODATA } from '../shared/seedPublic';
import {
  BANGLADESH_DISTRICTS,
  EXPATRIATE_COUNTRIES,
  FEATURED_DISTRICTS,
} from '../shared/taxonomy';
import type { BiodataPublic, BiodataType } from '../shared/types';

interface HomePageProps {
  onNavigate: (path: string) => void;
  onOpenBiodata: (biodata: BiodataPublic) => void;
}

const TRUST_METRICS = [
  {
    value: '64 Districts',
    label: 'Complete coverage across Bangladesh divisions',
  },
  {
    value: '15+ Countries',
    label: 'Bangladeshi diaspora in UK, US, Canada & EU',
  },
  {
    value: '100% Reviewed',
    label: 'Every profile verified before publication',
  },
  {
    value: 'Zero Public Leaks',
    label: 'Full names & phone numbers stay strictly private',
  },
];

const TESTIMONIALS = [
  {
    quote:
      'We appreciated that our daughter’s full name and mobile number were never placed online. Only after our family reviewed the proposal through the desk did we speak directly.',
    author: 'Tariqul Islam Chowdhury',
    role: 'Father of Bride, Dhanmondi, Dhaka',
  },
  {
    quote:
      'Living in London, finding a verified family with shared values felt overwhelming until Shubho Porinoy arranged a clear, respectful introduction for my younger brother.',
    author: 'Barrister Mahbub Alam',
    role: 'Elder Brother of Groom, Canary Wharf, London',
  },
  {
    quote:
      'The server-side blurred photo option gave our family complete peace of mind while still presenting my daughter’s education and background with dignity.',
    author: 'Sabina Yasmin',
    role: 'Mother of Bride, Nasirabad, Chattogram',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Are full names and phone numbers visible on public biodata pages?',
    a: 'No. Full names, personal phone numbers, guardian numbers, and internal office notes are strictly restricted to our agency desk. Public listings display only a verified Biodata ID and non-identifying background details.',
  },
  {
    q: 'How does server-side photo blurring work?',
    a: 'When a candidate or guardian requests photo privacy, our server generates a separate blurred image file and stores the original photograph in a protected, non-public directory. Original photos are never exposed in public HTML or API responses.',
  },
  {
    q: 'What are the legal minimum age requirements?',
    a: 'In compliance with Bangladesh marriage law, women must be at least 18 years old and men must be at least 21 years old before submitting a biodata.',
  },
  {
    q: 'How do families connect after finding a suitable profile?',
    a: 'Every biodata features a direct WhatsApp inquiry button routed to our agency desk with the Biodata ID and summary pre-filled. Our coordinator verifies interest and arranges family-to-family contact with guardian consent.',
  },
  {
    q: 'Can I edit or remove my biodata once published?',
    a: 'Yes. Candidates or guardians can request profile edits, full deletion, or mark a profile as Married / No Longer Available at any time from the Edit / Delete page linked in the footer.',
  },
];

export const HomePage: React.FC<HomePageProps> = ({ onNavigate, onOpenBiodata }) => {
  const [featuredList, setFeaturedList] = useState<BiodataPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAllDistricts, setShowAllDistricts] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Quick search form state
  const [searchType, setSearchType] = useState<BiodataType | 'all'>('all');
  const [searchDistrict, setSearchDistrict] = useState('all');
  const [searchCountry, setSearchCountry] = useState('all');
  const [searchMaxAge, setSearchMaxAge] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/biodata?limit=6')
      .then(async (r) => {
        if (!r.ok) throw new Error('Unable to load featured biodata.');
        const data = await r.json();
        if (!Array.isArray(data?.items)) {
          throw new Error('Invalid biodata response.');
        }
        return data;
      })
      .then((data) => {
        if (active) {
          setFeaturedList(data.items.length > 0 ? data.items : PUBLIC_SEED_BIODATA.slice(0, 6));
        }
      })
      .catch(() => {
        if (active) {
          setFeaturedList(PUBLIC_SEED_BIODATA.slice(0, 6));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchType !== 'all') params.set('type', searchType);
    if (searchDistrict !== 'all') params.set('district', searchDistrict);
    if (searchCountry !== 'all') {
      params.set('residence', 'abroad');
      params.set('country', searchCountry);
    }
    if (searchMaxAge.trim()) params.set('maxAge', searchMaxAge.trim());
    const qs = params.toString();
    onNavigate(qs ? `/biodata?${qs}` : '/biodata');
  };

  return (
    <div className="pb-12">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-[#fbe9ee] via-[#fffaf7] to-[#f8e7dc]/60 border-b border-[#ebd9df]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between gap-8">
              <div className="space-y-4">
                <p className="text-xs font-bold tracking-wide text-[#9b722c]">
                  Bangladeshi Matrimony · All 64 Districts & Global Diaspora
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#3f0a23] leading-[1.12] [text-wrap:balance]">
                  Thoughtful Introductions Built on Family Trust and Privacy
                </h1>
                <p className="text-base text-[#4c3440] max-w-xl leading-relaxed">
                  Browse manually verified bride and groom biodata from Bangladesh and abroad.
                  Personal identities and guardian contacts stay private until both families agree to
                  connect through our desk.
                </p>
              </div>

              {/* Quick Search Box */}
              <form
                onSubmit={handleQuickSearch}
                className="bg-white/95 backdrop-blur-sm border border-[#ebd9df] rounded-2xl p-5 shadow-[0_8px_30px_rgba(94,18,53,0.06)] space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label htmlFor="qs-type" className="block text-xs font-semibold text-[#5c4350] mb-1">
                      Looking For
                    </label>
                    <select
                      id="qs-type"
                      value={searchType}
                      onChange={(e) => setSearchType(e.target.value as BiodataType | 'all')}
                      className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm text-[#2b1a23] focus:outline-none focus:border-[#5e1235]"
                    >
                      <option value="all">Bride or Groom</option>
                      <option value="bride">Bride</option>
                      <option value="groom">Groom</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="qs-district" className="block text-xs font-semibold text-[#5c4350] mb-1">
                      Home District
                    </label>
                    <select
                      id="qs-district"
                      value={searchDistrict}
                      onChange={(e) => setSearchDistrict(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm text-[#2b1a23] focus:outline-none focus:border-[#5e1235]"
                    >
                      <option value="all">All 64 Districts</option>
                      {BANGLADESH_DISTRICTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="qs-country" className="block text-xs font-semibold text-[#5c4350] mb-1">
                      Expatriate Country
                    </label>
                    <select
                      id="qs-country"
                      value={searchCountry}
                      onChange={(e) => setSearchCountry(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm text-[#2b1a23] focus:outline-none focus:border-[#5e1235]"
                    >
                      <option value="all">Any Country</option>
                      {EXPATRIATE_COUNTRIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="qs-max-age" className="block text-xs font-semibold text-[#5c4350] mb-1">
                      Max Age
                    </label>
                    <input
                      id="qs-max-age"
                      type="number"
                      min={18}
                      max={75}
                      placeholder="e.g. 30"
                      value={searchMaxAge}
                      onChange={(e) => setSearchMaxAge(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm text-[#2b1a23] tabular-nums focus:outline-none focus:border-[#5e1235]"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
                  <span className="text-xs text-[#6b4f5c] inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#17835a] shrink-0" />
                    No account needed to browse or register a biodata
                  </span>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#5e1235] hover:bg-[#3f0a23] sp-smooth transition-colors duration-200 whitespace-nowrap"
                  >
                    <Search className="w-4 h-4" />
                    Search Biodata
                  </button>
                </div>
              </form>
            </div>

            <div className="lg:col-span-5">
              <div className="h-full min-h-[300px] rounded-2xl overflow-hidden border border-[#c4994f]/40 shadow-md relative bg-[#3f0a23] group">
                <img
                  src="/src/assets/images/hero_bengali_wedding_1796724295172.jpg"
                  alt="Traditional Bangladeshi wedding floral garlands and silk Jamdani fabric"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover sp-smooth transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#2b1a23]/90 via-[#2b1a23]/55 to-transparent p-6 text-white">
                  <p className="font-display text-lg font-semibold text-[#fffaf7]">
                    Guardian-Mediated & Manually Reviewed
                  </p>
                  <p className="text-xs text-[#fbe9ee] mt-1">
                    Every published biodata undergoes office verification before appearing online.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Deep Wine Trust & Reach Band */}
      <section className="bg-[#3f0a23] text-white border-b border-[#5e1235]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6 divide-y lg:divide-y-0 lg:divide-x divide-[#c4994f]/25">
          {TRUST_METRICS.map((item) => (
            <div key={item.value} className="pt-4 lg:pt-0 lg:pl-6 first:pt-0 first:lg:pl-0 space-y-1">
              <p className="font-display text-2xl font-bold text-[#c4994f] tabular-nums">
                {item.value}
              </p>
              <p className="text-xs text-[#fbe9ee]/90 leading-relaxed">{item.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Latest & Featured Biodata */}
      <section id="featured" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-16 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-bold tracking-wide text-[#b83b67]">
              Curated & Desk-Verified Profiles
            </p>
            <h2 className="font-display text-3xl font-bold text-[#3f0a23]">
              Latest & Featured Biodata
            </h2>
            <p className="text-sm text-[#5c4350]">
              Verified profiles across Dhaka, Chattogram, Sylhet, and expatriate communities.
            </p>
          </div>
          <a
            href="/biodata"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/biodata');
            }}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5e1235] hover:text-[#b83b67] transition-colors whitespace-nowrap"
          >
            Browse All Biodata
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-96 rounded-2xl bg-[#fbe9ee]/50 border border-[#ebd9df] animate-pulse"
              />
            ))}
          </div>
        ) : featuredList.length === 0 ? (
          <div className="bg-white border border-[#ebd9df] rounded-2xl p-10 text-center space-y-3">
            <p className="font-display text-xl font-bold text-[#3f0a23]">No published biodata yet</p>
            <p className="text-sm text-[#5c4350]">
              Register a biodata to be reviewed by our desk team.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredList.map((item) => (
              <BiodataCard key={item.id} biodata={item} onOpen={onOpenBiodata} />
            ))}
          </div>
        )}
      </section>

      {/* Matchmaking Philosophy & Privacy Guarantee Split */}
      <section className="bg-gradient-to-b from-[#fbe9ee]/55 to-[#fffaf7] border-y border-[#ebd9df] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-bold tracking-wide text-[#9b722c]">
                Dignity, Discretion & Accountability
              </p>
              <h2 className="font-display text-3xl font-bold text-[#3f0a23] [text-wrap:balance]">
                Why Families Prefer Our Guardian-First Approach
              </h2>
              <p className="text-sm text-[#4c3440] leading-relaxed max-w-2xl">
                Unlike open social directories, Shubho Porinoy keeps every personal identifier inside
                our verification office until both families express genuine interest.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white border border-[#ebd9df] rounded-2xl p-5 space-y-2">
                <Lock className="w-5 h-5 text-[#5e1235]" />
                <h3 className="font-display text-base font-bold text-[#3f0a23]">
                  Protected Photo Privacy
                </h3>
                <p className="text-xs text-[#5c4350] leading-relaxed">
                  Optional server-side blurring masks public portraits while safeguarding originals in
                  restricted storage.
                </p>
              </div>

              <div className="bg-white border border-[#ebd9df] rounded-2xl p-5 space-y-2">
                <UserCheck className="w-5 h-5 text-[#17835a]" />
                <h3 className="font-display text-base font-bold text-[#3f0a23]">
                  Bangladesh Legal Age Check
                </h3>
                <p className="text-xs text-[#5c4350] leading-relaxed">
                  Strict verification ensures brides are 18+ and grooms are 21+ prior to desk
                  approval.
                </p>
              </div>

              <div className="bg-white border border-[#ebd9df] rounded-2xl p-5 space-y-2">
                <HeartHandshake className="w-5 h-5 text-[#b83b67]" />
                <h3 className="font-display text-base font-bold text-[#3f0a23]">
                  Guardian-Mediated Contact
                </h3>
                <p className="text-xs text-[#5c4350] leading-relaxed">
                  Every WhatsApp inquiry routes through our coordinator desk so unvetted callers never
                  reach families directly.
                </p>
              </div>

              <div className="bg-white border border-[#ebd9df] rounded-2xl p-5 space-y-2">
                <ShieldCheck className="w-5 h-5 text-[#9b722c]" />
                <h3 className="font-display text-base font-bold text-[#3f0a23]">
                  Full Control & Removal
                </h3>
                <p className="text-xs text-[#5c4350] leading-relaxed">
                  Update details, blur photos, or mark a profile as married and unavailable whenever
                  you wish.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-[#5e1235] text-white p-8 space-y-6 shadow-md border border-[#c4994f]/35">
              <p className="text-xs font-bold tracking-wide text-[#c4994f]">
                Direct Coordinator Assistance
              </p>
              <h3 className="font-display text-2xl font-bold leading-snug">
                Looking for a Tailored Match in Bangladesh or Abroad?
              </h3>
              <p className="text-sm text-[#fbe9ee]/90 leading-relaxed">
                Explore verified bride and groom biodata by home district, profession, education, or
                expatriate country—or register your family profile in four clear steps.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('/biodata')}
                  className="px-5 py-3 rounded-xl text-sm font-semibold bg-[#c4994f] text-[#2b1a23] hover:bg-[#d5aa61] transition-colors whitespace-nowrap"
                >
                  Explore Directory
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/privacy-terms')}
                  className="px-5 py-3 rounded-xl text-sm font-semibold border border-[#fbe9ee]/35 text-white hover:bg-white/10 transition-colors whitespace-nowrap"
                >
                  Read Privacy Charter
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-white border-b border-[#ebd9df] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-bold tracking-wide text-[#b83b67]">Simple Three-Step Process</p>
            <h2 className="font-display text-3xl font-bold text-[#3f0a23]">
              How Shubho Porinoy Works
            </h2>
            <p className="text-sm text-[#5c4350]">
              Designed around Bangladeshi family expectations, respectful communication, and privacy.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 rounded-2xl bg-[#fffaf7] border border-[#ebd9df] hover:border-[#c4994f] transition-colors space-y-3">
              <span className="inline-block font-display text-sm font-bold text-[#9b722c]">
                Step 01
              </span>
              <p className="font-display text-xl font-bold text-[#5e1235]">
                Register Biodata with Consent
              </p>
              <p className="text-sm text-[#4c3440] leading-relaxed">
                Complete our four-step form without creating an account. Optional photo blurring
                protects your uploaded portrait on the server while keeping the original confidential.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#fffaf7] border border-[#ebd9df] hover:border-[#c4994f] transition-colors space-y-3">
              <span className="inline-block font-display text-sm font-bold text-[#9b722c]">
                Step 02
              </span>
              <p className="font-display text-xl font-bold text-[#5e1235]">
                Manual Desk Verification
              </p>
              <p className="text-sm text-[#4c3440] leading-relaxed">
                Our coordinators review legal age compliance (18+ brides, 21+ grooms), verify
                guardian contact details, and publish an anonymized public summary under a Biodata ID.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#fffaf7] border border-[#ebd9df] hover:border-[#c4994f] transition-colors space-y-3">
              <span className="inline-block font-display text-sm font-bold text-[#9b722c]">
                Step 03
              </span>
              <p className="font-display text-xl font-bold text-[#5e1235]">
                Private WhatsApp Introduction
              </p>
              <p className="text-sm text-[#4c3440] leading-relaxed">
                Interested families reach our agency WhatsApp desk directly from any profile. We
                coordinate mutual consent before exchanging names or phone numbers.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Browse by District & Expatriate Country */}
      <section id="locations" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="bg-white border border-[#ebd9df] rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-bold text-[#3f0a23] flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#b83b67]" />
                Browse by District
              </h2>
              <p className="text-xs text-[#6b4f5c]">All 64 districts of Bangladesh supported</p>
            </div>
            <button
              type="button"
              onClick={() => setShowAllDistricts((prev) => !prev)}
              className="text-xs font-semibold text-[#5e1235] underline underline-offset-4 whitespace-nowrap"
            >
              {showAllDistricts ? 'Show Featured 12' : 'Show All 64'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-80 overflow-y-auto pr-1">
            {(showAllDistricts ? BANGLADESH_DISTRICTS : FEATURED_DISTRICTS).map((district) => (
              <button
                key={district}
                type="button"
                onClick={() => onNavigate(`/biodata?district=${encodeURIComponent(district)}`)}
                className="text-left px-3 py-2 rounded-xl border border-[#ebd9df] bg-[#fffaf7] hover:bg-[#fbe9ee] hover:border-[#b83b67] text-sm font-medium text-[#2b1a23] sp-smooth transition-colors truncate"
              >
                {district}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#ebd9df] rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold text-[#3f0a23] flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#b83b67]" />
              Browse by Expatriate Country
            </h2>
            <p className="text-xs text-[#6b4f5c]">
              Bangladeshi professionals and students settled abroad
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {EXPATRIATE_COUNTRIES.slice(0, 12).map((country) => (
              <button
                key={country}
                type="button"
                onClick={() =>
                  onNavigate(
                    `/biodata?residence=abroad&country=${encodeURIComponent(country)}`
                  )
                }
                className="text-left px-3 py-2 rounded-xl border border-[#ebd9df] bg-[#fffaf7] hover:bg-[#fbe9ee] hover:border-[#b83b67] text-sm font-medium text-[#2b1a23] sp-smooth transition-colors truncate"
              >
                {country}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Family Reflections / Testimonials */}
      <section className="bg-[#fbe9ee]/45 border-y border-[#ebd9df] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-1.5">
            <p className="text-xs font-bold tracking-wide text-[#9b722c]">
              Trusted by Bangladeshi Families
            </p>
            <h2 className="font-display text-3xl font-bold text-[#3f0a23]">
              Words from Guardians & Families
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((item) => (
              <blockquote
                key={item.author}
                className="bg-white border border-[#ebd9df] rounded-2xl p-6 flex flex-col justify-between gap-5 shadow-xs"
              >
                <p className="text-sm text-[#3d2933] leading-relaxed">&ldquo;{item.quote}&rdquo;</p>
                <footer className="pt-3 border-t border-[#f3e6eb]">
                  <p className="text-sm font-bold text-[#5e1235]">{item.author}</p>
                  <p className="text-xs text-[#6b4f5c]">{item.role}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-6">
        <div className="text-center space-y-2">
          <p className="text-xs font-bold tracking-wide text-[#b83b67]">Clear Guidance</p>
          <h2 className="font-display text-3xl font-bold text-[#3f0a23]">
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-[#5c4350]">
            Answers about privacy, photo protection, legal age rules, and family verification.
          </p>
        </div>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="bg-white border border-[#ebd9df] rounded-2xl overflow-hidden shadow-xs"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-semibold text-[#2b1a23] hover:bg-[#fbe9ee]/40 transition-colors"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 text-[#5e1235] sp-smooth transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm text-[#4c3440] leading-relaxed border-t border-[#f3e6eb] pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Call to Action */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-gradient-to-r from-[#3f0a23] via-[#5e1235] to-[#7a1946] text-white p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-[#c4994f]/35 shadow-md">
          <div className="space-y-2 max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold">
              Ready to Share a Biodata with Dignity?
            </h2>
            <p className="text-sm text-[#fbe9ee] leading-relaxed">
              Register a profile in four clear steps with guardian verification. No public name or
              phone number is ever shown online.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href="/submit"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/submit');
              }}
              className="px-6 py-3 rounded-xl text-sm font-semibold bg-[#c4994f] text-[#2b1a23] hover:bg-[#d5aa61] transition-colors whitespace-nowrap"
            >
              Register Biodata Now
            </a>
            <a
              href="/biodata"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/biodata');
              }}
              className="px-5 py-3 rounded-xl text-sm font-semibold border border-[#fbe9ee]/40 text-white hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              Browse Verified Profiles
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
