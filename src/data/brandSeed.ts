/**
 * Brand research seed — captured 14 Dec 2026.
 *
 * Inserted into the database once, when a workspace is created, so the research
 * lives in the app (and stays editable) rather than in code.
 *
 * Evidence labels
 *   verified        — read directly from a public source on the capture date (or provided by the team)
 *   observation     — a reasonable reading of the public material, not a stated fact
 *   recommendation  — strategy, not fact
 *   unavailable     — could not be verified publicly
 *
 * Methods: public Instagram profile + latest ~40 posts per account (captions,
 * format, public like/comment/play counts) collected via an Apify scraper;
 * YouTube channel videos/shorts via an Apify scraper; websites and listing
 * pages via web fetch/search. No private analytics were accessed.
 */
import type { Brand, BrandProfile, BrandTokens, Evidence, ResearchSection } from '@/lib/types'

export const RESEARCH_DATE = '2026-12-14'

const SRC = {
  igLmp: 'https://www.instagram.com/lmpco.working.lounge/',
  igTbc: 'https://www.instagram.com/the.baroda.chronicles/',
  ytTbc: 'https://www.youtube.com/@TheBarodaChronicles',
  lmpSite: 'https://lmpcoworking.com',
  myhqKarelibaugh: 'https://www.myhq.in/vadodara/dedicated/coworking-space-in-karelibaugh',
  myhqAlkapuri: 'https://www.myhq.in/vadodara/dedicated/coworking-space-in-alkapuri',
  echai: 'https://echai.ventures/grid/vadodara/coworking-spaces',
  regus: 'https://www.regus.com/en/in/7378',
  kplexOfficeHub: 'https://www.office-hub.com/in/properties/rhino-circle-alkapuri-vadodara-gujarat-a0vQg00000NuZsHIAV',
  igOurVadodara: 'https://www.instagram.com/ourvadodara/',
  igBarodaMirror: 'https://www.instagram.com/barodamirror/',
}

type R = { section: ResearchSection; title: string; body: string; evidence: Evidence; source_label?: string; source_url?: string }

export interface BrandSeed {
  brand: Pick<Brand, 'name' | 'short_name' | 'slug' | 'tagline' | 'description' | 'logo_url' | 'instagram_url' | 'youtube_url' | 'website_url' | 'sort_order'> & { tokens: BrandTokens }
  profile: Pick<BrandProfile, 'overview' | 'identity' | 'social_strategy' | 'opportunities' | 'recommendations'>
  research: R[]
}

/* ==========================================================================
   BRAND A — LMP CO-WORKING LOUNGE
   ========================================================================== */
