import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import {
  filterBiodata,
  generatePublicSummary,
  isValidPhoneNumber,
  sanitizePublicBiodata,
  validateSubmissionStep,
} from './src/shared/rules';
import type {
  BiodataFilterQuery,
  BiodataRecord,
  BiodataStatus,
  BiodataSubmissionPayload,
  MaritalStatus,
  Religion,
  ResidenceType,
} from './src/shared/types';
import {
  PROTECTED_UPLOADS_DIR,
  PUBLIC_UPLOADS_DIR,
  ensureDirectories,
  loadDb,
  processImagePair,
  saveDb,
} from './server/store';

const PORT = 3000;
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET || crypto.createHash('sha256').update('shubho-porinoy-secret-key').digest('hex');
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@shubhoporinoy.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'porinoy-admin-2026';

// In-memory rate-limit & uploaded-photo token registry
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const pendingPhotoTokens = new Map<
  string,
  { photoToken: string; originalPhotoUrl: string; photoUrl: string; blurredPhotoUrl: string; createdAt: number }
>();

function checkRateLimit(ip: string, bucket: string, maxRequests: number, windowMs: number): boolean {
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || entry.resetAt <= now) {
    rateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) {
    return false;
  }
  entry.count += 1;
  return true;
}

function signToken(payload: string): string {
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
  return `${Buffer.from(payload).toString('base64url')}.${sig}`;
}

function verifyToken(token: string | undefined): string | null {
  if (!token || !token.includes('.')) return null;
  const [b64, sig] = token.split('.');
  if (!b64 || !sig) return null;
  let payload = '';
  try {
    payload = Buffer.from(b64, 'base64url').toString('utf8');
  } catch {
    return null;
  }
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  return payload;
}

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  if (!header) return {};
  const result: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      result[k] = decodeURIComponent(v);
    }
  }
  return result;
}

function isAdminAuthenticated(req: Request): boolean {
  const cookies = parseCookies(req);
  const token = cookies.sp_admin_session;
  const payload = verifyToken(token);
  if (!payload) return false;
  try {
    const parsed = JSON.parse(payload) as { role: string; exp: number };
    return parsed.role === 'admin' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!isAdminAuthenticated(req)) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  next();
}

function isValidImageMagicBytes(buf: Buffer): boolean {
  if (buf.length < 12) return false;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true;
  // WebP: RIFF .... WEBP
  if (
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return true;
  }
  return false;
}

function escapePlainText(value: unknown, maxLen = 500): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, maxLen);
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, and WebP images up to 3 MB are permitted.'));
    }
  },
});

