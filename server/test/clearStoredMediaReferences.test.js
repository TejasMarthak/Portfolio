const test = require('node:test');
const assert = require('node:assert/strict');
const { clearStoredMediaReferences } = require('../src/services/clearStoredMediaReferences');

function createContentDocument(value) {
  return {
    value,
    toObject() {
      return { ...this.value };
    },
    set(key, nextValue) {
      this.value[key] = nextValue;
    },
    async save() {
      this.saved = true;
    }
  };
}

function createContentModel(document) {
  return { findOne: async () => document };
}

test('clears deleted media references across portfolio content, site settings, and admin avatars', async () => {
  const media = {
    publicId: 'photo-gallery/portrait-1',
    url: 'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto/photo-gallery/portrait-1.jpg'
  };
  const pro = createContentDocument({
    hero: { photoURL: media.url, photoPublicId: media.publicId, headline: 'Keep hero text' },
    hobby: { photos: [{ src: media.url, publicId: media.publicId, caption: 'Remove photo entry' }] }
  });
  const photo = createContentDocument({
    gallery: [{ src: media.url, publicId: media.publicId, title: 'Remove gallery entry' }]
  });
  const settings = createContentDocument({
    social: { portfolio: { url: media.url } },
    analytics: { googleAnalyticsId: 'G-EXAMPLE' }
  });
  let updatedAdminIds = [];
  const admins = [{
    _id: 'admin-1',
    avatar: 'https://res.cloudinary.com/demo/image/upload/c_fill,w_300/v123/photo-gallery/portrait-1.jpg'
  }, {
    _id: 'admin-2',
    avatar: 'https://res.cloudinary.com/demo/image/upload/other-avatar.jpg'
  }];
  const Admin = {
    find: () => ({
      select: () => ({
        lean: async () => admins
      })
    }),
    updateMany: async (filter, update) => {
      updatedAdminIds = filter._id.$in;
      assert.deepEqual(update, { $set: { avatar: '' } });
    }
  };

  await clearStoredMediaReferences([media], {
    ProContent: createContentModel(pro),
    PhotoContent: createContentModel(photo),
    SiteSettings: createContentModel(settings),
    Admin
  });

  assert.equal(pro.value.hero.photoURL, '');
  assert.equal(pro.value.hero.photoPublicId, '');
  assert.equal(pro.value.hero.headline, 'Keep hero text');
  assert.deepEqual(pro.value.hobby.photos, []);
  assert.deepEqual(photo.value.gallery, []);
  assert.equal(settings.value.social.portfolio.url, '');
  assert.equal(settings.value.analytics.googleAnalyticsId, 'G-EXAMPLE');
  assert.equal(pro.saved, true);
  assert.equal(photo.saved, true);
  assert.equal(settings.saved, true);
  assert.deepEqual(updatedAdminIds, ['admin-1']);
});
