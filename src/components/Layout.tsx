import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { PublicAgencyConfig } from '../shared/types';

interface LayoutProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  config: PublicAgencyConfig;
  children: React.ReactNode;
}

const NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'Browse Biodata', path: '/biodata' },
  { label: 'How It Works', path: '/#how-it-works' },
  { label: 'Locations', path: '/#locations' },
  { label: 'FAQ', path: '/#faq' },
];

export const Layout: React.FC<LayoutProps> = ({
  currentPath,
  onNavigate,
  config,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigate(path);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fffaf7] text-[#2b1a23]">
      <header className="no-print sticky top-0 z-40 bg-[#fffaf7]/95 backdrop-blur-md border-b border-[#ebd9df] shadow-[0_1px_12px_rgba(94,18,53,0.04)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#5e1235] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5e1235]"
          >
            {config.brandName}
          </a>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
            {NAV_LINKS.map((item) => {
              const active =
                item.path === '/'
                  ? currentPath === '/'
                  : !item.path.includes('#') && currentPath.startsWith(item.path);
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => handleLinkClick(e, item.path)}
                  className={`text-sm font-semibold whitespace-nowrap shrink-0 sp-smooth transition-colors duration-200 pb-0.5 border-b-2 ${
                    active
                      ? 'text-[#5e1235] border-[#c4994f]'
                      : 'text-[#4c3440] border-transparent hover:text-[#5e1235] hover:border-[#b83b67]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href="/submit"
              onClick={(e) => handleLinkClick(e, '/submit')}
              className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-[#5e1235] to-[#7a1946] hover:from-[#3f0a23] hover:to-[#5e1235] border border-[#c4994f]/40 rounded-xl shadow-xs sp-smooth transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5e1235]"
            >
              Register Biodata
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#ebd9df] text-[#5e1235] bg-white hover:bg-[#fbe9ee]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#ebd9df] bg-white px-4 py-4 space-y-2">
            {NAV_LINKS.map((item) => (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => handleLinkClick(e, item.path)}
                className="block py-2.5 px-3 rounded-lg text-sm font-semibold text-[#2b1a23] hover:bg-[#fbe9ee] hover:text-[#5e1235]"
              >
                {item.label}
              </a>
            ))}
            <a
              href="/submit"
              onClick={(e) => handleLinkClick(e, '/submit')}
              className="block w-full text-center py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-[#5e1235] hover:bg-[#3f0a23]"
            >
              Register Biodata
            </a>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="no-print border-t border-[#ebd9df] bg-gradient-to-b from-white to-[#fbe9ee]/35 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <p className="font-display text-2xl font-bold text-[#5e1235]">
              {config.brandName}
            </p>
            <p className="text-sm text-[#5c4350] max-w-md leading-relaxed">
              {config.tagline}
            </p>
            <p className="text-xs font-medium text-[#6b4f5c]">{config.officeLocation}</p>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-bold text-[#3f0a23]">Matrimony Directory</p>
            <ul className="space-y-2 text-sm text-[#5c4350]">
              <li>
                <a
                  href="/biodata"
                  onClick={(e) => handleLinkClick(e, '/biodata')}
                  className="hover:text-[#5e1235] transition-colors"
                >
                  Browse Verified Biodata
                </a>
              </li>
              <li>
                <a
                  href="/submit"
                  onClick={(e) => handleLinkClick(e, '/submit')}
                  className="hover:text-[#5e1235] transition-colors"
                >
                  Register Your Biodata
                </a>
              </li>
              <li>
                <a
                  href="/request-change"
                  onClick={(e) => handleLinkClick(e, '/request-change')}
                  className="hover:text-[#5e1235] transition-colors"
                >
                  Request Edit or Deletion
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-bold text-[#3f0a23]">Legal & Privacy</p>
            <ul className="space-y-2 text-sm text-[#5c4350]">
              <li>
                <a
                  href="/privacy-terms"
                  onClick={(e) => handleLinkClick(e, '/privacy-terms')}
                  className="hover:text-[#5e1235] transition-colors"
                >
                  Privacy Policy & Terms
                </a>
              </li>
              <li>
                <a
                  href="/admin"
                  onClick={(e) => handleLinkClick(e, '/admin')}
                  className="hover:text-[#5e1235] transition-colors"
                >
                  Coordinator Desk
                </a>
              </li>
              <li className="text-xs text-[#6b4f5c] pt-1">
                All introductions mediated via agency WhatsApp desk.
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[#ebd9df] py-4 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#6b4f5c]">
          <p>© {new Date().getFullYear()} {config.brandName}. Bangladeshi Matrimony Desk.</p>
          <p>Legal marriage age enforced: 18+ for women, 21+ for men.</p>
        </div>
      </footer>
    </div>
  );
};
