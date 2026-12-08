import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, Copy, Lock, MessageCircle, ShieldCheck } from 'lucide-react';
import { buildWhatsAppUrl } from '../shared/rules';
import { PUBLIC_SEED_BIODATA } from '../shared/seedPublic';
import type { BiodataPublic, PublicAgencyConfig } from '../shared/types';

interface SingleBiodataPageProps {
  biodataId: string;
  config: PublicAgencyConfig;
  onNavigate: (path: string) => void;
}

export const SingleBiodataPage: React.FC<SingleBiodataPageProps> = ({
  biodataId,
  config,
  onNavigate,
}) => {
  const [item, setItem] = useState<BiodataPublic | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);

  // Enforce noindex meta tag on single biodata pages
  useEffect(() => {
    let meta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    const existed = Boolean(meta);
    const prevContent = meta?.content || '';
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'robots';
      document.head.appendChild(meta);
    }
    meta.content = 'noindex, nofollow';

    return () => {
      if (meta) {
        if (existed) meta.content = prevContent;
        else meta.remove();
      }
    };
  }, [biodataId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    const seedMatch =
      PUBLIC_SEED_BIODATA.find((b) => b.id.toUpperCase() === biodataId.toUpperCase()) || null;

    fetch(`/api/biodata/${encodeURIComponent(biodataId)}`)
      .then(async (res) => {
        const isJson = res.headers.get('content-type')?.includes('application/json');
        if (res.status === 404 && isJson) {
          if (active) setNotFound(true);
          return null;
        }
        if (!res.ok || !isJson) {
          throw new Error('Server unavailable');
        }
        return res.json();
      })
      .then((data) => {
        if (!active || data === null) return;
        if (data?.item) {
          setItem(data.item);
        } else if (seedMatch) {
          setItem(seedMatch);
        } else {
          setNotFound(true);
        }
      })
      .catch(() => {
        if (!active) return;
        if (seedMatch) {
          setItem(seedMatch);
        } else {
          setNotFound(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [biodataId]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-96 rounded-2xl bg-[#fbe9ee]/50 border border-[#ebd9df] animate-pulse" />
      </div>
    );
  }

  if (notFound || !item) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-[#3f0a23]">
          Biodata Not Available
        </h1>
        <p className="text-sm text-[#5c4350]">
          This profile may be pending review, removed upon request, or marked as married and no
          longer available.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/biodata')}
          className="px-6 py-2.5 rounded-xl text-sm font-semibold bg-[#5e1235] text-white"
        >
          Browse Active Biodata
        </button>
      </div>
    );
  }

  const shareUrl = `${window.location.origin}/biodata/${item.id}`;
  const whatsappHref = buildWhatsAppUrl(config.whatsappNumber, item, shareUrl);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('/biodata')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5e1235] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Biodata Directory
        </button>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#ebd9df] bg-white text-xs font-semibold text-[#2b1a23] hover:bg-[#fbe9ee]"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-[#17835a]" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'URL Copied' : 'Copy Shareable URL'}
        </button>
      </div>

      <div className="bg-white border border-[#ebd9df] rounded-2xl p-6 sm:p-8 shadow-sm space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-4 rounded-2xl overflow-hidden border border-[#ebd9df] bg-[#fbe9ee] aspect-[3/4]">
            {item.photoUrl ? (
              <img
                src={item.photoUrl}
                alt={`Biodata ${item.id}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-[#5e1235]">
                <span className="font-display text-2xl font-bold tabular-nums">{item.id}</span>
                <span className="text-xs text-[#6b4f5c] mt-1">Photo withheld for privacy</span>
              </div>
            )}
          </div>

          <div className="md:col-span-8 space-y-5">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#5e1235] font-bold tabular-nums">
                <span>Biodata ID: {item.id}</span>
                {item.verified && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#17835a] inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Desk Verified
                    </span>
                  </>
                )}
              </div>
              <h1 className="font-display text-3xl font-bold text-[#3f0a23]">
                {item.type === 'bride' ? 'Bride Profile' : 'Groom Profile'} ·{' '}
                <span className="tabular-nums">{item.age}</span> Years
              </h1>
              <p className="text-sm text-[#5c4350]">
                {item.profession} · {item.presentCity}, {item.country}
              </p>
            </div>

            {item.photoBlurred && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#fbe9ee] border border-[#ebd9df] text-xs text-[#3f0a23]">
                <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#5e1235]" />
                <p>
                  This photo is blurred on the server at the family’s request. Unblurred photos and
                  names are exchanged privately via our desk after mutual approval.
                </p>
              </div>
            )}

            {item.publicSummary && (
              <div className="p-4 rounded-xl bg-[#fffaf7] border border-[#ebd9df] text-sm text-[#2b1a23] leading-relaxed">
                {item.publicSummary}
              </div>
            )}

            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm pt-2">
              <div>
                <dt className="text-xs text-[#6b4f5c]">Height</dt>
                <dd className="font-semibold text-[#2b1a23]">{item.height}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6b4f5c]">Religion</dt>
                <dd className="font-semibold text-[#2b1a23]">{item.religion}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6b4f5c]">Marital Status</dt>
                <dd className="font-semibold text-[#2b1a23]">{item.maritalStatus}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6b4f5c]">Home District</dt>
                <dd className="font-semibold text-[#2b1a23]">{item.district}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6b4f5c]">Complexion</dt>
                <dd className="font-semibold text-[#2b1a23]">{item.complexion}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6b4f5c]">Monthly Income</dt>
                <dd className="font-semibold text-[#2b1a23]">{item.monthlyIncome}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-[#ebd9df]">
          <div className="space-y-3">
            <h2 className="font-display text-xl font-bold text-[#3f0a23]">
              Education & Career
            </h2>
            <p className="text-sm text-[#3d2933]">
              <strong>Qualification:</strong> {item.educationDetails} ({item.educationLevel})
            </p>
            <p className="text-sm text-[#3d2933]">
              <strong>Profession:</strong> {item.profession}
            </p>
            <p className="text-sm text-[#3d2933]">
              <strong>Present Residence:</strong> {item.presentCity}, {item.country}
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="font-display text-xl font-bold text-[#3f0a23]">
              Family Background
            </h2>
            <p className="text-sm text-[#3d2933]">
              <strong>Father:</strong> {item.fatherBackground}
            </p>
            <p className="text-sm text-[#3d2933]">
              <strong>Mother:</strong> {item.motherBackground}
            </p>
            <p className="text-sm text-[#3d2933]">
              <strong>Siblings:</strong> {item.siblings}
            </p>
            <p className="text-sm text-[#3d2933]">
              <strong>Values:</strong> {item.familyValues}
            </p>
          </div>
        </div>

        <div className="pt-6 border-t border-[#ebd9df] space-y-2">
          <h2 className="font-display text-xl font-bold text-[#3f0a23]">
            Partner Expectations
          </h2>
          <p className="text-sm text-[#3d2933] leading-relaxed">{item.partnerExpectations}</p>
          <p className="text-xs text-[#6b4f5c] pt-1">
            Preferred Age: <span className="tabular-nums">{item.preferredAgeRange}</span> · Preferred
            Districts: {item.preferredDistricts}
          </p>
        </div>

        <div className="pt-6 border-t border-[#ebd9df] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="text-xs text-[#5c4350] space-y-1">
            <p className="font-semibold text-[#2b1a23]">
              Interested in Biodata {item.id}?
            </p>
            <p>
              All inquiries go through the {config.brandName} desk. Candidate contact details are
              never exposed publicly.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href="/request-change"
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/request-change?id=${encodeURIComponent(item.id)}`);
              }}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold border border-[#ebd9df] text-[#5e1235] hover:bg-[#fbe9ee]"
            >
              Is this your profile? Edit / Delete
            </a>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-[#17835a] hover:bg-[#126646] transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              Contact Desk on WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
