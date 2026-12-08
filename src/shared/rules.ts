import { BANGLADESH_DISTRICTS } from './taxonomy';
import type {
  BiodataFilterQuery,
  BiodataPublic,
  BiodataRecord,
  BiodataSubmissionPayload,
} from './types';

export function sanitizePublicBiodata(record: BiodataRecord): BiodataPublic {
  const publicPhotoUrl = record.photoBlurred
    ? record.blurredPhotoUrl || record.photoUrl
    : record.photoUrl;

  return {
    id: record.id,
    type: record.type,
    age: record.age,
    height: record.height,
    religion: record.religion,
    maritalStatus: record.maritalStatus,
    complexion: record.complexion,
    educationLevel: record.educationLevel,
    educationDetails: record.educationDetails,
    profession: record.profession,
    monthlyIncome: record.monthlyIncome,
    residence: record.residence,
    district: record.district,
    country: record.country,
    presentCity: record.presentCity,
    fatherBackground: record.fatherBackground,
    motherBackground: record.motherBackground,
    siblings: record.siblings,
    familyValues: record.familyValues,
    partnerExpectations: record.partnerExpectations,
    preferredAgeRange: record.preferredAgeRange,
    preferredDistricts: record.preferredDistricts,
    publicSummary: record.publicSummary,
    photoUrl: publicPhotoUrl,
    photoBlurred: record.photoBlurred,
    verified: record.verified,
    featured: record.featured,
    publishedAt: record.publishedAt,
    createdAt: record.createdAt,
  };
}

export function isValidPhoneNumber(phone: string): boolean {
  const digits = phone.replace(/[\s\-()+]/g, '');
  return digits.length >= 10 && digits.length <= 15 && /^\d+$/.test(digits);
}

export function getMinimumLegalAge(type: 'bride' | 'groom'): number {
  return type === 'groom' ? 21 : 18;
}

export function validateSubmissionStep(
  step: 1 | 2 | 3 | 4,
  data: Partial<BiodataSubmissionPayload>
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (step === 1) {
    if (data.type !== 'bride' && data.type !== 'groom') {
      errors.type = 'Please select Bride or Groom.';
    }
    if (!data.fullName || data.fullName.trim().length < 2) {
      errors.fullName = 'Full name is required (kept strictly private for admin verification).';
    }
    const minAge = data.type === 'groom' ? 21 : 18;
    const ageNum = Number(data.age);
    if (!Number.isFinite(ageNum) || ageNum < minAge || ageNum > 75) {
      errors.age =
        data.type === 'groom'
          ? 'Grooms must be at least 21 years old under Bangladesh marriage law.'
          : 'Brides must be at least 18 years old under Bangladesh marriage law.';
    }
    if (!data.height) {
      errors.height = 'Please select height.';
    }
    if (!data.religion) {
      errors.religion = 'Please select religion.';
    }
    if (!data.maritalStatus) {
      errors.maritalStatus = 'Please select marital status.';
    }
  }

  if (step === 2) {
    if (!data.educationLevel) {
      errors.educationLevel = 'Please select highest education level.';
    }
    if (!data.educationDetails || data.educationDetails.trim().length < 3) {
      errors.educationDetails = 'Please enter degree and institution details.';
    }
    if (!data.profession || data.profession.trim().length < 2) {
      errors.profession = 'Please enter profession or occupation.';
    }
    if (!data.district || !BANGLADESH_DISTRICTS.includes(data.district)) {
      errors.district = 'Please select a valid Bangladesh home district.';
    }
    if (data.residence === 'abroad' && (!data.country || data.country === 'Bangladesh')) {
      errors.country = 'Please select the current expatriate country.';
    }
    if (!data.presentCity || data.presentCity.trim().length < 2) {
      errors.presentCity = 'Please enter present city or area.';
    }
  }

  if (step === 3) {
    if (!data.fatherBackground || data.fatherBackground.trim().length < 2) {
      errors.fatherBackground = "Please describe father's occupation or background.";
    }
    if (!data.motherBackground || data.motherBackground.trim().length < 2) {
      errors.motherBackground = "Please describe mother's occupation or background.";
    }
    if (!data.siblings || data.siblings.trim().length < 2) {
      errors.siblings = 'Please list sibling details (e.g. 1 brother, 1 sister).';
    }
    if (!data.partnerExpectations || data.partnerExpectations.trim().length < 10) {
      errors.partnerExpectations = 'Please share partner expectations (at least 10 characters).';
    }
  }

  if (step === 4) {
    if (!data.phone || !isValidPhoneNumber(data.phone)) {
      errors.phone = 'Enter a valid candidate phone number (10-15 digits).';
    }
    if (!data.guardianPhone || !isValidPhoneNumber(data.guardianPhone)) {
      errors.guardianPhone = 'Enter a valid guardian phone number (10-15 digits).';
    }
    if (!data.guardianRelation || data.guardianRelation.trim().length < 2) {
      errors.guardianRelation = 'Please specify guardian relationship (e.g. Father, Mother, Elder Brother).';
    }
    if (!data.ageLawConfirmed) {
      errors.ageLawConfirmed = 'You must confirm legal marriage age compliance (18+ women / 21+ men).';
    }
    if (!data.consentConfirmed) {
      errors.consentConfirmed = 'You must confirm consent for verification and publication.';
    }
  }

  return errors;
}

