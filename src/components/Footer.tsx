/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export default function Footer() {
  return (
    <footer className="w-full border-t border-brand-navy bg-brand-navy py-6 text-slate-300" id="jit-footer">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between px-6 md:flex-row">
        <div className="flex items-center space-x-2">
          {/* Miniature branding glyph */}
          <span className="text-sm font-semibold tracking-wider text-white uppercase">
            JIT <span className="text-brand-orange">Connect</span>
          </span>
          <span className="text-slate-500">|</span>
          <p className="text-xs text-slate-400">© 2026 Academic Portal. All Rights Reserved.</p>
        </div>
        <div className="mt-3 md:mt-0">
          <p className="text-center text-xs font-medium tracking-wide text-slate-300 transition-colors duration-200 hover:text-brand-orange">
            Designed by <span className="font-semibold text-white">Fedrick Faustine</span> and <span className="font-semibold text-white">Emmanuel Tyson</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
