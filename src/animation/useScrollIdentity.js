import { useLayoutEffect } from 'react';
import { createScrollIdentity } from './scrollIdentity.js';

export function useScrollIdentity(rootRef) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    let controller;
    let disposed = false;
    let pendingDestination;
    const dialog = root.querySelector('.hero-navigation__dialog');

    const start = () => {
      if (controller || disposed || root.dataset.entrance !== 'complete') return;
      if (dialog?.open) {
        dialog.addEventListener('close', start, { once: true });
        return;
      }
      controller = createScrollIdentity(root);
      if (pendingDestination && root.dataset.scrollIdentity === 'ready') {
        window.dispatchEvent(
          new CustomEvent('kinetic:navigate-section', {
            detail: { id: pendingDestination },
          }),
        );
        pendingDestination = undefined;
      }
    };

    const onEntranceComplete = () => start();
    const onEarlyNavigation = (event) => {
      if (!controller && event.detail?.id) pendingDestination = event.detail.id;
    };
    root.addEventListener('kinetic:entrance-complete', onEntranceComplete);
    window.addEventListener('kinetic:navigate-section', onEarlyNavigation);
    const refreshContent = (event) => {
      if (!event.detail?.structureChanged) return;
      controller?.destroy();
      controller = undefined;
      requestAnimationFrame(start);
    };
    window.addEventListener('portfolio:content-updated', refreshContent);
    root.dataset.scrollModule = 'ready';
    start();

    return () => {
      disposed = true;
      root.removeEventListener('kinetic:entrance-complete', onEntranceComplete);
      window.removeEventListener('kinetic:navigate-section', onEarlyNavigation);
      window.removeEventListener('portfolio:content-updated', refreshContent);
      dialog?.removeEventListener('close', start);
      controller?.destroy();
    };
  }, [rootRef]);
}
