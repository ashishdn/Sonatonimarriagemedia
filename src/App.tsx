import { useCallback, useEffect, useState } from 'react';
import { BiodataModal } from './components/BiodataModal';
import { Layout } from './components/Layout';
import { AdminPage } from './pages/AdminPage';
import { HomePage } from './pages/HomePage';
import { ListingPage } from './pages/ListingPage';
import { PrivacyTermsPage } from './pages/PrivacyTermsPage';
import { RequestChangePage } from './pages/RequestChangePage';
import { SingleBiodataPage } from './pages/SingleBiodataPage';
import { SubmitBiodataPage } from './pages/SubmitBiodataPage';
import type { BiodataPublic, PublicAgencyConfig } from './shared/types';

export default function App() {
  const [locationUrl, setLocationUrl] = useState(
    () => window.location.pathname + window.location.search
  );
  const [modalBiodata, setModalBiodata] = useState<BiodataPublic | null>(null);
  const [returnPathBeforeModal, setReturnPathBeforeModal] = useState<string>('/');
  const [config, setConfig] = useState<PublicAgencyConfig>({
    brandName: 'Shubho Porinoy',
    whatsappNumber: '+8801711009988',
    officeLocation: 'House 24, Road 9/A, Dhanmondi, Dhaka 1209',
    tagline: 'Dignified Bangladeshi introductions guided by family consent and verified privacy.',
  });

  const loadConfig = useCallback(() => {
    fetch('/api/config')
      .then((r) => r.json())
      .then((data) => {
        if (data?.brandName) setConfig(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadConfig();
    const onPopState = () => {
      setLocationUrl(window.location.pathname + window.location.search);
      setModalBiodata(null);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [loadConfig]);

  const navigate = useCallback((path: string) => {
    setModalBiodata(null);
    const [routePart, hashPart] = path.split('#');
    const targetRoute = routePart || '/';
    window.history.pushState({}, '', path);
    setLocationUrl(targetRoute);

    if (hashPart) {
      requestAnimationFrame(() => {
        setTimeout(() => {
          const el = document.getElementById(hashPart);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 60);
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  // Open biodata as popup from Home or Listing while updating URL to shareable /biodata/:id
  const handleOpenBiodataPopup = useCallback(
    (biodata: BiodataPublic) => {
      setReturnPathBeforeModal(window.location.pathname + window.location.search);
      window.history.pushState({ modal: true }, '', `/biodata/${biodata.id}`);
      setModalBiodata(biodata);
    },
    []
  );

  const handleCloseBiodataPopup = useCallback(() => {
    setModalBiodata(null);
    window.history.pushState({}, '', returnPathBeforeModal || '/biodata');
  }, [returnPathBeforeModal]);

  const [pathname, rawQuery] = locationUrl.split('?');
  const queryString = rawQuery || '';

  const singleMatch = pathname.match(/^\/biodata\/([A-Za-z0-9-]+)$/);

  return (
    <Layout currentPath={pathname} onNavigate={navigate} config={config}>
      {pathname === '/' && (
        <HomePage onNavigate={navigate} onOpenBiodata={handleOpenBiodataPopup} />
      )}
      {pathname === '/biodata' && (
        <ListingPage
          queryString={queryString}
          onNavigate={navigate}
          onOpenBiodata={handleOpenBiodataPopup}
        />
      )}
      {singleMatch && !modalBiodata && (
        <SingleBiodataPage
          biodataId={singleMatch[1]}
          config={config}
          onNavigate={navigate}
        />
      )}
      {pathname === '/submit' && <SubmitBiodataPage onNavigate={navigate} />}
      {pathname === '/request-change' && (
        <RequestChangePage queryString={queryString} onNavigate={navigate} />
      )}
      {pathname === '/privacy-terms' && <PrivacyTermsPage onNavigate={navigate} />}
      {pathname === '/admin' && <AdminPage onConfigUpdated={loadConfig} />}

      {/* Fallback 404 route */}
      {pathname !== '/' &&
        pathname !== '/biodata' &&
        !singleMatch &&
        pathname !== '/submit' &&
        pathname !== '/request-change' &&
        pathname !== '/privacy-terms' &&
        pathname !== '/admin' && (
          <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
            <h1 className="font-display text-3xl font-bold text-[#3f0a23]">Page Not Found</h1>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-6 py-2.5 rounded-xl text-sm font-semibold bg-[#5e1235] text-white"
            >
              Return Home
            </button>
          </div>
        )}

      <BiodataModal
        biodata={modalBiodata}
        config={config}
        onClose={handleCloseBiodataPopup}
        onOpenFullPage={(id) => navigate(`/biodata/${id}`)}
      />
    </Layout>
  );
}
