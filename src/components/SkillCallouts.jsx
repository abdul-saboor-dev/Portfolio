import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from '../animation/gsap.js';

const clamp = (value, minimum, maximum) =>
  Math.min(Math.max(value, minimum), Math.max(minimum, maximum));

const intersection = (a, b) =>
  Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

function placeCallout(stage, icon, label) {
  const stageRect = stage.getBoundingClientRect();
  const iconRect = icon.getBoundingClientRect();
  const labelWidth = label.offsetWidth;
  const labelHeight = label.offsetHeight;
  const header = document.querySelector('.hero-navigation');
  const headerBottom = header?.getBoundingClientRect().bottom ?? 0;
  const safe = {
    left: Math.max(stageRect.left + 10, 10),
    right: Math.min(stageRect.right - 10, innerWidth - 10),
    top: Math.max(stageRect.top + 10, headerBottom + 12),
    bottom: Math.min(stageRect.bottom - 10, innerHeight - 10),
  };
  const cx = (iconRect.left + iconRect.right) / 2;
  const cy = (iconRect.top + iconRect.bottom) / 2;
  const gap = innerWidth <= 600 ? 22 : 40;
  const spaces = [
    { x: iconRect.right + gap, y: cy - labelHeight / 2 },
    { x: iconRect.left - gap - labelWidth, y: cy - labelHeight / 2 },
    { x: iconRect.right + gap, y: iconRect.top - gap - labelHeight },
    { x: iconRect.left - gap - labelWidth, y: iconRect.top - gap - labelHeight },
    { x: iconRect.right + gap, y: iconRect.bottom + gap },
    { x: iconRect.left - gap - labelWidth, y: iconRect.bottom + gap },
    { x: cx - labelWidth / 2, y: iconRect.top - gap - labelHeight },
    { x: cx - labelWidth / 2, y: iconRect.bottom + gap },
  ];
  const obstacles = [
    stage.querySelector('[data-skills-copy]'),
    ...stage.querySelectorAll('[data-skill-index]'),
  ]
    .filter((element) => element && element !== icon)
    .map((element) => ({
      rect: element.getBoundingClientRect(),
      weight: element.hasAttribute('data-skill-index') ? 2 : 5,
    }));
  let best;
  for (const space of spaces) {
    const x = clamp(space.x, safe.left, safe.right - labelWidth);
    const y = clamp(space.y, safe.top, safe.bottom - labelHeight);
    const rect = {
      left: x,
      right: x + labelWidth,
      top: y,
      bottom: y + labelHeight,
    };
    const overlap = obstacles.reduce(
      (sum, obstacle) => sum + intersection(rect, obstacle.rect) * obstacle.weight,
      0,
    );
    const score =
      overlap +
      intersection(rect, iconRect) * 10 +
      (Math.abs(x - space.x) + Math.abs(y - space.y)) * 25 +
      Math.hypot(x + labelWidth / 2 - cx, y + labelHeight / 2 - cy) * 0.2;
    if (!best || score < best.score) best = { ...rect, score };
  }

  const targetX = clamp(cx, best.left, best.right);
  const targetY = clamp(cy, best.top, best.bottom);
  const dx = targetX - cx;
  const dy = targetY - cy;
  const length = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / length;
  const uy = dy / length;
  const startX = cx + ux * iconRect.width * 0.46;
  const startY = cy + uy * iconRect.height * 0.46;
  const endX = targetX - ux * 10;
  const endY = targetY - uy * 10;
  const travel = Math.hypot(endX - startX, endY - startY);
  const bend = Math.min(29, travel * 0.36) * (ux >= 0 ? 1 : -1);
  const c1x = startX + (endX - startX) * 0.34 - uy * bend;
  const c1y = startY + (endY - startY) * 0.34 + ux * bend;
  const tail = Math.min(20, travel * 0.3);
  const c2x = endX - ux * tail;
  const c2y = endY - uy * tail;
  const tangentLength = Math.hypot(endX - c2x, endY - c2y);
  const tx = tangentLength < 0.001 ? ux : (endX - c2x) / tangentLength;
  const ty = tangentLength < 0.001 ? uy : (endY - c2y) / tangentLength;
  const headLength = Math.min(8, Math.max(4, travel * 0.22));
  const wingBack = headLength * Math.cos(Math.PI / 6);
  const wingSpread = headLength * Math.sin(Math.PI / 6);
  const offsetX = stageRect.left;
  const offsetY = stageRect.top;
  const tipX = endX - offsetX;
  const tipY = endY - offsetY;
  return {
    arrow: `M ${tipX} ${tipY} L ${endX - tx * wingBack - ty * wingSpread - offsetX} ${endY - ty * wingBack + tx * wingSpread - offsetY} M ${tipX} ${tipY} L ${endX - tx * wingBack + ty * wingSpread - offsetX} ${endY - ty * wingBack - tx * wingSpread - offsetY}`,
    labelX: best.left - offsetX,
    labelY: best.top - offsetY,
    path: `M ${startX - offsetX} ${startY - offsetY} C ${c1x - offsetX} ${c1y - offsetY}, ${c2x - offsetX} ${c2y - offsetY}, ${endX - offsetX} ${endY - offsetY}`,
  };
}

