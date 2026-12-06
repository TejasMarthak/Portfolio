const Admin = require('../models/Admin');
const PhotoContent = require('../models/PhotoContent');
const ProContent = require('../models/ProContent');
const SiteSettings = require('../models/SiteSettings');
const { matchesMediaReference, removeMediaReferences } = require('./mediaReferences');

async function clearStoredMediaReferences(mediaItems, models = {}) {
  if (!mediaItems.length) return;

  const contentModels = [
    models.ProContent || ProContent,
    models.PhotoContent || PhotoContent,
    models.SiteSettings || SiteSettings
  ];
  const contents = await Promise.all(contentModels.map((Model) => Model.findOne({ singleton: 'default' })));

  await Promise.all(contents.map(async (content) => {
    if (!content) return;
    const values = content.toObject();
    const changedKeys = new Set();
    for (const media of mediaItems) {
      for (const [key, value] of Object.entries(values)) {
        if (['_id', '__v', 'singleton', 'createdAt', 'updatedAt'].includes(key)) continue;
        const result = removeMediaReferences(value, media);
        if (result.changed) {
          values[key] = result.value;
          changedKeys.add(key);
        }
      }
    }
    if (!changedKeys.size) return;
    for (const key of changedKeys) content.set(key, values[key]);
    await content.save();
  }));

  const adminModel = models.Admin || Admin;
  const admins = await adminModel.find({}).select('_id avatar').lean();
  const adminIds = admins
    .filter((admin) => mediaItems.some((media) => matchesMediaReference(admin.avatar, media)))
    .map(({ _id }) => _id);
  if (adminIds.length) {
    await adminModel.updateMany({ _id: { $in: adminIds } }, { $set: { avatar: '' } });
  }
}

module.exports = { clearStoredMediaReferences };
