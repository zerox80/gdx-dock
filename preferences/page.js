// SPDX-License-Identifier: MIT
import {_} from '../core/i18n.js';
import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';
import {ACCENTS} from '../core/accent.js';

// The bounds come from the schema, so the row and the setting cannot drift apart.
function spinRow(settings, key, title, subtitle, step, page) {
    const [, [lower, upper]] = settings.settings_schema.get_key(key).get_range().recursiveUnpack();
    const row = new Adw.SpinRow({title, subtitle,
        adjustment: new Gtk.Adjustment({lower, upper, step_increment: step, page_increment: page})});
    settings.bind(key, row, 'value', Gio.SettingsBindFlags.DEFAULT);
    return row;
}

// A global shortcut needs a modifier; a plain letter would block typing everywhere.
function isGlobalShortcut(accelerator) {
    const [valid, key, modifiers] = Gtk.accelerator_parse(accelerator);
    return valid && key !== 0 && modifiers !== 0;
}

export function buildPreferences(window, settings) {
    const handlers = [];
    window.connect('close-request', () => {
        for (const id of handlers)
            settings.disconnect(id);
        return false;
    });

    const page = new Adw.PreferencesPage({title: 'GDX Dock', icon_name: 'view-app-grid-symbolic'});
    const look = new Adw.PreferencesGroup({title: _('Appearance'),
        description: _('Changes apply immediately.')});
    look.add(spinRow(settings, 'icon-size', _('Icon size'), _('Small to large'), 2, 4));
    look.add(spinRow(settings, 'text-scale', _('Text size'), _('Percent of the default size'), 5, 10));
    look.add(spinRow(settings, 'system-icon-size', _('System icon size'),
        _('Wi-Fi, sound, battery and other status icons'), 2, 4));
    look.add(spinRow(settings, 'opacity', _('Opacity'), _('Percent'), 1, 5));
    const accentNames = {mint: _('Mint'), lilac: _('Lilac'), blue: _('Blue')};
    const accent = new Adw.ComboRow({title: _('Accent color'),
        model: Gtk.StringList.new(ACCENTS.map(name => accentNames[name]))});
    const syncAccent = () => {
        accent.selected = Math.max(0, ACCENTS.indexOf(settings.get_string('accent')));
    };
    syncAccent();
    accent.connect('notify::selected', () => settings.set_string('accent', ACCENTS[accent.selected]));
    handlers.push(settings.connect('changed::accent', syncAccent));
    look.add(accent);
    page.add(look);

    const behavior = new Adw.PreferencesGroup({title: _('Behavior')});
    for (const [key, title, subtitle] of [
        ['show-workspaces', _('Show workspaces'), _('Switch workspaces beside the launcher')],
        ['show-in-fullscreen', _('Always visible'), _('Show the dock over fullscreen windows')],
        ['click-to-minimize', _('Click to minimize'), _('When a single window is already focused')],
        ['animate', _('Animations'), _('Raise app icons on hover')],
    ]) {
        const row = new Adw.SwitchRow({title, subtitle});
        settings.bind(key, row, 'active', Gio.SettingsBindFlags.DEFAULT);
        behavior.add(row);
    }
    page.add(behavior);
    const keys = new Adw.PreferencesGroup({title: _('Keyboard and mouse'),
        description: _('Right-click: app menu. Middle-click: new window. Scroll: switch windows.')});
    keys.add(new Adw.ActionRow({title: _('Super key: app search'),
        subtitle: _('Press Super to toggle search. Super + W opens the GNOME overview by default.')}));
    for (const [key, title] of [
        ['open-launcher', _('Additional search shortcut')],
        ['gdx-toggle-overview', _('Overview shortcut')],
    ]) {
        const shortcut = new Adw.EntryRow({title, show_apply_button: true});
        // Extra accelerators set with dconf stay visible, separated by spaces.
        const syncShortcut = () => {
            const text = settings.get_strv(key).join(' ');
            if (shortcut.text !== text)
                shortcut.text = text;
            shortcut.remove_css_class('error');
        };
        syncShortcut();
        handlers.push(settings.connect(`changed::${key}`, syncShortcut));
        shortcut.connect('apply', () => {
            const accelerators = shortcut.text.split(/\s+/).filter(Boolean);
            if (accelerators.every(isGlobalShortcut)) {
                shortcut.remove_css_class('error');
                settings.set_strv(key, accelerators);
            } else {
                shortcut.add_css_class('error');
            }
        });
        keys.add(shortcut);
    }
    const shortcutHelp =
        _('Example: &lt;Super&gt;w. Leave blank to disable the shortcut. Super alone always opens app search.');
    keys.add(new Adw.ActionRow({title: _('Custom shortcuts'), subtitle: shortcutHelp}));
    page.add(keys);
    window.add(page);
}
