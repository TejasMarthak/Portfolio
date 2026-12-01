const express = require('express');
const ProContent = require('../models/ProContent');
const PhotoContent = require('../models/PhotoContent');
const SiteSettings = require('../models/SiteSettings');
const { normalizeHttpOrigin } = require('../config/origins');
const router = express.Router();

router.get('/sitemap.xml', async (_req, res, next) => {
  try {
    const [pro, photo, settings] = await Promise.all([
      ProContent.findOne({ singleton: 'default' }).lean(),
      PhotoContent.findOne({ singleton: 'default' }).lean(),
      SiteSettings.findOne({ singleton: 'default' }).lean()
    ]);
    const entries = [
      { origin: normalizeHttpOrigin(process.env.PRO_CLIENT_URL), live: settings?.proSite?.live !== false, content: pro },
      { origin: normalizeHttpOrigin(process.env.PHOTO_CLIENT_URL), live: settings?.photoSite?.live !== false, content: photo }
    ];
    const urls = entries.filter(({ origin, live }) => origin && live).map(({ origin, content }) => {
      const lastModified = content?.updatedAt
        ? new Date(content.updatedAt).toISOString()
        : '';
      return `<url><loc>${escapeXml(origin)}</loc>${lastModified ? `<lastmod>${lastModified}</lastmod>` : ''}</url>`;
    }).join('');
    res.type('application/xml');
    res.set('Cache-Control', 'public, max-age=300, stale-while-revalidate=60');
    return res.send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
  } catch (error) {
    return next(error);
  }
});

router.get('/robots.txt', (_req, res) => {
  const sitemap = process.env.SERVER_URL ? `${process.env.SERVER_URL.replace(/\/$/, '')}/sitemap.xml` : '';
  return res.type('text/plain').send(`User-agent: *\nAllow: /\n${sitemap ? `Sitemap: ${sitemap}\n` : ''}`);
});

function escapeXml(value) {
  return String(value).replace(/[<>&"']/g, (char) => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;'
  }[char]));
}

module.exports = router;
