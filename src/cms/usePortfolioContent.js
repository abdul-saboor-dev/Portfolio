import { useEffect, useRef, useState } from 'react';
import { portfolioRepository } from './repository.js';
import { FALLBACK_CONTENT, validatePortfolioContent } from './validation.js';

const initialState = {
  status: 'loading',
  content: FALLBACK_CONTENT,
  issues: [],
  error: null,
};

export function usePortfolioContent() {
  const [state, setState] = useState(initialState);
  const previousContent = useRef(FALLBACK_CONTENT);

  useEffect(() => {
    let active = true;
    if (window.__PORTFOLIO_PREVIEW__) {
      const refresh = async () => {
        try {
          const response = await fetch('/api/draft-mode/content', {
            credentials: 'same-origin',
            cache: 'no-store',
          });
          if (!response.ok)
            throw new Error(`Preview content request failed (${response.status}).`);
          const { stegaClean } = await import('@sanity/client/stega');
          const { content, issues } = validatePortfolioContent(
            stegaClean(await response.json()),
          );
          if (active)
            setState({
              status: issues.length ? 'partial' : 'ready',
              content,
              issues,
              error: null,
            });
        } catch (error) {
          if (active)
            setState((previous) => ({
              ...previous,
              status: 'error',
              error: { message: error.message },
            }));
        }
      };
      window.addEventListener('portfolio:preview-refresh', refresh);
      void refresh();
      return () => {
        active = false;
        window.removeEventListener('portfolio:preview-refresh', refresh);
      };
    }
    portfolioRepository.getContent().then((result) => {
      if (active) setState(result);
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (state.status === 'ready' || state.status === 'partial') {
      const collections = ['education', 'skills', 'projects', 'creativeWork'];
      const structureChanged = collections.some(
        (key) =>
          state.content[key].map((item) => item._id).join('|') !==
          previousContent.current[key].map((item) => item._id).join('|'),
      );
      const projectStructureChanged = ['projects', 'creativeWork'].some(
        (key) =>
          state.content[key].map((item) => item._id).join('|') !==
          previousContent.current[key].map((item) => item._id).join('|'),
      );
      const otherStructureChanged = ['education', 'skills'].some(
        (key) =>
          state.content[key].map((item) => item._id).join('|') !==
          previousContent.current[key].map((item) => item._id).join('|'),
      );
      previousContent.current = state.content;
      requestAnimationFrame(() =>
        window.dispatchEvent(
          new CustomEvent('portfolio:content-updated', {
            detail: { structureChanged, projectStructureChanged, otherStructureChanged },
          }),
        ),
      );
    }
  }, [state.content, state.status]);

  return state;
}
