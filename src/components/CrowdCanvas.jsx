import { useEffect, useRef, useState } from 'react';
import { gsap } from '../animation/gsap.js';

// Adapted from Skiper 39: https://skiper-ui.com/v1/skiper39
// Inspired by https://codepen.io/zadvorsky/pen/xxwbBQV
// Character illustrations: https://www.openpeeps.com/
// Skiper UI's free-use attribution is retained in README.md.
const COLUMNS = 15;
const ROWS = 7;
// Keep the supplied sheet intact; omit its exaggerated multi-eye variants.
const OMITTED_SPRITES = new Set([5, 16, 30, 31, 53, 58, 66, 67, 82, 84, 88, 89, 97, 100]);
const SPRITES = Array.from({ length: COLUMNS * ROWS }, (_, index) => index).filter(
  (index) => !OMITTED_SPRITES.has(index),
);
const random = (min, max) => min + Math.random() * (max - min);

export default function CrowdCanvas({ src = '/images/peeps/all-peeps.png' }) {
  const canvasRef = useRef(null);
  const regionRef = useRef(null);
  const [failed, setFailed] = useState(false);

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
    let animating = false;
    let reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let hiddenAt = 0;
    let hiddenTimes = [];
    let width = 0;
    let height = 0;
    let ratio = 1;
    const people = [];
    const image = new Image();
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const paint = () => {
      const now = performance.now() / 1000;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      for (const person of people) {
        const stride = now * person.strideFrequency + person.phase;
        const bounce = ((1 + Math.sin(stride)) / 2) * person.bounce;
        const sway = Math.sin(stride * 0.5 + person.phase) * person.sway;
        context.save();
        context.translate(
          person.x + (person.direction < 0 ? person.width : 0),
          person.restingY - bounce,
        );
        context.scale(person.direction, 1);
        context.translate(person.width / 2, person.height);
        context.rotate(sway);
        context.translate(-person.width / 2, -person.height);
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
      const shouldAnimate = loaded && !reduced;
      if (shouldAnimate !== animating) {
        animating = shouldAnimate;
        for (const person of people) {
          if (animating) person.walk?.resume();
          else person.walk?.pause();
        }
      }
      const shouldRun =
        shouldAnimate &&
        inView &&
        stage.dataset.contactReveal === 'true' &&
        !document.hidden;
      if (shouldRun === running) return;
      running = shouldRun;
      region.dataset.crowdPlayback = running ? 'playing' : 'paused';
      if (running) gsap.ticker.add(paint);
      else {
        gsap.ticker.remove(paint);
        paint();
      }
    };

    const makeWalk = (person, initialProgress) => {
      const startX = person.direction > 0 ? -person.width : width;
      const endX = person.direction > 0 ? width : -person.width;
      person.x = startX;
      const walk = gsap.to(person, {
        x: endX,
        duration: (width + person.width) / person.speed,
        ease: 'none',
        paused: true,
        repeat: -1,
        onRepeat: () => {
          if (!disposed) walk.timeScale(random(0.88, 1.12));
        },
      });
      person.walk = walk;
      walk.progress(initialProgress);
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
      animating = false;
      if (!loaded) return;

      const count = Math.min(105, Math.max(36, Math.round(width / 11)));
      const cellWidth = image.naturalWidth / COLUMNS;
      const cellHeight = image.naturalHeight / ROWS;
      for (let index = 0; index < count; index += 1) {
        const sprite = SPRITES[Math.floor(random(0, SPRITES.length))];
        const layer = index % 3;
        const depth = Math.min(1, [0.62, 0.8, 0.98][layer] + random(-0.055, 0.055));
        const scale = Math.min((height / cellHeight) * 1.35, 2.1) * depth;
        const personHeight = cellHeight * scale;
        const restingY = Math.max(4, height - personHeight + 14 + depth * height * 0.055);
        const person = {
          sourceX: (sprite % COLUMNS) * cellWidth,
          sourceY: Math.floor(sprite / COLUMNS) * cellHeight,
          width: cellWidth * scale,
          height: personHeight,
          restingY,
          x: 0,
          direction: Math.random() > 0.5 ? 1 : -1,
          speed: random(0.82, 1.18) * (35 + depth * 32),
          bounce: Math.min(5, personHeight * random(0.012, 0.02)),
          strideFrequency: random(7.5, 10.5) * (0.85 + depth * 0.3),
          phase: random(0, Math.PI * 2),
          sway: random(0.001, 0.007),
          depth,
          walk: null,
        };
        people.push(person);
        const lane = Math.floor(index / 3);
        const laneCount = Math.ceil((count - layer) / 3);
        makeWalk(person, (lane + random(0.15, 0.85)) / laneCount);
      }
      people.sort((a, b) => a.depth - b.depth);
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
      if (stage.dataset.contactReveal === 'true' && !requested) {
        requested = true;
        image.src = src;
      }
      syncPlayback();
    };
    const stageObserver = new MutationObserver(onStageVisibility);
    stageObserver.observe(stage, {
      attributes: true,
      attributeFilter: ['data-contact-reveal'],
    });
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(region);
    const onVisibility = () => {
      if (document.hidden) {
        hiddenAt = performance.now();
        hiddenTimes = people.map((person) => person.walk?.totalTime() ?? 0);
      } else if (hiddenAt) {
        const elapsed = (performance.now() - hiddenAt) / 1000;
        people.forEach((person, index) =>
          person.walk?.totalTime(hiddenTimes[index] + elapsed),
        );
        hiddenAt = 0;
        hiddenTimes = [];
      }
      syncPlayback();
    };
    const onMotion = (event) => {
      reduced = event.matches;
      syncPlayback();
    };
    document.addEventListener('visibilitychange', onVisibility);
    motionQuery.addEventListener('change', onMotion);
    image.onload = () => {
      if (disposed) return;
      if (image.naturalWidth !== 2048 || image.naturalHeight !== 1290) {
        if (image.src !== new URL('/images/peeps/all-peeps.png', location.href).href) {
          image.src = '/images/peeps/all-peeps.png';
          return;
        }
        setFailed(true);
        return;
      }
      loaded = true;
      width = 0;
      resize();
    };
    image.onerror = () => {
      if (disposed) return;
      if (image.src !== new URL('/images/peeps/all-peeps.png', location.href).href)
        image.src = '/images/peeps/all-peeps.png';
      else setFailed(true);
    };
    onStageVisibility();

    return () => {
      disposed = true;
      image.onload = null;
      image.onerror = null;
      observer.disconnect();
      stageObserver.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      motionQuery.removeEventListener('change', onMotion);
      gsap.ticker.remove(paint);
      for (const person of people) person.walk?.kill();
    };
  }, [src]);

  return (
    <div
      className="contact__crowd"
      ref={regionRef}
      data-crowd-state={failed ? 'unavailable' : 'ready'}
    >
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}
