import React, { useCallback, useEffect, useState } from 'react';
import { Filter, RotateCcw, Search } from 'lucide-react';
import { BiodataCard } from '../components/BiodataCard';
import { filterBiodata } from '../shared/rules';
import { PUBLIC_SEED_BIODATA } from '../shared/seedPublic';
import {
  BANGLADESH_DISTRICTS,
  EXPATRIATE_COUNTRIES,
  MARITAL_STATUSES,
  RELIGIONS,
} from '../shared/taxonomy';
import type {
  BiodataPublic,
  BiodataType,
  MaritalStatus,
  Religion,
  ResidenceType,
} from '../shared/types';

interface ListingPageProps {
  queryString: string;
  onNavigate: (path: string) => void;
  onOpenBiodata: (biodata: BiodataPublic) => void;
}

export const ListingPage: React.FC<ListingPageProps> = ({
  queryString,
  onNavigate,
  onOpenBiodata,
}) => {
  const initialParams = new URLSearchParams(queryString);

  const [type, setType] = useState<BiodataType | 'all'>(
    (initialParams.get('type') as BiodataType) || 'all'
  );
  const [residence, setResidence] = useState<ResidenceType | 'all'>(
    (initialParams.get('residence') as ResidenceType) || 'all'
  );
  const [district, setDistrict] = useState(initialParams.get('district') || 'all');
  const [country, setCountry] = useState(initialParams.get('country') || 'all');
  const [minAge, setMinAge] = useState(initialParams.get('minAge') || '');
  const [maxAge, setMaxAge] = useState(initialParams.get('maxAge') || '');
  const [maritalStatus, setMaritalStatus] = useState(
    initialParams.get('maritalStatus') || 'all'
  );
  const [religion, setReligion] = useState(initialParams.get('religion') || 'all');
  const [keyword, setKeyword] = useState(initialParams.get('keyword') || '');
  const [page, setPage] = useState(Number(initialParams.get('page')) || 1);

  const [items, setItems] = useState<BiodataPublic[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Sync state when URL query changes externally
  useEffect(() => {
    const p = new URLSearchParams(queryString);
    setType((p.get('type') as BiodataType) || 'all');
    setResidence((p.get('residence') as ResidenceType) || 'all');
    setDistrict(p.get('district') || 'all');
    setCountry(p.get('country') || 'all');
    setMinAge(p.get('minAge') || '');
    setMaxAge(p.get('maxAge') || '');
    setMaritalStatus(p.get('maritalStatus') || 'all');
    setReligion(p.get('religion') || 'all');
    setKeyword(p.get('keyword') || '');
    setPage(Number(p.get('page')) || 1);
  }, [queryString]);

  const fetchBiodata = useCallback(async () => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (type !== 'all') params.set('type', type);
    if (residence !== 'all') params.set('residence', residence);
    if (district !== 'all') params.set('district', district);
    if (country !== 'all') params.set('country', country);
    if (minAge) params.set('minAge', minAge);
    if (maxAge) params.set('maxAge', maxAge);
    if (maritalStatus !== 'all') params.set('maritalStatus', maritalStatus);
    if (religion !== 'all') params.set('religion', religion);
    if (keyword.trim()) params.set('keyword', keyword.trim());
    params.set('page', String(page));
    params.set('limit', '9');

    try {
      const res = await fetch(`/api/biodata?${params.toString()}`);
      if (!res.ok) throw new Error('Unable to load biodata listing.');
      const data = await res.json();
      if (!Array.isArray(data?.items)) throw new Error('Invalid biodata listing.');
      setItems(data.items);
      setTotal(data.total ?? data.items.length);
      setTotalPages(data.totalPages || 1);
    } catch {
      const filtered = filterBiodata(PUBLIC_SEED_BIODATA, {
        type,
        residence,
        district,
        country,
        minAge: minAge ? Number(minAge) : undefined,
        maxAge: maxAge ? Number(maxAge) : undefined,
        maritalStatus: maritalStatus as MaritalStatus | 'all',
        religion: religion as Religion | 'all',
        keyword,
      });
      const limit = 9;
      const computedPages = Math.max(1, Math.ceil(filtered.length / limit));
      const safePage = Math.min(Math.max(1, page), computedPages);
      const start = (safePage - 1) * limit;
      setItems(filtered.slice(start, start + limit));
      setTotal(filtered.length);
      setTotalPages(computedPages);
      setError('');
    } finally {
      setLoading(false);
    }
  }, [type, residence, district, country, minAge, maxAge, maritalStatus, religion, keyword, page]);

  useEffect(() => {
    fetchBiodata();
  }, [fetchBiodata]);

  const resetFilters = () => {
    setType('all');
    setResidence('all');
    setDistrict('all');
    setCountry('all');
    setMinAge('');
    setMaxAge('');
    setMaritalStatus('all');
    setReligion('all');
    setKeyword('');
    setPage(1);
    onNavigate('/biodata');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#ebd9df] pb-6">
        <div className="space-y-1">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#3f0a23]">
            Verified Biodata Directory
          </h1>
          <p className="text-sm text-[#5c4350]">
            Filter published bride and groom profiles across Bangladesh and expatriate communities.
          </p>
        </div>
        <p className="text-sm font-semibold text-[#5e1235] tabular-nums" data-testid="listing-count">
          {loading ? 'Searching...' : `${total} ${total === 1 ? 'biodata' : 'biodata'} found`}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Filter Sidebar */}
        <aside className="lg:col-span-3 bg-white border border-[#ebd9df] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#3f0a23] flex items-center gap-2">
              <Filter className="w-4 h-4 text-[#b83b67]" />
              Filters
            </h2>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#5e1235] hover:underline"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="f-keyword" className="block text-xs font-semibold text-[#5c4350] mb-1">
                Education, Profession or ID
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-[#6b4f5c] absolute left-3 top-2.5" />
                <input
                  id="f-keyword"
                  type="text"
                  placeholder="e.g. Doctor, BUET, SP-1001"
                  value={keyword}
                  onChange={(e) => {
                    setKeyword(e.target.value);
                    setPage(1);
                  }}
                  className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm text-[#2b1a23] focus:outline-none focus:border-[#5e1235]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="f-type" className="block text-xs font-semibold text-[#5c4350] mb-1">
                Biodata Type
              </label>
              <select
                id="f-type"
                value={type}
                onChange={(e) => {
                  setType(e.target.value as BiodataType | 'all');
                  setPage(1);
                }}
                className="w-full h-9 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm text-[#2b1a23]"
              >
                <option value="all">All (Bride & Groom)</option>
                <option value="bride">Bride</option>
                <option value="groom">Groom</option>
              </select>
            </div>

            <div>
              <label htmlFor="f-residence" className="block text-xs font-semibold text-[#5c4350] mb-1">
                Current Residence
              </label>
              <select
                id="f-residence"
                value={residence}
                onChange={(e) => {
                  const val = e.target.value as ResidenceType | 'all';
                  setResidence(val);
                  if (val === 'bangladesh') setCountry('all');
                  setPage(1);
                }}
                className="w-full h-9 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm text-[#2b1a23]"
              >
                <option value="all">Bangladesh & Abroad</option>
                <option value="bangladesh">In Bangladesh</option>
                <option value="abroad">Abroad (Expatriate)</option>
              </select>
            </div>

            <div>
              <label htmlFor="f-district" className="block text-xs font-semibold text-[#5c4350] mb-1">
                Home District (64 Districts)
              </label>
              <select
                id="f-district"
                value={district}
                onChange={(e) => {
                  setDistrict(e.target.value);
                  setPage(1);
                }}
                className="w-full h-9 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm text-[#2b1a23]"
              >
                <option value="all">All Districts</option>
                {BANGLADESH_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="f-country" className="block text-xs font-semibold text-[#5c4350] mb-1">
                Expatriate Country
              </label>
              <select
                id="f-country"
                value={country}
                onChange={(e) => {
                  setCountry(e.target.value);
                  if (e.target.value !== 'all') setResidence('abroad');
                  setPage(1);
                }}
                className="w-full h-9 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm text-[#2b1a23]"
              >
                <option value="all">All Countries</option>
                {EXPATRIATE_COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="f-min-age" className="block text-xs font-semibold text-[#5c4350] mb-1">
                  Min Age
                </label>
                <input
                  id="f-min-age"
                  type="number"
                  min={18}
                  max={75}
                  placeholder="18"
                  value={minAge}
                  onChange={(e) => {
                    setMinAge(e.target.value);
                    setPage(1);
                  }}
                  className="w-full h-9 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm text-[#2b1a23] tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="f-max-age" className="block text-xs font-semibold text-[#5c4350] mb-1">
                  Max Age
                </label>
                <input
                  id="f-max-age"
                  type="number"
                  min={18}
                  max={75}
                  placeholder="45"
                  value={maxAge}
                  onChange={(e) => {
                    setMaxAge(e.target.value);
                    setPage(1);
                  }}
                  className="w-full h-9 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm text-[#2b1a23] tabular-nums"
                />
              </div>
            </div>

            <div>
              <label htmlFor="f-marital" className="block text-xs font-semibold text-[#5c4350] mb-1">
                Marital Status
              </label>
              <select
                id="f-marital"
                value={maritalStatus}
                onChange={(e) => {
                  setMaritalStatus(e.target.value);
                  setPage(1);
                }}
                className="w-full h-9 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm text-[#2b1a23]"
              >
                <option value="all">Any Marital Status</option>
                {MARITAL_STATUSES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="f-religion" className="block text-xs font-semibold text-[#5c4350] mb-1">
                Religion
              </label>
              <select
                id="f-religion"
                value={religion}
                onChange={(e) => {
                  setReligion(e.target.value);
                  setPage(1);
                }}
                className="w-full h-9 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm text-[#2b1a23]"
              >
                <option value="all">All Religions</option>
                {RELIGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </aside>

        {/* Results Grid */}
        <div className="lg:col-span-9 space-y-6">
          {error ? (
            <div className="bg-white border border-[#ebd9df] rounded-2xl p-8 text-center space-y-3">
              <p className="text-sm font-semibold text-[#5e1235]">{error}</p>
              <button
                type="button"
                onClick={fetchBiodata}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#5e1235] text-white"
              >
                Retry
              </button>
            </div>
          ) : loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-96 rounded-2xl bg-[#fbe9ee]/50 border border-[#ebd9df] animate-pulse"
                />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="bg-white border border-[#ebd9df] rounded-2xl p-12 text-center space-y-4">
              <h3 className="font-display text-2xl font-bold text-[#3f0a23]">
                No Matching Biodata Found
              </h3>
              <p className="text-sm text-[#5c4350] max-w-md mx-auto">
                Try broadening your age range, district, or profession keyword to see more published
                profiles.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#5e1235] text-white hover:bg-[#3f0a23]"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {items.map((item) => (
                  <BiodataCard key={item.id} biodata={item} onOpen={onOpenBiodata} />
                ))}
              </div>

              {totalPages > 1 && (
                <nav
                  aria-label="Pagination"
                  className="flex items-center justify-center gap-2 pt-4"
                >
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-4 py-2 rounded-lg border border-[#ebd9df] bg-white text-sm font-semibold disabled:opacity-40 hover:bg-[#fbe9ee]"
                  >
                    Previous
                  </button>
                  <span className="px-3 text-sm font-semibold text-[#5c4350] tabular-nums">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-4 py-2 rounded-lg border border-[#ebd9df] bg-white text-sm font-semibold disabled:opacity-40 hover:bg-[#fbe9ee]"
                  >
                    Next
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
