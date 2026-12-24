# Product

## Register

brand

## Users

Whoever lands on Mike's personal link: other devs, potential freelance collaborators, friends. They're here out of curiosity, not to evaluate a CV. The job to be done is "get who this guy is in 30 seconds and leave grinning."

## Product Purpose

Michal "Mike" Pšenčík's personal site (github.com/thatmike1). Explicitly NOT a job-hunting portfolio and not a client pitch. The brief in his own words: "this is me and i make cool shit and i like doing it." Success = a visitor plays with the page, reads two project blurbs, and remembers the site.

The public address is `https://thatmike1.dev`, with `/hire` for recruiters. The former `thatmike1.portfolio.ssscribe.app` hostname is retained as a permanent redirect so links in sent applications and CVs continue to work.

## Brand Personality

Hand-built, playful, stubborn. The voice matches his GitHub bio: "product engineer. give me enough time and i'll make anything work." Confident, with a wink, never a hedge (the old "sometimes it works and sometimes it doesn't... probably" line was dropped in December 2026 because it read as self-doubt to hiring readers). All-lowercase copy (matches his commit style and bio), honest to a fault (an abandoned project is labeled abandoned), specifics over adjectives.

## Anti-references

- Dark terminal-themed dev portfolios (matrix green, monospace everything, fake CLI)
- CV-shaped portfolios: skills bars, "passionate about clean code," testimonial carousels
- Template identical-card project grids with icon + title + description
- Corporate SaaS landing language of any kind

## Design Principles

1. **Practice what you preach.** The site itself must be a "cool thing he made": the first screen is a working act, the red pen. Scripted agents write the clichés a portfolio usually opens with between the lines of his own words, his pen strikes each one and writes why, and the visitor can take the pen and cross out anything, his words included (he puts those back). The margin beside it is his real tools in miniature: agents stopping to ask him something (beadside) and a five-hour meter draining (tally). The first thing beside it is a question for the visitor, "what brings you here?", and its answers take them there. The edges between the sections are strings that bend as you scroll. The falling-sand toy that used to be the hero lives on as powder lab's live example.
2. **His words, not marketing words.** Copy is lowercase, first-person, concrete. Real numbers, real tricks ("the noita trick"), real admissions.
3. **Colour with commitment.** Every project is a flat block of its own colour, bright on the bright page (the default) and deep on the dark one. Raspberry is the pen: the strings, the underline, the links, never a flat surface. Cobalt and yellow belong to buzz and mean a question. Not a safe dev-blue page, not a terminal look, and dark is the same colours with the lights off.
4. **Specifics are the flex.** Every project blurb names one genuinely clever implementation detail instead of three adjectives.
5. **Honesty included.** Day-job work is NDA-bound, so it's one sentence without names. Abandoned projects say so. Every number on the page is read off the project and dated, and every screenshot and toy runs on invented data.

## Accessibility & Inclusion

- WCAG AA contrast minimum everywhere (body ≥4.5:1)
- The act on the first screen is decorative: the headline, lede and doors are real text in the HTML, the agents' drafts are hidden from assistive tech with a readable record of the rulings beside them, and the pen, the question for the visitor and the agents' questions are real buttons and links
- Full prefers-reduced-motion alternative: nothing types or moves; the first screen is a still, marked-up proof whose pen and questions still work, the strings are straight lines, and the sand never runs by itself
- No sound ever starts by itself; the two things that play (barkestra's film and the beat on breakbeat loom's tile) start on a press and show their stop the whole time
- Touch scrolling must not be hijacked by the canvas (touch-action: pan-y)