const lmp: BrandSeed = {
  brand: {
    name: 'LMP Co-working Lounge',
    short_name: 'LMP',
    slug: 'lmp',
    tagline: 'Designed for focus. Built for growth.',
    description: 'Co-working and managed offices in Karelibaug, Vadodara — private cabins, dedicated desks, team bays, meeting rooms and a podcast studio.',
    logo_url: '/brands/lmp-logo.png',
    instagram_url: SRC.igLmp,
    youtube_url: null,
    website_url: SRC.lmpSite,
    sort_order: 1,
    tokens: {
      primary: '#C77F72', secondary: '#183B78', ink: '#25282D', paper: '#F7F5F1', soft: '#F4E6E2',
      chart: '#2B56A6', displayFont: 'Instrument Serif', bodyFont: 'Inter Tight', texture: 'none',
    },
  },
  profile: {
    overview: {
      description:
        'LMP Co-working Lounge is a flexible workspace on the 3rd floor of Sun Enclave (B-wing), Karelibaug, Vadodara. It rents private cabins, dedicated and hot desks, open team bays and hourly meeting/conference rooms, and markets a soundproof podcast studio.',
      industry: 'Flexible workspace / co-working & managed offices (commercial real estate services)',
      services: [
        'Private cabins for professionals and small teams (a 7-seater cabin is currently being advertised)',
        'Dedicated desks and hot desks — day, monthly and hourly booking',
        'Bay 1 — 20-person open team space; Bay 2 — space for medium teams',
        'Meeting rooms and conference facilities, bookable by the hour',
        'Soundproof podcast recording studio',
        'Wi-Fi, refreshments, housekeeping, presentation equipment; 24/7 access for dedicated members',
      ],
      audience: [
        'Freelancers and remote workers in Vadodara who want to leave work-from-home',
        'Early-stage startups and founders (featured in the “LMP Ka Thappa” roast series)',
        'Small teams needing a cabin or bay without a long lease',
        'Content creators and media professionals (podcast studio)',
        'Corporate employees — the office-humour reels speak to salaried 9-to-5 workers',
      ],
      problems: [
        'Isolation and distraction of working from home',
        'Cost and commitment of a conventional office lease for a small team',
        'Needing a professional room for client meetings or recording a podcast by the hour',
      ],
      positioning:
        'A premium-but-relaxed, community-first co-working lounge in Karelibaug — “an office without the office drama” — positioned on comfort, focus, flexibility and value.',
      differentiators: [
        'Podcast studio (the website calls it Vadodara’s only soundproof one — LMP’s own claim, not independently verified)',
        'Personality-led social content: Hinglish office humour and a startup-roast series rather than plain listings',
        'East-Vadodara location (Karelibaug, near Fatehgunj) while most listed competitors cluster in Alkapuri',
        'Strong public rating on myHQ (4.7 from 39 reviews at capture)',
      ],
    },
    identity: {
      logoNotes:
        'A terracotta three-winged mark — one tall vertical block and two angled wings — carrying the letters L, M and P in white, with a white steam-like “S” curve on the top block. Below, a heavy navy wordmark “CO-WORKING / LOUNGE” sits on a line drawing of a long shared table with a seated person at each end: the logo literally depicts people working together.',
      palette: [
        { name: 'Terracotta', hex: '#C77F72', role: 'Primary brand colour (logo mark)', source: 'Supplied palette; logo pixels measure ≈ #CA8379' },
        { name: 'Deep Navy', hex: '#183B78', role: 'Wordmark, headings, trust', source: 'Supplied palette; logo wordmark measures ≈ #143BA8 (brighter royal blue)' },
        { name: 'Warm Ivory', hex: '#F7F5F1', role: 'Backgrounds', source: 'Supplied palette' },
        { name: 'Charcoal', hex: '#25282D', role: 'Body text', source: 'Supplied palette' },
        { name: 'Muted Grey', hex: '#777777', role: 'Secondary text (large sizes only on ivory)', source: 'Supplied palette' },
        { name: 'Soft Border', hex: '#E9E3DC', role: 'Dividers, card borders', source: 'Supplied palette' },
        { name: 'White', hex: '#FFFFFF', role: 'Cards, logo knock-out', source: 'Supplied palette' },
      ],
      typography: {
        display: 'Instrument Serif (or a similar high-contrast serif) for editorial headlines',
        body: 'Inter Tight / a geometric grotesk; the logo wordmark is a heavy grotesk — use bold weights for short labels',
        notes: 'Keep the heavy navy grotesk for location/price callouts so creatives echo the wordmark; pair with a serif for “lifestyle” lines.',
      },
      visualDirection: [
        'Warm, daylight interiors; people mid-work rather than empty rooms',
        'Terracotta + navy accents on ivory; avoid neon/trend colours that fight the mark',
        'Show the shared-table idea from the logo: two people, one table, community',
        'Consistent location lock-up: “📍 LMP Co-working Lounge, Karelibaug, Vadodara”',
      ],
      personality: ['Friendly', 'Playful', 'Professional underneath', 'Community-minded', 'Local'],
      tone: ['Hinglish office humour in reels', 'Warm, aspirational English in static posts', 'Direct offers: “DM for a free trial”, “Comment ROAST for a free tour”'],
    },
    social_strategy: {
      platforms: [
        { name: 'Instagram', handle: '@lmpco.working.lounge', url: SRC.igLmp, role: 'Primary channel — reels for reach, statics/carousels for the offer' },
        { name: 'Website', handle: 'lmpcoworking.com', url: SRC.lmpSite, role: 'Booking and enquiries (link in bio)' },
        { name: 'Listing platforms', handle: 'myHQ, eChai Startup Grid', url: SRC.myhqKarelibaugh, role: 'Discovery and reviews' },
      ],
      pillars: [
        { title: 'Office humour & trends', description: 'Relatable 9-to-5 / manager / festival memes shot in the space (best reach).' },
        { title: 'LMP Ka Thappa', description: 'Episodic “roast my startup” series with founders working from LMP.' },
        { title: 'The space & the offer', description: 'Desks, cabins, amenities, free trial and price callouts.' },
        { title: 'Community & events', description: 'Social hours, festival celebrations, member features.' },
      ],
      formats: ['Reels (≈60% of recent posts)', 'Single-image posts', 'Carousels'],
      communication: [
        'Captions end with a bracketed keyword list (e.g. “(Vadodara, co-working, team cabins…)”) — an Instagram-search tactic',
        'CTAs alternate between free trial by DM, website booking and comment-keyword prompts',
      ],
      engagement: ['Comment-to-unlock (“Comment ROAST for a free tour”)', 'Questions in captions (“Thinking of getting a PS5 in the office?”)'],
      objectives: ['Drive tours / free-trial enquiries', 'Fill desks and cabins', 'Build local awareness in Vadodara’s startup and freelancer community'],
    },
    opportunities: {
      reels: [
        { title: '“A day at LMP” POV series', description: 'Same creator, real member, 30s — arrival, focus block, chai, call in a meeting pod, leave. Shows the product while keeping the humour voice.' },
        { title: 'Member-of-the-month micro-documentary', description: 'Extend LMP Ka Thappa into a gentler format: who works here and what they are building.' },
        { title: 'Price-reveal reel', description: '“What ₹X gets you in Vadodara” — desk vs cabin vs home, with honest numbers once pricing is confirmed by the team.' },
      ],
      educational: [
        { title: 'Freelancer & founder toolkit carousels', description: 'GST basics for freelancers, how to pick a workspace, meeting-room etiquette — save-worthy posts.' },
        { title: 'Podcast studio how-to', description: 'Mic setup, recording tips and a before/after audio test in the studio.' },
      ],
      promotional: [
        { title: 'Podcast studio launch push', description: 'The studio is the most distinctive product and barely appears on Instagram — dedicate a campaign to it.' },
        { title: 'Free-trial day with a clear booking path', description: 'One offer, one landing link, one keyword, run for a fixed window.' },
      ],
      behindTheScenes: [
        { title: 'Setting up a cabin for a new team', description: 'Time-lapse of a cabin going from empty to move-in ready.' },
        { title: 'Housekeeping & coffee ritual', description: 'Morning routine reel — makes the amenities tangible.' },
      ],
      storytelling: [
        { title: 'Lumi, continued', description: 'The “Lumi” character introduced on 19 Aug 2026 (“more of her soon”) has no follow-up in the sample — revive or retire deliberately.' },
        { title: 'Shared-table origin story', description: 'Tie the logo’s two-people-one-table drawing to why LMP exists.' },
      ],
      campaigns: [
        { title: 'Startup Season at LMP', description: 'Monthly founder roast + member feature + a networking social hour, packaged as one recurring campaign.' },
        { title: '7-seater cabin launch', description: 'Meta ad + 3 reels + a carousel walkthrough + a story Q&A, measured by enquiries.' },
      ],
    },
    recommendations: [
      { title: 'Lead with reels, keep statics for the offer', detail: 'Recent reels drew a median of about 2,000 public plays and 20–96 likes; single-image posts drew 2–12 likes. Shift effort to reels and use statics/carousels only for price, amenities and booking info.', priority: 'high' },
      { title: 'Give LMP Ka Thappa a fixed cadence', detail: 'Three episodes appeared on 10 Oct, 13 Oct and 9 Dec 2026. A fixed slot (e.g. every second Tuesday) and a cover template would turn it into a recognisable franchise.', priority: 'high' },
      { title: 'Fix consistency details', detail: 'Two phone numbers are in circulation (+91 96620 38170 in Instagram captions vs +91 96629 99812 on the website), and several captions contain typos (“Impcoworkinglounge”, “Co-Workinv”). Pick one number and add a caption proofread step to the review status.', priority: 'high' },
      { title: 'Show the people, not only the furniture', detail: 'Member stories and founder roasts carry comments; empty-space posts do not. Plan at least one people-first post per week.', priority: 'medium' },
      { title: 'Make the podcast studio a hero product', detail: 'It is LMP’s clearest differentiator on its own website but nearly absent on Instagram.', priority: 'medium' },
      { title: 'Track enquiries per post internally', detail: 'Log DMs/tour requests against content items so “what works” is judged by bookings, not only plays.', priority: 'medium' },
    ],
  },
  research: [
    // --- verified facts ---
    { section: 'overview', title: 'Instagram bio', body: '“Designed for focus. Built for growth. Co-working and Managed Offices. Private Cabins • Dedicated Desks • Meeting Rooms. 📍 Karelibaug, Vadodara.” Link: lmpcoworking.com. Category: Coworking Space.', evidence: 'verified', source_label: 'Instagram profile', source_url: SRC.igLmp },
    { section: 'performance', title: 'Account size at capture', body: '646 followers, following 778, 117 posts (public profile, 14 Dec 2026).', evidence: 'verified', source_label: 'Instagram profile', source_url: SRC.igLmp },
    { section: 'overview', title: 'Address', body: '3rd Floor, B-Wing, Sun Enclave, opp. Jalaram Mandir, Karelibaug, Vadodara, Gujarat 390018 (as stated in Instagram captions and on the website).', evidence: 'verified', source_label: 'Website + Instagram captions', source_url: SRC.lmpSite },
    { section: 'overview', title: 'Services listed on the website', body: 'Bay 1 (20-person open team space), Bay 2 (medium teams), private cabins, hot desks, hourly meeting/conference rooms with presentation equipment, and a soundproof podcast studio. Booking hourly, daily or monthly; 24/7 access for dedicated members. No prices are published on the site.', evidence: 'verified', source_label: 'lmpcoworking.com', source_url: SRC.lmpSite },
    { section: 'overview', title: 'Price points seen publicly', body: 'An Instagram post (22 Sep 2026) advertises a desk “starting at just 700/day”. myHQ lists LMP at ₹6,500 per seat per month (quoted, negotiable), open 08:00–20:00.', evidence: 'verified', source_label: 'Instagram post; myHQ listing', source_url: SRC.myhqKarelibaugh },
    { section: 'performance', title: 'Third-party rating', body: 'myHQ shows 4.7 stars from 39 reviews for “LMP Co-Working Lounge – Sun Enclave” (source on that page: Google reviews).', evidence: 'verified', source_label: 'myHQ', source_url: SRC.myhqKarelibaugh },
    { section: 'content', title: 'Format mix (latest ~40 posts, 5 Aug – 9 Dec 2026)', body: '24 reels, 13 single-image posts and 4 carousels in the sample — about 2–3 posts a week.', evidence: 'verified', source_label: 'Instagram public posts (scraped 14 Dec 2026)', source_url: SRC.igLmp },
    { section: 'performance', title: 'Public reel plays', body: 'Across the 24 reels: median ≈ 2,050 plays, range 561–13,532. Top: “When ‘Ahimsa’ doesn’t work on your manager” (2 Oct, 13,532 plays), “Rohan knows Baroda…” (20 Nov, 9,516), Diwali gift reel (3 Nov, 5,476). Comments stay low (0–5 per post).', evidence: 'verified', source_label: 'Instagram public counts', source_url: SRC.igLmp },
    { section: 'performance', title: 'Static vs reel engagement', body: 'Single-image posts received 2–12 public likes each; carousels 16–20; reels 14–96.', evidence: 'verified', source_label: 'Instagram public counts', source_url: SRC.igLmp },
    { section: 'content', title: 'Recurring series', body: '“LMP Ka Thappa” — EP-1 (10 Oct, desk giveaway), EP-2 (13 Oct, roast of Starlit Solitaire, a lab-grown diamond brand), EP-3 (9 Dec, nuTheory). Earlier: “Unlike office – Episode 3” (5 Aug). A character “Lumi” was introduced on 19 Aug.', evidence: 'verified', source_label: 'Instagram captions', source_url: SRC.igLmp },
    { section: 'content', title: 'Collaboration with TBC', body: 'A 21 Aug 2026 reel is credited “Team @the.baroda.chronicles at @lmpco.working.lounge”.', evidence: 'verified', source_label: 'Instagram caption', source_url: SRC.igLmp },
    { section: 'overview', title: 'Agency relationship', body: 'LMP is a client of The Baroda Chronicles’ marketing team, which produces its ads and content (including a Meta ad for the 7-seater cabin, Oct 2026).', evidence: 'verified', source_label: 'Provided by the TBC team (internal)' },
    // --- observations ---
    { section: 'identity', title: 'Voice splits by format', body: 'Reels speak Hinglish office humour (“Manager Ma’am ke samne sbki hekdi nikal jaati hai”), while statics use polished aspirational English (“Work has changed. Your workspace should too.”).', evidence: 'observation', source_label: 'Caption reading', source_url: SRC.igLmp },
    { section: 'content', title: 'Festival & trend-jacking', body: 'Gandhi Jayanti, Navratri, Halloween, Diwali and post-Diwali reels were among the better performers — topical humour travels further than evergreen space shots.', evidence: 'observation', source_url: SRC.igLmp },
    { section: 'audience', title: 'Who the content speaks to', body: 'Salaried office workers and managers are the butt of most jokes; the offer, however, targets freelancers, founders and small teams. The humour builds reach among employees who are not the buyer.', evidence: 'observation' },
    { section: 'gap', title: 'Inconsistent contact details', body: 'Instagram captions give +91 96620 38170; the website gives +91-9662999812.', evidence: 'observation', source_url: SRC.lmpSite },
    { section: 'gap', title: 'Caption quality', body: 'Typos repeat across posts (“Impcoworkinglounge”, “Co-Workinv”, “copoorate”), which undercuts the “premium” positioning.', evidence: 'observation', source_url: SRC.igLmp },
    { section: 'gap', title: 'Podcast studio under-marketed', body: 'The website calls it a unique offer, yet no post in the sample is dedicated to it.', evidence: 'observation' },
    { section: 'gap', title: 'Low conversation', body: 'Most posts get 0–2 comments; captions rarely ask a question the audience can answer.', evidence: 'observation' },
    // --- unavailable ---
    { section: 'performance', title: 'Reach, saves, shares, profile visits', body: 'Not public. Requires Instagram Insights access via a connected Meta Business account.', evidence: 'unavailable' },
    { section: 'social_strategy', title: 'YouTube / LinkedIn / Facebook presence', body: 'No official LMP YouTube channel or LinkedIn page was found in this research pass; not confirmed either way.', evidence: 'unavailable' },
    { section: 'overview', title: 'Full price list & occupancy', body: 'Not published. Only the ₹700/day desk post and the myHQ ₹6,500/seat/month quote are public.', evidence: 'unavailable' },
    // --- competitors ---
    { section: 'competitor', title: 'Regus — Sandesh Bhavan, Karelibaug', body: 'Global flexible-office brand in the same locality (near VUDA Circle). Offers private offices, day offices and coworking with 24/7 access for private-office and dedicated-cowork customers; publishes from-prices online. Positioning: corporate reliability. Their social content was not analysed.', evidence: 'verified', source_label: 'regus.com', source_url: SRC.regus },
    { section: 'competitor', title: 'Kplex — Alkapuri', body: 'Describes itself as the largest single-floor coworking space in Vadodara (≈30,000 sq ft, Spencer’s building, Rhino Circle). myHQ lists ₹6,500/desk/month (quoted) and 4.3★ from 205 reviews. Positioning: scale and central location. Social content not analysed.', evidence: 'verified', source_label: 'Office Hub; myHQ', source_url: SRC.kplexOfficeHub },
    { section: 'competitor', title: 'The Co Work Capital, Co-Working 101, Opulence, VadWork (Alkapuri/Subhanpura)', body: 'Listed on myHQ at ₹6,500–7,500 per seat per month (quoted). Most of the market is priced in the same band, so LMP cannot win on price alone.', evidence: 'verified', source_label: 'myHQ', source_url: SRC.myhqAlkapuri },
    { section: 'competitor', title: 'Wider field', body: 'The eChai Startup Grid lists 10 Vadodara coworking spaces, incl. DevX, IA Spaces (India Accelerator), Incuspaze, iSpaceHub, Kahaani Coworking, Open WorkSpace, Prabha WorkHub and Regus; LMP is one of two in Karelibaug.', evidence: 'verified', source_label: 'eChai Startup Grid', source_url: SRC.echai },
    { section: 'competitor', title: 'Where LMP can differentiate', body: 'Competitors in public listings sell square footage, location and amenities. LMP’s edge is personality (humour + founder roasts), community, the podcast studio and an east-Vadodara address — lean on those instead of matching amenity lists.', evidence: 'recommendation' },
    { section: 'competitor', title: 'Competitor social content', body: 'Competitors’ Instagram accounts, posting frequency and engagement were not collected in this pass.', evidence: 'unavailable' },
  ],
}

