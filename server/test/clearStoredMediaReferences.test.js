const test = require('node:test');
const assert = require('node:assert/strict');
const { clearStoredMediaReferences } = require('../src/services/clearStoredMediaReferences');

function createContentDocument(value) {
  return {
    value,
    _id: value._id || 'content-1',
    toObject() {
      return { ...this.value };
    },
    save() {
      throw new Error('content documents should be updated directly');
    }
  };
}

function createContentModel(document) {
  return {
    findOne: async () => document,
    updateOne: async (filter, update) => {
      assert.deepEqual(filter, { _id: document._id });
      assert.ok(update.$set);
      Object.assign(document.value, update.$set);
    }
  };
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
  assert.deepEqual(updatedAdminIds, ['admin-1']);
});

test('does not write content documents that have no matching media references', async () => {
  const media = {
    publicId: 'photo-gallery/portrait-1',
    url: 'https://res.cloudinary.com/demo/image/upload/photo-gallery/portrait-1.jpg'
  };
  let writeCount = 0;
  const document = createContentDocument({ hero: { photoURL: 'https://example.com/photo.jpg' } });
  const model = {
    findOne: async () => document,
    updateOne: async () => { writeCount += 1; }
  };
  const Admin = {
    find: () => ({ select: () => ({ lean: async () => [] }) })
  };

  await clearStoredMediaReferences([media], {
    ProContent: model,
    PhotoContent: model,
    SiteSettings: model,
    Admin
  });

  assert.equal(writeCount, 0);
});

test('propagates content update failures so media deletion cannot report success', async () => {
  const media = {
    publicId: 'photo-gallery/portrait-1',
    url: 'https://res.cloudinary.com/demo/image/upload/photo-gallery/portrait-1.jpg'
  };
  const document = createContentDocument({ hero: { photoURL: media.url } });
  const model = {
    findOne: async () => document,
    updateOne: async () => { throw new Error('database write failed'); }
  };
  let adminQueryCount = 0;
  const Admin = {
    find: () => {
      adminQueryCount += 1;
      return { select: () => ({ lean: async () => [] }) };
    }
  };

  await assert.rejects(
    clearStoredMediaReferences([media], {
      ProContent: model,
      PhotoContent: model,
      SiteSettings: model,
      Admin
    }),
    /database write failed/
  );
  assert.equal(adminQueryCount, 0);
});