async function startServer() {
  ensureDirectories();
  await loadDb();

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // Public compressed & blurred photo assets (never protected originals)
  app.use(
    '/uploads',
    express.static(PUBLIC_UPLOADS_DIR, {
      maxAge: '7d',
      fallthrough: false,
    })
  );

  // Public agency config (never returns adminEmail)
  app.get('/api/config', async (_req, res) => {
    const db = await loadDb();
    res.json({
      brandName: db.settings.brandName,
      whatsappNumber: db.settings.whatsappNumber,
      officeLocation: db.settings.officeLocation,
      tagline: db.settings.tagline,
    });
  });

  // Nonce token for submission form
  app.get('/api/form-token', (_req, res) => {
    const issuedAt = Date.now();
    const nonce = crypto.randomBytes(12).toString('hex');
    const token = signToken(JSON.stringify({ nonce, issuedAt }));
    res.json({ formToken: token });
  });

  // Public sitemap: excludes single biodata URLs and private records
  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const urls = ['/', '/biodata', '/submit', '/request-change', '/privacy-terms'];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${baseUrl}${u}</loc></url>`).join('\n')}
</urlset>`;
    res.type('application/xml').send(xml);
  });

  // Public Biodata Listing (ONLY published, sanitized)
  app.get('/api/biodata', async (req, res) => {
    const db = await loadDb();
    const published = db.biodata
      .filter((b) => b.status === 'publish')
      .map(sanitizePublicBiodata)
      .sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || b.publishedAt.localeCompare(a.publishedAt));

    const q: BiodataFilterQuery = {
      type: (req.query.type as BiodataFilterQuery['type']) || 'all',
      residence: (req.query.residence as ResidenceType | 'all') || 'all',
      district: typeof req.query.district === 'string' ? req.query.district : 'all',
      country: typeof req.query.country === 'string' ? req.query.country : 'all',
      maritalStatus: (req.query.maritalStatus as MaritalStatus | 'all') || 'all',
      religion: (req.query.religion as Religion | 'all') || 'all',
      minAge: req.query.minAge ? Number(req.query.minAge) : undefined,
      maxAge: req.query.maxAge ? Number(req.query.maxAge) : undefined,
      keyword: typeof req.query.keyword === 'string' ? req.query.keyword : '',
      featuredOnly: req.query.featuredOnly === 'true',
    };

    const filtered = filterBiodata(published, q);
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(24, Math.max(1, Number(req.query.limit) || 9));
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;
    const items = filtered.slice(start, start + limit);

    res.json({
      items,
      total,
      page: safePage,
      limit,
      totalPages,
    });
  });

  // Public Single Biodata (ONLY published, sanitized, noindex)
  app.get('/api/biodata/:id', async (req, res) => {
    const db = await loadDb();
    const target = db.biodata.find(
      (b) => b.id.toUpperCase() === req.params.id.toUpperCase() && b.status === 'publish'
    );
    if (!target) {
      res.status(404).json({ error: 'Biodata not found or no longer available.' });
      return;
    }
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.json({ item: sanitizePublicBiodata(target) });
  });

  // Photo Upload (JPG/PNG/WebP, max 3MB, server compression + blurred copy + protected original)
  app.post('/api/upload-photo', (req, res) => {
    const ip = req.ip || 'local';
    if (!checkRateLimit(ip, 'upload', 20, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many photo uploads. Please wait a few minutes.' });
      return;
    }

    upload.single('photo')(req, res, async (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Invalid file upload.' });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'No photo file provided.' });
        return;
      }
      if (!isValidImageMagicBytes(req.file.buffer)) {
        res.status(400).json({ error: 'Unsupported or corrupted image file. Use JPG, PNG, or WebP.' });
        return;
      }

      try {
        const token = `up-${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
        const assets = await processImagePair(req.file.buffer, token);
        pendingPhotoTokens.set(token, { ...assets, createdAt: Date.now() });
        res.json({
          photoToken: assets.photoToken,
          previewUrl: assets.photoUrl,
          blurredPreviewUrl: assets.blurredPhotoUrl,
        });
      } catch {
        res.status(400).json({ error: 'Unable to process uploaded image.' });
      }
    });
  });

  // Public Biodata Submission (saved as pending, admin notified)
  app.post('/api/biodata/submit', async (req, res) => {
    const ip = req.ip || 'local';
    if (!checkRateLimit(ip, 'submit', 10, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Submission rate limit reached. Please try again later.' });
      return;
    }

    const body = req.body as Partial<BiodataSubmissionPayload>;

    // Anti-spam honeypot check
    if (body.website && String(body.website).trim() !== '') {
      res.status(400).json({ error: 'Invalid submission.' });
      return;
    }

    // Nonce verification
    const decodedNonce = verifyToken(body.formToken);
    if (!decodedNonce) {
      res.status(403).json({ error: 'Form session expired. Please refresh and submit again.' });
      return;
    }
    try {
      const parsed = JSON.parse(decodedNonce) as { issuedAt: number };
      if (Date.now() - parsed.issuedAt > 6 * 60 * 60 * 1000) {
        res.status(403).json({ error: 'Form token expired. Please refresh and submit again.' });
        return;
      }
    } catch {
      res.status(403).json({ error: 'Invalid form token.' });
      return;
    }

    // Run all 4 step validations on server
    const allErrors: Record<string, string> = {
      ...validateSubmissionStep(1, body),
      ...validateSubmissionStep(2, body),
      ...validateSubmissionStep(3, body),
      ...validateSubmissionStep(4, body),
    };
    if (Object.keys(allErrors).length > 0) {
      res.status(400).json({ error: 'Please review the highlighted fields.', fieldErrors: allErrors });
      return;
    }

    const db = await loadDb();
    const newId = `SP-${db.nextNumericId}`;
    db.nextNumericId += 1;

    const photoMeta = body.photoToken ? pendingPhotoTokens.get(body.photoToken) : undefined;
    if (body.photoToken) pendingPhotoTokens.delete(body.photoToken);

    const now = new Date().toISOString();
    const newRecord: BiodataRecord = {
      id: newId,
      status: 'pending',
      type: body.type === 'groom' ? 'groom' : 'bride',
      fullName: escapePlainText(body.fullName, 120),
      phone: escapePlainText(body.phone, 30),
      guardianPhone: escapePlainText(body.guardianPhone, 30),
      guardianRelation: escapePlainText(body.guardianRelation, 60),
      officeNote: 'New visitor submission awaiting verification call.',
      age: Number(body.age),
      height: escapePlainText(body.height, 20),
      religion: body.religion || 'Islam',
      maritalStatus: body.maritalStatus || 'Never Married',
      complexion: escapePlainText(body.complexion, 40) || 'Not specified',
      educationLevel: escapePlainText(body.educationLevel, 80),
      educationDetails: escapePlainText(body.educationDetails, 160),
      profession: escapePlainText(body.profession, 120),
      monthlyIncome: escapePlainText(body.monthlyIncome, 60) || 'Upon discussion',
      residence: body.residence === 'abroad' ? 'abroad' : 'bangladesh',
      district: escapePlainText(body.district, 60),
      country:
        body.residence === 'abroad'
          ? escapePlainText(body.country, 80)
          : 'Bangladesh',
      presentCity: escapePlainText(body.presentCity, 100),
      fatherBackground: escapePlainText(body.fatherBackground, 160),
      motherBackground: escapePlainText(body.motherBackground, 160),
      siblings: escapePlainText(body.siblings, 160),
      familyValues: escapePlainText(body.familyValues, 200) || 'Respectful family background',
      partnerExpectations: escapePlainText(body.partnerExpectations, 400),
      preferredAgeRange: escapePlainText(body.preferredAgeRange, 40) || 'Flexible',
      preferredDistricts: escapePlainText(body.preferredDistricts, 120) || 'Any',
      publicSummary: '',
      photoToken: photoMeta?.photoToken || null,
      originalPhotoUrl: photoMeta?.originalPhotoUrl || null,
      photoUrl: photoMeta?.photoUrl || null,
      blurredPhotoUrl: photoMeta?.blurredPhotoUrl || null,
      photoBlurred: Boolean(body.requestPhotoBlur),
      verified: false,
      featured: false,
      consentConfirmed: Boolean(body.consentConfirmed),
      ageLawConfirmed: Boolean(body.ageLawConfirmed),
      publishedAt: '',
      createdAt: now,
    };
    newRecord.publicSummary = generatePublicSummary(newRecord);

    db.biodata.unshift(newRecord);
    db.notifications.unshift({
      id: `NOTIF-${Date.now()}`,
      recipient: db.settings.adminEmail,
      subject: `New Biodata Submission Pending Review: ${newId}`,
      summary: `${newRecord.type === 'bride' ? 'Bride' : 'Groom'} biodata from ${newRecord.district} (${newRecord.country}) submitted for review.`,
      createdAt: now,
    });
    saveDb(db);

    res.status(201).json({
      biodataId: newId,
      status: 'pending',
      message: 'Biodata submitted for review.',
    });
  });

  // Applicant edit / deletion / mark-married request
  app.post('/api/change-requests', async (req, res) => {
    const ip = req.ip || 'local';
    if (!checkRateLimit(ip, 'change-req', 10, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many requests. Please wait a few minutes.' });
      return;
    }

    const biodataId = escapePlainText(req.body?.biodataId, 20).toUpperCase();
    const requestType = req.body?.requestType;
    const requesterPhone = escapePlainText(req.body?.requesterPhone, 30);
    const details = escapePlainText(req.body?.details, 500);

    if (!biodataId || !['edit', 'delete', 'married'].includes(requestType)) {
      res.status(400).json({ error: 'Provide a valid Biodata ID and request type.' });
      return;
    }
    if (!isValidPhoneNumber(requesterPhone)) {
      res.status(400).json({ error: 'Provide a valid phone number for verification.' });
      return;
    }
    if (details.length < 5) {
      res.status(400).json({ error: 'Please describe the requested change or reason.' });
      return;
    }

    const db = await loadDb();
    const exists = db.biodata.some((b) => b.id.toUpperCase() === biodataId);
    if (!exists) {
      res.status(404).json({ error: 'No biodata record matches that Biodata ID.' });
      return;
    }

    const newReq = {
      id: `REQ-${Date.now().toString().slice(-5)}`,
      biodataId,
      requestType: requestType as 'edit' | 'delete' | 'married',
      requesterPhone,
      details,
      status: 'open' as const,
      createdAt: new Date().toISOString(),
    };
    db.changeRequests.unshift(newReq);
    db.notifications.unshift({
      id: `NOTIF-${Date.now()}`,
      recipient: db.settings.adminEmail,
      subject: `Profile ${requestType.toUpperCase()} Request for ${biodataId}`,
      summary: details.slice(0, 140),
      createdAt: new Date().toISOString(),
    });
    saveDb(db);

    res.status(201).json({ requestId: newReq.id, message: 'Your request has been logged for our desk team.' });
  });

  // ================= ADMIN AUTH & APIs =================
  app.post('/api/admin/login', (req, res) => {
    const email = escapePlainText(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (email !== ADMIN_EMAIL.toLowerCase() || password !== ADMIN_PASSWORD) {
      res.status(401).json({ error: 'Invalid admin email or passcode.' });
      return;
    }
    const token = signToken(
      JSON.stringify({ role: 'admin', email, exp: Date.now() + 24 * 60 * 60 * 1000 })
    );
    res.setHeader(
      'Set-Cookie',
      `sp_admin_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`
    );
    res.json({ authenticated: true, email });
  });

  app.post('/api/admin/logout', (_req, res) => {
    res.setHeader('Set-Cookie', 'sp_admin_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
    res.json({ ok: true });
  });

  app.get('/api/admin/me', (req, res) => {
    res.json({ authenticated: isAdminAuthenticated(req) });
  });

  // Protected original photo access (admin-only)
  app.get('/api/admin/protected-photo/:token', requireAdmin, (req, res) => {
    const token = req.params.token.replace(/[^a-zA-Z0-9_-]/g, '');
    const filePath = path.join(PROTECTED_UPLOADS_DIR, `${token}.webp`);
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Protected original photo not found.' });
      return;
    }
    res.sendFile(filePath);
  });

  app.get('/api/admin/biodata', requireAdmin, async (_req, res) => {
    const db = await loadDb();
    const counts = {
      pending: db.biodata.filter((b) => b.status === 'pending').length,
      publish: db.biodata.filter((b) => b.status === 'publish').length,
      rejected: db.biodata.filter((b) => b.status === 'rejected').length,
      married: db.biodata.filter((b) => b.status === 'married').length,
      total: db.biodata.length,
    };
    res.json({ items: db.biodata, counts });
  });

  app.patch('/api/admin/biodata/:id', requireAdmin, async (req, res) => {
    const db = await loadDb();
    const idx = db.biodata.findIndex((b) => b.id.toUpperCase() === req.params.id.toUpperCase());
    if (idx === -1) {
      res.status(404).json({ error: 'Biodata record not found.' });
      return;
    }

    const current = db.biodata[idx];
    const patch = req.body as Partial<BiodataRecord>;
    const allowedStatuses: BiodataStatus[] = ['pending', 'publish', 'rejected', 'married'];
    const nextStatus =
      patch.status && allowedStatuses.includes(patch.status) ? patch.status : current.status;

    const updated: BiodataRecord = {
      ...current,
      type: patch.type === 'bride' || patch.type === 'groom' ? patch.type : current.type,
      fullName: patch.fullName !== undefined ? escapePlainText(patch.fullName, 120) : current.fullName,
      phone: patch.phone !== undefined ? escapePlainText(patch.phone, 30) : current.phone,
      guardianPhone:
        patch.guardianPhone !== undefined ? escapePlainText(patch.guardianPhone, 30) : current.guardianPhone,
      guardianRelation:
        patch.guardianRelation !== undefined
          ? escapePlainText(patch.guardianRelation, 60)
          : current.guardianRelation,
      officeNote:
        patch.officeNote !== undefined ? escapePlainText(patch.officeNote, 800) : current.officeNote,
      age: patch.age !== undefined ? Number(patch.age) : current.age,
      height: patch.height !== undefined ? escapePlainText(patch.height, 20) : current.height,
      religion: patch.religion || current.religion,
      maritalStatus: patch.maritalStatus || current.maritalStatus,
      complexion:
        patch.complexion !== undefined ? escapePlainText(patch.complexion, 40) : current.complexion,
      educationLevel:
        patch.educationLevel !== undefined
          ? escapePlainText(patch.educationLevel, 80)
          : current.educationLevel,
      educationDetails:
        patch.educationDetails !== undefined
          ? escapePlainText(patch.educationDetails, 160)
          : current.educationDetails,
      profession:
        patch.profession !== undefined ? escapePlainText(patch.profession, 120) : current.profession,
      monthlyIncome:
        patch.monthlyIncome !== undefined
          ? escapePlainText(patch.monthlyIncome, 60)
          : current.monthlyIncome,
      residence:
        patch.residence === 'bangladesh' || patch.residence === 'abroad'
          ? patch.residence
          : current.residence,
      district: patch.district !== undefined ? escapePlainText(patch.district, 60) : current.district,
      country: patch.country !== undefined ? escapePlainText(patch.country, 80) : current.country,
      presentCity:
        patch.presentCity !== undefined ? escapePlainText(patch.presentCity, 100) : current.presentCity,
      fatherBackground:
        patch.fatherBackground !== undefined
          ? escapePlainText(patch.fatherBackground, 160)
          : current.fatherBackground,
      motherBackground:
        patch.motherBackground !== undefined
          ? escapePlainText(patch.motherBackground, 160)
          : current.motherBackground,
      siblings: patch.siblings !== undefined ? escapePlainText(patch.siblings, 160) : current.siblings,
      familyValues:
        patch.familyValues !== undefined ? escapePlainText(patch.familyValues, 200) : current.familyValues,
      partnerExpectations:
        patch.partnerExpectations !== undefined
          ? escapePlainText(patch.partnerExpectations, 400)
          : current.partnerExpectations,
      preferredAgeRange:
        patch.preferredAgeRange !== undefined
          ? escapePlainText(patch.preferredAgeRange, 40)
          : current.preferredAgeRange,
      preferredDistricts:
        patch.preferredDistricts !== undefined
          ? escapePlainText(patch.preferredDistricts, 120)
          : current.preferredDistricts,
      publicSummary:
        patch.publicSummary !== undefined
          ? escapePlainText(patch.publicSummary, 600)
          : current.publicSummary,
      verified: patch.verified !== undefined ? Boolean(patch.verified) : current.verified,
      featured: patch.featured !== undefined ? Boolean(patch.featured) : current.featured,
      photoBlurred: patch.photoBlurred !== undefined ? Boolean(patch.photoBlurred) : current.photoBlurred,
      status: nextStatus,
      publishedAt:
        nextStatus === 'publish' && !current.publishedAt
          ? new Date().toISOString()
          : current.publishedAt,
    };

    // Ensure server blurred asset exists if photoBlurred enabled
    if (updated.photoBlurred && updated.photoToken && !updated.blurredPhotoUrl) {
      const origPath = path.join(PROTECTED_UPLOADS_DIR, `${updated.photoToken}.webp`);
      if (fs.existsSync(origPath)) {
        const pair = await processImagePair(origPath, updated.photoToken);
        updated.blurredPhotoUrl = pair.blurredPhotoUrl;
      }
    }

    db.biodata[idx] = updated;
    saveDb(db);
    res.json({ item: updated });
  });

  app.delete('/api/admin/biodata/:id', requireAdmin, async (req, res) => {
    const db = await loadDb();
    const target = db.biodata.find((b) => b.id.toUpperCase() === req.params.id.toUpperCase());
    if (!target) {
      res.status(404).json({ error: 'Biodata record not found.' });
      return;
    }
    db.biodata = db.biodata.filter((b) => b.id.toUpperCase() !== req.params.id.toUpperCase());
    saveDb(db);
    res.json({ deleted: true });
  });

  app.get('/api/admin/requests', requireAdmin, async (_req, res) => {
    const db = await loadDb();
    res.json({ items: db.changeRequests, notifications: db.notifications });
  });

  app.patch('/api/admin/requests/:id', requireAdmin, async (req, res) => {
    const db = await loadDb();
    const item = db.changeRequests.find((r) => r.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Request not found.' });
      return;
    }
    item.status = req.body?.status === 'resolved' ? 'resolved' : 'open';
    saveDb(db);
    res.json({ item });
  });

  app.get('/api/admin/settings', requireAdmin, async (_req, res) => {
    const db = await loadDb();
    res.json({ settings: db.settings });
  });

  app.patch('/api/admin/settings', requireAdmin, async (req, res) => {
    const db = await loadDb();
    db.settings = {
      brandName: escapePlainText(req.body?.brandName, 80) || db.settings.brandName,
      whatsappNumber: escapePlainText(req.body?.whatsappNumber, 30) || db.settings.whatsappNumber,
      adminEmail: escapePlainText(req.body?.adminEmail, 120) || db.settings.adminEmail,
      officeLocation: escapePlainText(req.body?.officeLocation, 160) || db.settings.officeLocation,
      tagline: escapePlainText(req.body?.tagline, 200) || db.settings.tagline,
    };
    saveDb(db);
    res.json({ settings: db.settings });
  });

  // Prevent unknown /api/* routes from falling through to HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Vite dev middleware or static dist in production
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist/index.html'));
  if (isProd) {
    app.use(express.static(path.resolve(process.cwd(), 'dist')));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/biodata/')) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      }
      res.sendFile(path.resolve(process.cwd(), 'dist/index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use((req, res, next) => {
      if (req.path.startsWith('/biodata/')) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      }
      next();
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Shubho Porinoy server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