/* ==========================================================================
   BRAND B — THE BARODA CHRONICLES (TBC)
   ========================================================================== */
const tbc: BrandSeed = {
  brand: {
    name: 'The Baroda Chronicles',
    short_name: 'TBC',
    slug: 'tbc',
    tagline: 'Stories, satire, and sketches about real life.',
    description: 'A Vadodara-based satire-and-documentary content studio that also runs a small digital marketing and branding agency.',
    logo_url: '/brands/tbc-logo.jpg',
    instagram_url: SRC.igTbc,
    youtube_url: SRC.ytTbc,
    website_url: null,
    sort_order: 2,
    tokens: {
      primary: '#C8516D', secondary: '#181818', ink: '#181818', paper: '#ECEBE2', soft: '#F6E3E8',
      chart: '#C8516D', displayFont: 'Instrument Serif', bodyFont: 'Inter Tight', texture: 'grain',
    },
  },
  profile: {
    overview: {
      description:
        'The Baroda Chronicles (TBC) makes satirical sketches, street conversations and heritage documentaries about Vadodara (Baroda) for Instagram and YouTube, and sells content and marketing services to brands through its in-house team.',
      industry: 'Digital media & creator studio / content marketing agency',
      services: [
        'Original content: satire, vox-pops, heritage walks and vlogs',
        'Brand content and UGC for businesses (“This video is for brands”)',
        'Social media management, design and video editing for clients',
        'Documentary-style branded collaborations with local businesses',
      ],
      audience: [
        'Young Barodians (college students, early professionals) who share city-pride and civic-satire content',
        'Heritage and culture enthusiasts in Vadodara and the diaspora',
        'Local and D2C brands looking for a creator-led content partner',
      ],
      problems: [
        'For viewers: local stories and civic issues that mainstream city news pages turn into headlines rather than storytelling',
        'For brands: getting distinct, culturally fluent content instead of generic ads',
      ],
      positioning: 'A locally rooted, globally aware Indian satire and documentary platform — Baroda first, then India, then the world — that punches up at systems, not people.',
      differentiators: [
        'Recurring on-screen people and formats (the Nirmal/Aniket duet, street conversations with Gaffar Saiyed)',
        'Mixes satire with genuine heritage research (MSU Heritage Walk with an MSU Gujarati department scholar)',
        'Proven breakout reach: two reels passed 800K public plays in Oct–Dec 2026',
        'Studio + agency in one: the audience built by the channel is the agency’s portfolio',
      ],
    },
    identity: {
      logoNotes:
        'A playful black mask/face shape with two white eyes, a pink open “mouth” and a small curled tuft on top, above a hand-drawn wordmark: “The Baroda” in black and “Chronicles” in pink, on a textured off-white paper background. Cartoonish, cheeky and slightly irreverent — it must keep its own ink-and-pink identity and never be recoloured in LMP terracotta.',
      palette: [
        { name: 'Ink Black', hex: '#181818', role: 'Mark, wordmark, headlines', source: 'Measured from supplied logo' },
        { name: 'Chronicle Pink', hex: '#C8516D', role: 'Accent — mouth, “Chronicles”, highlights', source: 'Measured from supplied logo (JPEG; true value may be slightly brighter)' },
        { name: 'Paper', hex: '#ECEBE2', role: 'Textured background', source: 'Measured from supplied logo' },
        { name: 'Pink Wash', hex: '#F6E3E8', role: 'Soft fills, tags', source: 'Derived tint for UI' },
        { name: 'White', hex: '#FFFFFF', role: 'Eyes, knock-outs', source: 'Logo' },
      ],
      typography: {
        display: 'A hand-drawn or rounded marker-style sans for titles (to echo the wordmark), or Instrument Serif italic for documentary titles',
        body: 'Inter Tight / a neutral grotesk for subtitles and captions',
        notes: 'Thumbnails and reel covers should use bold ink-on-paper with one pink word for emphasis.',
      },
      visualDirection: [
        'Ink-on-paper texture, cut-out collage and sketchbook doodles',
        'Real faces of Baroda: vendors, students, heritage spaces',
        'One pink accent per frame; avoid full-colour gradients',
        'Documentary cuts for heritage, fast punch-ins for satire',
      ],
      personality: ['Witty', 'Curious', 'Honest', 'Irreverent toward systems', 'Proudly Barodian'],
      tone: ['Deadpan + chaotic (the duet)', 'Hinglish and Gujarati-English mix', 'Long, essay-like captions on heritage and commentary pieces', 'Short meme captions on office/team reels'],
    },
    social_strategy: {
      platforms: [
        { name: 'Instagram', handle: '@the.baroda.chronicles', url: SRC.igTbc, role: 'Primary reach channel; reels drive discovery' },
        { name: 'YouTube', handle: '@TheBarodaChronicles', url: SRC.ytTbc, role: 'Long-form vlogs/documentaries + Shorts re-uploads' },
        { name: 'Sister accounts', handle: '@nerdkadard, @tbc_incognito', role: 'Collab posts appear on the TBC grid' },
      ],
      pillars: [
        { title: 'Heritage & hidden Baroda', description: 'MSU Heritage Walk, Jaysinhrao Library, old city gates, Khanderao Market.' },
        { title: 'Street conversations', description: 'Vox-pops and sit-downs with Barodians (e.g. chai seller Gaffar Saiyed).' },
        { title: 'Satire & social commentary', description: 'Civic satire and festival-season commentary.' },
        { title: 'Festivals & city events', description: 'Ganpati pandal hopping, Navratri, Tiranga Parade.' },
        { title: 'Team & agency', description: 'Office reels, hiring posts and pitches to brands.' },
      ],
      formats: ['Reels (32 of 35 own posts in the sample)', 'Carousels', 'YouTube long-form (10–30 min)', 'YouTube Shorts (re-cut reels)'],
      communication: [
        'Heritage reels carry long, literary captions; satire relies on the video',
        'Most reels push “Full video on YouTube — link in bio”',
        'Captions end with bracketed search keywords, same tactic as LMP',
      ],
      engagement: ['“What should we ask next? Drop it in the comments”', 'Quizzes (Baroda Entrance Exam)', 'Collab posts with featured people and pandals'],
      objectives: ['Grow the Baroda audience', 'Funnel Instagram viewers to YouTube long-form', 'Win brand and agency clients', 'Hire talent (designer, SMM, editor, interns)'],
    },
    opportunities: {
      reels: [
        { title: 'Gaffar Saiyed as a recurring series', description: 'The 2 Dec sit-down drew ≈825K plays and the 30 Nov vox-pop ≈98K. Make “Chai with Gaffar” a named weekly slot.' },
        { title: 'Heritage 60-second explainers', description: 'The library and MSU reels reached 30K–230K. One building, one surprising fact, one hook — weekly.' },
        { title: 'Ask Baroda', description: 'Turn comment questions into the next vox-pop, credit the commenter on screen.' },
      ],
      educational: [
        { title: 'Baroda history carousels', description: 'Repurpose long heritage captions into swipeable carousels for saves.' },
        { title: '“How we made this” for brands', description: 'Breakdowns of TBC productions as agency proof.' },
      ],
      promotional: [
        { title: 'Agency case-study reels', description: 'Before/after results for LMP and other clients (with client approval).' },
        { title: 'Heritage-series title sponsor', description: 'Package the Vadodara hidden-spots series (with Dr. Jay Makwana) for a sponsor.' },
      ],
      behindTheScenes: [
        { title: 'Editor-room reels', description: 'The “editor cursing” reel shows team humour works — keep a monthly BTS slot.' },
        { title: 'Shoot-day vlogs', description: 'Short BTS for every long-form upload, posted the day before release.' },
      ],
      storytelling: [
        { title: 'People of Baroda', description: 'Vendors, librarians, pandal makers — character-first documentaries.' },
        { title: 'Places that bloom', description: 'Atmospheric pieces like Khanderao Market at 4 a.m.' },
      ],
      campaigns: [
        { title: 'YouTube funnel month', description: 'Every reel for 4 weeks ends with a specific YouTube video + pinned comment link; measure subscriber change.' },
        { title: 'Baroda Entrance Exam S2', description: 'Revive the quiz format with audience-submitted questions.' },
      ],
    },
    recommendations: [
      { title: 'Build series around what already broke out', detail: 'Two reels passed 800K public plays (14 Oct, 2 Dec) and a third passed 230K (3 Aug). Median own-reel plays are ≈5,800 — the breakouts are people-led and opinion-led. Turn those into named, scheduled series.', priority: 'urgent' },
      { title: 'Fix the Instagram → YouTube funnel', detail: 'YouTube had 78 subscribers and 34,439 total views across 52 uploads at capture, while Instagram reels regularly reach 5K–100K+. Long-form uploads get 170–940 views. Use pinned comments, story link stickers and YouTube-native titles/thumbnails rather than “link in bio”.', priority: 'urgent' },
      { title: 'Write YouTube-native titles for Shorts', detail: 'Shorts are uploaded with the first line of the Instagram caption as the title (some cut off mid-sentence). Give each Short a searchable title.', priority: 'high' },
      { title: 'Separate the studio voice from the agency voice', detail: 'Hiring and “this video is for brands” posts sit between satire and heritage. Keep them, but give them a recognisable cover style so they read as TBC-the-agency.', priority: 'medium' },
      { title: 'Review gate for commentary content', detail: 'Political/religious commentary drives the biggest reach but carries the most risk. Keep it on-brand with the “punch up at systems” rule and add an approval step before publishing.', priority: 'high' },
      { title: 'Turn festival coverage into evergreen', detail: 'Ganpati pandal reels stayed at 3.7K–5.6K plays. Shift festival coverage toward people and stories rather than pandal tours.', priority: 'medium' },
    ],
  },
  research: [
    // --- verified ---
    { section: 'overview', title: 'Instagram bio', body: '“Stories, satire, and sketches about real life. Simple, honest, and sometimes too real. 🎥 New videos regularly (Mostly).” Display name: TBC (The Baroda Chronicles). Bio link: a Google Form (hiring) at capture.', evidence: 'verified', source_label: 'Instagram profile', source_url: SRC.igTbc },
    { section: 'performance', title: 'Instagram size at capture', body: '5,758 followers, following 7, 80 posts (14 Dec 2026).', evidence: 'verified', source_label: 'Instagram profile', source_url: SRC.igTbc },
    { section: 'performance', title: 'YouTube channel at capture', body: '78 subscribers, 52 videos, 34,439 total views; joined 21 Feb 2026. Description mirrors the Instagram bio.', evidence: 'verified', source_label: 'YouTube channel (scraped 14 Dec 2026)', source_url: SRC.ytTbc },
    { section: 'content', title: 'Format mix (latest ~40 grid items, 25 Jul – 2 Dec 2026)', body: '35 posts owned by TBC: 32 reels and 3 carousels. A further 4 grid items are collab posts owned by @nerdkadard (3) and @tbc_incognito (1).', evidence: 'verified', source_label: 'Instagram public posts', source_url: SRC.igTbc },
    { section: 'performance', title: 'Public reel plays', body: 'Median ≈ 5,840 plays across 32 own reels (range 1,420–1,277,133). Breakouts: social-commentary reel during Navratri (14 Oct, ≈1.28M plays, 139.8K likes, 767 comments); sit-down with Fatehgunj chai seller Gaffar Saiyed (2 Dec, ≈825K plays, 63.8K likes, 328 comments, co-authored); Jaysinhrao Public Library heritage reel (3 Aug, ≈232K); library + VMC app satire (7 Aug, ≈101K); street questions with Gaffar Saiyed (30 Nov, ≈98K).', evidence: 'verified', source_label: 'Instagram public counts', source_url: SRC.igTbc },
    { section: 'performance', title: 'YouTube long-form views', body: '“3 Outsiders vs. BARODA | The Ultimate Baroda Entrance Exam” (30:29) 409 views; MSU hidden history (25:51) 941; “We Went Pandal Hopping in Baroda” (25:14) 196; Vlogs 1–3 186–331; public library investigation 172. Shorts reach up to ≈2,300 views.', evidence: 'verified', source_label: 'YouTube (scraped)', source_url: SRC.ytTbc },
    { section: 'content', title: 'Recurring themes', body: 'MSU Heritage Walk (Aug–Sep), Baroda Entrance Exam quiz (Jul), Ganpati pandal hopping (Sep–Oct), Navratri vox-pop (Oct), street conversations with Gaffar Saiyed (Nov–Dec), team/office reels, a film review, agency pitch reels (29 Jul, 24 Nov) and a hiring carousel (16 Nov: graphic designer, SMM, video editor, two intern roles, on-site in Vadodara).', evidence: 'verified', source_label: 'Instagram captions', source_url: SRC.igTbc },
    { section: 'overview', title: 'Studio + agency (team-provided)', body: 'Satire-and-documentary studio led by Nirmal (creator, director, on-camera) with Aniket as creative partner — a deadpan anchor / chaotic translator duet. Editorial rule: punch up at systems, not victims. Also runs a ~7–8 person marketing agency (designer, copywriter, SMM) with clients including VIGIL, LMP, Lit&co and Tapas.', evidence: 'verified', source_label: 'Provided by the TBC team (internal)' },
    // --- observations ---
    { section: 'content', title: 'People beat places', body: 'The biggest reels feature a person with a point of view (a commentator, a chai seller). Place-only festival tours stayed under 6K plays.', evidence: 'observation', source_url: SRC.igTbc },
    { section: 'identity', title: 'Two voices', body: 'Heritage posts read like short essays (“Some cities preserve history in museums. Baroda lets you drive through it.”); team reels are meme-short. Both are on-brand but signal different shows.', evidence: 'observation' },
    { section: 'audience', title: 'Engaged comment base on breakouts', body: 'Breakout reels collected hundreds of comments, while median posts get 0–10 — the audience is reactive to opinion and people, not to announcements.', evidence: 'observation' },
    { section: 'gap', title: 'Weak YouTube conversion', body: 'Instagram reach is hundreds of times larger than YouTube views; “link in bio” points to a hiring form at capture, not to YouTube.', evidence: 'observation', source_url: SRC.ytTbc },
    { section: 'gap', title: 'Shorts titles', body: 'YouTube Shorts reuse the first line of the Instagram caption as the title; some are truncated mid-sentence and are not search-friendly.', evidence: 'observation', source_url: SRC.ytTbc },
    { section: 'gap', title: 'Irregular cadence', body: 'Posting clusters around shoots (e.g. 5 Ganpati posts in 3 days, 30 Sep – 2 Oct) with quieter gaps between; the bio itself jokes “New videos regularly (Mostly)”.', evidence: 'observation' },
    // --- unavailable ---
    { section: 'performance', title: 'Audience demographics, reach, watch time', body: 'Not public. Needs Instagram Insights and YouTube Studio access.', evidence: 'unavailable' },
    { section: 'overview', title: 'Website', body: 'No TBC website was linked from the profiles at capture.', evidence: 'unavailable' },
    // --- competitors ---
    { section: 'competitor', title: '@ourvadodara — OUR VADODARA™', body: '1,143,840 followers, 57,646 posts; bio “News | Food | Stories | Events”, also airs on cable channel 137. A high-volume city news/aggregator page.', evidence: 'verified', source_label: 'Instagram profile (14 Dec 2026)', source_url: SRC.igOurVadodara },
    { section: 'competitor', title: '@barodamirror — Baroda Mirror', body: '99,749 followers, 15,389 posts; bio “NEWS | STORIES | FOOD”. City news and food aggregator.', evidence: 'verified', source_label: 'Instagram profile (14 Dec 2026)', source_url: SRC.igBarodaMirror },
    { section: 'competitor', title: 'How TBC differs', body: 'City pages compete on volume and speed of news. TBC competes on authorship: recurring faces, satire, researched heritage and long-form. It should not try to match their posting volume.', evidence: 'recommendation' },
    { section: 'competitor', title: 'National satire creators', body: 'National satire channels were not benchmarked in this pass; content approach comparisons with them are not yet available.', evidence: 'unavailable' },
  ],
}

export const BRAND_SEEDS: BrandSeed[] = [lmp, tbc]
