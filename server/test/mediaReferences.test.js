const test = require('node:test');
const assert = require('node:assert/strict');
const { removeMediaReferences } = require('../src/services/mediaReferences');
const { uploadLimits } = require('../src/middleware/upload');

const media = {
  publicId: 'photo-gallery/portrait-1',
  url: 'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto/photo-gallery/portrait-1.jpg'
};

test('removes a deleted asset from transformed URLs and public-id fields', () => {
  const content = {
    projects: [{
      title: 'Portfolio',
      imageURL: 'https://res.cloudinary.com/demo/image/upload/c_fill,w_800/v123/photo-gallery/portrait-1.jpg',
      imagePublicId: media.publicId
    }],
    unrelated: { src: 'https://example.com/image.jpg' }
  };

  const result = removeMediaReferences(content, media);

  assert.equal(result.changed, true);
  assert.equal(result.value.projects[0].title, 'Portfolio');
  assert.equal(result.value.projects[0].imageURL, '');
  assert.equal(result.value.projects[0].imagePublicId, '');
  assert.equal(result.value.unrelated.src, 'https://example.com/image.jpg');
});

test('removes gallery entries that contain no content other than the deleted asset', () => {
  const result = removeMediaReferences({
    gallery: [
      { id: 'one', src: media.url, publicId: media.publicId, aspect: 'portrait' },
      { id: 'two', src: 'https://res.cloudinary.com/demo/image/upload/another.jpg', title: 'Keep me' }
    ]
  }, media);

  assert.deepEqual(result.value.gallery, [
    { id: 'two', src: 'https://res.cloudinary.com/demo/image/upload/another.jpg', title: 'Keep me' }
  ]);
});

test('removes media-backed gallery and video entries but keeps optional media fields on content', () => {
  const content = {
    gallery: [
      { id: 'one', src: media.url, publicId: media.publicId, title: 'Remove with image' },
      { id: 'two', src: 'https://res.cloudinary.com/demo/image/upload/another.jpg', title: 'Keep' }
    ],
    reels: [
      { id: 'three', videoURL: 'https://res.cloudinary.com/demo/video/upload/reel-1.mp4', title: 'Remove with video' },
      { id: 'four', videoURL: 'https://res.cloudinary.com/demo/video/upload/reel-2.mp4', title: 'Keep' }
    ],
    project: { title: 'Keep project', imageURL: media.url, imagePublicId: media.publicId }
  };
  const afterImageDelete = removeMediaReferences(content, media);
  const afterVideoDelete = removeMediaReferences(afterImageDelete.value, {
    publicId: 'photo-videos/reel-1',
    url: 'https://res.cloudinary.com/demo/video/upload/reel-1.mp4'
  });

  assert.deepEqual(afterVideoDelete.value.gallery, [
    { id: 'two', src: 'https://res.cloudinary.com/demo/image/upload/another.jpg', title: 'Keep' }
  ]);
  assert.deepEqual(afterVideoDelete.value.reels, [
    { id: 'four', videoURL: 'https://res.cloudinary.com/demo/video/upload/reel-2.mp4', title: 'Keep' }
  ]);
  assert.equal(afterVideoDelete.value.project.title, 'Keep project');
  assert.equal(afterVideoDelete.value.project.imageURL, '');
  assert.equal(afterVideoDelete.value.project.imagePublicId, '');
});

test('enforces the requested streaming upload size ceilings', () => {
  assert.equal(uploadLimits.image, 200 * 1024 * 1024);
  assert.equal(uploadLimits.video, 10 * 1024 * 1024 * 1024);
  assert.equal(uploadLimits.document, 10 * 1024 * 1024);
});
