// SPDX-License-Identifier: MIT
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ACCENTS} from '../../core/accent.js';

const schema = readFileSync(new URL('../../schemas/org.gnome.shell.extensions.gdx-dock.gschema.xml',
    import.meta.url), 'utf8');

test('accent names match the choices in the settings schema', () => {
    const key = schema.match(/<key name="accent"[\s\S]*?<\/key>/)[0];
    const choices = [...key.matchAll(/<choice value="([^"]+)"\/>/g)].map(match => match[1]);
    assert.deepEqual(choices, ACCENTS);
});
