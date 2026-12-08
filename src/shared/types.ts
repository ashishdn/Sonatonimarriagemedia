export type BiodataType = 'bride' | 'groom';
export type BiodataStatus = 'pending' | 'publish' | 'rejected' | 'married';
export type ResidenceType = 'bangladesh' | 'abroad';
export type Religion = 'Islam' | 'Hinduism' | 'Christianity' | 'Buddhism' | 'Other';
export type MaritalStatus = 'Never Married' | 'Divorced' | 'Widowed' | 'Annulled';

export interface BiodataPublic {
  id: string;
  type: BiodataType;
  age: number;
  height: string;
  religion: Religion;
  maritalStatus: MaritalStatus;
  complexion: string;
  educationLevel: string;
  educationDetails: string;
  profession: string;
  monthlyIncome: string;
  residence: ResidenceType;
  district: string;
  country: string;
  presentCity: string;
  fatherBackground: string;
  motherBackground: string;
  siblings: string;
  familyValues: string;
  partnerExpectations: string;
  preferredAgeRange: string;
  preferredDistricts: string;
  publicSummary: string;
  photoUrl: string | null;
  photoBlurred: boolean;
  verified: boolean;
  featured: boolean;
  publishedAt: string;
  createdAt: string;
}

export interface BiodataRecord extends BiodataPublic {
  status: BiodataStatus;
  fullName: string;
  phone: string;
  guardianPhone: string;
  guardianRelation: string;
  officeNote: string;
  photoToken: string | null;
  originalPhotoUrl: string | null;
  blurredPhotoUrl: string | null;
  consentConfirmed: boolean;
  ageLawConfirmed: boolean;
}

export interface BiodataSubmissionPayload {
  type: BiodataType;
  fullName: string;
  age: number;
  height: string;
  religion: Religion;
  maritalStatus: MaritalStatus;
  complexion: string;
  educationLevel: string;
  educationDetails: string;
  profession: string;
  monthlyIncome: string;
  residence: ResidenceType;
  district: string;
  country: string;
  presentCity: string;
  fatherBackground: string;
  motherBackground: string;
  siblings: string;
  familyValues: string;
  partnerExpectations: string;
  preferredAgeRange: string;
  preferredDistricts: string;
  phone: string;
  guardianPhone: string;
  guardianRelation: string;
  photoToken: string | null;
  requestPhotoBlur: boolean;
  consentConfirmed: boolean;
  ageLawConfirmed: boolean;
  website?: string;
  formToken?: string;
}

export interface BiodataFilterQuery {
  type?: BiodataType | 'all';
  residence?: ResidenceType | 'all';
  district?: string;
  country?: string;
  minAge?: number;
  maxAge?: number;
  maritalStatus?: MaritalStatus | 'all';
  religion?: Religion | 'all';
  keyword?: string;
  featuredOnly?: boolean;
  page?: number;
  limit?: number;
}

export interface PublicAgencyConfig {
  brandName: string;
  whatsappNumber: string;
  officeLocation: string;
  tagline: string;
}

export interface AgencySettings extends PublicAgencyConfig {
  adminEmail: string;
}

export interface ChangeRequest {
  id: string;
  biodataId: string;
  requestType: 'edit' | 'delete' | 'married';
  requesterPhone: string;
  details: string;
  status: 'open' | 'resolved';
  createdAt: string;
}

export interface NotificationLogItem {
  id: string;
  recipient: string;
  subject: string;
  summary: string;
  createdAt: string;
}
