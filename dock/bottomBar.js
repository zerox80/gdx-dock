// SPDX-License-Identifier: MIT
import Clutter from 'gi://Clutter';
import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {setAccent} from '../core/accent.js';
import {Disposables} from '../core/disposables.js';
import {scaleFactor} from '../core/scale.js';
import {Scheduler} from '../core/scheduler.js';
import {AppStrip} from './appStrip.js';
import {Workspaces} from './workspaces.js';
import {Launcher} from '../search/launcher.js';
import {barGeometry, stripWidth} from './geometry.js';

export class BottomBar {
    constructor(extension, settings, catalog) {
        this.settings = settings;
        this._scope = new Disposables();
        this._scheduler = this._scope.own(new Scheduler());
        this.actor = new St.Widget({name: 'gdx-dock', style_class: 'gdx-bar',
            layout_manager: new Clutter.FixedLayout(), reactive: false});
        this.left = new St.BoxLayout({style_class: 'gdx-left gdx-surface',
            y_align: Clutter.ActorAlign.CENTER});
        this.center = new St.Bin({x_expand: true, y_align: Clutter.ActorAlign.CENTER});
        this.right = new St.BoxLayout({style_class: 'gdx-right',
            y_align: Clutter.ActorAlign.CENTER});
        this.actor.add_child(this.left);
        this.actor.add_child(this.center);
        this.actor.add_child(this.right);

        this.launcher = this._scope.own(new Launcher(extension, settings, catalog));
        this.left.add_child(this.launcher.button.container);
        this.workspaces = this._scope.own(new Workspaces(settings));
        this.left.add_child(this.workspaces.actor);
        this.strip = this._scope.own(new AppStrip(catalog, settings));
        this.center.set_child(this.strip.actor);
        this._scope.connect(Main.layoutManager, 'monitors-changed', () => this.layout());
        this._scope.connect(St.ThemeContext.get_for_stage(global.stage), 'notify::scale-factor',
            () => this.layout());
        for (const key of ['opacity', 'accent'])
            this._scope.connect(settings, `changed::${key}`, () => this.applyStyle());
        this._scope.connect(settings, 'changed::show-in-fullscreen', () => {
            if (this._mounted)
                this._track();
        });
        // Other settings change the size of the left, right or app boxes and
        // reach layout() through their allocation handlers below.
        this._scope.connect(settings, 'changed::icon-size', () => this.layout());
        for (const actor of [this.left, this.right, this.strip.box]) {
            this._scope.connect(actor, 'notify::allocation', () =>
                this._scheduler.schedule('layout', 0, () => this.layout()));
        }
        this._scope.add(catalog.subscribe(() => this.layout()));
        this._scope.connect(Main.overview, 'showing', () => this.strip.tooltip.hide());
        this.applyStyle();
    }

    get scale() {
        return scaleFactor();
    }

    applyStyle() {
        const opacity = this.settings.get_int('opacity') / 100;
        this.actor.set_style(`background-color: rgba(23, 27, 35, ${opacity});`);
        const accent = this.settings.get_string('accent');
        for (const actor of [this.actor, this.launcher.button.menu.actor])
            setAccent(actor, accent);
    }

    mount() {
        Main.layoutManager.addChrome(this.actor, {affectsStruts: true,
            trackFullscreen: !this.settings.get_boolean('show-in-fullscreen')});
        this._mounted = true;
        Main.ctrlAltTabManager.addGroup(this.actor, 'GDX Dock', 'view-app-grid-symbolic');
        this._scope.add(() => Main.ctrlAltTabManager.removeGroup(this.actor));
        this.layout();
    }

    _track() {
        const permanent = this.settings.get_boolean('show-in-fullscreen');
        Main.layoutManager.untrackChrome(this.actor);
        Main.layoutManager.trackChrome(this.actor, {affectsStruts: true,
            trackFullscreen: !permanent});
        // GNOME does not reset visibility when fullscreen tracking is turned off.
        if (permanent)
            this.actor.show();
    }

    layout() {
        const monitor = Main.layoutManager.primaryMonitor;
        if (!monitor)
            return;
        const scale = this.scale;
        this.actor.set_width(monitor.width);
        // Text and icons placed between two pixels are drawn blurred, so every
        // measured size is rounded up to whole pixels before it positions anything.
        const [left, right, natural] = [this.left, this.right, this.strip.box]
            .map(actor => Math.ceil(actor.get_preferred_width(-1)[1]));
        const width = Math.round(stripWidth(monitor.width, left, right, natural + 20 * scale, scale));
        this.strip.actor.width = width;
        const leftHeight = Math.ceil(this.left.get_preferred_height(left)[1]);
        const rightHeight = Math.ceil(this.right.get_preferred_height(right)[1]);
        const centerHeight = Math.ceil(this.strip.actor.get_preferred_height(width)[1]);
        const geometry = barGeometry(monitor, this.settings.get_int('icon-size'), scale,
            Math.max(leftHeight, rightHeight, centerHeight));
        this.actor.set_position(geometry.x, geometry.y);
        this.actor.set_size(geometry.width, geometry.height);
        this.left.set_position(12 * scale, Math.round((geometry.height - leftHeight) / 2));
        this.right.set_position(geometry.width - right - 12 * scale,
            Math.round((geometry.height - rightHeight) / 2));
        const centerX = Math.max(left + 24 * scale,
            Math.min((geometry.width - width) / 2, geometry.width - right - 24 * scale - width));
        this.center.set_position(Math.round(centerX), Math.round((geometry.height - centerHeight) / 2));
        this.center.set_size(width, centerHeight);
    }

    destroy() {
        this._scope.destroy();
        if (this._mounted)
            Main.layoutManager.removeChrome(this.actor);
        this.actor.destroy();
    }
}
