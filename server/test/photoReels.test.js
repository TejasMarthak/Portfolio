const test = require('node:test');
const assert = require('node:assert/strict');
const PhotoContent = require('../src/models/PhotoContent');
const { updateSection } = require('../src/services/content');
const { sanitize } = require('../src/services/content');

test('photo reels can be saved as a repeatable content section', async () => {
  const originalFindOneAndUpdate = PhotoContent.findOneAndUpdate;
  let update;
  PhotoContent.findOneAndUpdate = async (_filter, updateDocument) => {
    update = updateDocument;
    return { reels: updateDocument.$set.reels };
  };

  try {
    const reels = [
      { id: 'reel-1', title: 'First reel', videoURL: 'https://example.com/first.mp4' },
      { id: 'reel-2', title: 'Second reel', videoURL: 'https://example.com/second.mp4' }
    ];
    const content = await updateSection('photo', 'reels', reels);

    assert.deepEqual(content.reels, reels);
    assert.deepEqual(update.$set.reels, reels);
  } finally {
    PhotoContent.findOneAndUpdate = originalFindOneAndUpdate;
  }
});

test('unknown content sections fail before database access', async () => {
  const originalFindOneAndUpdate = PhotoContent.findOneAndUpdate;
  let databaseCalled = false;
  PhotoContent.findOneAndUpdate = async () => {
    databaseCalled = true;
  };
  try {
    await assert.rejects(
      updateSection('photo', 'not-a-section', { value: true }),
      (error) => error.status === 404
    );
    assert.equal(databaseCalled, false);
  } finally {
    PhotoContent.findOneAndUpdate = originalFindOneAndUpdate;
  }
});

test('content sanitizer removes prototype keys and dangerous URL schemes', () => {
  const sanitized = sanitize({
    __proto__: { polluted: true },
    constructor: { polluted: true },
    href: 'javascript:alert(1)',
    imageURL: 'data:text/html;base64,PHNjcmiptD4='
  });
  assert.equal(Object.hasOwn(sanitized, '__proto__'), false);
  assert.equal(Object.hasOwn(sanitized, 'constructor'), false);
  assert.equal(sanitized.href, '');
  assert.equal(sanitized.imageURL, '');
});
