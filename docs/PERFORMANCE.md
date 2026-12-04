# Phase 10C performance notes

Measurements were taken in local Chromium against a production Vite build, with Contact visible and its crowd confirmed to be playing. They are diagnostic samples on one Windows machine, not a guarantee for physical low-end phones.

| Measure                                     |       Before |         After |
| ------------------------------------------- | -----------: | ------------: |
| Main JavaScript asset, uncompressed         |       714 KB |  About 692 KB |
| Initial CSS asset, uncompressed             |      84.5 KB | About 70.4 KB |
| Contact frame interval p95, normal CPU      |  About 50 ms |   About 17 ms |
| Contact frame interval p95, 4× CPU throttle | About 350 ms |  About 133 ms |
| Contact frame interval p95, 6× CPU throttle | About 900 ms |  About 267 ms |

The optional Project Window code and its styles now load only when needed. The crowd replaces individual GSAP walking tweens with one time-based ticker, caches each flipped sprite surface, caps pixel density, and suspends offscreen painting. A tested lower-frequency background layer did not produce a meaningful further improvement, so it was not retained. Gallery images from Sanity request bounded width variants while local fallback assets retain their original URLs and aspect ratios.

The 4× and 6× throttled crowd still misses a 60 fps target; its Canvas painting remains the principal measured bottleneck. The scene stays functional and time-based, but physical low-end device testing and mobile network profiling remain outstanding. The responsive gallery still mounts only nearby cards, so collection size does not increase per-frame card work. No user-facing performance mode was added.

Recheck these figures after significant changes to the sprite atlas, Canvas density, Studio integration, or project-media sizes. Use the browser Performance panel and confirm the crowd is actually playing before comparing frame intervals; an offscreen or paused canvas gives a misleadingly good result.
