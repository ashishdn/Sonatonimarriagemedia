import React from 'react';

interface PrivacyTermsPageProps {
  onNavigate: (path: string) => void;
}

export const PrivacyTermsPage: React.FC<PrivacyTermsPageProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="space-y-2 border-b border-[#ebd9df] pb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#3f0a23]">
          Privacy Policy & Terms of Service
        </h1>
        <p className="text-sm text-[#5c4350]">
          How Shubho Porinoy protects personal identities, photographs, and guardian consent.
        </p>
      </div>

      <section className="bg-white border border-[#ebd9df] rounded-2xl p-6 sm:p-8 space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#5e1235]">
          01. Admin-Only Personal Information
        </h2>
        <p className="text-sm text-[#3d2933] leading-relaxed">
          Candidate full names, personal mobile numbers, guardian phone numbers, and internal desk
          verification notes are strictly confined to our authorized administrative workspace. These
          fields are never embedded in public HTML pages, public REST API responses, search indexes,
          or XML sitemaps. Public listings identify profiles solely by an assigned Biodata ID (such
          as SP-1001).
        </p>
      </section>

      <section className="bg-white border border-[#ebd9df] rounded-2xl p-6 sm:p-8 space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#5e1235]">
          02. Server-Side Photo Protection & Search Indexing
        </h2>
        <p className="text-sm text-[#3d2933] leading-relaxed">
          Uploaded photographs are validated for file signature and size (JPG, PNG, or WebP up to 3
          MB). Original files are stored inside a protected server directory inaccessible to public
          web traffic. Whenever photo privacy is requested, our server creates a separate blurred
          image file for public viewing. Single biodata pages carry a{' '}
          <code className="px-1.5 py-0.5 rounded bg-[#fbe9ee] text-xs">noindex, nofollow</code>{' '}
          directive and are excluded from search sitemaps.
        </p>
      </section>

      <section className="bg-white border border-[#ebd9df] rounded-2xl p-6 sm:p-8 space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#5e1235]">
          03. Legal Age Compliance & Guardian Verification
        </h2>
        <p className="text-sm text-[#3d2933] leading-relaxed">
          In strict compliance with Bangladesh marriage law, applicants must be at least 18 years old
          for women and at least 21 years old for men. Every submission remains in a pending review
          state until our desk confirms guardian awareness and accuracy.
        </p>
      </section>

      <section className="bg-white border border-[#ebd9df] rounded-2xl p-6 sm:p-8 space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#5e1235]">
          04. Right to Edit, Mark Married, or Delete
        </h2>
        <p className="text-sm text-[#3d2933] leading-relaxed">
          Candidates or their guardians may request corrections, photo blurring, status updates
          (&ldquo;Married / No Longer Available&rdquo;), or permanent deletion at any time.
        </p>
        <div>
          <button
            type="button"
            onClick={() => onNavigate('/request-change')}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#5e1235] text-white hover:bg-[#3f0a23]"
          >
            Submit an Edit or Deletion Request
          </button>
        </div>
      </section>
    </div>
  );
};
