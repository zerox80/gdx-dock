// SPDX-License-Identifier: MIT
// The accent choices of the settings schema. tests/unit/accent.test.js keeps both in step.
export const ACCENTS = ['mint', 'lilac', 'blue'];

// Only an outdated accent class is removed, so an unchanged accent restyles nothing.
export function setAccent(actor, accent) {
    for (const name of ACCENTS) {
        if (name !== accent)
            actor.remove_style_class_name(`gdx-${name}`);
    }
    if (accent)
        actor.add_style_class_name(`gdx-${accent}`);
}
