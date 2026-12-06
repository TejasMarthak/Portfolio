const express = require('express');
const Contact = require('../models/Contact');
const SiteSettings = require('../models/SiteSettings');
const { verifyAccess, verifyCsrf } = require('../middleware/auth');
const { rateLimits } = require('../middleware/rateLimits');
const { emailService } = require('../services/email');
const { createContactWhatsAppLink, createContactStatusWhatsAppLink } = require('../services/contactWhatsApp');
const { normalizeWhatsAppPhoneNumber } = require('../utils/whatsappPhoneNumber');
const contactStatuses = require('../../../shared/contactStatuses.json');
const contactStatusValues = contactStatuses.map(({ value }) => value);
const { z } = require('zod');
const { validateBody } = require('../middleware/validate');

const phoneSchema = z.string().trim().min(1).max(40)
  .refine((phone) => Boolean(normalizeWhatsAppPhoneNumber(phone)), {
    message: 'Enter a valid mobile number with its international country code.'
  })
  .transform((phone) => `+${normalizeWhatsAppPhoneNumber(phone)}`);
const contactSchema = z.object({
  source: z.enum(['pro', 'photo']),
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254),
  phone: phoneSchema,
  subject: z.string().trim().min(1).max(180),
  projectType: z.string().trim().max(100).optional().default(''),
  message: z.string().trim().min(1).max(5000)
}).strict();
const deleteAllSchema = z.object({ confirmation: z.literal('DELETE ALL') }).strict();
const contactUpdateSchema = z.object({
  status: z.enum(contactStatusValues).optional(),
  phone: phoneSchema.optional(),
  adminNote: z.string().max(4000).optional()
}).strict();
function validateContactPhone(req, res, next) {
  if (!normalizeWhatsAppPhoneNumber(req.body?.phone)) {
    return res.status(400).json({ error: 'Enter a valid international mobile number including its country code.' });
  }
  return next();
}

function validateOptionalContactPhone(req, res, next) {
  if (req.body?.phone !== undefined && !normalizeWhatsAppPhoneNumber(req.body.phone)) {
    return res.status(400).json({ error: 'Enter a valid international mobile number including its country code.' });
  }
  return next();
}

