import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Eye,
  FileText,
  Lock,
  LogOut,
  Printer,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { generatePublicSummary } from '../shared/rules';
import {
  BANGLADESH_DISTRICTS,
  EDUCATION_LEVELS,
  EXPATRIATE_COUNTRIES,
  HEIGHT_OPTIONS,
  MARITAL_STATUSES,
  RELIGIONS,
} from '../shared/taxonomy';
import type {
  AgencySettings,
  BiodataRecord,
  BiodataStatus,
  ChangeRequest,
  NotificationLogItem,
} from '../shared/types';

interface AdminPageProps {
  onConfigUpdated: () => void;
}

interface Counts {
  pending: number;
  publish: number;
  rejected: number;
  married: number;
  total: number;
}

const STATUS_LABELS: Record<BiodataStatus, string> = {
  pending: 'Pending Review',
  publish: 'Published',
  rejected: 'Rejected',
  married: 'Married / Unavailable',
};

export const AdminPage: React.FC<AdminPageProps> = ({ onConfigUpdated }) => {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [email, setEmail] = useState('admin@shubhoporinoy.com');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<'biodata' | 'requests' | 'settings'>('biodata');
  const [statusFilter, setStatusFilter] = useState<BiodataStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [items, setItems] = useState<BiodataRecord[]>([]);
  const [counts, setCounts] = useState<Counts>({
    pending: 0,
    publish: 0,
    rejected: 0,
    married: 0,
    total: 0,
  });
  const [requests, setRequests] = useState<ChangeRequest[]>([]);
  const [notifications, setNotifications] = useState<NotificationLogItem[]>([]);
  const [settings, setSettings] = useState<AgencySettings>({
    brandName: 'Shubho Porinoy',
    whatsappNumber: '',
    adminEmail: '',
    officeLocation: '',
    tagline: '',
  });

  const [editing, setEditing] = useState<BiodataRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');
  const [printRecord, setPrintRecord] = useState<BiodataRecord | null>(null);
  const [settingsSaved, setSettingsSaved] = useState(false);

  const loadAdminData = useCallback(async () => {
    const [bioRes, reqRes, setRes] = await Promise.all([
      fetch('/api/admin/biodata'),
      fetch('/api/admin/requests'),
      fetch('/api/admin/settings'),
    ]);
    if (bioRes.ok) {
      const bioData = await bioRes.json();
      setItems(bioData.items || []);
      setCounts(bioData.counts || { pending: 0, publish: 0, rejected: 0, married: 0, total: 0 });
    }
    if (reqRes.ok) {
      const reqData = await reqRes.json();
      setRequests(reqData.items || []);
      setNotifications(reqData.notifications || []);
    }
    if (setRes.ok) {
      const setData = await setRes.json();
      if (setData.settings) setSettings(setData.settings);
    }
  }, []);

  useEffect(() => {
    fetch('/api/admin/me')
      .then((r) => r.json())
      .then((data) => {
        const isAuthed = Boolean(data?.authenticated);
        setAuthenticated(isAuthed);
        if (isAuthed) loadAdminData();
      })
      .catch(() => setAuthenticated(false));
  }, [loadAdminData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed.');
      setAuthenticated(true);
      await loadAdminData();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    setAuthenticated(false);
    setItems([]);
  };

  const handleSaveRecord = async (overrideStatus?: BiodataStatus) => {
    if (!editing) return;
    setSaving(true);
    setSaveNotice('');
    const payload = overrideStatus ? { ...editing, status: overrideStatus } : editing;
    try {
      const res = await fetch(`/api/admin/biodata/${encodeURIComponent(editing.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save.');
      setEditing(data.item);
      setSaveNotice(`Saved (${STATUS_LABELS[data.item.status as BiodataStatus]}).`);
      await loadAdminData();
    } catch (err) {
      setSaveNotice(err instanceof Error ? err.message : 'Error saving.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRecord = async (id: string) => {
    const res = await fetch(`/api/admin/biodata/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setEditing(null);
      await loadAdminData();
    }
  };

  const handleToggleRequestStatus = async (reqItem: ChangeRequest) => {
    const nextStatus = reqItem.status === 'open' ? 'resolved' : 'open';
    const res = await fetch(`/api/admin/requests/${encodeURIComponent(reqItem.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) loadAdminData();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsSaved(false);
    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      setSettingsSaved(true);
      onConfigUpdated();
      setTimeout(() => setSettingsSaved(false), 2500);
    }
  };

  if (authenticated === null) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center text-sm text-[#5c4350]">
        Checking desk session...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <form
          onSubmit={handleLogin}
          className="bg-white border border-[#ebd9df] rounded-2xl p-6 sm:p-8 shadow-sm space-y-5"
        >
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold text-[#3f0a23]">
              Agency Desk Login
            </h1>
            <p className="text-xs text-[#5c4350]">
              Access private candidate names, guardian phone numbers, photo controls, and publishing.
            </p>
          </div>

          <div className="p-3 rounded-xl bg-[#fbe9ee] border border-[#ebd9df] text-xs text-[#3f0a23] space-y-1">
            <p className="font-semibold">Demo Coordinator Credentials</p>
            <p>Email: admin@shubhoporinoy.com</p>
            <p>Passcode: porinoy-admin-2026</p>
          </div>

          <div>
            <label htmlFor="adm-email" className="block text-xs font-semibold text-[#5c4350] mb-1">
              Admin Email
            </label>
            <input
              id="adm-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
            />
          </div>

          <div>
            <label htmlFor="adm-pass" className="block text-xs font-semibold text-[#5c4350] mb-1">
              Passcode
            </label>
            <input
              id="adm-pass"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin passcode"
              className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
            />
          </div>

          {loginError && (
            <p className="text-xs font-semibold text-[#b91c1c]">{loginError}</p>
          )}

          <button
            type="submit"
            disabled={loggingIn}
            className="w-full py-2.5 rounded-xl text-sm font-semibold bg-[#5e1235] text-white hover:bg-[#3f0a23]"
          >
            {loggingIn ? 'Signing in...' : 'Sign In to Desk'}
          </button>
        </form>
      </div>
    );
  }

  // Printable A4 view
  if (printRecord) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-8 space-y-6">
        <div className="no-print flex items-center justify-between gap-4 border-b border-[#ebd9df] pb-4">
          <button
            type="button"
            onClick={() => setPrintRecord(null)}
            className="px-4 py-2 rounded-lg border border-[#ebd9df] bg-white text-sm font-semibold"
          >
            Close Print View
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#5e1235] text-white text-sm font-semibold"
          >
            <Printer className="w-4 h-4" />
            Print / Save as PDF
          </button>
        </div>

        <div className="print-only-sheet bg-white border border-[#ebd9df] rounded-2xl p-8 space-y-6">
          <div className="flex items-start justify-between gap-6 border-b border-[#ebd9df] pb-5">
            <div>
              <p className="text-xs font-bold text-[#5e1235] uppercase tracking-wider">
                {settings.brandName} · Confidential Desk Biodata Sheet
              </p>
              <h1 className="font-display text-3xl font-bold text-[#2b1a23] mt-1">
                {printRecord.fullName}
              </h1>
              <p className="text-sm text-[#5c4350] tabular-nums">
                Biodata ID: {printRecord.id} · Status: {STATUS_LABELS[printRecord.status]}
              </p>
            </div>
            {printRecord.originalPhotoUrl && (
              <img
                src={printRecord.originalPhotoUrl}
                alt={printRecord.id}
                className="w-24 h-32 object-cover rounded-lg border border-[#ebd9df]"
              />
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <p><strong>Type:</strong> {printRecord.type === 'bride' ? 'Bride' : 'Groom'}</p>
            <p><strong>Age:</strong> {printRecord.age} years</p>
            <p><strong>Height:</strong> {printRecord.height}</p>
            <p><strong>Religion / Status:</strong> {printRecord.religion} · {printRecord.maritalStatus}</p>
            <p><strong>Home District:</strong> {printRecord.district}</p>
            <p><strong>Present Location:</strong> {printRecord.presentCity}, {printRecord.country}</p>
            <p><strong>Education:</strong> {printRecord.educationDetails}</p>
            <p><strong>Profession:</strong> {printRecord.profession} ({printRecord.monthlyIncome})</p>
            <p><strong>Candidate Phone:</strong> {printRecord.phone}</p>
            <p><strong>Guardian ({printRecord.guardianRelation}):</strong> {printRecord.guardianPhone}</p>
          </div>

          <div className="space-y-2 text-sm border-t border-[#ebd9df] pt-4">
            <p><strong>Father:</strong> {printRecord.fatherBackground}</p>
            <p><strong>Mother:</strong> {printRecord.motherBackground}</p>
            <p><strong>Siblings:</strong> {printRecord.siblings}</p>
            <p><strong>Family Values:</strong> {printRecord.familyValues}</p>
            <p><strong>Partner Expectations:</strong> {printRecord.partnerExpectations}</p>
          </div>

          {printRecord.officeNote && (
            <div className="p-3 rounded-lg bg-[#fbe9ee]/50 border border-[#ebd9df] text-xs">
              <strong>Internal Office Note:</strong> {printRecord.officeNote}
            </div>
          )}
        </div>
      </div>
    );
  }

  const filteredItems = items.filter((item) => {
    if (statusFilter !== 'all' && item.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const text = `${item.id} ${item.fullName} ${item.phone} ${item.district} ${item.profession}`.toLowerCase();
      if (!text.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#ebd9df] pb-5">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#3f0a23]">
            Matrimony Desk Admin
          </h1>
          <p className="text-xs text-[#5c4350]">
            Verify submissions, manage server-side photo blurring, and publish approved biodata.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#ebd9df] bg-white text-xs font-semibold text-[#5e1235] hover:bg-[#fbe9ee] self-start sm:self-auto"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>

      {/* Status Counters */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { key: 'pending', label: 'Pending Review', val: counts.pending, color: 'text-[#9b722c]' },
          { key: 'publish', label: 'Published', val: counts.publish, color: 'text-[#17835a]' },
          { key: 'rejected', label: 'Rejected', val: counts.rejected, color: 'text-[#b91c1c]' },
          { key: 'married', label: 'Married / Unavailable', val: counts.married, color: 'text-[#5e1235]' },
        ].map((card) => (
          <button
            key={card.key}
            type="button"
            onClick={() => {
              setTab('biodata');
              setStatusFilter(card.key as BiodataStatus);
            }}
            className="text-left bg-white border border-[#ebd9df] rounded-2xl p-5 hover:border-[#b83b67] transition-colors"
          >
            <p className="text-xs font-semibold text-[#6b4f5c]">{card.label}</p>
            <p className={`font-display text-3xl font-bold tabular-nums mt-1 ${card.color}`}>
              {card.val}
            </p>
          </button>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#ebd9df] pb-3">
        <button
          type="button"
          onClick={() => setTab('biodata')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap ${
            tab === 'biodata' ? 'bg-[#5e1235] text-white' : 'bg-white border border-[#ebd9df] text-[#2b1a23]'
          }`}
        >
          Biodata Queue ({counts.total})
        </button>
        <button
          type="button"
          onClick={() => setTab('requests')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap ${
            tab === 'requests' ? 'bg-[#5e1235] text-white' : 'bg-white border border-[#ebd9df] text-[#2b1a23]'
          }`}
        >
          Edit / Delete Requests ({requests.filter((r) => r.status === 'open').length} open)
        </button>
        <button
          type="button"
          onClick={() => setTab('settings')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap ${
            tab === 'settings' ? 'bg-[#5e1235] text-white' : 'bg-white border border-[#ebd9df] text-[#2b1a23]'
          }`}
        >
          Agency Settings & Alerts
        </button>
      </div>

      {/* Tab 1: Biodata List */}
      {tab === 'biodata' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'pending', 'publish', 'rejected', 'married'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    statusFilter === st
                      ? 'bg-[#fbe9ee] text-[#5e1235] border border-[#b83b67]'
                      : 'bg-white border border-[#ebd9df] text-[#5c4350]'
                  }`}
                >
                  {st === 'all' ? 'All' : STATUS_LABELS[st]}
                </button>
              ))}
            </div>

            <input
              type="text"
              placeholder="Search ID, name, phone, district..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-9 px-3 rounded-lg border border-[#ebd9df] bg-white text-sm w-full sm:w-64"
            />
          </div>

          <div className="bg-white border border-[#ebd9df] rounded-2xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#ebd9df] text-xs text-[#6b4f5c] bg-[#fffaf7]">
                  <th className="py-3 px-4 font-semibold">Photo</th>
                  <th className="py-3 px-4 font-semibold">Biodata ID & Name</th>
                  <th className="py-3 px-4 font-semibold">Details</th>
                  <th className="py-3 px-4 font-semibold">Private Contacts</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f3e6eb]">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-[#fffaf7]">
                    <td className="py-3 px-4">
                      {item.originalPhotoUrl || item.photoUrl ? (
                        <div className="relative w-12 h-14 rounded-lg overflow-hidden border border-[#ebd9df] bg-[#fbe9ee]">
                          <img
                            src={item.originalPhotoUrl || item.photoUrl || ''}
                            alt={item.id}
                            className="w-full h-full object-cover"
                          />
                          {item.photoBlurred && (
                            <span
                              title="Blurred on public site"
                              className="absolute bottom-0 inset-x-0 bg-[#2b1a23]/80 text-white text-[10px] text-center py-0.5"
                            >
                              Blurred
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="w-12 h-14 rounded-lg border border-[#ebd9df] bg-[#fbe9ee] flex items-center justify-center text-[10px] text-[#5e1235]">
                          No photo
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#5e1235] tabular-nums">{item.id}</p>
                      <p className="font-semibold text-[#2b1a23]">{item.fullName}</p>
                      <p className="text-xs text-[#6b4f5c]">
                        {item.verified ? 'Verified' : 'Unverified'}
                        {item.featured ? ' · Featured' : ''}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-[#2b1a23]">
                        {item.type === 'bride' ? 'Bride' : 'Groom'} ·{' '}
                        <span className="tabular-nums">{item.age}</span> yrs
                      </p>
                      <p className="text-xs text-[#5c4350]">
                        {item.district} · {item.country}
                      </p>
                      <p className="text-xs text-[#6b4f5c] truncate max-w-[200px]">
                        {item.profession}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs tabular-nums">
                      <p className="text-[#2b1a23]">Cand: {item.phone}</p>
                      <p className="text-[#5c4350]">
                        Guard ({item.guardianRelation}): {item.guardianPhone}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-xs font-semibold text-[#2b1a23]">
                        {STATUS_LABELS[item.status]}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setSaveNotice('');
                          setEditing({ ...item });
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#fbe9ee] text-[#5e1235] hover:bg-[#5e1235] hover:text-white text-xs font-semibold transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Review / Edit
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredItems.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-[#6b4f5c]">
                      No biodata records match this filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Change Requests */}
      {tab === 'requests' && (
        <div className="bg-white border border-[#ebd9df] rounded-2xl divide-y divide-[#f3e6eb]">
          {requests.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#6b4f5c]">No edit or deletion requests.</p>
          ) : (
            requests.map((r) => (
              <div
                key={r.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="text-xs font-bold text-[#5e1235] tabular-nums">
                    {r.id} · Biodata {r.biodataId} · {r.requestType.toUpperCase()}
                  </p>
                  <p className="text-sm text-[#2b1a23]">{r.details}</p>
                  <p className="text-xs text-[#6b4f5c] tabular-nums">
                    Requester Phone: {r.requesterPhone} · Status: {r.status}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleRequestStatus(r)}
                  className="px-4 py-2 rounded-lg border border-[#ebd9df] text-xs font-semibold hover:bg-[#fbe9ee] shrink-0"
                >
                  {r.status === 'open' ? 'Mark Resolved' : 'Reopen'}
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 3: Agency Settings & Notifications */}
      {tab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <form
            onSubmit={handleSaveSettings}
            className="bg-white border border-[#ebd9df] rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-bold text-[#3f0a23]">
              Agency WhatsApp & Desk Settings
            </h2>

            <div>
              <label htmlFor="set-brand" className="block text-xs font-semibold text-[#5c4350] mb-1">
                Brand Name
              </label>
              <input
                id="set-brand"
                type="text"
                value={settings.brandName}
                onChange={(e) => setSettings({ ...settings, brandName: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
              />
            </div>

            <div>
              <label htmlFor="set-wa" className="block text-xs font-semibold text-[#5c4350] mb-1">
                Agency WhatsApp Number (Used on all public biodata inquiry buttons)
              </label>
              <input
                id="set-wa"
                type="text"
                value={settings.whatsappNumber}
                onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="set-email" className="block text-xs font-semibold text-[#5c4350] mb-1">
                Admin Notification Email
              </label>
              <input
                id="set-email"
                type="email"
                value={settings.adminEmail}
                onChange={(e) => setSettings({ ...settings, adminEmail: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
              />
            </div>

            <div>
              <label htmlFor="set-office" className="block text-xs font-semibold text-[#5c4350] mb-1">
                Office Address
              </label>
              <input
                id="set-office"
                type="text"
                value={settings.officeLocation}
                onChange={(e) => setSettings({ ...settings, officeLocation: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#5e1235] text-white hover:bg-[#3f0a23]"
              >
                Save Settings
              </button>
              {settingsSaved && (
                <span className="text-xs font-semibold text-[#17835a] inline-flex items-center gap-1">
                  <Check className="w-4 h-4" /> Settings updated
                </span>
              )}
            </div>
          </form>

          <div className="bg-white border border-[#ebd9df] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#3f0a23]">
              Admin Email Alert Log
            </h2>
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {notifications.map((n) => (
                <div key={n.id} className="p-3 rounded-xl bg-[#fffaf7] border border-[#ebd9df] text-xs space-y-1">
                  <p className="font-bold text-[#5e1235]">{n.subject}</p>
                  <p className="text-[#3d2933]">{n.summary}</p>
                  <p className="text-[#6b4f5c]">To: {n.recipient}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Admin Editor Modal */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-editor-title"
          className="fixed inset-0 z-50 bg-[#2b1a23]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-[#fffaf7] border border-[#ebd9df] rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-xl">
            <div className="sticky top-0 z-10 bg-[#fffaf7]/95 backdrop-blur-sm border-b border-[#ebd9df] px-6 py-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-[#5e1235] tabular-nums">
                  Reviewing {editing.id} · {STATUS_LABELS[editing.status]}
                </p>
                <h2 id="admin-editor-title" className="font-display text-xl font-bold text-[#2b1a23]">
                  {editing.fullName}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPrintRecord(editing)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#ebd9df] bg-white text-xs font-semibold hover:bg-[#fbe9ee]"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print / PDF View
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  aria-label="Close editor"
                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[#ebd9df] bg-white hover:bg-[#fbe9ee]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Photo Privacy & Status Flags */}
              <div className="bg-white border border-[#ebd9df] rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  {editing.originalPhotoUrl ? (
                    <img
                      src={editing.originalPhotoUrl}
                      alt={editing.id}
                      className="w-16 h-20 object-cover rounded-lg border border-[#ebd9df]"
                    />
                  ) : (
                    <div className="w-16 h-20 rounded-lg border border-[#ebd9df] bg-[#fbe9ee] flex items-center justify-center text-xs text-[#5e1235]">
                      None
                    </div>
                  )}
                  <div className="space-y-1.5 text-xs">
                    <p className="font-bold text-[#2b1a23]">Visibility & Privacy Flags</p>
                    <div className="flex flex-wrap gap-4">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editing.verified}
                          onChange={(e) => setEditing({ ...editing, verified: e.target.checked })}
                          className="accent-[#17835a]"
                        />
                        <ShieldCheck className="w-3.5 h-3.5 text-[#17835a]" />
                        Verified
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editing.featured}
                          onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                          className="accent-[#c4994f]"
                        />
                        <Sparkles className="w-3.5 h-3.5 text-[#c4994f]" />
                        Featured
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editing.photoBlurred}
                          onChange={(e) =>
                            setEditing({ ...editing, photoBlurred: e.target.checked })
                          }
                          className="accent-[#5e1235]"
                        />
                        <Lock className="w-3.5 h-3.5 text-[#5e1235]" />
                        Blur Public Photo (Server-side)
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Private Admin-Only Fields */}
              <div className="bg-[#fbe9ee]/50 border border-[#ebd9df] rounded-xl p-4 space-y-3">
                <p className="text-xs font-bold text-[#5e1235]">
                  Admin-Only Private Fields (Never Exposed Publicly)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#5c4350] mb-1">Full Name</label>
                    <input
                      type="text"
                      value={editing.fullName}
                      onChange={(e) => setEditing({ ...editing, fullName: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg border border-[#ebd9df] bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5c4350] mb-1">Candidate Phone</label>
                    <input
                      type="text"
                      value={editing.phone}
                      onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg border border-[#ebd9df] bg-white text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5c4350] mb-1">Guardian Phone</label>
                    <input
                      type="text"
                      value={editing.guardianPhone}
                      onChange={(e) => setEditing({ ...editing, guardianPhone: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg border border-[#ebd9df] bg-white text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5c4350] mb-1">Relation</label>
                    <input
                      type="text"
                      value={editing.guardianRelation}
                      onChange={(e) => setEditing({ ...editing, guardianRelation: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg border border-[#ebd9df] bg-white text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5c4350] mb-1">
                    Private Office Note
                  </label>
                  <textarea
                    rows={2}
                    value={editing.officeNote}
                    onChange={(e) => setEditing({ ...editing, officeNote: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-[#ebd9df] bg-white text-sm"
                  />
                </div>
              </div>

              {/* Public Summary with Draft Button */}
              <div className="bg-white border border-[#ebd9df] rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="adm-summary" className="text-xs font-bold text-[#2b1a23]">
                    Public Summary (Shown on Public Profile)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({ ...editing, publicSummary: generatePublicSummary(editing) })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#fbe9ee] text-[#5e1235] text-xs font-semibold hover:bg-[#f2d6e0]"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Draft Summary from Fields
                  </button>
                </div>
                <textarea
                  id="adm-summary"
                  rows={3}
                  value={editing.publicSummary}
                  onChange={(e) => setEditing({ ...editing, publicSummary: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                />
              </div>

              {/* Editable Profile Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white border border-[#ebd9df] rounded-xl p-4">
                <div>
                  <label className="block text-xs font-semibold text-[#5c4350] mb-1">Age</label>
                  <input
                    type="number"
                    value={editing.age}
                    onChange={(e) => setEditing({ ...editing, age: Number(e.target.value) })}
                    className="w-full h-9 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5c4350] mb-1">Height</label>
                  <select
                    value={editing.height}
                    onChange={(e) => setEditing({ ...editing, height: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                  >
                    {HEIGHT_OPTIONS.map((h) => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5c4350] mb-1">Religion</label>
                  <select
                    value={editing.religion}
                    onChange={(e) => setEditing({ ...editing, religion: e.target.value as BiodataRecord['religion'] })}
                    className="w-full h-9 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                  >
                    {RELIGIONS.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5c4350] mb-1">Marital Status</label>
                  <select
                    value={editing.maritalStatus}
                    onChange={(e) => setEditing({ ...editing, maritalStatus: e.target.value as BiodataRecord['maritalStatus'] })}
                    className="w-full h-9 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                  >
                    {MARITAL_STATUSES.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5c4350] mb-1">Home District</label>
                  <select
                    value={editing.district}
                    onChange={(e) => setEditing({ ...editing, district: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                  >
                    {BANGLADESH_DISTRICTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5c4350] mb-1">Country</label>
                  <select
                    value={editing.country}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        country: e.target.value,
                        residence: e.target.value === 'Bangladesh' ? 'bangladesh' : 'abroad',
                      })
                    }
                    className="w-full h-9 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                  >
                    <option value="Bangladesh">Bangladesh</option>
                    {EXPATRIATE_COUNTRIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5c4350] mb-1">Education Level</label>
                  <select
                    value={editing.educationLevel}
                    onChange={(e) => setEditing({ ...editing, educationLevel: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                  >
                    {EDUCATION_LEVELS.map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5c4350] mb-1">Profession</label>
                  <input
                    type="text"
                    value={editing.profession}
                    onChange={(e) => setEditing({ ...editing, profession: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5c4350] mb-1">Present City</label>
                  <input
                    type="text"
                    value={editing.presentCity}
                    onChange={(e) => setEditing({ ...editing, presentCity: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                  />
                </div>
              </div>

              {saveNotice && (
                <p className="text-xs font-semibold text-[#17835a]">{saveNotice}</p>
              )}

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#ebd9df]">
                <button
                  type="button"
                  onClick={() => handleDeleteRecord(editing.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#fecaca] text-xs font-semibold text-[#b91c1c] hover:bg-[#fef2f2]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Entry
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSaveRecord()}
                    className="px-4 py-2 rounded-xl border border-[#ebd9df] bg-white text-xs font-semibold hover:bg-[#fbe9ee]"
                  >
                    Save Changes
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSaveRecord('rejected')}
                    className="px-4 py-2 rounded-xl bg-[#b91c1c] text-white text-xs font-semibold hover:opacity-90"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSaveRecord('married')}
                    className="px-4 py-2 rounded-xl bg-[#9b722c] text-white text-xs font-semibold hover:opacity-90"
                  >
                    Mark Married / Unavailable
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSaveRecord('publish')}
                    className="px-5 py-2 rounded-xl bg-[#17835a] text-white text-xs font-semibold hover:bg-[#126646]"
                  >
                    Publish Biodata
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
