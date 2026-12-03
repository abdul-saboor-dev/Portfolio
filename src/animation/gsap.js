import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
// The portfolio has one measured pinned scene. Its viewport controller refreshes
// for genuine geometry changes, so browser-toolbar height changes stay inert.
if (typeof window !== 'undefined')
  ScrollTrigger.config({ autoRefreshEvents: 'visibilitychange,DOMContentLoaded,load' });

export { gsap, ScrollTrigger };