function useSkillCallouts(stageRef, mounted) {
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(null);
  const [layoutVersion, setLayoutVersion] = useState(0);
  const labelRef = useRef(null);
  const pathRef = useRef(null);
  const headRef = useRef(null);
  const timelineRef = useRef(null);

  useEffect(() => {
    if (!mounted) return undefined;
    const stage = stageRef.current;
    if (!stage) return undefined;
    const sync = () => {
      const nextReady = stage.dataset.calloutsReady === 'true';
      setReady(nextReady);
      if (!nextReady) {
        timelineRef.current?.kill();
        setActive(null);
      }
    };
    const observer = new MutationObserver(sync);
    observer.observe(stage, {
      attributes: true,
      attributeFilter: ['data-callouts-ready'],
    });
    sync();
    return () => observer.disconnect();
  }, [stageRef, mounted]);

  useEffect(() => {
    if (!active) return undefined;
    const onResize = () => setLayoutVersion((value) => value + 1);
    const onOutside = (event) => {
      if (event.target.closest?.('[data-skill-id]')?.dataset.skillId !== active.id)
        timelineRef.current?.reverse();
    };
    window.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    document.fonts?.addEventListener('loadingdone', onResize);
    document.addEventListener('pointerdown', onOutside);
    return () => {
      window.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
      document.fonts?.removeEventListener('loadingdone', onResize);
      document.removeEventListener('pointerdown', onOutside);
    };
  }, [active]);

  useLayoutEffect(() => {
    if (!active || !ready) return undefined;
    const stage = stageRef.current;
    const icon = [...stage.querySelectorAll('[data-skill-id]')].find(
      (element) => element.dataset.skillId === active.id,
    );
    if (!icon) return undefined;
    const label = labelRef.current;
    const path = pathRef.current;
    const head = headRef.current;
    const geometry = placeCallout(stage, icon, label);
    label.style.left = `${geometry.labelX}px`;
    label.style.top = `${geometry.labelY}px`;
    path.setAttribute('d', geometry.path);
    head.setAttribute('d', geometry.arrow);
    const pathLength = path.getTotalLength();
    const headLength = head.getTotalLength();
    timelineRef.current?.kill();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    gsap.set(path, {
      strokeDasharray: pathLength,
      strokeDashoffset: reduced ? 0 : pathLength,
    });
    gsap.set(head, {
      strokeDasharray: headLength,
      strokeDashoffset: reduced ? 0 : headLength,
    });
    gsap.set(label, { opacity: reduced ? 1 : 0, y: reduced ? 0 : 4 });
    if (reduced) return undefined;
    const timeline = gsap.timeline({
      onReverseComplete: () =>
        setActive((current) => (current?.id === active.id ? null : current)),
    });
    timelineRef.current = timeline;
    timeline
      .to(path, { strokeDashoffset: 0, duration: 0.31, ease: 'power2.out' }, 0)
      .to(head, { strokeDashoffset: 0, duration: 0.14, ease: 'power2.out' }, 0.31)
      .to(label, { opacity: 1, y: 0, duration: 0.1, ease: 'power2.out' }, 0.35);
    return () => timeline.kill();
  }, [active, layoutVersion, ready, stageRef]);

  const open = (skill) => {
    if (!ready) return;
    setActive({ id: skill._id, name: skill.name });
  };
  const close = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) setActive(null);
    else timelineRef.current?.reverse();
  };

  return {
    active,
    close,
    open,
    ready,
    overlay: active ? (
      <div className="skills-callout" aria-hidden="true" data-skill-callout={active.id}>
        <svg className="skills-callout__line" aria-hidden="true">
          <path ref={pathRef} className="skills-callout__path" />
          <path ref={headRef} className="skills-callout__head" />
        </svg>
        <span ref={labelRef} className="skills-callout__label">
          {active.name}
        </span>
      </div>
    ) : null,
  };
}

export default useSkillCallouts;
