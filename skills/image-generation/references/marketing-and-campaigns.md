# Marketing and campaigns: brief, psychology, platforms

Read for campaign, ad or social-post images that must move a person to act. Product shots and mockups live in `product-and-marketing.md`; OG/social-card web delivery in `web-assets.md`.

## Evidence caveats (honesty)

- Psychology is a heuristic, not a guarantee: effects are context-dependent and vary by audience. Design for clarity first.
- Platform specs drift: verify the destination's current spec at build time and record the number used.
- Colour psychology is contested: use colour for recognition, contrast and hierarchy — not "red = urgency".
- Fake reviews/testimonials, fabricated urgency or scarcity, and misleading claims are prohibited (FTC rule banning fake reviews, 2024; dark-pattern enforcement). Disclose AI-generated ads where required.

## Campaign brief (one message, ≤8 questions)

1. Goal + success action/metric (awareness, traffic, signup, sale).
2. Audience/segment and where they will see it (feed, story, thumbnail), familiarity with the brand.
3. Channel + placement + ratio + final pixel size + file limit.
4. Offer/message: one sentence, one CTA, destination URL.
5. Tone/emotion: one target feeling and one thing to avoid.
6. Brand: logo lockup/clear space, palette roles, type — or "no brand constraints".
7. Mandatory text/legal: disclaimer, claim qualification, locale(s), AI/render disclosure if needed.
8. Truth/rights: substantiation for claims, real product vs render, likeness/UGC permission, third-party marks.

## Psychology → visual decision

| Principle | Visual decision |
| --- | --- |
| 1–2 s hook | One high-contrast focal point; unexpected but relevant juxtaposition (moderate pattern interrupt). Eye-tracking supports ~1 s to grab attention; "3 seconds" is a heuristic, not a hard threshold |
| One message | Single headline (2–7 words) + one subject/benefit; cut secondary offers |
| Visual hierarchy | One dominant entry point, one secondary element, quiet negative space; eye path leads to brand/CTA (F/Z scanning is a web/content heuristic; for a still image make reading order obvious) |
| Emotion / faces | Person using the product; gaze and body toward product/offer; authentic expression; emotion must fit the claim |
| Colour | Recognition, contrast and hierarchy; brand roles; verify WCAG contrast; no guaranteed meaning code |
| Social proof | Substantiated reviews/UGC/numbers only; never fake or AI-invented testimonials |
| Scarcity / urgency | Only genuine deadlines/stock; meta-analytic evidence is mixed; fabricated countdowns are dark patterns |
| Anchoring | Truthful reference prices ("was" price) only; don't assume loss framing wins |
| Storytelling | One character, one action, one implied next beat; recurring characters aid campaign recognition |
| Pattern interrupt | Moderate/contextual surprise; extreme mismatch annoys and triggers avoidance |

## Frameworks → visuals

- **AIDA**: Attention = disruptive focal image; Interest = product/use context; Desire = depicted benefit/feeling; Action = obvious next step.
- **PAS**: Problem = recognizable frustration; Agitate = visible cost (truthful, not fear-mongering); Solution = product resolving it + CTA.
- **FAB**: Feature visible (detail/close-up), Advantage shown (what it enables), Benefit as human outcome/headline.
- **Hook → benefit → proof → CTA**: the static-post skeleton.

A static image must convey: one message, the benefit/outcome (not just the object), a proof or believability cue, the brand mark/lockup, and a CTA where advertising allows it (most platforms render their own CTA button — do not duplicate or clutter).

## Text in image

- One short headline (2–7 words) + optional support line; no paragraphs.
- Contrast: ≥4.5:1 for normal text, ≥3:1 for large text; add a scrim, solid plate or quiet band over busy imagery.
- Legibility at thumbnail size — judge at feed size, not full resolution.
- Safe zones: keep type, logo and critical content inside each placement's non-UI area (table below).
- Baked-in vs overlay/HTML text: baked pixels cannot be translated, reflowed or edited and are invisible to screen readers/SEO unless duplicated in alt text; generated lettering is unreliable — set real type in the project. For self-contained social files bake text, keep copy in alt text and keep a layered master for locales.

## Creative testing and iteration

- One variable at a time: baseline + single delta + written hypothesis/metric.
- Isolate roughly in order of impact: format → concept/hook → offer/proof → image treatment → copy.
- Never change image and headline together; judge at thumbnail size; keep a `contact_sheet.py` of variants.
- Ratio variants only after the concept is chosen; recompose per ratio (never stretch, never blind centre-crop).

## Key visual system

- **Fixed**: logo/lockup + clear space, brand colours/contrast, typography roles, distinctive brand asset (character, product, shape, pattern), tone, legal line placement.
- **Movable**: crop, subject scale/position, copy band, background plate, detail — recomposed per placement.
- Keep a layered master; list every size before starting; one crop per layout band, not a new idea per width.
- Consistent distinctive assets correlate with stronger brand effects (IPA/System1 Compound Creativity) — treat as disciplined craft, not a numeric guarantee.

## Platform specs (verify at build time)

| Placement | Ratio / pixels | Notes |
| --- | --- | --- |
| Instagram feed | 1:1 1080×1080; 4:5 1080×1350 | Meta Ads recommends larger uploads (e.g. 1440×1800); check current guide |
| IG/FB Stories and Reels | 9:16 1080×1920 | Safe area ~top 14% / bottom 35% / sides 6% (organic Stories ~top/bottom 250 px) |
| Facebook feed | 1:1 / 4:5; link 1.91:1 1200×628 | Minimal text; check current upload size |
| X | 16:9 1200×675; link 1.91:1 1200×628 | ~5 MB PNG/JPEG |
| LinkedIn | 1.91:1 1200×628; 1:1 1200×1200; 4:5 720×900 | ~5 MB, alt-text field |
| TikTok | 9:16 1080×1920 | In-feed margins ~top 240 px / bottom 660 px / sides 120 px; check Ads Manager |
| YouTube thumbnail | 16:9 1280×720 (help recommends 3840×2160, min 640 px wide) | Keep content off the bottom-right timestamp zone |
| Pinterest | 2:3 1000×1500 | Some formats cap overlay at ~10 words |
| OG / link card | 1.91:1 1200×630 | Keep critical content inside ~1000×500 safe area |

Text-overlay caps vary (Meta retired the old 20% rule): judge legibility and safe zones and preview in the placement.

## Do / Don't and ethics

- Do: one message, benefit-led, blurred-thumbnail legible, real product or labelled render, substantiated proof, accessible alt text (+ `og:image:alt`), consistent brand assets.
- Don't: fabricated reviews or claims, fake countdowns/scarcity, disguised ads, stock-cliché people, baked generated lettering, third-party marks, unlicensed likeness/UGC.
- See also: product shots/mockups → `product-and-marketing.md`; OG/web delivery → `web-assets.md`; weight/format → `optimization.md`; brand discovery → `brand-and-logo.md`; style vocabulary → `styles-and-direction.md`.
