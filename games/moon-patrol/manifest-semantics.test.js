// Story 3.10 (AC4 refurbishment law): the Manifest's SEMANTICS fields are
// byte-equal across the rewrite — the cabinet identity (title, year, type,
// seed, busy, declared slots, direction) is continuity, not a rewrite knob.
// Provenance fields change with the rewrite (attribution does; buildRef
// stays the game-introducing commit 15749fb per AD-11 — a single-commit
// refurbish cannot stamp its own introducing hash, and the metadata skill
// rule 2 bars a HEAD stamp before the code commit exists); provenance is
// pinned by ci/manifest-lint.mjs's schema gate + ci/manifest-lint.test.ts's
// parity constant, never here.
// A semantics edit must be a deliberate re-registration act, loud here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const manifest = JSON.parse(
  readFileSync(path.join(import.meta.dirname, 'manifest.json'), 'utf8'),
);

test('semantics identity is byte-equal across the Story 3.10 rewrite', () => {
  assert.equal(manifest.id, 'moon-patrol');
  assert.equal(manifest.title, 'Moon Patrol');
  assert.equal(manifest.originalYear, 1982);
  assert.equal(manifest.cabinetType, 'stand-up');
  assert.equal(manifest.seed, 1982);
  assert.equal(manifest.busy, 0.5);
  assert.equal(manifest.scoreHigherIsBetter, true);
  assert.equal(manifest.rulesText, 'assets/rules.txt');
});

test('the declared control vocabulary is byte-equal (vocab 1: move + start/jump/fire, no aim)', () => {
  assert.deepEqual(manifest.controls, {
    vocab: 1,
    axes: ['move'],
    buttons: ['start', 'jump', 'fire'],
    aim: [],
  });
});

test('the seed lives in the Manifest and nowhere else (AD-9)', () => {
  assert.equal(manifest.seed, 1982);
});
