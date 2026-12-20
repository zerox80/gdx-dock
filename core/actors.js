// SPDX-License-Identifier: MIT
import Clutter from 'gi://Clutter';

export function isRtl(actor) {
    return actor.get_text_direction() === Clutter.TextDirection.RTL;
}

// St can only add or remove a class, so a state that switches needs both calls.
export function setStyleClass(actor, name, enabled) {
    if (enabled)
        actor.add_style_class_name(name);
    else
        actor.remove_style_class_name(name);
}

export function setPseudoClass(actor, name, enabled) {
    if (enabled)
        actor.add_style_pseudo_class(name);
    else
        actor.remove_style_pseudo_class(name);
}