export function generatePublicSummary(record: Partial<BiodataRecord>): string {
  const roleLabel = record.type === 'bride' ? 'Bride' : 'Groom';
  const ageText = record.age ? `${record.age}-year-old` : '';
  const marital = record.maritalStatus ? record.maritalStatus.toLowerCase() : 'never married';
  const religion = record.religion || '';
  const location =
    record.residence === 'abroad'
      ? `currently residing in ${record.presentCity || record.country}, with family roots in ${record.district}`
      : `based in ${record.presentCity || record.district} (home district: ${record.district})`;
  const edu = record.educationDetails
    ? `Holding ${record.educationDetails}`
    : record.educationLevel
      ? `Educated to ${record.educationLevel}`
      : '';
  const work = record.profession ? `and working as ${record.profession}` : '';
  const values = record.familyValues
    ? `Family background reflects ${record.familyValues.toLowerCase()}.`
    : '';
  const seeking = record.partnerExpectations
    ? `Seeking a compatible match: ${record.partnerExpectations.trim().replace(/\.$/, '')}.`
    : '';

  return [
    `${roleLabel} (${ageText}, ${marital}, ${religion}) ${location}.`.replace(/\s+/g, ' ').trim(),
    `${edu} ${work}.`.replace(/\s+/g, ' ').trim(),
    values,
    seeking,
  ]
    .filter((part) => part && part !== '.')
    .join(' ');
}

export function buildWhatsAppUrl(
  agencyNumber: string,
  biodata: Pick<
    BiodataPublic,
    'id' | 'type' | 'age' | 'height' | 'educationDetails' | 'educationLevel' | 'profession' | 'residence' | 'district' | 'country' | 'presentCity'
  >,
  pageUrl: string
): string {
  const cleanNumber = agencyNumber.replace(/[^\d]/g, '');
  const typeLabel = biodata.type === 'bride' ? 'Bride' : 'Groom';
  const cityHasDistrict = biodata.presentCity
    .toLowerCase()
    .includes(biodata.district.toLowerCase());
  const locationLabel =
    biodata.residence === 'abroad'
      ? `${biodata.presentCity}, ${biodata.country} (Home: ${biodata.district})`
      : cityHasDistrict
        ? `${biodata.presentCity}, Bangladesh`
        : `${biodata.presentCity}, ${biodata.district}, Bangladesh`;
  const eduText = biodata.educationDetails || biodata.educationLevel;

  const lines = [
    `Hello Shubho Porinoy Desk, I would like to inquire about Biodata ${biodata.id}.`,
    `Type: ${typeLabel}`,
    `Age: ${biodata.age} years`,
    `Height: ${biodata.height}`,
    `Education: ${eduText}`,
    `Profession: ${biodata.profession}`,
    `Location: ${locationLabel}`,
    `Profile Link: ${pageUrl}`,
  ];

  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function filterBiodata(
  list: BiodataPublic[],
  filters: BiodataFilterQuery
): BiodataPublic[] {
  const kw = filters.keyword?.trim().toLowerCase() || '';

  return list.filter((item) => {
    if (filters.type && filters.type !== 'all' && item.type !== filters.type) {
      return false;
    }
    if (filters.residence && filters.residence !== 'all' && item.residence !== filters.residence) {
      return false;
    }
    if (filters.district && filters.district !== 'all' && item.district !== filters.district) {
      return false;
    }
    if (filters.country && filters.country !== 'all' && item.country !== filters.country) {
      return false;
    }
    if (filters.maritalStatus && filters.maritalStatus !== 'all' && item.maritalStatus !== filters.maritalStatus) {
      return false;
    }
    if (filters.religion && filters.religion !== 'all' && item.religion !== filters.religion) {
      return false;
    }
    if (typeof filters.minAge === 'number' && Number.isFinite(filters.minAge) && item.age < filters.minAge) {
      return false;
    }
    if (typeof filters.maxAge === 'number' && Number.isFinite(filters.maxAge) && item.age > filters.maxAge) {
      return false;
    }
    if (filters.featuredOnly && !item.featured) {
      return false;
    }
    if (kw) {
      const haystack = [
        item.id,
        item.educationLevel,
        item.educationDetails,
        item.profession,
        item.district,
        item.country,
        item.presentCity,
        item.publicSummary,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(kw)) {
        return false;
      }
    }
    return true;
  });
}
