// SPDX-License-Identifier: MIT
import St from 'gi://St';

export function scaleFactor() {
    return St.ThemeContext.get_for_stage(global.stage).scale_factor;
}
