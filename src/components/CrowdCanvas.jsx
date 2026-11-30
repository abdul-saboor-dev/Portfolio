import { useEffect, useRef, useState } from 'react';
import { gsap } from '../animation/gsap.js';

// Adapted from Skiper 39: https://skiper-ui.com/v1/skiper39
// Inspired by https://codepen.io/zadvorsky/pen/xxwbBQV
// Character illustrations: https://www.openpeeps.com/
// Skiper UI's free-use version requires attribution in the page footer.
const COLUMNS = 15;
const ROWS = 7;
const random = (min, max) => min + Math.random() * (max - min);

export default function CrowdCanvas() {
  const canvasRef = useRef(null);
  const regionRef = useRef(null);
  const motionRef = useRef(null);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const region = regionRef.current;
    const stage = region?.closest('.contact');
    const context = canvas?.getContext('2d');
    if (!canvas || !region || !stage || !context) return undefined;

    let disposed = false;
    let loaded = false;
    let requested = false;
    let inView = false;
    let running = false;
    let reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let pausedByUser = false;
    let width = 0;
    let height = 0;
    let ratio = 1;
    const people = [];
    const image = new Image();
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced)
      queueMicrotask(() => {
        if (!disposed) setReducedMotion(true);
      });

    const paint = () => {
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      for (const person of people) {
        context.save();
        context.translate(person.x + (person.direction < 0 ? person.width : 0), person.y);
        context.scale(person.direction, 1);
        context.drawImage(
          image,
          person.sourceX,
          person.sourceY,
          image.naturalWidth / COLUMNS,
          image.naturalHeight / ROWS,
          0,
          0,
          person.width,
          person.height,
        );
        context.restore();
      }
    };

    const syncPlayback = () => {
      const shouldRun =
        loaded &&
        inView &&
        stage.getAttribute('aria-hidden') === 'false' &&
        !document.hidden &&
        !pausedByUser &&
        !reduced;
      if (shouldRun === running) return;
      running = shouldRun;
      region.dataset.crowdPlayback = running ? 'playing' : 'paused';
      for (const person of people) {
        if (running) person.walk?.resume();
        else person.walk?.pause();
      }
      if (running) gsap.ticker.add(paint);
      else {
        gsap.ticker.remove(paint);
        paint();
      }
    };

    const makeWalk = (person, initialProgress = null) => {
      if (disposed) return;
      person.direction = Math.random() > 0.5 ? 1 : -1;
      person.x = person.direction > 0 ? -person.width : width;
      const endX = person.direction > 0 ? width : -person.width;
      const restingY = person.restingY;
      const walk = gsap.timeline({
        paused: true,
        onComplete: () => {
          if (disposed) return;
          person.walk = null;
          makeWalk(person);
          syncPlayback();
        },
      });
      walk.timeScale(random(0.5, 1.5));
      walk.to(person, { x: endX, duration: 10, ease: 'none' }, 0);
      walk.to(
        person,
        {
          y: restingY - Math.min(10, height * 0.035),
          duration: 0.25,
          yoyo: true,
          repeat: 40,
          ease: 'sine.inOut',
        },
        0,
      );
      person.walk = walk;
      if (initialProgress !== null) walk.progress(initialProgress);
      if (running) walk.play();
    };

    const resize = () => {
      const bounds = region.getBoundingClientRect();
      const nextWidth = Math.round(bounds.width);
      const nextHeight = Math.round(bounds.height);
      if (!nextWidth || !nextHeight || (nextWidth === width && nextHeight === height))
        return;
      width = nextWidth;
      height = nextHeight;
      ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      for (const person of people) person.walk?.kill();
      people.length = 0;
      if (!loaded) return;

      const count = Math.min(105, Math.max(24, Math.round(width / 15)));
      const cellWidth = image.naturalWidth / COLUMNS;
      const cellHeight = image.naturalHeight / ROWS;
      for (let index = 0; index < count; index += 1) {
        const sprite = Math.floor(random(0, COLUMNS * ROWS));
        const depth = random(0.58, 1);
        const scale = Math.min((height / cellHeight) * 0.9, 1.25) * depth;
        const personHeight = cellHeight * scale;
        const restingY = Math.max(0, height - personHeight - (1 - depth) * height * 0.28);
        const person = {
          sourceX: (sprite % COLUMNS) * cellWidth,
          sourceY: Math.floor(sprite / COLUMNS) * cellHeight,
          width: cellWidth * scale,
          height: personHeight,
          restingY,
          y: restingY,
          x: 0,
          direction: 1,
          walk: null,
        };
        people.push(person);
        makeWalk(person, (index + random(0.2, 0.8)) / count);
      }
      people.sort((a, b) => a.restingY + a.height - (b.restingY + b.height));
      paint();
      syncPlayback();
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        syncPlayback();
      },
      { threshold: 0.01 },
    );
    observer.observe(region);
    region.dataset.crowdPlayback = 'paused';
    const onStageVisibility = () => {
      if (stage.getAttribute('aria-hidden') === 'false' && !requested) {
        requested = true;
        image.src = '/images/peeps/all-peeps.png';
      }
      syncPlayback();
    };
    const stageObserver = new MutationObserver(onStageVisibility);
    stageObserver.observe(stage, {
      attributes: true,
      attributeFilter: ['aria-hidden'],
    });
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(region);
    const onVisibility = () => syncPlayback();
    const onMotion = (event) => {
      reduced = event.matches;
      setReducedMotion(reduced);
      syncPlayback();
    };
    document.addEventListener('visibilitychange', onVisibility);
    motionQuery.addEventListener('change', onMotion);
    motionRef.current = (value) => {
      pausedByUser = value;
      syncPlayback();
    };
    image.onload = () => {
      if (disposed) return;
      loaded = true;
      width = 0;
      resize();
    };
    image.onerror = () => {
      if (!disposed) setFailed(true);
    };
    onStageVisibility();

    return () => {
      disposed = true;
      image.onload = null;
      image.onerror = null;
      motionRef.current = null;
      observer.disconnect();
      stageObserver.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      motionQuery.removeEventListener('change', onMotion);
      gsap.ticker.remove(paint);
      for (const person of people) person.walk?.kill();
    };
  }, []);

  return (
    <div
      className="contact__crowd"
      ref={regionRef}
      data-crowd-state={failed ? 'unavailable' : paused ? 'paused' : 'ready'}
    >
      <canvas ref={canvasRef} aria-hidden="true" />
      {!failed && !reducedMotion && (
        <button
          className="contact__crowd-toggle"
          type="button"
          aria-label={paused ? 'Resume crowd animation' : 'Pause crowd animation'}
          aria-pressed={paused}
          onClick={() => {
            setPaused((value) => {
              motionRef.current?.(!value);
              return !value;
            });
          }}
        >
          {paused ? 'Play motion' : 'Pause motion'}
        </button>
      )}
    </div>
  );
}
