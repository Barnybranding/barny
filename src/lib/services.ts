// The four service areas. Used by the homepage, the services pages, the
// header, the footer, the sitemap and the quote form.
export type Service = {
  slug: string;
  name: string;
  summary: string;
  heading: string;
  intro: string;
  seoTitle: string;
  seoDescription: string;
  items: { name: string; text: string }[];
};

export const SERVICES: Service[] = [
  {
    slug: "corporate-branding",
    name: "Corporate & Institutional Branding",
    summary: "Offices, buildings, vehicles and campuses that carry one consistent identity.",
    heading: "Office branding, signage and institutional identity",
    intro:
      "Your premises and vehicles are seen every day by staff, visitors and the public. We plan, produce and install branding so that every surface looks like it belongs to the same organisation.",
    seoTitle: "Corporate Branding Company in Nigeria: Office Branding and Signage",
    seoDescription:
      "Office and building branding, reception walls, indoor and outdoor signage, vehicle branding and school branding for organisations in Nigeria.",
    items: [
      { name: "Office and building branding", text: "Façades, frontages, windows and interiors planned as one scheme." },
      { name: "Reception and wall branding", text: "Logo walls and feature graphics that set the tone as visitors arrive." },
      { name: "Indoor and outdoor signage", text: "Signboards, directional and door signs made for the place they will live." },
      { name: "Vehicle branding", text: "Consistent liveries for cars, buses, vans and delivery fleets." },
      { name: "Environmental graphics", text: "Large wall, floor and space graphics that guide and inform." },
      { name: "School and campus branding", text: "Gates, blocks, classrooms and wayfinding for schools and institutions." },
    ],
  },
  {
    slug: "commercial-printing",
    name: "Commercial Print Production",
    summary: "Stationery, publications, presentation and large-format print in volume.",
    heading: "Commercial printing for businesses and institutions",
    intro:
      "From everyday stationery to annual reports, we produce print runs that hold the same colour and finish from the first copy to the last, and reorders that match.",
    seoTitle: "Commercial Printing for Businesses in Nigeria",
    seoDescription:
      "Corporate stationery, company profiles, brochures, annual reports, folders, large-format printing and packaging for businesses in Nigeria.",
    items: [
      { name: "Corporate stationery", text: "Business cards, letterheads, envelopes, ID cards and notepads." },
      { name: "Company profiles and brochures", text: "Documents that introduce your organisation properly." },
      { name: "Annual reports and publications", text: "Multi-page reports, magazines, journals and handbooks." },
      { name: "Flyers, folders and presentation materials", text: "Everything your team hands over in a meeting." },
      { name: "Large-format printing", text: "Banners, posters, roll-ups and hoardings." },
      { name: "Packaging and promotional print", text: "Boxes, bags, labels and campaign print." },
    ],
  },
  {
    slug: "corporate-merchandise",
    name: "Corporate Merchandise & Apparel",
    summary: "Uniforms, gifts and kits for staff, clients and delegates, ordered in bulk.",
    heading: "Bulk promotional merchandise, uniforms and corporate gifts",
    intro:
      "Merchandise is often the part of your brand people keep. We source, brand and deliver it in quantity, sized and packed for how you will hand it out.",
    seoTitle: "Corporate Gift and Bulk Promotional Merchandise Supplier in Nigeria",
    seoDescription:
      "Staff uniforms, executive gift sets, branded bags and drinkware, onboarding and conference kits, and customised corporate gifts in bulk.",
    items: [
      { name: "Staff uniforms", text: "Shirts, polos, caps and workwear branded to one standard." },
      { name: "Executive gift sets", text: "Considered gifts for clients, partners and leadership." },
      { name: "Promotional merchandise", text: "Give-aways for campaigns, launches and community events." },
      { name: "Branded bags and drinkware", text: "Tote and laptop bags, bottles, mugs and tumblers." },
      { name: "Conference and onboarding kits", text: "Assembled packs for delegates and new staff." },
      { name: "Customised corporate gifts", text: "End-of-year, anniversary and recognition items." },
    ],
  },
  {
    slug: "event-branding",
    name: "Event & Campaign Branding",
    summary: "Conferences, exhibitions and campaigns, branded from backdrop to badge.",
    heading: "Conference, exhibition and campaign branding",
    intro:
      "Events have fixed dates and many moving parts. We coordinate the printed and fabricated pieces together so they arrive on time and look like one campaign.",
    seoTitle: "Conference, Exhibition and Event Branding in Nigeria",
    seoDescription:
      "Conference branding, exhibition stands, event backdrops, campaign materials and branded event kits for organisations in Nigeria.",
    items: [
      { name: "Conference branding", text: "Stage, hall, registration and wayfinding graphics." },
      { name: "Exhibition stands", text: "Stands and displays that present your organisation clearly." },
      { name: "Event backdrops", text: "Step-and-repeat and stage backdrops." },
      { name: "Promotional campaign materials", text: "Print and merchandise for launches and outreach." },
      { name: "Branded event kits", text: "Badges, lanyards, bags and programmes." },
      { name: "Complete event production", text: "One team coordinating your branded materials end to end." },
    ],
  },
];

export const getService = (slug: string) => SERVICES.find((s) => s.slug === slug) ?? null;

export const ORGANISATION_TYPES = [
  "Private company",
  "School or educational institution",
  "Government or public agency",
  "NGO or non-profit",
  "Religious organisation",
  "Event organiser or agency",
  "Other",
];

export const STRENGTHS = [
  { title: "Complete branding solutions", text: "Signage, print, merchandise and event materials from one partner, so nothing falls between suppliers." },
  { title: "Professional project coordination", text: "One team member follows your project and keeps you informed from brief to delivery." },
  { title: "Bulk production", text: "Quantities planned around your timeline, whether for one office or every branch." },
  { title: "Consistent brand execution", text: "Your colours and logo applied the same way across different materials and reorders." },
  { title: "Quality control", text: "Specifications and artwork agreed before production, and work checked before it leaves." },
  { title: "Reliable delivery", text: "Clear production updates and delivery arranged to your location." },
];
