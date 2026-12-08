import React, { useEffect, useState } from 'react';
import { CheckCircle2, Lock, ShieldCheck, Upload } from 'lucide-react';
import { validateSubmissionStep } from '../shared/rules';
import {
  BANGLADESH_DISTRICTS,
  EDUCATION_LEVELS,
  EXPATRIATE_COUNTRIES,
  HEIGHT_OPTIONS,
  MARITAL_STATUSES,
  RELIGIONS,
} from '../shared/taxonomy';
import type {
  BiodataSubmissionPayload,
  BiodataType,
  MaritalStatus,
  Religion,
  ResidenceType,
} from '../shared/types';

interface SubmitBiodataPageProps {
  onNavigate: (path: string) => void;
}

const STEP_TITLES = [
  '1. Personal Details',
  '2. Education & Address',
  '3. Family & Expectations',
  '4. Photo, Contact & Consent',
];

export const SubmitBiodataPage: React.FC<SubmitBiodataPageProps> = ({ onNavigate }) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [formToken, setFormToken] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [blurredPreview, setBlurredPreview] = useState<string | null>(null);

  const [form, setForm] = useState<BiodataSubmissionPayload>({
    type: 'bride',
    fullName: '',
    age: 24,
    height: "5'4\"",
    religion: 'Islam',
    maritalStatus: 'Never Married',
    complexion: 'Fair',
    educationLevel: "Master's / MBA",
    educationDetails: '',
    profession: '',
    monthlyIncome: '',
    residence: 'bangladesh',
    district: 'Dhaka',
    country: 'Bangladesh',
    presentCity: '',
    fatherBackground: '',
    motherBackground: '',
    siblings: '',
    familyValues: '',
    partnerExpectations: '',
    preferredAgeRange: '',
    preferredDistricts: '',
    phone: '',
    guardianPhone: '',
    guardianRelation: 'Father',
    photoToken: null,
    requestPhotoBlur: false,
    consentConfirmed: false,
    ageLawConfirmed: false,
    website: '',
  });

  useEffect(() => {
    fetch('/api/form-token')
      .then((r) => r.json())
      .then((data) => {
        if (data?.formToken) setFormToken(data.formToken);
      })
      .catch(() => {});
  }, []);

  const updateField = <K extends keyof BiodataSubmissionPayload>(
    key: K,
    value: BiodataSubmissionPayload[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleNext = () => {
    const stepErrors = validateSubmissionStep(step, form);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    setStep((prev) => (prev < 4 ? ((prev + 1) as 1 | 2 | 3 | 4) : prev));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    setErrors({});
    setStep((prev) => (prev > 1 ? ((prev - 1) as 1 | 2 | 3 | 4) : prev));
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhotoError('Only JPG, PNG, or WebP images are permitted.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setPhotoError('Photo size must be 3 MB or less.');
      return;
    }

    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append('photo', file);
      const res = await fetch('/api/upload-photo', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Photo upload failed.');
      updateField('photoToken', data.photoToken);
      setPhotoPreview(data.previewUrl);
      setBlurredPreview(data.blurredPreviewUrl);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const stepErrors = validateSubmissionStep(4, form);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    try {
      const res = await fetch('/api/biodata/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, formToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        throw new Error(data.error || 'Unable to submit biodata.');
      }
      setSubmittedId(data.biodataId);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedId) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-white border border-[#ebd9df] rounded-2xl p-8 sm:p-10 text-center space-y-5 shadow-sm">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#fbe9ee] flex items-center justify-center text-[#17835a]">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-bold tracking-wide text-[#9b722c]">
              Submission Received · Pending Desk Review
            </p>
            <h1 className="font-display text-3xl font-bold text-[#3f0a23]">
              Your Biodata ID is <span className="tabular-nums">{submittedId}</span>
            </h1>
            <p className="text-sm text-[#4c3440] max-w-md mx-auto leading-relaxed">
              Thank you for submitting to Shubho Porinoy. Our coordinator has been notified and will
              verify guardian details before publishing your anonymized profile.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#fffaf7] border border-[#ebd9df] text-xs text-[#5c4350] text-left space-y-1">
            <p>
              <strong>Save your Biodata ID ({submittedId}):</strong> You will need this ID if you
              later request profile edits, removal, or mark the profile as married.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('/biodata')}
              className="px-6 py-2.5 rounded-xl text-sm font-semibold bg-[#5e1235] text-white hover:bg-[#3f0a23]"
            >
              Browse Published Biodata
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold border border-[#ebd9df] text-[#2b1a23] hover:bg-[#fbe9ee]"
            >
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#3f0a23]">
          Submit a Biodata
        </h1>
        <p className="text-sm text-[#5c4350]">
          No account required. Full names, phone numbers, and office notes are strictly admin-only.
        </p>
      </div>

      {/* Step Indicator */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {STEP_TITLES.map((label, idx) => {
          const stepNum = (idx + 1) as 1 | 2 | 3 | 4;
          const active = step === stepNum;
          const completed = step > stepNum;
          return (
            <div
              key={label}
              className={`px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#5e1235] text-white border-[#5e1235]'
                  : completed
                    ? 'bg-[#fbe9ee] text-[#5e1235] border-[#ebd9df]'
                    : 'bg-white text-[#6b4f5c] border-[#ebd9df]'
              }`}
            >
              {label}
            </div>
          );
        })}
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-white border border-[#ebd9df] rounded-2xl p-6 sm:p-8 shadow-sm space-y-6"
      >
        {/* Honeypot anti-spam field */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="sp-website">Leave blank</label>
          <input
            id="sp-website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={form.website || ''}
            onChange={(e) => updateField('website', e.target.value)}
          />
        </div>

        {step === 1 && (
          <div className="space-y-5">
            <h2 className="font-display text-2xl font-bold text-[#3f0a23]">
              Step 1: Personal Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="s-type" className="block text-xs font-semibold text-[#5c4350] mb-1">
                  Biodata For *
                </label>
                <select
                  id="s-type"
                  value={form.type}
                  onChange={(e) => updateField('type', e.target.value as BiodataType)}
                  className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                >
                  <option value="bride">Bride (18+ years)</option>
                  <option value="groom">Groom (21+ years)</option>
                </select>
                {errors.type && <p className="text-xs text-[#b91c1c] mt-1">{errors.type}</p>}
              </div>

              <div>
                <label htmlFor="s-age" className="block text-xs font-semibold text-[#5c4350] mb-1">
                  Age (Years) *
                </label>
                <input
                  id="s-age"
                  type="number"
                  min={18}
                  max={75}
                  value={form.age}
                  onChange={(e) => updateField('age', Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm tabular-nums"
                />
                {errors.age && <p className="text-xs text-[#b91c1c] mt-1">{errors.age}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="s-full-name" className="block text-xs font-semibold text-[#5c4350] mb-1">
                Candidate Full Name (Admin-Only, Never Published) *
              </label>
              <input
                id="s-full-name"
                type="text"
                placeholder="Enter full legal name"
                value={form.fullName}
                onChange={(e) => updateField('fullName', e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
              />
              {errors.fullName && <p className="text-xs text-[#b91c1c] mt-1">{errors.fullName}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="s-height" className="block text-xs font-semibold text-[#5c4350] mb-1">
                  Height *
                </label>
                <select
                  id="s-height"
                  value={form.height}
                  onChange={(e) => updateField('height', e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                >
                  {HEIGHT_OPTIONS.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="s-complexion" className="block text-xs font-semibold text-[#5c4350] mb-1">
                  Complexion
                </label>
                <select
                  id="s-complexion"
                  value={form.complexion}
                  onChange={(e) => updateField('complexion', e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                >
                  <option value="Fair">Fair</option>
                  <option value="Medium">Medium</option>
                  <option value="Wheatish">Wheatish</option>
                  <option value="Dusky">Dusky</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>

              <div>
                <label htmlFor="s-religion" className="block text-xs font-semibold text-[#5c4350] mb-1">
                  Religion *
                </label>
                <select
                  id="s-religion"
                  value={form.religion}
                  onChange={(e) => updateField('religion', e.target.value as Religion)}
                  className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                >
                  {RELIGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="s-marital" className="block text-xs font-semibold text-[#5c4350] mb-1">
                  Marital Status *
                </label>
                <select
                  id="s-marital"
                  value={form.maritalStatus}
                  onChange={(e) => updateField('maritalStatus', e.target.value as MaritalStatus)}
                  className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                >
                  {MARITAL_STATUSES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <h2 className="font-display text-2xl font-bold text-[#3f0a23]">
              Step 2: Education, Profession & Address
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="s-edu-level" className="block text-xs font-semibold text-[#5c4350] mb-1">
                  Highest Education *
                </label>
                <select
                  id="s-edu-level"
                  value={form.educationLevel}
                  onChange={(e) => updateField('educationLevel', e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                >
                  {EDUCATION_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="s-edu-details" className="block text-xs font-semibold text-[#5c4350] mb-1">
                  Degree & Institution *
                </label>
                <input
                  id="s-edu-details"
                  type="text"
                  placeholder="e.g. B.Sc in CSE, BUET"
                  value={form.educationDetails}
                  onChange={(e) => updateField('educationDetails', e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                />
                {errors.educationDetails && (
                  <p className="text-xs text-[#b91c1c] mt-1">{errors.educationDetails}</p>
                )}
              </div>

              <div>
                <label htmlFor="s-profession" className="block text-xs font-semibold text-[#5c4350] mb-1">
                  Profession / Occupation *
                </label>
                <input
                  id="s-profession"
                  type="text"
                  placeholder="e.g. Software Engineer, Physician"
                  value={form.profession}
                  onChange={(e) => updateField('profession', e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                />
                {errors.profession && (
                  <p className="text-xs text-[#b91c1c] mt-1">{errors.profession}</p>
                )}
              </div>

              <div>
                <label htmlFor="s-income" className="block text-xs font-semibold text-[#5c4350] mb-1">
                  Monthly Income (Optional)
                </label>
                <input
                  id="s-income"
                  type="text"
                  placeholder="e.g. BDT 85,000 or Upon discussion"
                  value={form.monthlyIncome}
                  onChange={(e) => updateField('monthlyIncome', e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                />
              </div>

              <div>
                <label htmlFor="s-residence" className="block text-xs font-semibold text-[#5c4350] mb-1">
                  Current Residence *
                </label>
                <select
                  id="s-residence"
                  value={form.residence}
                  onChange={(e) => {
                    const val = e.target.value as ResidenceType;
                    updateField('residence', val);
                    updateField('country', val === 'bangladesh' ? 'Bangladesh' : 'United Kingdom');
                  }}
                  className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                >
                  <option value="bangladesh">In Bangladesh</option>
                  <option value="abroad">Abroad (Expatriate)</option>
                </select>
              </div>

              <div>
                <label htmlFor="s-district" className="block text-xs font-semibold text-[#5c4350] mb-1">
                  Home District (Bangladesh) *
                </label>
                <select
                  id="s-district"
                  value={form.district}
                  onChange={(e) => updateField('district', e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                >
                  {BANGLADESH_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                {errors.district && <p className="text-xs text-[#b91c1c] mt-1">{errors.district}</p>}
              </div>

              {form.residence === 'abroad' && (
                <div>
                  <label htmlFor="s-country" className="block text-xs font-semibold text-[#5c4350] mb-1">
                    Expatriate Country *
                  </label>
                  <select
                    id="s-country"
                    value={form.country}
                    onChange={(e) => updateField('country', e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                  >
                    {EXPATRIATE_COUNTRIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  {errors.country && (
                    <p className="text-xs text-[#b91c1c] mt-1">{errors.country}</p>
                  )}
                </div>
              )}

              <div className={form.residence === 'abroad' ? '' : 'sm:col-span-2'}>
                <label htmlFor="s-city" className="block text-xs font-semibold text-[#5c4350] mb-1">
                  Present City / Area *
                </label>
                <input
                  id="s-city"
                  type="text"
                  placeholder="e.g. Uttara, Dhaka or Canary Wharf, London"
                  value={form.presentCity}
                  onChange={(e) => updateField('presentCity', e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                />
                {errors.presentCity && (
                  <p className="text-xs text-[#b91c1c] mt-1">{errors.presentCity}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <h2 className="font-display text-2xl font-bold text-[#3f0a23]">
              Step 3: Family & Partner Expectations
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="s-father" className="block text-xs font-semibold text-[#5c4350] mb-1">
                  Father&apos;s Occupation / Background *
                </label>
                <input
                  id="s-father"
                  type="text"
                  placeholder="e.g. Retired Government Officer"
                  value={form.fatherBackground}
                  onChange={(e) => updateField('fatherBackground', e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                />
                {errors.fatherBackground && (
                  <p className="text-xs text-[#b91c1c] mt-1">{errors.fatherBackground}</p>
                )}
              </div>

              <div>
                <label htmlFor="s-mother" className="block text-xs font-semibold text-[#5c4350] mb-1">
                  Mother&apos;s Occupation / Background *
                </label>
                <input
                  id="s-mother"
                  type="text"
                  placeholder="e.g. School Teacher / Homemaker"
                  value={form.motherBackground}
                  onChange={(e) => updateField('motherBackground', e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                />
                {errors.motherBackground && (
                  <p className="text-xs text-[#b91c1c] mt-1">{errors.motherBackground}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="s-siblings" className="block text-xs font-semibold text-[#5c4350] mb-1">
                Siblings *
              </label>
              <input
                id="s-siblings"
                type="text"
                placeholder="e.g. 1 elder brother (Engineer), 1 younger sister"
                value={form.siblings}
                onChange={(e) => updateField('siblings', e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
              />
              {errors.siblings && <p className="text-xs text-[#b91c1c] mt-1">{errors.siblings}</p>}
            </div>

            <div>
              <label htmlFor="s-values" className="block text-xs font-semibold text-[#5c4350] mb-1">
                Family Values & Outlook
              </label>
              <input
                id="s-values"
                type="text"
                placeholder="e.g. Educated, practicing and close-knit family"
                value={form.familyValues}
                onChange={(e) => updateField('familyValues', e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
              />
            </div>

            <div>
              <label htmlFor="s-expect" className="block text-xs font-semibold text-[#5c4350] mb-1">
                Partner Expectations *
              </label>
              <textarea
                id="s-expect"
                rows={3}
                placeholder="Describe preferred education, values, location, and family compatibility..."
                value={form.partnerExpectations}
                onChange={(e) => updateField('partnerExpectations', e.target.value)}
                className="w-full p-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
              />
              {errors.partnerExpectations && (
                <p className="text-xs text-[#b91c1c] mt-1">{errors.partnerExpectations}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="s-pref-age" className="block text-xs font-semibold text-[#5c4350] mb-1">
                  Preferred Age Range
                </label>
                <input
                  id="s-pref-age"
                  type="text"
                  placeholder="e.g. 26-32"
                  value={form.preferredAgeRange}
                  onChange={(e) => updateField('preferredAgeRange', e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                />
              </div>

              <div>
                <label htmlFor="s-pref-dist" className="block text-xs font-semibold text-[#5c4350] mb-1">
                  Preferred Home Districts
                </label>
                <input
                  id="s-pref-dist"
                  type="text"
                  placeholder="e.g. Dhaka, Chattogram, Any"
                  value={form.preferredDistricts}
                  onChange={(e) => updateField('preferredDistricts', e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-[#fffaf7] text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <h2 className="font-display text-2xl font-bold text-[#3f0a23]">
              Step 4: Photo, Private Contact & Consent
            </h2>

            {/* Photo Upload */}
            <div className="p-4 rounded-xl bg-[#fffaf7] border border-[#ebd9df] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-[#2b1a23]">Candidate Portrait (Optional)</p>
                  <p className="text-xs text-[#6b4f5c]">
                    JPG, PNG, or WebP up to 3 MB. Originals stay in a protected folder.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#fbe9ee] text-[#5e1235] text-xs font-semibold cursor-pointer hover:bg-[#f4d5df]">
                  <Upload className="w-4 h-4" />
                  {uploadingPhoto ? 'Uploading...' : 'Choose Photo'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              {photoError && <p className="text-xs text-[#b91c1c]">{photoError}</p>}

              {photoPreview && (
                <div className="flex items-center gap-4 pt-2">
                  <img
                    src={form.requestPhotoBlur && blurredPreview ? blurredPreview : photoPreview}
                    alt="Uploaded biodata preview"
                    className="w-20 h-24 object-cover rounded-lg border border-[#ebd9df]"
                  />
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 text-xs font-semibold text-[#2b1a23] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.requestPhotoBlur}
                        onChange={(e) => updateField('requestPhotoBlur', e.target.checked)}
                        className="rounded border-[#ebd9df] accent-[#5e1235]"
                      />
                      <Lock className="w-3.5 h-3.5 text-[#5e1235]" />
                      Blur photo on public pages (server-side blur)
                    </label>
                    <p className="text-xs text-[#6b4f5c]">
                      Preview reflects how the public directory will display your photo.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Private Contact Fields */}
            <div className="p-4 rounded-xl bg-[#fbe9ee]/50 border border-[#ebd9df] space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#5e1235]">
                <ShieldCheck className="w-4 h-4 text-[#17835a]" />
                Admin-Only Contact Details (Never visible on public pages or API)
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="s-phone" className="block text-xs font-semibold text-[#5c4350] mb-1">
                    Candidate Phone *
                  </label>
                  <input
                    id="s-phone"
                    type="tel"
                    placeholder="+88017XXXXXXXX"
                    value={form.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-white text-sm tabular-nums"
                  />
                  {errors.phone && <p className="text-xs text-[#b91c1c] mt-1">{errors.phone}</p>}
                </div>

                <div>
                  <label htmlFor="s-g-phone" className="block text-xs font-semibold text-[#5c4350] mb-1">
                    Guardian Phone *
                  </label>
                  <input
                    id="s-g-phone"
                    type="tel"
                    placeholder="+88018XXXXXXXX"
                    value={form.guardianPhone}
                    onChange={(e) => updateField('guardianPhone', e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-white text-sm tabular-nums"
                  />
                  {errors.guardianPhone && (
                    <p className="text-xs text-[#b91c1c] mt-1">{errors.guardianPhone}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="s-g-rel" className="block text-xs font-semibold text-[#5c4350] mb-1">
                    Guardian Relation *
                  </label>
                  <input
                    id="s-g-rel"
                    type="text"
                    placeholder="e.g. Father, Mother"
                    value={form.guardianRelation}
                    onChange={(e) => updateField('guardianRelation', e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#ebd9df] bg-white text-sm"
                  />
                  {errors.guardianRelation && (
                    <p className="text-xs text-[#b91c1c] mt-1">{errors.guardianRelation}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Legal & Consent Checkboxes */}
            <div className="space-y-3">
              <label className="flex items-start gap-3 text-xs text-[#2b1a23] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.ageLawConfirmed}
                  onChange={(e) => updateField('ageLawConfirmed', e.target.checked)}
                  className="mt-0.5 rounded border-[#ebd9df] accent-[#5e1235]"
                />
                <span>
                  I confirm the candidate meets the minimum marriage age under Bangladesh law (18+
                  years for women, 21+ years for men).
                </span>
              </label>
              {errors.ageLawConfirmed && (
                <p className="text-xs text-[#b91c1c]">{errors.ageLawConfirmed}</p>
              )}

              <label className="flex items-start gap-3 text-xs text-[#2b1a23] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.consentConfirmed}
                  onChange={(e) => updateField('consentConfirmed', e.target.checked)}
                  className="mt-0.5 rounded border-[#ebd9df] accent-[#5e1235]"
                />
                <span>
                  I consent to Shubho Porinoy verifying this biodata with the named guardian and
                  publishing an anonymized summary (without name or phone) under the Privacy Policy.
                </span>
              </label>
              {errors.consentConfirmed && (
                <p className="text-xs text-[#b91c1c]">{errors.consentConfirmed}</p>
              )}
            </div>

            {submitError && (
              <div className="p-3 rounded-xl bg-[#fef2f2] border border-[#fecaca] text-xs font-semibold text-[#b91c1c]">
                {submitError}
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between gap-4 pt-4 border-t border-[#ebd9df]">
          {step > 1 ? (
            <button
              type="button"
              onClick={handleBack}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold border border-[#ebd9df] text-[#2b1a23] hover:bg-[#fbe9ee]"
            >
              Previous Step
            </button>
          ) : (
            <span />
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="px-6 py-2.5 rounded-xl text-sm font-semibold bg-[#5e1235] text-white hover:bg-[#3f0a23]"
            >
              Continue
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl text-sm font-semibold bg-[#5e1235] text-white hover:bg-[#3f0a23] disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Biodata for Review'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
