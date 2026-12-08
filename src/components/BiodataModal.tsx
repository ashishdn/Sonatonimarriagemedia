import React, { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, Lock, MessageCircle, ShieldCheck, X } from 'lucide-react';
import { buildWhatsAppUrl } from '../shared/rules';
import type { BiodataPublic, PublicAgencyConfig } from '../shared/types';

interface BiodataModalProps {
  biodata: BiodataPublic | null;
  config: PublicAgencyConfig;
  onClose: () => void;
  onOpenFullPage: (id: string) => void;
}

export const BiodataModal: React.FC<BiodataModalProps> = ({
  biodata,
  config,
  onClose,
  onOpenFullPage,
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!biodata) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [biodata, onClose]);

  if (!biodata) return null;

  const shareUrl = `${window.location.origin}/biodata/${biodata.id}`;
  const whatsappHref = buildWhatsAppUrl(config.whatsappNumber, biodata, shareUrl);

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
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="biodata-modal-title"
      className="fixed inset-0 z-50 bg-[#2b1a23]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#fffaf7] border border-[#ebd9df] rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="sticky top-0 z-10 bg-[#fffaf7]/95 backdrop-blur-sm border-b border-[#ebd9df] px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-[#5e1235] tabular-nums">
              Biodata {biodata.id}
              {biodata.verified ? ' · Verified by Desk' : ''}
            </p>
            <h2 id="biodata-modal-title" className="font-display text-xl font-bold text-[#2b1a23]">
              {biodata.type === 'bride' ? 'Bride Profile' : 'Groom Profile'} ·{' '}
              <span className="tabular-nums">{biodata.age}</span> years
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenFullPage(biodata.id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#5e1235] border border-[#ebd9df] bg-white hover:bg-[#fbe9ee] whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Shareable Page
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close biodata popup"
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[#ebd9df] bg-white text-[#2b1a23] hover:bg-[#fbe9ee]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
            <div className="rounded-xl overflow-hidden border border-[#ebd9df] bg-[#fbe9ee] aspect-[3/4]">
              {biodata.photoUrl ? (
                <img
                  src={biodata.photoUrl}
                  alt={`Biodata ${biodata.id}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-[#5e1235]">
                  <span className="font-display text-xl font-bold tabular-nums">{biodata.id}</span>
                  <span className="text-xs text-[#6b4f5c] mt-1">Photo protected</span>
                </div>
              )}
            </div>

            <div className="md:col-span-2 space-y-4">
              {biodata.photoBlurred && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#fbe9ee] border border-[#ebd9df] text-xs text-[#3f0a23]">
                  <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#5e1235]" />
                  <p>
                    This candidate’s photo is privacy-blurred on the server. Clear photographs and full
                    names are shared only by our agency desk with guardian approval.
                  </p>
                </div>
              )}

              {biodata.publicSummary && (
                <p className="text-sm text-[#3d2933] leading-relaxed bg-white p-4 rounded-xl border border-[#ebd9df]">
                  {biodata.publicSummary}
                </p>
              )}

              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                <div>
                  <dt className="text-xs text-[#6b4f5c]">Height & Complexion</dt>
                  <dd className="font-semibold text-[#2b1a23]">
                    {biodata.height} · {biodata.complexion}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#6b4f5c]">Religion & Marital Status</dt>
                  <dd className="font-semibold text-[#2b1a23]">
                    {biodata.religion} · {biodata.maritalStatus}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#6b4f5c]">Home District</dt>
                  <dd className="font-semibold text-[#2b1a23]">{biodata.district}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#6b4f5c]">Present Residence</dt>
                  <dd className="font-semibold text-[#2b1a23]">
                    {biodata.presentCity}, {biodata.country}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs text-[#6b4f5c]">Education</dt>
                  <dd className="font-semibold text-[#2b1a23]">
                    {biodata.educationDetails} ({biodata.educationLevel})
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs text-[#6b4f5c]">Profession & Income</dt>
                  <dd className="font-semibold text-[#2b1a23]">
                    {biodata.profession} · {biodata.monthlyIncome}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#ebd9df]">
            <div className="bg-white p-4 rounded-xl border border-[#ebd9df] space-y-2">
              <h3 className="font-display text-base font-bold text-[#5e1235]">Family Background</h3>
              <p className="text-xs text-[#5c4350]">
                <strong className="text-[#2b1a23]">Father:</strong> {biodata.fatherBackground}
              </p>
              <p className="text-xs text-[#5c4350]">
                <strong className="text-[#2b1a23]">Mother:</strong> {biodata.motherBackground}
              </p>
              <p className="text-xs text-[#5c4350]">
                <strong className="text-[#2b1a23]">Siblings:</strong> {biodata.siblings}
              </p>
              <p className="text-xs text-[#5c4350]">
                <strong className="text-[#2b1a23]">Values:</strong> {biodata.familyValues}
              </p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-[#ebd9df] space-y-2">
              <h3 className="font-display text-base font-bold text-[#5e1235]">Partner Expectations</h3>
              <p className="text-xs text-[#3d2933] leading-relaxed">{biodata.partnerExpectations}</p>
              <p className="text-xs text-[#5c4350]">
                <strong className="text-[#2b1a23]">Preferred Age:</strong>{' '}
                <span className="tabular-nums">{biodata.preferredAgeRange}</span>
              </p>
              <p className="text-xs text-[#5c4350]">
                <strong className="text-[#2b1a23]">Preferred Districts:</strong>{' '}
                {biodata.preferredDistricts}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-[#ebd9df]">
            <div className="flex items-center gap-2 text-xs text-[#5c4350]">
              <ShieldCheck className="w-4 h-4 text-[#17835a] shrink-0" />
              <span>Candidate name & direct phone are kept private with our agency desk.</span>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold border border-[#ebd9df] bg-white text-[#2b1a23] hover:bg-[#fbe9ee] whitespace-nowrap"
              >
                {copied ? <Check className="w-4 h-4 text-[#17835a]" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Link Copied' : 'Copy Link'}
              </button>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#17835a] hover:bg-[#126646] transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                Inquire via WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
