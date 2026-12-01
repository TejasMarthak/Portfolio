function getAdminAllowlist(env = process.env) {
  return (env.ADMIN_EMAILS || env.ADMIN_EMAIL || '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

function isAllowedAdminEmail(email, env = process.env) {
  return typeof email === 'string' && getAdminAllowlist(env).includes(email.trim().toLowerCase());
}

module.exports = { getAdminAllowlist, isAllowedAdminEmail };
