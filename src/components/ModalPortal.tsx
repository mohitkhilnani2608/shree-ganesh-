import React from 'react';
import { createPortal } from 'react-dom';

/**
 * Renders fixed overlays directly onto document.body so parent animations,
 * transforms, or scroll containers can never offset modal centering away from
 * the center of the user's viewport.
 */
export const ModalPortal: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  if (typeof document === 'undefined') return null;
  return createPortal(children, document.body);
};
