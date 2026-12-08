import test from 'node:test';
import assert from 'node:assert/strict';
import { BANGLADESH_DISTRICTS } from './taxonomy';
import {
  buildWhatsAppUrl,
  filterBiodata,
  generatePublicSummary,
  sanitizePublicBiodata,
  validateSubmissionStep,
} from './rules';
import type { BiodataRecord } from './types';

function makeSampleRecord(overrides: Partial<BiodataRecord> = {}): BiodataRecord {
  return {
    id: 'SP-1001',
    status: 'publish',
    type: 'bride',
    fullName: 'Nusrat Jahan Private Name',
    phone: '+8801711000001',
    guardianPhone: '+8801811000002',
    guardianRelation: 'Father',
    officeNote: 'Verified NID in office file',
    age: 26,
    height: "5'4\"",
    religion: 'Islam',
    maritalStatus: 'Never Married',
    complexion: 'Fair',
    educationLevel: "Master's / MBA",
    educationDetails: 'MBA, University of Dhaka',
    profession: 'Senior Brand Strategist',
    monthlyIncome: 'BDT 95,000',
    residence: 'bangladesh',
    district: 'Dhaka',
    country: 'Bangladesh',
    presentCity: 'Dhanmondi, Dhaka',
    fatherBackground: 'Retired Banker',
    motherBackground: 'School Principal',
    siblings: '1 younger brother (Engineer)',
    familyValues: 'Moderate, education-focused family',
    partnerExpectations: 'Kind, well-educated professional from a respectful family.',
    preferredAgeRange: '28-33',
    preferredDistricts: 'Dhaka, Chattogram',
    publicSummary: 'Warm and accomplished Dhaka-based professional.',
    photoUrl: '/uploads/sp-1001.webp',
    originalPhotoUrl: '/protected_uploads/sp-1001-orig.webp',
    blurredPhotoUrl: '/uploads/blur-sp-1001.webp',
    photoToken: 'tok-1001',
    photoBlurred: false,
    verified: true,
    featured: true,
    consentConfirmed: true,
    ageLawConfirmed: true,
    publishedAt: '2026-12-01T10:00:00.000Z',
    createdAt: '2026-12-01T09:00:00.000Z',
    ...overrides,
  };
}

test('BANGLADESH_DISTRICTS contains exactly 64 unique districts', () => {
  assert.equal(BANGLADESH_DISTRICTS.length, 64);
  assert.equal(new Set(BANGLADESH_DISTRICTS).size, 64);
  assert.ok(BANGLADESH_DISTRICTS.includes('Dhaka'));
  assert.ok(BANGLADESH_DISTRICTS.includes('Sylhet'));
  assert.ok(BANGLADESH_DISTRICTS.includes("Cox's Bazar"));
});

test('sanitizePublicBiodata strips fullName, phone, guardianPhone, officeNote, and protected paths', () => {
  const pub = sanitizePublicBiodata(makeSampleRecord());
  const serialized = JSON.stringify(pub);
  assert.equal((pub as unknown as Record<string, unknown>).fullName, undefined);
  assert.equal((pub as unknown as Record<string, unknown>).phone, undefined);
  assert.equal((pub as unknown as Record<string, unknown>).guardianPhone, undefined);
  assert.equal((pub as unknown as Record<string, unknown>).officeNote, undefined);
  assert.equal((pub as unknown as Record<string, unknown>).originalPhotoUrl, undefined);
  assert.equal(serialized.includes('Private Name'), false);
  assert.equal(serialized.includes('+8801711000001'), false);
  assert.equal(serialized.includes('Verified NID'), false);
  assert.equal(serialized.includes('protected_uploads'), false);
});

test('sanitizePublicBiodata serves blurred photo URL when photoBlurred is true', () => {
  const pub = sanitizePublicBiodata(makeSampleRecord({ photoBlurred: true }));
  assert.equal(pub.photoUrl, '/uploads/blur-sp-1001.webp');
});

test('validateSubmissionStep enforces Bangladesh marriage age law (18+ bride, 21+ groom)', () => {
  const youngGroomErrors = validateSubmissionStep(1, {
    type: 'groom',
    fullName: 'Tariq Ahmed',
    age: 20,
    height: "5'9\"",
    religion: 'Islam',
    maritalStatus: 'Never Married',
  });
  assert.ok(youngGroomErrors.age);

  const validGroomErrors = validateSubmissionStep(1, {
    type: 'groom',
    fullName: 'Tariq Ahmed',
    age: 21,
    height: "5'9\"",
    religion: 'Islam',
    maritalStatus: 'Never Married',
  });
  assert.equal(Object.keys(validGroomErrors).length, 0);

  const youngBrideErrors = validateSubmissionStep(1, {
    type: 'bride',
    fullName: 'Farhana Islam',
    age: 17,
    height: "5'3\"",
    religion: 'Islam',
    maritalStatus: 'Never Married',
  });
  assert.ok(youngBrideErrors.age);
});

test('generatePublicSummary drafts English summary without private data', () => {
  const summary = generatePublicSummary(makeSampleRecord());
  assert.ok(summary.includes('Bride'));
  assert.ok(summary.includes('Dhaka'));
  assert.equal(summary.includes('Nusrat'), false);
  assert.equal(summary.includes('01711'), false);
});

test('buildWhatsAppUrl uses agency number and encodes biodata metadata + page URL', () => {
  const pub = sanitizePublicBiodata(makeSampleRecord());
  const url = buildWhatsAppUrl('+880 1700-123456', pub, 'https://example.com/biodata/SP-1001');
  assert.ok(url.startsWith('https://wa.me/8801700123456?text='));
  const decoded = decodeURIComponent(url.split('text=')[1]);
  assert.ok(decoded.includes('SP-1001'));
  assert.ok(decoded.includes('Bride'));
  assert.ok(decoded.includes('Senior Brand Strategist'));
  assert.ok(decoded.includes('https://example.com/biodata/SP-1001'));
  assert.equal(decoded.includes('01711000001'), false);
});

test('filterBiodata filters accurately across type, residence, district, age, and keyword', () => {
  const items = [
    sanitizePublicBiodata(makeSampleRecord({ id: 'SP-1001', type: 'bride', age: 25, district: 'Dhaka', profession: 'Software Engineer' })),
    sanitizePublicBiodata(makeSampleRecord({ id: 'SP-1002', type: 'groom', age: 31, residence: 'abroad', district: 'Sylhet', country: 'United Kingdom', profession: 'Physician' })),
  ];

  assert.equal(filterBiodata(items, { type: 'bride' }).length, 1);
  assert.equal(filterBiodata(items, { residence: 'abroad', country: 'United Kingdom' })[0].id, 'SP-1002');
  assert.equal(filterBiodata(items, { maxAge: 28 })[0].id, 'SP-1001');
  assert.equal(filterBiodata(items, { keyword: 'physician' })[0].id, 'SP-1002');
});
