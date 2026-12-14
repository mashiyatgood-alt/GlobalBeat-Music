import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');

test('firestore.rules enforces Eight Pillars and covers all collections in firebase-blueprint.json', () => {
  const rules = fs.readFileSync(rulesPath, 'utf8');
  const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

  // Pillar 1 / Global default deny
  assert.match(rules, /rules_version\s*=\s*'2'/);
  assert.match(rules, /match\s*\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;\s*\}/);

  // Pillar 3: isValidId path hardening
  assert.match(rules, /function\s+isValidId\(/);
  assert.match(rules, /isValidId\(userId\)/);

  // Pillar 6 & Email Verification: PII owner gate + verified email
  assert.match(rules, /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(rules, /allow\s+list:\s*if\s+false;/);

  // Pillar 2 & Red Team Shadow Update / Type / Size checks
  assert.match(rules, /function\s+isValidUserProfile\(/);
  assert.match(rules, /function\s+isValidLibraryState\(/);
  assert.match(rules, /data\.keys\(\)\.hasAll\(/);
  assert.match(rules, /data\.keys\(\)\.hasOnly\(/);
  assert.match(rules, /affectedKeys\(\)\.hasOnly\(/);

  // Pillar 12 & 13: Immutable owner & server timestamps
  assert.match(rules, /incoming\(\)\.createdAt\s*==\s*request\.time/);
  assert.match(rules, /incoming\(\)\.updatedAt\s*==\s*request\.time/);
  assert.match(rules, /incoming\(\)\.createdAt\s*==\s*existing\(\)\.createdAt/);

  // Every collection path in blueprint must have a match block in rules
  assert.ok(blueprint.firestore['/users/{userId}']);
  assert.ok(blueprint.firestore['/users/{userId}/library/{docId}']);
  assert.match(rules, /match\s+\/users\/\{userId\}/);
  assert.match(rules, /match\s+\/library\/\{docId\}/);
});