function createContactRouter(dependencies = {}) {
  const ContactModel = dependencies.Contact || Contact;
  const SiteSettingsModel = dependencies.SiteSettings || SiteSettings;
  const sendContactEmail = dependencies.sendContactEmail || emailService.sendContactEmail;
  const createWhatsAppLink = dependencies.createWhatsAppLink || createContactWhatsAppLink;
  const createStatusWhatsAppLink = dependencies.createStatusWhatsAppLink || createContactStatusWhatsAppLink;
  const requireAccess = dependencies.verifyAccess || verifyAccess;
  const requireCsrf = dependencies.verifyCsrf || verifyCsrf;
  const adminWrite = dependencies.adminWrite || rateLimits.adminWrite;
  const contactRateLimit = dependencies.contactRateLimit || rateLimits.contact;
  const router = express.Router();

  async function notifyByEmail(contact) {
    try {
      const result = await sendContactEmail(contact);
      if (result.status === 'sent') {
        try {
          const update = await ContactModel.updateOne(
            { _id: contact._id },
            { $set: { emailSent: true } }
          );
          if (!update.matchedCount) console.error('[contact] email status not saved: contact not found');
        } catch (error) {
          console.error('[contact] email status not saved:', error.code || error.name);
        }
        return 'sent';
      }
      console.error('[contact] email notification not sent: EMAIL_CONFIG_MISSING');
      return 'not_configured';
    } catch (error) {
      console.error('[contact] email notification not sent:', error.code || error.name || 'EMAIL_SEND_FAILED');
      return 'failed';
    }
  }

  async function getWhatsAppDraftUrl(contact) {
    try {
      const settings = await SiteSettingsModel.findOne({ singleton: 'default' }).lean();
      return createWhatsAppLink(
        settings?.contact?.whatsapp,
        contact,
        settings?.contact?.whatsappMessageTemplate
      ) || null;
    } catch (error) {
      console.error('[contact] WhatsApp draft unavailable:', error.code || error.name);
      return null;
    }
  }

  router.post('/', contactRateLimit, validateContactPhone, validateBody(contactSchema), async (req, res, next) => {
    try {
      const contact = await ContactModel.create({
        source: req.body.source,
        name: req.body.name,
        email: req.body.email,
        phone: req.body.phone,
        subject: req.body.subject,
        projectType: req.body.projectType || '',
        message: req.body.message
      });
      const savedContact = contact.toObject();
      const [emailNotification, whatsappDraftUrl] = await Promise.all([
        notifyByEmail(savedContact),
        getWhatsAppDraftUrl(savedContact)
      ]);
      return res.status(202).json({
        ok: true,
        message: 'Your message has been received',
        contactId: String(savedContact._id),
        emailNotification,
        whatsappDraftUrl
      });
    } catch (error) {
      return next(error);
    }
  });

  router.get('/', requireAccess, async (req, res, next) => {
    try {
      const page = Math.min(100000, Math.max(1, Number(req.query.page) || 1));
      const limit = 20;
      const filter = {};
      if (['pro', 'photo'].includes(req.query.source)) filter.source = req.query.source;
      if (contactStatusValues.includes(req.query.status)) filter.status = req.query.status;
      const [items, total] = await Promise.all([
        ContactModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
        ContactModel.countDocuments(filter)
      ]);
      res.set('Cache-Control', 'private, no-store');
      const contacts = items.map((item) => ({
        ...item,
        whatsappPhoneValid: Boolean(normalizeWhatsAppPhoneNumber(item.phone))
      }));
      return res.json({ items: contacts, page, pages: Math.ceil(total / limit), total });
    } catch (error) {
      return next(error);
    }
  });
  router.get('/:id/whatsapp-status-draft', requireAccess, async (req, res, next) => {
    try {
      const contact = await ContactModel.findById(req.params.id).lean();
      if (!contact) return res.status(404).json({ error: 'Contact not found' });
      const settings = await SiteSettingsModel.findOne({ singleton: 'default' }).lean();
      const whatsappDraftUrl = createStatusWhatsAppLink(
        contact,
        settings?.contact?.whatsappStatusMessageTemplate
      );
      if (!whatsappDraftUrl) {
        return res.status(422).json({ error: 'This inquiry does not have a valid mobile number for WhatsApp.' });
      }
      return res.json({ whatsappDraftUrl });
    } catch (error) {
      return next(error);
    }
  });
  router.patch('/:id', requireAccess, requireCsrf, adminWrite, validateOptionalContactPhone, validateBody(contactUpdateSchema), async (req, res, next) => {
    try {
      const update = {};
      if (contactStatusValues.includes(req.body.status)) update.status = req.body.status;
      if (typeof req.body.phone === 'string') update.phone = req.body.phone;
      if (typeof req.body.adminNote === 'string') update.adminNote = req.body.adminNote.slice(0, 4000);
      const contact = await ContactModel.findByIdAndUpdate(req.params.id, { $set: update }, { new: true, runValidators: true });
      if (!contact) return res.status(404).json({ error: 'Contact not found' });
      const savedContact = contact.toObject ? contact.toObject() : contact;
      return res.json({
        contact: {
          ...savedContact,
          whatsappPhoneValid: Boolean(normalizeWhatsAppPhoneNumber(savedContact.phone))
        }
      });
    } catch (error) {
      return next(error);
    }
  });
  router.delete('/', requireAccess, requireCsrf, adminWrite, validateBody(deleteAllSchema), async (_req, res, next) => {
    try {
      const result = await ContactModel.deleteMany({});
      return res.json({ deleted: result.deletedCount });
    } catch (error) {
      return next(error);
    }
  });
  router.delete('/:id', requireAccess, requireCsrf, adminWrite, async (req, res, next) => {
    try {
      const contact = await ContactModel.findByIdAndDelete(req.params.id);
      if (!contact) return res.status(404).json({ error: 'Contact not found' });
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  });

  return router;
}

module.exports = createContactRouter();
module.exports.createContactRouter = createContactRouter;
