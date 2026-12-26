// Jackson Talent Strategies (j2wtalent.com). Everything the head, robots.txt, llms.txt and JSON-LD need.
export default {
  name: "Jackson Talent Strategies",
  url: "https://j2wtalent.com",
  description: "Willie Jackson helps leaders hear (and act on) what their teams are telling them. Executive advisor, expert facilitator and keynote speaker.",
  lang: "en-US", locale: "en_US",
  // The same Person williejackson.com describes (its central @id), so the two sites name one entity.
  // alternateName + sameAs mirror williejackson.com's Person (Will approved 2026-11-20).
  author: { name: "Willie Jackson", alternateName: "Willie L. Jackson II",
            image: { path: "/img/og/willie-jackson-2026.jpg", width: 860, height: 1075, caption: "Willie Jackson, Principal, Jackson Talent Strategies" }, url: "https://williejackson.com/", id: "https://williejackson.com/#person",
            jobTitle: "Principal",
            description: "Executive advisor, expert facilitator and keynote speaker who works with executives and HR leaders on high-stakes change.",
            knowsAbout: ["Organizational change", "Leadership development", "Talent strategy", "Executive team alignment", "Facilitation"],
            sameAs: ["https://williejackson.com/", "https://www.linkedin.com/in/willieljackson/",
                     "https://abernathymagazine.com/author/williejackson/", "https://www.wikidata.org/wiki/Q142087430"] },
  publisher: "organization",
  // Organization facts for JSON-LD, only what the site itself states: the footer and About say "Based in Dallas"
  // (no street address is published), and the contact form is the way to reach the business.
  org: { name: "Jackson Talent Strategies", logo: "/icons/icon-512.png", contactUrl: "/contact/",
         address: { addressLocality: "Dallas", addressRegion: "TX", addressCountry: "US" } },
  linkedin: "https://www.linkedin.com/in/willieljackson/",
  themeColor: "#1f1e2d",                // the ink header
  backgroundColor: "#ffffff",
  colorScheme: "light",
  ogImage: "/img/og/home-2026-12.jpg",
  ogImageAlt: "Jackson Talent Strategies. I help leaders hear (and act on) what their teams are telling them. Willie Jackson, smiling",
  feed: "/feed.xml",
  launched: !process.env.J2W_PREVIEW,   // J2W_PREVIEW=1: a private preview (noindex, no caching), never the live site
  preview: !!process.env.J2W_PREVIEW,
  // Email signup under each article: the number in the Kit form's address. The box stays hidden until this is set
  // (functions/subscribe.js holds the same number).
  kitForm: null,
  // Contact form (unchanged from the live site, 2026-11-19): Turnstile widget, honeypot `website`, POST /contact.
  turnstileSitekey: "0x4AAAAAAGI_7aWaw1JTf3Vp",
  fonts: [
    { family: "Newsreader", file: "Newsreader-Var.ttf", weight: "200 800", style: "normal", fallback: "georgia", preload: true },
    { family: "Newsreader", file: "Newsreader-Italic-Var.ttf", weight: "200 800", style: "italic", fallback: "georgia", preload: false },
  ],
  fontExtraText: "“”‘’…·—",
  analyticsToken: null,
  ai: { search: "yes", aiInput: "yes", aiTrain: "no" },
  nav: [
    { label: "Services", url: "/services/" },
    { label: "Work", url: "/work/" },
    { label: "Articles", url: "/articles/" },
    { label: "About", url: "/about/" },
    { label: "Contact", url: "/contact/" },
  ],
};
