import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { VERSION } from './version';

describe('Version', () => {
  it('hat vier Stellen', () => {
    expect(VERSION).toMatch(/^\d+\.\d+\.\d+\.\d+$/);
  });

  it('stimmt mit dem obersten Eintrag in CHANGELOG.md überein', () => {
    const log = readFileSync(new URL('../../CHANGELOG.md', import.meta.url), 'utf8');
    const erste = /^## (\d+\.\d+\.\d+\.\d+) /m.exec(log);
    expect(erste?.[1]).toBe(VERSION);
  });
});
