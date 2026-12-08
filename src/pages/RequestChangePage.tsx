import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';

interface RequestChangePageProps {
  queryString: string;
  onNavigate: (path: string) => void;
}

export const RequestChangePage: React.FC<RequestChangePageProps> = ({
  queryString,
  onNavigate,
}) => {
  const params = new URLSearchParams(queryString);
  const [biodataId, setBiodataId] = useState(params.get('id') || '');
  const [requestType, setRequestType] = useState<'edit' | 'delete' | 'married'>('edit');
  const [requesterPhone, setRequesterPhone] = useState('');
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [requestId, setRequestId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/change-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ biodataId, requestType, requesterPhone, details }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to submit request.');
      setRequestId(data.requestId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (requestId) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-white border border-[#ebd9df] rounded-2xl p-8 text-center space-y-4 shadow-sm">
          <CheckCircle2 className="w-10 h-10 mx-auto text-[#17835a]" />
          <h1 className="font-display text-2xl font-bold text-[#3f0a23]">
            Request Logged ({requestId})
          </h1>
          <p className="text-sm text-[#4c3440]">
            Our desk team will verify your registered phone number and update or remove Biodata{' '}
            <strong className="tabular-nums">{biodataId.toUpperCase()}</strong> promptly.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="px-6 py-2.5 rounded-xl text-sm font-semibold bg-[#5e1235] text-white"
          >
            Return Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-[#3f0a23]">
          Request Biodata Edit or Deletion
        </h1>
        <p className="text-sm text-[#5c4350]">
          Candidates and guardians may update details, request full deletion, or mark a profile as
          Married / No Longer Available at any time.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#ebd9df] rounded-2xl p-6 sm:p-8 shadow-sm space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="rc-id" className="block text-xs font-semibold text-[#5c4350] mb-1">
              Biodata ID *
            </label>
            <input
              id="rc-id"
              type="text"
              placeholder="e.g. SP-1001"
              value={biodataId}
              onChange={(e) => setBiodataId(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm uppercase"
            />
          </div>

          <div>
            <label htmlFor="rc-type" className="block text-xs font-semibold text-[#5c4350] mb-1">
              Request Type *
            </label>
            <select
              id="rc-type"
              value={requestType}
              onChange={(e) => setRequestType(e.target.value as 'edit' | 'delete' | 'married')}
              className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
            >
              <option value="edit">Edit Information / Photo Blur</option>
              <option value="married">Mark as Married / No Longer Available</option>
              <option value="delete">Permanently Delete Biodata</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="rc-phone" className="block text-xs font-semibold text-[#5c4350] mb-1">
            Registered Candidate or Guardian Phone *
          </label>
          <input
            id="rc-phone"
            type="tel"
            placeholder="+88017XXXXXXXX"
            value={requesterPhone}
            onChange={(e) => setRequesterPhone(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm tabular-nums"
          />
        </div>

        <div>
          <label htmlFor="rc-details" className="block text-xs font-semibold text-[#5c4350] mb-1">
            Details of Update or Removal Reason *
          </label>
          <textarea
            id="rc-details"
            rows={4}
            placeholder="Specify which fields to update or confirm removal..."
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            className="w-full p-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
          />
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#fef2f2] border border-[#fecaca] text-xs font-semibold text-[#b91c1c]">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-2.5 rounded-xl text-sm font-semibold bg-[#5e1235] text-white hover:bg-[#3f0a23] disabled:opacity-50"
        >
          {submitting ? 'Submitting...' : 'Submit Request'}
        </button>
      </form>
    </div>
  );
};
