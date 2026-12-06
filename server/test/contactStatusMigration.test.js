const test = require('node:test');
const assert = require('node:assert/strict');
const { migrateContactStatuses } = require('../src/services/contactStatusMigration');

test('maps existing inquiry statuses to the new workflow once', async () => {
  const statuses = ['read', 'read', 'replied', 'new'];
  const updates = [];
  const ContactModel = {
    updateMany: async (filter, update) => {
      updates.push({ filter, update });
      let modifiedCount = 0;
      for (let index = 0; index < statuses.length; index += 1) {
        if (statuses[index] === filter.status) {
          statuses[index] = update.$set.status;
          modifiedCount += 1;
        }
      }
      return { modifiedCount };
    }
  };
  const migratedCount = await migrateContactStatuses(ContactModel);
  const repeatedMigrationCount = await migrateContactStatuses(ContactModel);

  assert.equal(migratedCount, 3);
  assert.equal(repeatedMigrationCount, 0);
  assert.deepEqual(statuses, ['in_review', 'in_review', 'contacted', 'new']);
  assert.deepEqual(updates.slice(0, 2), [
    { filter: { status: 'read' }, update: { $set: { status: 'in_review' } } },
    { filter: { status: 'replied' }, update: { $set: { status: 'contacted' } } }
  ]);
});
