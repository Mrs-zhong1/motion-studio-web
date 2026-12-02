import assert from 'node:assert/strict';
import { buildR42Editorial } from '../r42-editorial-story-spreads.mjs';
import { buildR39Film } from '../r39-cinematic-timeline.mjs';

const sha = 'a'.repeat(64);
const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/2ioAAAAASUVORK5CYII=';

function sections(template, count) {
  return Array.from({ length: count }, (_, index) => {
    const chapter = index + 1;
    const isReview = chapter > 1;
    return {
      text: `Chapter ${chapter}`,
      description: 'Original chapter content',
      image: png,
      imageMeta: isReview ? {
        kind: 'r53-review-only',
        reviewSlotId: `${template}-${chapter}`,
        reviewSha256: sha
      } : { kind: 'original-ai', source: 'fixture://original' }
    };
  });
}

const editorial = buildR42Editorial({
  templateId: 'editorial',
  title: 'Editorial export contract',
  sections: sections('editorial', 4)
});
assert.equal((editorial.match(/data-r53-review-slot=/g) || []).length, 3);
for (const chapter of [2, 3, 4]) {
  assert.ok(editorial.includes(`data-r53-review-slot="editorial-${chapter}"`));
  assert.ok(editorial.includes(`data-r53-review-sha256="${sha}"`));
}
assert.ok(editorial.includes('class="e42-image" src="data:image/png;base64,'));

const cinematic = buildR39Film({
  templateId: 'cinematic',
  title: 'Cinematic export contract',
  sections: sections('cinematic', 5)
});
assert.equal((cinematic.match(/data-r53-review-slot=/g) || []).length, 4);
for (const chapter of [2, 3, 4, 5]) {
  assert.ok(cinematic.includes(`data-r53-review-slot="cinematic-${chapter}"`));
  assert.ok(cinematic.includes(`data-r53-review-sha256="${sha}"`));
}
assert.ok(cinematic.includes(`class="r39-frame" data-index="1" data-r53-review-slot="cinematic-2" data-r53-review-sha256="${sha}" src="data:image/png;base64,`));

console.log('PASS: R42 editorial and R39 cinematic standalone exports preserve all review-only R53 slot and SHA markers.');
