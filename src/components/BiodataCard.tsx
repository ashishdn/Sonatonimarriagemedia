import React, { useState } from 'react';
import { ShieldCheck, Lock } from 'lucide-react';
import type { BiodataPublic } from '../shared/types';

interface BiodataCardProps {
  biodata: BiodataPublic;
  onOpen: (biodata: BiodataPublic) => void;
}

export const BiodataCard: React.FC<BiodataCardProps> = ({ biodata, onOpen }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const cityHasDistrict = biodata.presentCity
    .toLowerCase()
    .includes(biodata.district.toLowerCase());
  const locationLabel =
    biodata.residence === 'abroad'
      ? `${biodata.presentCity}, ${biodata.country}`
      : cityHasDistrict
        ? biodata.presentCity
        : `${biodata.presentCity}, ${biodata.district}`;

  return (
    <article className="group bg-white border border-[#ebd9df] rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col">
      <div className="relative aspect-[4/3] bg-[#fbe9ee] overflow-hidden">
        {biodata.photoUrl && !imgFailed ? (
          <img
            src={biodata.photoUrl}
            alt={`Biodata ${biodata.id} portrait`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#fbe9ee] to-[#f4dce4] text-[#5e1235] px-4 text-center">
            <span className="font-display text-2xl font-bold tabular-nums">{biodata.id}</span>
            <span className="text-xs text-[#6b4f5c] mt-1">Photo withheld for privacy</span>
          </div>
        )}

        {biodata.photoBlurred && biodata.photoUrl && !imgFailed && (
          <div className="absolute bottom-2.5 left-2.5 right-2.5 bg-[#2b1a23]/80 backdrop-blur-sm text-white text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 shrink-0 text-[#c4994f]" />
            <span className="truncate">Privacy-blurred photo · Guardian consent</span>
          </div>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs text-[#6b4f5c]">
            <span className="font-bold text-[#5e1235] tabular-nums tracking-wide">
              {biodata.id}
            </span>
            <div className="flex items-center gap-1.5 truncate">
              {biodata.verified && (
                <span className="inline-flex items-center gap-1 text-[#17835a] font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verified
                </span>
              )}
              {biodata.verified && biodata.featured && <span aria-hidden="true">·</span>}
              {biodata.featured && (
                <span className="text-[#9b722c] font-semibold">Featured</span>
              )}
            </div>
          </div>

          <h3 className="font-display text-lg font-bold text-[#2b1a23] leading-snug">
            {biodata.type === 'bride' ? 'Bride' : 'Groom'} ·{' '}
            <span className="tabular-nums">{biodata.age}</span> yrs · {biodata.height}
          </h3>

          <p className="text-xs text-[#6b4f5c] truncate">
            {biodata.religion} <span aria-hidden="true">·</span> {biodata.maritalStatus}{' '}
            <span aria-hidden="true">·</span> Home: {biodata.district}
          </p>

          <div className="pt-1 space-y-1 text-sm text-[#3d2933]">
            <p className="font-semibold text-[#2b1a23] truncate">{biodata.profession}</p>
            <p className="text-xs text-[#5c4350] truncate">{biodata.educationDetails}</p>
            <p className="text-xs text-[#5c4350] truncate">{locationLabel}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpen(biodata)}
          className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-[#5e1235] bg-[#fbe9ee] hover:bg-[#5e1235] hover:text-white transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5e1235]"
        >
          View Biodata {biodata.id}
        </button>
      </div>
    </article>
  );
};
