const express = require('express');
const { getContent, updateSection } = require('../services/content');
const { verifyAccess, verifyCsrf } = require('../middleware/auth');
const { rateLimits } = require('../middleware/rateLimits');
const { z } = require('zod');
const { validateBody } = require('../middleware/validate');
const contentSchema = z.unknown().refine((value) => value !== undefined);
const deleteAllSchema = z.object({ confirmation: z.literal('DELETE ALL') }).strict();

function createContentRouter(site, dependencies = {}) {
  const router = express.Router();
  const readContent = dependencies.getContent || getContent;
  const saveSection = dependencies.updateSection || updateSection;
  const requireAccess = dependencies.verifyAccess || verifyAccess;
  const requireCsrf = dependencies.verifyCsrf || verifyCsrf;
  const adminWrite = dependencies.adminWrite || rateLimits.adminWrite;
  router.get('/content', async (req, res, next) => {
    try {
      const content = await readContent(site);
      res.set('Cache-Control', req.query.cms === '1'
        ? 'private, no-store'
        : 'public, max-age=300, stale-while-revalidate=60');
      return res.json({ content });
    } catch (error) {
      return next(error);
    }
  });
  router.patch('/:section', requireAccess, requireCsrf, adminWrite, validateBody(contentSchema), async (req, res, next) => {
    try {
      if (!req.body || typeof req.body !== 'object') {
        return res.status(400).json({ error: 'Invalid content payload' });
      }
      const content = await saveSection(site, req.params.section, req.body);
      return res.json({ content });
    } catch (error) {
      return next(error);
    }
  });
  router.post('/:section', requireAccess, requireCsrf, adminWrite, validateBody(contentSchema), async (req, res, next) => {
    try {
      if (!req.body || typeof req.body !== 'object') {
        return res.status(400).json({ error: 'Invalid content payload' });
      }
      const content = await saveSection(site, req.params.section, req.body);
      return res.status(201).json({ content });
    } catch (error) {
      return next(error);
    }
  });
  router.put('/:section', requireAccess, requireCsrf, adminWrite, validateBody(contentSchema), async (req, res, next) => {
    try {
      const content = await saveSection(site, req.params.section, req.body);
      return res.json({ content });
    } catch (error) {
      return next(error);
    }
  });
  router.delete('/:section', requireAccess, requireCsrf, adminWrite, validateBody(deleteAllSchema), async (req, res, next) => {
    try {
      const arraySections = site === 'pro' ? ['skills', 'projects'] : ['gallery', 'stories', 'reels', 'videos', 'clients'];
      const resetValue = arraySections.includes(req.params.section) ? [] : {};
      const content = await saveSection(site, req.params.section, resetValue);
      return res.json({ content });
    } catch (error) {
      return next(error);
    }
  });
  return router;
}

module.exports = { createContentRouter };
