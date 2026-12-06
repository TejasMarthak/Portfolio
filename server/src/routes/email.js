const express = require('express');
const { verifyAccess, verifyCsrf } = require('../middleware/auth');
const { rateLimits } = require('../middleware/rateLimits');
const { emailService } = require('../services/email');

const router = express.Router();

router.use(verifyAccess);

router.post('/test', verifyCsrf, rateLimits.adminWrite, async (_req, res) => {
  try {
    const result = await emailService.sendTestEmail();
    if (result.status === 'not_configured') {
      return res.status(503).json({
        error: 'Email test could not be sent.',
        code: 'EMAIL_CONFIG_MISSING'
      });
    }
    return res.json({ sent: true });
  } catch (error) {
    console.error('[email] test message not sent:', error.code || error.name || 'EMAIL_SEND_FAILED');
    return res.status(503).json({
      error: 'Email test could not be sent.',
      code: error.code || 'EMAIL_SEND_FAILED'
    });
  }
});

module.exports = router;
