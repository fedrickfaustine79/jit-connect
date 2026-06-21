/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import AppLogo from '../assets/images/logo.png';

interface JITLogoProps {
  className?: string;
  size?: number; // width and height in px
  showText?: boolean;
  light?: boolean; // if true, text underneath is colored light/white; if false, dark brand navy
}

export default function JITLogo({ className = '', size = 120, showText = true, light = true }: JITLogoProps) {
  return (
    <div className={`flex flex-col items-center justify-center ${className}`} id="jit-logo-container">
      <img
        src={AppLogo}
        width={size}
        height={size}
        alt="JIT Connect"
        className="transition-transform duration-300 hover:scale-[1.03]"
        id="jit-logo-svg"
        draggable={false}
      />
      {showText && (
        <span className={`mt-2 text-xl font-bold tracking-wider uppercase ${light ? 'text-white' : 'text-brand-navy'}`} id="jit-brand-label">
          Connect
        </span>
      )}
    </div>
  );
}

