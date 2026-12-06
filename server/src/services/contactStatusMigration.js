const Contact = require('../models/Contact');

const LEGACY_STATUS_MAPPINGS = [
  { from: 'read', to: 'in_review' },
  { from: 'replied', to: 'contacted' }
];

async function migrateContactStatuses(ContactModel = Contact) {
  const results = await Promise.all(LEGACY_STATUS_MAPPINGS.map(({ from, to }) => (
    ContactModel.updateMany({ status: from }, { $set: { status: to } })
  )));
  const migratedCount = results.reduce((count, result) => count + (result.modifiedCount || 0), 0);

  if (migratedCount) console.info(`[contact] migrated ${migratedCount} legacy inquiry statuses`);
  return migratedCount;
}

module.exports = { migrateContactStatuses };
