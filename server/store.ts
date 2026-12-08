import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { generatePublicSummary } from '../src/shared/rules';
import type {
  AgencySettings,
  BiodataRecord,
  ChangeRequest,
  NotificationLogItem,
} from '../src/shared/types';

export interface DatabaseState {
  nextNumericId: number;
  settings: AgencySettings;
  biodata: BiodataRecord[];
  changeRequests: ChangeRequest[];
  notifications: NotificationLogItem[];
}

function getStorageRoot(): string {
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return '/tmp/shubho-porinoy';
  }
  return process.cwd();
}

const STORAGE_ROOT = getStorageRoot();
const DATA_DIR = path.join(STORAGE_ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
export const PROTECTED_UPLOADS_DIR = path.join(STORAGE_ROOT, 'protected_uploads');
export const PUBLIC_UPLOADS_DIR = path.join(STORAGE_ROOT, 'public_uploads');

function resolveSeedImage(filename: string): string {
  const candidates = [
    path.resolve(process.cwd(), 'src/assets/images', filename),
    path.resolve(process.cwd(), 'dist/src/assets/images', filename),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return candidates[0];
}

const SEED_IMAGES = {
  bride1: resolveSeedImage('portrait_bride_editorial_1_1796724292146.jpg'),
  bride2: resolveSeedImage('portrait_bride_editorial_2_1796724292838.jpg'),
  groom1: resolveSeedImage('portrait_groom_editorial_1_1796724293748.jpg'),
  groom2: resolveSeedImage('portrait_groom_editorial_2_1796724294809.jpg'),
};

export function ensureDirectories() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(PROTECTED_UPLOADS_DIR, { recursive: true });
  fs.mkdirSync(PUBLIC_UPLOADS_DIR, { recursive: true });
}

export async function processImagePair(
  inputBufferOrPath: Buffer | string,
  token: string
): Promise<{
  photoToken: string;
  originalPhotoUrl: string;
  photoUrl: string;
  blurredPhotoUrl: string;
}> {
  ensureDirectories();
  const originalPath = path.join(PROTECTED_UPLOADS_DIR, `${token}.webp`);
  const publicPath = path.join(PUBLIC_UPLOADS_DIR, `${token}.webp`);
  const blurredPath = path.join(PUBLIC_UPLOADS_DIR, `blur-${token}.webp`);

  try {
    const { default: sharp } = await import('sharp');
    const basePipeline = sharp(inputBufferOrPath).rotate().resize({
      width: 900,
      height: 1200,
      fit: 'inside',
      withoutEnlargement: true,
    });

    await basePipeline.clone().webp({ quality: 84 }).toFile(originalPath);
    await basePipeline.clone().webp({ quality: 78 }).toFile(publicPath);
    await basePipeline
      .clone()
      .blur(24)
      .modulate({ brightness: 1.02, saturation: 0.92 })
      .webp({ quality: 74 })
      .toFile(blurredPath);
  } catch {
    const rawBuf = Buffer.isBuffer(inputBufferOrPath)
      ? inputBufferOrPath
      : fs.readFileSync(inputBufferOrPath);
    fs.writeFileSync(originalPath, rawBuf);
    fs.writeFileSync(publicPath, rawBuf);
    fs.writeFileSync(blurredPath, rawBuf);
  }

  return {
    photoToken: token,
    originalPhotoUrl: `/api/admin/protected-photo/${token}`,
    photoUrl: `/uploads/${token}.webp`,
    blurredPhotoUrl: `/uploads/blur-${token}.webp`,
  };
}

async function createSeedAsset(sourcePath: string, token: string) {
  const staticPublic = path.resolve(process.cwd(), 'public/uploads', `${token}.webp`);
  const staticBlurred = path.resolve(process.cwd(), 'public/uploads', `blur-${token}.webp`);
  const originalPath = path.join(PROTECTED_UPLOADS_DIR, `${token}.webp`);

  if (fs.existsSync(staticPublic) && fs.existsSync(staticBlurred)) {
    if (!fs.existsSync(originalPath)) {
      fs.copyFileSync(staticPublic, originalPath);
    }
    return {
      photoToken: token,
      originalPhotoUrl: `/api/admin/protected-photo/${token}`,
      photoUrl: `/uploads/${token}.webp`,
      blurredPhotoUrl: `/uploads/blur-${token}.webp`,
    };
  }

  const publicPath = path.join(PUBLIC_UPLOADS_DIR, `${token}.webp`);
  const blurredPath = path.join(PUBLIC_UPLOADS_DIR, `blur-${token}.webp`);
  if (fs.existsSync(publicPath) && fs.existsSync(blurredPath) && fs.existsSync(originalPath)) {
    return {
      photoToken: token,
      originalPhotoUrl: `/api/admin/protected-photo/${token}`,
      photoUrl: `/uploads/${token}.webp`,
      blurredPhotoUrl: `/uploads/blur-${token}.webp`,
    };
  }
  if (fs.existsSync(sourcePath)) {
    return processImagePair(sourcePath, token);
  }
  return {
    photoToken: token,
    originalPhotoUrl: `/api/admin/protected-photo/${token}`,
    photoUrl: `/uploads/${token}.webp`,
    blurredPhotoUrl: `/uploads/blur-${token}.webp`,
  };
}

async function createInitialSeed(): Promise<DatabaseState> {
  const [b1, b2, g1, g2] = await Promise.all([
    createSeedAsset(SEED_IMAGES.bride1, 'seed-bride-1'),
    createSeedAsset(SEED_IMAGES.bride2, 'seed-bride-2'),
    createSeedAsset(SEED_IMAGES.groom1, 'seed-groom-1'),
    createSeedAsset(SEED_IMAGES.groom2, 'seed-groom-2'),
  ]);

  const rawRecords: Omit<BiodataRecord, 'publicSummary'>[] = [
    {
      id: 'SP-1001',
      status: 'publish',
      type: 'bride',
      fullName: 'Tasnim Tabassum Chowdhury',
      phone: '+8801711220001',
      guardianPhone: '+8801711220002',
      guardianRelation: 'Father',
      officeNote: 'NID and Dhaka University certificate verified in person.',
      age: 26,
      height: "5'4\"",
      religion: 'Islam',
      maritalStatus: 'Never Married',
      complexion: 'Fair',
      educationLevel: "Master's / MBA",
      educationDetails: 'MBA in Marketing, University of Dhaka',
      profession: 'Senior Brand Strategist',
      monthlyIncome: 'BDT 95,000',
      residence: 'bangladesh',
      district: 'Dhaka',
      country: 'Bangladesh',
      presentCity: 'Dhanmondi, Dhaka',
      fatherBackground: 'Retired Deputy General Manager, Sonali Bank',
      motherBackground: 'Senior Lecturer, Government College',
      siblings: '1 younger brother (CSE graduate, Software Engineer)',
      familyValues: 'Educated, practicing, respectful and modern outlook',
      partnerExpectations: 'Seeking an educated, compassionate groom aged 28 to 33 from a respectful family, settled in Dhaka or abroad.',
      preferredAgeRange: '28-33',
      preferredDistricts: 'Dhaka, Chattogram, Sylhet',
      photoToken: b1.photoToken,
      originalPhotoUrl: b1.originalPhotoUrl,
      photoUrl: b1.photoUrl,
      blurredPhotoUrl: b1.blurredPhotoUrl,
      photoBlurred: false,
      verified: true,
      featured: true,
      consentConfirmed: true,
      ageLawConfirmed: true,
      publishedAt: '2026-12-01T10:00:00.000Z',
      createdAt: '2026-11-29T09:00:00.000Z',
    },
    {
      id: 'SP-1002',
      status: 'publish',
      type: 'groom',
      fullName: 'Rafiqul Islam Mahmud',
      phone: '+447700900112',
      guardianPhone: '+8801819334455',
      guardianRelation: 'Elder Brother',
      officeNote: 'UK BRP and employment letter checked.',
      age: 29,
      height: "5'10\"",
      religion: 'Islam',
      maritalStatus: 'Never Married',
      complexion: 'Medium',
      educationLevel: "Master's / MBA",
      educationDetails: 'MSc in Cloud Computing, University of Manchester',
      profession: 'Senior Cloud Architect',
      monthlyIncome: 'GBP 6,400 / month',
      residence: 'abroad',
      district: 'Sylhet',
      country: 'United Kingdom',
      presentCity: 'Canary Wharf, London',
      fatherBackground: 'Retired Physician (Sylhet MAG Osmani Medical)',
      motherBackground: 'Homemaker',
      siblings: '1 elder brother (Barrister in London), 1 younger sister',
      familyValues: 'Close-knit Sylheti family valuing integrity and education',
      partnerExpectations: 'Warm, family-oriented bride willing to relocate to London or currently based in the UK.',
      preferredAgeRange: '22-27',
      preferredDistricts: 'Sylhet, Dhaka, Any',
      photoToken: g1.photoToken,
      originalPhotoUrl: g1.originalPhotoUrl,
      photoUrl: g1.photoUrl,
      blurredPhotoUrl: g1.blurredPhotoUrl,
      photoBlurred: false,
      verified: true,
      featured: true,
      consentConfirmed: true,
      ageLawConfirmed: true,
      publishedAt: '2026-12-02T11:30:00.000Z',
      createdAt: '2026-11-30T10:15:00.000Z',
    },
    {
      id: 'SP-1003',
      status: 'publish',
      type: 'bride',
      fullName: 'Dr. Maliha Rahman',
      phone: '+8801911445566',
      guardianPhone: '+8801715445567',
      guardianRelation: 'Mother',
      officeNote: 'BMDC registration verified. Family requested blurred public photo.',
      age: 25,
      height: "5'3\"",
      religion: 'Islam',
      maritalStatus: 'Never Married',
      complexion: 'Fair',
      educationLevel: 'MBBS / Medical',
      educationDetails: 'MBBS, Chattogram Medical College',
      profession: 'Medical Officer (Internal Medicine)',
      monthlyIncome: 'BDT 70,000',
      residence: 'bangladesh',
      district: 'Chattogram',
      country: 'Bangladesh',
      presentCity: 'Nasirabad, Chattogram',
      fatherBackground: 'Late Marine Chief Engineer',
      motherBackground: 'School Principal in Chattogram',
      siblings: '1 elder sister (married, Architect)',
      familyValues: 'Practicing Muslim family with strong academic traditions',
      partnerExpectations: 'Physician, engineer, or established corporate executive with calm temperament.',
      preferredAgeRange: '27-32',
      preferredDistricts: 'Chattogram, Dhaka',
      photoToken: b2.photoToken,
      originalPhotoUrl: b2.originalPhotoUrl,
      photoUrl: b2.photoUrl,
      blurredPhotoUrl: b2.blurredPhotoUrl,
      photoBlurred: true,
      verified: true,
      featured: true,
      consentConfirmed: true,
      ageLawConfirmed: true,
      publishedAt: '2026-12-03T09:20:00.000Z',
      createdAt: '2026-12-01T14:00:00.000Z',
    },
    {
      id: 'SP-1004',
      status: 'publish',
      type: 'groom',
      fullName: 'Tanvir Hossain Bhuiyan',
      phone: '+14165550192',
      guardianPhone: '+8801712667788',
      guardianRelation: 'Father',
      officeNote: 'Canadian PR confirmed with guardian call.',
      age: 30,
      height: "5'9\"",
      religion: 'Islam',
      maritalStatus: 'Never Married',
      complexion: 'Wheatish',
      educationLevel: 'Engineering (B.Sc)',
      educationDetails: 'B.Sc in Civil Engineering (BUET) & MEng (University of Toronto)',
      profession: 'Structural Project Engineer (P.Eng)',
      monthlyIncome: 'CAD 8,200 / month',
      residence: 'abroad',
      district: 'Cumilla',
      country: 'Canada',
      presentCity: 'Mississauga, Ontario',
      fatherBackground: 'Retired Superintending Engineer, LGED',
      motherBackground: 'Homemaker',
      siblings: '1 younger sister (BBA, Dhaka)',
      familyValues: 'Respectful, balanced cultural and religious values',
      partnerExpectations: 'Educated bride from an understanding family; open to graduates planning career or study in Canada.',
      preferredAgeRange: '23-28',
      preferredDistricts: 'Dhaka, Cumilla, Any',
      photoToken: g2.photoToken,
      originalPhotoUrl: g2.originalPhotoUrl,
      photoUrl: g2.photoUrl,
      blurredPhotoUrl: g2.blurredPhotoUrl,
      photoBlurred: false,
      verified: true,
      featured: true,
      consentConfirmed: true,
      ageLawConfirmed: true,
      publishedAt: '2026-12-04T08:45:00.000Z',
      createdAt: '2026-12-02T16:10:00.000Z',
    },
    {
      id: 'SP-1005',
      status: 'publish',
      type: 'bride',
      fullName: 'Ananya Chakraborty',
      phone: '+8801718991100',
      guardianPhone: '+8801718991101',
      guardianRelation: 'Father',
      officeNote: 'RUET faculty ID verified. Photo blurred per preference.',
      age: 25,
      height: "5'2\"",
      religion: 'Hinduism',
      maritalStatus: 'Never Married',
      complexion: 'Fair',
      educationLevel: 'Engineering (B.Sc)',
      educationDetails: 'B.Sc & M.Sc in Computer Science, RUET',
      profession: 'University Lecturer & Researcher',
      monthlyIncome: 'BDT 65,000',
      residence: 'bangladesh',
      district: 'Rajshahi',
      country: 'Bangladesh',
      presentCity: 'Padma Residential, Rajshahi',
      fatherBackground: 'Senior Advocate, Rajshahi Judge Court',
      motherBackground: 'Classical Vocalist & Music Teacher',
      siblings: 'Only child',
      familyValues: 'Culturally refined, academically oriented Hindu family',
      partnerExpectations: 'Well-educated groom in academia, engineering, or civil service with mutual respect for career.',
      preferredAgeRange: '27-32',
      preferredDistricts: 'Rajshahi, Dhaka, Chattogram',
      photoToken: b1.photoToken,
      originalPhotoUrl: b1.originalPhotoUrl,
      photoUrl: b1.photoUrl,
      blurredPhotoUrl: b1.blurredPhotoUrl,
      photoBlurred: true,
      verified: true,
      featured: false,
      consentConfirmed: true,
      ageLawConfirmed: true,
      publishedAt: '2026-12-04T15:00:00.000Z',
      createdAt: '2026-12-03T11:20:00.000Z',
    },
    {
      id: 'SP-1006',
      status: 'publish',
      type: 'groom',
      fullName: 'Nafis Abrar Siddiqui',
      phone: '+8801670554433',
      guardianPhone: '+8801711554432',
      guardianRelation: 'Father',
      officeNote: 'Verified corporate employment.',
      age: 28,
      height: "5'11\"",
      religion: 'Islam',
      maritalStatus: 'Never Married',
      complexion: 'Fair',
      educationLevel: "Master's / MBA",
      educationDetails: 'BBA (IBA, Dhaka University) & ACCA',
      profession: 'Corporate Finance Manager',
      monthlyIncome: 'BDT 165,000',
      residence: 'bangladesh',
      district: 'Dhaka',
      country: 'Bangladesh',
      presentCity: 'Uttara Sector 7, Dhaka',
      fatherBackground: 'Industrialist & Textile Exporter',
      motherBackground: 'Philanthropist & Homemaker',
      siblings: '1 elder sister (settled in Melbourne)',
      familyValues: 'Humble, grounded and educated Dhaka family',
      partnerExpectations: 'Graceful, kind-hearted bride with a university degree from a respectable family.',
      preferredAgeRange: '22-26',
      preferredDistricts: 'Dhaka, Gazipur, Tangail',
      photoToken: g1.photoToken,
      originalPhotoUrl: g1.originalPhotoUrl,
      photoUrl: g1.photoUrl,
      blurredPhotoUrl: g1.blurredPhotoUrl,
      photoBlurred: false,
      verified: true,
      featured: false,
      consentConfirmed: true,
      ageLawConfirmed: true,
      publishedAt: '2026-12-05T10:15:00.000Z',
      createdAt: '2026-12-04T12:00:00.000Z',
    },
    {
      id: 'SP-1007',
      status: 'publish',
      type: 'bride',
      fullName: 'Sadia Afrin Karim',
      phone: '+4915123456789',
      guardianPhone: '+8801713778899',
      guardianRelation: 'Father',
      officeNote: 'German residence card verified.',
      age: 27,
      height: "5'5\"",
      religion: 'Islam',
      maritalStatus: 'Never Married',
      complexion: 'Medium',
      educationLevel: "Master's / MBA",
      educationDetails: 'M.Sc in Data Science, Technical University of Munich',
      profession: 'Quantitative Risk Analyst',
      monthlyIncome: 'EUR 4,900 / month',
      residence: 'abroad',
      district: 'Khulna',
      country: 'Germany',
      presentCity: 'Munich, Bavaria',
      fatherBackground: 'Retired Chief Engineer, Khulna Shipyard',
      motherBackground: 'Retired Headmistress',
      siblings: '1 younger brother (studying in Berlin)',
      familyValues: 'Progressive, respectful, practicing family',
      partnerExpectations: 'Thoughtful groom currently residing in Germany or EU with an engineering or research background.',
      preferredAgeRange: '28-34',
      preferredDistricts: 'Khulna, Dhaka, Any',
      photoToken: b2.photoToken,
      originalPhotoUrl: b2.originalPhotoUrl,
      photoUrl: b2.photoUrl,
      blurredPhotoUrl: b2.blurredPhotoUrl,
      photoBlurred: false,
      verified: true,
      featured: false,
      consentConfirmed: true,
      ageLawConfirmed: true,
      publishedAt: '2026-12-06T09:00:00.000Z',
      createdAt: '2026-12-05T07:30:00.000Z',
    },
    {
      id: 'SP-1008',
      status: 'publish',
      type: 'groom',
      fullName: 'Mahmudul Hasan Talukder',
      phone: '+971501234567',
      guardianPhone: '+8801714223344',
      guardianRelation: 'Uncle',
      officeNote: 'Divorce decree verified; childless previous short marriage.',
      age: 32,
      height: "5'8\"",
      religion: 'Islam',
      maritalStatus: 'Divorced',
      complexion: 'Medium',
      educationLevel: "Master's / MBA",
      educationDetails: 'MBA in Supply Chain, North South University',
      profession: 'Regional Operations Director',
      monthlyIncome: 'AED 24,000 / month',
      residence: 'abroad',
      district: 'Barishal',
      country: 'United Arab Emirates',
      presentCity: 'Business Bay, Dubai',
      fatherBackground: 'Retired Magistrate',
      motherBackground: 'Homemaker',
      siblings: '2 married sisters in Dhaka',
      familyValues: 'Respectful, family-centered values',
      partnerExpectations: 'Understanding and sincere partner (Never Married or Divorced without complexity).',
      preferredAgeRange: '24-30',
      preferredDistricts: 'Barishal, Dhaka, Cumilla',
      photoToken: g2.photoToken,
      originalPhotoUrl: g2.originalPhotoUrl,
      photoUrl: g2.photoUrl,
      blurredPhotoUrl: g2.blurredPhotoUrl,
      photoBlurred: false,
      verified: true,
      featured: false,
      consentConfirmed: true,
      ageLawConfirmed: true,
      publishedAt: '2026-12-07T08:00:00.000Z',
      createdAt: '2026-12-05T15:00:00.000Z',
    },
    {
      id: 'SP-1009',
      status: 'pending',
      type: 'bride',
      fullName: 'Farzana Yasmin Haque',
      phone: '+8801755123456',
      guardianPhone: '+8801711123457',
      guardianRelation: 'Father',
      officeNote: 'Awaiting initial guardian verification call.',
      age: 24,
      height: "5'3\"",
      religion: 'Islam',
      maritalStatus: 'Never Married',
      complexion: 'Fair',
      educationLevel: "Bachelor's / Honours",
      educationDetails: 'B.Arch, BRAC University',
      profession: 'Junior Architect',
      monthlyIncome: 'BDT 52,000',
      residence: 'bangladesh',
      district: 'Bogura',
      country: 'Bangladesh',
      presentCity: 'Banani, Dhaka',
      fatherBackground: 'Agri-business Entrepreneur in Bogura',
      motherBackground: 'Homemaker',
      siblings: '1 younger sister (Medical Student)',
      familyValues: 'Warm, hospitable and moderate family',
      partnerExpectations: 'Well-settled groom in architecture, engineering, or management.',
      preferredAgeRange: '26-31',
      preferredDistricts: 'Dhaka, Bogura, Rajshahi',
      photoToken: b1.photoToken,
      originalPhotoUrl: b1.originalPhotoUrl,
      photoUrl: b1.photoUrl,
      blurredPhotoUrl: b1.blurredPhotoUrl,
      photoBlurred: true,
      verified: false,
      featured: false,
      consentConfirmed: true,
      ageLawConfirmed: true,
      publishedAt: '',
      createdAt: '2026-12-07T18:30:00.000Z',
    },
    {
      id: 'SP-1010',
      status: 'pending',
      type: 'groom',
      fullName: 'Shafqat Karim Khan',
      phone: '+16465550148',
      guardianPhone: '+8801811987654',
      guardianRelation: 'Mother',
      officeNote: 'US H1B & degree uploaded; ready for admin review.',
      age: 31,
      height: "5'10\"",
      religion: 'Islam',
      maritalStatus: 'Never Married',
      complexion: 'Medium',
      educationLevel: 'PhD / Doctorate',
      educationDetails: 'PhD in Biomedical Engineering, Columbia University',
      profession: 'Senior R&D Scientist',
      monthlyIncome: 'USD 11,500 / month',
      residence: 'abroad',
      district: 'Noakhali',
      country: 'United States',
      presentCity: 'Boston, Massachusetts',
      fatherBackground: 'Retired Professor of Chemistry',
      motherBackground: 'Retired High School Teacher',
      siblings: '1 elder sister (Physician in Dhaka)',
      familyValues: 'Academic, gentle, and deeply respectful family',
      partnerExpectations: 'Educated, compassionate partner open to living in the United States.',
      preferredAgeRange: '23-28',
      preferredDistricts: 'Dhaka, Noakhali, Chattogram',
      photoToken: g1.photoToken,
      originalPhotoUrl: g1.originalPhotoUrl,
      photoUrl: g1.photoUrl,
      blurredPhotoUrl: g1.blurredPhotoUrl,
      photoBlurred: false,
      verified: false,
      featured: false,
      consentConfirmed: true,
      ageLawConfirmed: true,
      publishedAt: '',
      createdAt: '2026-12-08T01:10:00.000Z',
    },
    {
      id: 'SP-1011',
      status: 'married',
      type: 'bride',
      fullName: 'Nafisa Anjum',
      phone: '+8801722334455',
      guardianPhone: '+8801722334456',
      guardianRelation: 'Father',
      officeNote: 'Engagement finalized through Shubho Porinoy desk in Nov 2026.',
      age: 26,
      height: "5'4\"",
      religion: 'Islam',
      maritalStatus: 'Never Married',
      complexion: 'Fair',
      educationLevel: "Master's / MBA",
      educationDetails: 'MA in English Literature, Jahangirnagar University',
      profession: 'Editorial Specialist',
      monthlyIncome: 'BDT 55,000',
      residence: 'bangladesh',
      district: 'Mymensingh',
      country: 'Bangladesh',
      presentCity: 'Mirpur DOHS, Dhaka',
      fatherBackground: 'Retired Bank Manager',
      motherBackground: 'Homemaker',
      siblings: '1 brother',
      familyValues: 'Respectful family',
      partnerExpectations: 'Completed.',
      preferredAgeRange: '28-32',
      preferredDistricts: 'Dhaka, Mymensingh',
      photoToken: null,
      originalPhotoUrl: null,
      photoUrl: null,
      blurredPhotoUrl: null,
      photoBlurred: false,
      verified: true,
      featured: false,
      consentConfirmed: true,
      ageLawConfirmed: true,
      publishedAt: '2026-10-15T10:00:00.000Z',
      createdAt: '2026-10-10T10:00:00.000Z',
    },
    {
      id: 'SP-1012',
      status: 'rejected',
      type: 'groom',
      fullName: 'Kamrul Hasan (Incomplete)',
      phone: '+8801999000111',
      guardianPhone: '+8801999000112',
      guardianRelation: 'Friend',
      officeNote: 'Rejected: guardian contact was a friend instead of immediate family.',
      age: 25,
      height: "5'7\"",
      religion: 'Islam',
      maritalStatus: 'Never Married',
      complexion: 'Medium',
      educationLevel: "Bachelor's / Honours",
      educationDetails: 'BBA, National University',
      profession: 'Sales Executive',
      monthlyIncome: 'BDT 35,000',
      residence: 'bangladesh',
      district: 'Gazipur',
      country: 'Bangladesh',
      presentCity: 'Tongi, Gazipur',
      fatherBackground: 'Small Business',
      motherBackground: 'Homemaker',
      siblings: '2 brothers',
      familyValues: 'Traditional',
      partnerExpectations: 'Looking for a caring partner.',
      preferredAgeRange: '20-24',
      preferredDistricts: 'Gazipur',
      photoToken: null,
      originalPhotoUrl: null,
      photoUrl: null,
      blurredPhotoUrl: null,
      photoBlurred: false,
      verified: false,
      featured: false,
      consentConfirmed: true,
      ageLawConfirmed: true,
      publishedAt: '',
      createdAt: '2026-12-01T08:00:00.000Z',
    },
  ];

  const biodata: BiodataRecord[] = rawRecords.map((rec) => ({
    ...rec,
    publicSummary: generatePublicSummary(rec),
  }));

  return {
    nextNumericId: 1013,
    settings: {
      brandName: 'Shubho Porinoy',
      whatsappNumber: '+8801711009988',
      adminEmail: 'desk@shubhoporinoy.com',
      officeLocation: 'House 24, Road 9/A, Dhanmondi, Dhaka 1209',
      tagline: 'Dignified Bangladeshi introductions guided by family consent and verified privacy.',
    },
    biodata,
    changeRequests: [
      {
        id: 'REQ-501',
        biodataId: 'SP-1006',
        requestType: 'edit',
        requesterPhone: '+8801670554433',
        details: 'Please update present workplace title to Vice President, Corporate Advisory.',
        status: 'open',
        createdAt: '2026-12-07T14:20:00.000Z',
      },
    ],
    notifications: [
      {
        id: 'NOTIF-1',
        recipient: 'desk@shubhoporinoy.com',
        subject: 'New Biodata Submission Pending Review: SP-1010',
        summary: 'Groom biodata from Noakhali (Boston, United States) submitted for verification.',
        createdAt: '2026-12-08T01:10:00.000Z',
      },
    ],
  };
}

let cachedDb: DatabaseState | null = null;

export async function loadDb(): Promise<DatabaseState> {
  ensureDirectories();
  if (cachedDb) return cachedDb;

  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      cachedDb = JSON.parse(raw) as DatabaseState;
      await Promise.all([
        createSeedAsset(SEED_IMAGES.bride1, 'seed-bride-1'),
        createSeedAsset(SEED_IMAGES.bride2, 'seed-bride-2'),
        createSeedAsset(SEED_IMAGES.groom1, 'seed-groom-1'),
        createSeedAsset(SEED_IMAGES.groom2, 'seed-groom-2'),
      ]);
      return cachedDb;
    } catch {
      // Fallback to fresh seed if corrupted
    }
  }

  cachedDb = await createInitialSeed();
  saveDb(cachedDb);
  return cachedDb;
}

export function saveDb(db: DatabaseState): void {
  ensureDirectories();
  cachedDb = db;
  const tmpFile = `${DB_FILE}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}
