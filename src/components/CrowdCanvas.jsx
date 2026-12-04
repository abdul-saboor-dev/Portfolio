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
    let running = false;
    let reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let ratio = 1;
    const people = [];
    const image = new Image();
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const drawPerson = (target, person, now) => {
      const distance =
        (((now * person.speed + person.offset) % person.span) + person.span) %
        person.span;
      person.x = person.direction > 0 ? -person.width + distance : width - distance;
      const stride = now * person.strideFrequency + person.phase;
      const bounce = ((1 + Math.sin(stride)) / 2) * person.bounce;
      const sway = Math.sin(stride * 0.5 + person.phase) * person.width * person.sway;
      target.drawImage(
        person.spriteCanvas,
        person.x + sway,
        person.restingY - bounce,
        person.width,
        person.height,
      );
    };

    const paint = () => {
      const now = performance.now() / 1000;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      for (const person of people) drawPerson(context, person, now);
    };

    const syncPlayback = () => {
      const bounds = region.getBoundingClientRect();
      const inView = bounds.bottom > 0 && bounds.top < window.innerHeight;
      const shouldRun =
        loaded &&
        !reduced &&
        inView &&
        stage.dataset.contactReveal === 'true' &&
        !document.hidden;
      if (shouldRun === running) return;
      running = shouldRun;
      region.dataset.crowdPlayback = running ? 'playing' : 'paused';
      if (running) gsap.ticker.add(paint);
      else {
        gsap.ticker.remove(paint);
        if (loaded && inView) paint();
      }
    };

    const resize = () => {
      const bounds = region.getBoundingClientRect();
      const nextWidth = Math.round(bounds.width);
      const nextHeight = Math.round(bounds.height);
      if (!nextWidth || !nextHeight || (nextWidth === width && nextHeight === height))
        return;
      const now = performance.now() / 1000;
      const previous = people.map((person) => ({
        ...person,
        progress:
          ((((now * person.speed + person.offset) % person.span) + person.span) %
            person.span) /
          person.span,
      }));
      width = nextWidth;
      height = nextHeight;
      ratio = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      people.length = 0;
      if (!loaded) return;

      const count = Math.min(72, Math.max(32, Math.round(width / 17)));
      const cellWidth = image.naturalWidth / COLUMNS;
      const cellHeight = image.naturalHeight / ROWS;
      for (let index = 0; index < count; index += 1) {
        const former = previous[index];
        const sprite = former?.sprite ?? SPRITES[Math.floor(random(0, SPRITES.length))];
        const layer = index % 3;
        const depth =
          former?.depth ?? Math.min(1, [0.62, 0.8, 0.98][layer] + random(-0.055, 0.055));
        const scale = Math.min((height / cellHeight) * 1.35, 2.1) * depth;
        const personHeight = cellHeight * scale;
        const restingY = Math.max(4, height - personHeight + 14 + depth * height * 0.055);
        const personWidth = cellWidth * scale;
        const span = width + personWidth;
        const lane = Math.floor(index / 3);
        const laneCount = Math.ceil((count - layer) / 3);
        const progress = former?.progress ?? (lane + random(0.15, 0.85)) / laneCount;
        const speed = former?.speed ?? random(0.82, 1.18) * (35 + depth * 32);
        const spriteCanvas = document.createElement('canvas');
        spriteCanvas.width = Math.ceil(personWidth * ratio);
        spriteCanvas.height = Math.ceil(personHeight * ratio);
        const spriteContext = spriteCanvas.getContext('2d');
        const direction = former?.direction ?? (Math.random() > 0.5 ? 1 : -1);
        if (direction < 0) spriteContext.setTransform(-1, 0, 0, 1, spriteCanvas.width, 0);
        spriteContext.drawImage(
          image,
          (sprite % COLUMNS) * cellWidth,
          Math.floor(sprite / COLUMNS) * cellHeight,
          cellWidth,
          cellHeight,
          0,
          0,
          spriteCanvas.width,
          spriteCanvas.height,
        );
        const person = {
          sprite,
          spriteCanvas,
          width: personWidth,
          height: personHeight,
          restingY,
          x: 0,
          direction,
          speed,
          span,
          offset: progress * span - now * speed,
          bounce: former?.bounce ?? Math.min(5, personHeight * random(0.012, 0.02)),
          strideFrequency:
            former?.strideFrequency ?? random(7.5, 10.5) * (0.85 + depth * 0.3),
          phase: former?.phase ?? random(0, Math.PI * 2),
          sway: former?.sway ?? random(0.001, 0.007),
          depth,
        };
        people.push(person);
      }
      people.sort((a, b) => a.depth - b.depth);
      paint();
      syncPlayback();
    };

    const observer = new IntersectionObserver(syncPlayback, { threshold: 0.01 });
    observer.observe(region);
    region.dataset.crowdPlayback = 'paused';
    const onStageVisibility = () => syncPlayback();
    const stageObserver = new MutationObserver(onStageVisibility);
    stageObserver.observe(stage, {
      attributes: true,
      attributeFilter: ['data-contact-reveal'],
    });
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(region);
    const onVisibility = () => syncPlayback();
    const onMotion = (event) => {
      reduced = event.matches;
      syncPlayback();
    };
    document.addEventListener('visibilitychange', onVisibility);
    motionQuery.addEventListener('change', onMotion);
    const loadFallback = () => {
      if (image.src !== new URL('/images/peeps/all-peeps.png', location.href).href) {
        image.src = '/images/peeps/all-peeps.png';
      } else {
        setFailed(true);
      }
    };
    image.onload = async () => {
      if (disposed) return;
      if (image.naturalWidth !== 2048 || image.naturalHeight !== 1290) {
        loadFallback();
        return;
      }
      try {
        await image.decode();
      } catch {
        if (!disposed) loadFallback();
        return;
      }
      if (disposed) return;
      loaded = true;
      width = 0;
      resize();
      region.dataset.crowdState = 'ready';
    };
    image.onerror = () => {
      if (disposed) return;
      loadFallback();
    };
    image.src = src;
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
      people.length = 0;
    };
  }, [src]);

  return (
    <div
      className="contact__crowd"
      ref={regionRef}
      data-crowd-state={failed ? 'unavailable' : 'loading'}
    >
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}
