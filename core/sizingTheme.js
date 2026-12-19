// SPDX-License-Identifier: GPL-2.0-or-later
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import St from 'gi://St';
import {Disposables} from './disposables.js';
import {sizingStyles} from './sizing.js';

Gio._promisify(Gio.File.prototype, 'load_contents_async');
Gio._promisify(Gio.File.prototype, 'replace_contents_bytes_async', 'replace_contents_finish');
Gio._promisify(Gio.File.prototype, 'delete_async');

export class SizingTheme {
    constructor(extension, settings) {
        this._scope = new Disposables();
        this._settings = settings;
        this._stylesheet = extension.dir.get_child('stylesheet.css');
        this._file = Gio.File.new_for_path(GLib.build_filenamev([GLib.get_user_runtime_dir(),
            `gdx-dock-sizing-${GLib.uuid_string_random()}.css`]));
        this._context = St.ThemeContext.get_for_stage(global.stage);
        this._cancellable = new Gio.Cancellable();
        this._queue = Promise.resolve();
    }

    enable() {
        for (const key of ['text-scale', 'system-icon-size'])
            this._scope.connect(this._settings, `changed::${key}`, () => this.update());
        this._scope.connect(this._context, 'notify::theme', () => this.update());
        this.update();
    }

    update() {
        this._enqueue(() => this._update());
    }

    // File operations are asynchronous, so they run one after another.
    _enqueue(task) {
        this._queue = this._queue.then(task).catch(error => {
            if (!error.matches?.(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED))
                console.error(`[GDX Dock] Sizing: ${error.message}`);
        });
    }

    async _update() {
        if (this._cancellable.is_cancelled())
            return;
        if (this._source === undefined) {
            const [contents] = await this._stylesheet.load_contents_async(this._cancellable);
            this._source = new TextDecoder().decode(contents);
        }
        const css = sizingStyles(this._source, this._settings.get_int('text-scale'),
            this._settings.get_int('system-icon-size'));
        if (this._context.get_theme() === this._theme && css === this._css)
            return;
        if (css) {
            await this._file.replace_contents_bytes_async(new GLib.Bytes(new TextEncoder().encode(css)),
                null, false, Gio.FileCreateFlags.PRIVATE, this._cancellable);
        }
        this._unload();
        this._css = css;
        if (!css)
            return;
        this._theme = this._context.get_theme();
        this._theme.load_stylesheet(this._file);
    }

    _unload() {
        this._theme?.unload_stylesheet(this._file);
        this._theme = null;
    }

    destroy() {
        this._cancellable.cancel();
        this._scope.destroy();
        this._unload();
        // Queued after any cancelled write, so the file cannot reappear.
        this._enqueue(() => this._file.delete_async(GLib.PRIORITY_DEFAULT, null).catch(error => {
            if (!error.matches?.(Gio.IOErrorEnum, Gio.IOErrorEnum.NOT_FOUND))
                throw error;
        }));
    }
}
