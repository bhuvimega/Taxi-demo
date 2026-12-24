/**
 * ROUTE FACTS. One object per route page.
 *
 * You only write the FACTS here (distance, stops, sights). features/routes/utils/routes.ts turns
 * them into the whole page (headings, paragraphs, fares, FAQs). To add a route:
 * copy one object, change the facts, save — /routes/<slug> now exists.
 *
 * NOTE: sample facts. Check distances, times and place names before publishing.
 */

import { Armchair, CalendarClock, Car, Clock3, Coffee, FileText, IndianRupee, MapPin, Repeat, ShieldCheck, Ticket, Users, type LucideIcon } from "lucide-react";

export type RouteStop = { place: string; distance: string; note: string };

export type RouteFacts = {
  slug: string; // address: /routes/<slug>
  from: string; // name used in headings, e.g. "Bangalore"
  to: string;
  fromCity: string; // value put into the booking form (must match config/booking.ts cities)
  toCity: string;
  distanceKm: number; // keep equal to the engine's distance so fares match the search page
  duration: string; // short:  "6–7 hrs"
  hours: string; // spoken: "6 to 7 hours"
  highway: string; // "NH 48"
  trafficNote: string; // "depending on traffic at Hosur and Vellore"
  stops: RouteStop[];
  fromAreas: string; // pickup areas, e.g. "the airport, Whitefield and Majestic"
  toAreas: string;
  toSights: string; // sights at the destination
  fromAirport: string;
  // Written text for one route. Left out, the generated wording is used.
  metaTitle?: string;
  metaDescription?: string;
  heroTitle?: { main: string; highlight: string };
  heroSubtitle?: string;
  // Fare cards with written text show "Check fare" instead of a price. "cabs" is keyed by cab id.
  fareCards?: { title: string; intro: string; note: string; cabs: Partial<Record<string, { name: string; text: string }>> };
  // Trip cards with written text. "cards" replaces the first default cards in order; the rest are left out.
  tripCards?: { title: string; intro: string; cards: { title: string; text: string }[] };
  // Road trip checklist. Takes the place of the "Customise your trip" add-ons.
  checklist?: { title: string; intro: string; items: { text: string; icon: LucideIcon }[] };
  // Written heading and text for the "Book a cab" section, with a "Check fare" button.
  bookInfo?: { title: string; paragraphs: string[] };
  // Written FAQs. Shown on the page and in the FAQ structured data instead of the generated ones.
  faq?: { title: string; intro: string; items: { q: string; a: string }[] };
  // "What affects the fare" section under the fare table. Left out, the section is not shown.
  fareFactors?: { eyebrow: string; title: string; intro: string; items: { title: string; text: string; icon: LucideIcon }[]; note: string };
  // Written "Why choose us" section. Takes the place of the "The best … taxi provider" section.
  whyChoose?: { eyebrow: string; title: string; intro: string; items: { title: string; text: string; icon: LucideIcon }[]; closing: string; cta: string };
  // Fares and distance come from the API (features/routes/api/route-fare.server.ts), never from the numbers here.
  liveFare?: boolean;
  // Tighter layout: no fare table, 44px tap targets, filled pills.
  slimLayout?: boolean;
  // Text sections shown above the fare cards, in this order.
  guides?: { eyebrow: string; title: string; paragraphs: string[]; visual?: "vehicles" | "map" }[];
  // Fare wording for a route whose inclusions are not confirmed. Replaces every "all-inclusive" promise.
  farePolicy?: {
    tableIntro: string;
    trustText: string; // "Transparent Pricing" in the trust strip
    cta: string; // closing banner
    includedTitle: string;
    included: string[];
    checkTitle: string;
    check: string[];
  };
};

export const routeFacts: RouteFacts[] = [
  {
    slug: "bangalore-to-chennai",
    slimLayout: true,
    liveFare: true,
    metaTitle: "Bangalore to Chennai Cab | Best Outstation Taxi",
    metaDescription:
      "Book a Bangalore to Chennai cab with Gocabxi. Choose comfortable outstation cabs with doorstep pickup, experienced drivers, one-way or round-trip options.",
    heroTitle: { main: "Bangalore to Chennai Cab\u00a0–", highlight: "Booked in Seconds" },
    heroSubtitle:
      "Planning a trip from Bangalore to Chennai? Book your cab with Gocabxi for a comfortable journey with experienced drivers, doorstep pickup and transparent fares. Choose from one-way or round-trip options and enjoy hassle-free travel.",
    fareCards: {
      title: "Different Cab Options for Your Journey",
      intro: "Selecting the right vehicle helps make your journey more convenient.",
      note: "Check the available vehicle models, passenger capacity and luggage allowance before confirming your booking.",
      cabs: {
        sedan: { name: "Sedan Cabs", text: "Suitable for small families, couples and individual travellers who prefer a comfortable journey." },
        suv: { name: "SUV Cabs", text: "A practical option for families and small groups who need additional seating and luggage space." },
        "premium-suv": { name: "Premium SUVs", text: "Ideal for travellers looking for additional cabin space and comfort during long-distance journeys." },
        tempo: { name: "Tempo Travellers", text: "Suitable for larger families, friends and group travel where everyone prefers to travel together." },
      },
    },
    tripCards: {
      title: "One-Way and Round-Trip Cab Booking",
      intro: "Gocabxi offers booking options to suit different travel plans.",
      cards: [
        {
          title: "One-Way Taxi from Bangalore to Chennai",
          text: "If you only need to travel to Chennai, a one-way cab is a convenient option. You can arrange a pickup in Bangalore and a direct drop at your preferred destination in Chennai.",
        },
        {
          title: "Round-Trip Taxi from Bangalore to Chennai",
          text: "If you are planning to return to Bangalore, choose a round-trip booking. Share your return date and travel requirements while booking so the appropriate package can be checked.",
        },
      ],
    },
    checklist: {
      title: "Things to Consider Before Your Bangalore to Chennai Road Trip",
      intro: "A little preparation can make your intercity journey easier.",
      items: [
        { text: "Confirm your pickup and drop-off addresses.", icon: MapPin },
        { text: "Select a cab based on passenger and luggage requirements.", icon: Users },
        { text: "Keep your travel details and booking confirmation accessible.", icon: Ticket },
        { text: "Discuss planned refreshment stops with the driver.", icon: Coffee },
        { text: "Check the fare inclusions and cancellation policy.", icon: FileText },
        { text: "Allow additional travel time for traffic and unexpected delays.", icon: Clock3 },
      ],
    },
    bookInfo: {
      title: "Book Your Bangalore to Chennai Taxi with Gocabxi",
      paragraphs: [
        "Whether you need a one-way outstation cab, a round-trip taxi or a vehicle for family travel, Gocabxi helps you plan your Bangalore to Chennai journey with suitable vehicle options.",
        "Choose your preferred cab, share your travel details and check the available booking options. Make your next intercity journey convenient with Gocabxi.",
      ],
    },
    faq: {
      title: "Frequently Asked Questions – Bangalore to Chennai Cab Service",
      intro: "Find answers to common questions about Gocabxi's Bangalore to Chennai cab booking, fares, vehicle options and outstation travel services.",
      items: [
        {
          q: "How can I book a Bangalore to Chennai outstation cab with Gocabxi?",
          a: "You can book a Bangalore to Chennai outstation cab through the Gocabxi website by entering your pickup location, destination, travel date and preferred vehicle. Choose a suitable cab, review the fare details and confirm your booking for a convenient intercity journey.",
        },
        {
          q: "What types of Bangalore cabs are available for outstation travel?",
          a: "Gocabxi offers different vehicle options to suit individual travellers, families and groups. You can choose from sedans, SUVs, premium SUVs and Tempo Travellers, depending on passenger capacity, luggage requirements and comfort preferences.",
        },
        {
          q: "Does Gocabxi provide one-way Bangalore outstation taxi services?",
          a: "Yes, you can enquire about one-way taxi bookings from Bangalore to Chennai. This option is suitable for travellers who need transportation to Chennai without requiring a return journey. Select the one-way option while booking and check the available vehicles and fares.",
        },
        {
          q: "What is the difference between one-way and round-trip outstation cab services?",
          a: "A one-way booking covers your journey from Bangalore to Chennai without a planned return trip. A round-trip booking is suitable when you intend to travel back to Bangalore after your visit. Gocabxi provides booking options to accommodate different travel plans.",
        },
        {
          q: "How much does an outstation cab service from Bangalore to Chennai cost?",
          a: "The fare for an outstation cab service depends on the selected vehicle, booking type, travel date, distance and applicable additional charges. Gocabxi offers multiple vehicle options, allowing you to choose according to your travel requirements and budget. Check the latest fare details before confirming your booking.",
        },
        {
          q: "Why should I choose Gocabxi for an outstation taxi service in Bangalore?",
          a: "Gocabxi makes intercity travel convenient with multiple vehicle choices, experienced drivers and flexible booking options. Whether you need a one-way ride, round-trip journey or group transportation, you can select a suitable cab and plan your travel according to your schedule.",
        },
        {
          q: "Is doorstep pickup available for Bangalore to Chennai taxi bookings?",
          a: "You can provide your preferred pickup address in Bangalore while booking your taxi. This allows you to arrange convenient pickup from your home, office, hotel or another suitable location, subject to service availability.",
        },
        {
          q: "What makes Gocabxi a convenient Bangalore taxi service for long-distance journeys?",
          a: "Gocabxi offers different cab categories, convenient booking options and experienced drivers for outstation travel. You can select a vehicle based on your passenger count and luggage requirements, making it easier to plan journeys between Bangalore and destinations such as Chennai.",
        },
        {
          q: "Can I book a Bangalore cab service for family trips and group travel?",
          a: "Yes, Gocabxi offers vehicle options for different group sizes. Families can choose sedans or SUVs, while larger groups can check Tempo Traveller availability. Selecting the right vehicle helps everyone travel together with suitable seating and luggage space.",
        },
        {
          q: "How do I choose the right outstation cab service for my journey?",
          a: "Before choosing an outstation cab service, consider your destination, travel distance, passenger count, luggage requirements and budget. Compare the available vehicle options, check fare inclusions and review the booking terms. Gocabxi helps you explore suitable cab options for your Bangalore to Chennai journey.",
        },
      ],
    },
    fareFactors: {
      eyebrow: "Fare factors",
      title: "What Affects Bangalore to Chennai Taxi Fare?",
      intro: "The Bangalore to Chennai taxi fare may vary depending on several travel-related factors. Understanding these factors can help you estimate your journey cost and choose the right cab for your trip.",
      items: [
        { title: "Type of Vehicle", text: "Sedan, SUV, Premium SUV, and Tempo Traveller fares vary depending on vehicle type, seating capacity, and comfort.", icon: Car },
        { title: "Trip Type", text: "One-way and round-trip bookings may have different pricing structures.", icon: Repeat },
        { title: "Travel Date and Pickup Time", text: "Demand, travel schedules, and pickup timings may influence the final fare.", icon: CalendarClock },
        { title: "Distance and Additional Stops", text: "Total travel distance, route selection, and extra stops can affect the overall trip cost.", icon: MapPin },
        { title: "Tolls, Taxes and Additional Charges", text: "Tolls, GST, driver allowance, parking and other charges can affect the total. Check the fare breakdown to see which are included and which are extra.", icon: IndianRupee },
        { title: "Waiting Time and Route Changes", text: "Additional waiting time or changes to the planned route may result in extra charges, depending on booking terms.", icon: Clock3 },
      ],
      note: "Before confirming your Bangalore to Chennai cab booking, review the fare breakdown and booking terms to understand the total estimated travel cost.",
    },
    whyChoose: {
      eyebrow: "Why choose us",
      title: "The Best Bangalore to Chennai Taxi Provider",
      intro: "Looking for a reliable and comfortable Bangalore to Chennai taxi service? We make your outstation journey easier with transparent pricing, well-maintained vehicles, experienced drivers, and convenient booking options. Whether you're travelling for business, leisure, or family purposes, we aim to provide a smooth and hassle-free cab experience from pickup to drop-off.",
      items: [
        { title: "Transparent and Affordable Fares", text: "Know your estimated travel cost upfront with clear pricing. Our cab options include sedan, SUV, premium SUV, and Tempo Traveller to suit different budgets and group sizes.", icon: IndianRupee },
        { title: "Wide Range of Vehicle Options", text: "Choose from well-maintained vehicles based on your travel requirements, passenger capacity, and luggage needs.", icon: Car },
        { title: "Experienced Drivers", text: "Travel with professional drivers familiar with the Bangalore to Chennai route, helping make your journey comfortable and convenient.", icon: ShieldCheck },
        { title: "Convenient Pickup and Drop", text: "Enjoy pickup from your preferred location in Bangalore and drop-off at your destination in Chennai.", icon: MapPin },
        { title: "Flexible One-Way and Round-Trip Bookings", text: "Book a one-way cab or round-trip taxi depending on your travel plans.", icon: Repeat },
        { title: "Comfortable Outstation Travel", text: "Enjoy a convenient road journey with suitable vehicles, planned stops, and a comfortable travel experience.", icon: Armchair },
      ],
      closing: "Book your Bangalore to Chennai taxi today and enjoy a convenient outstation travel experience.",
      cta: "Book Your Cab Now",
    },
    guides: [
      {
        eyebrow: "Cab fare guide",
        title: "Bangalore to Chennai Taxi Fare by Vehicle Type",
        visual: "vehicles",
        paragraphs: [
          "Choose a vehicle based on your group size, luggage and comfort requirements. Gocabxi offers multiple cab options for your Bangalore to Chennai trip. Fares vary depending on the vehicle category, seating capacity and travel requirements.",
          "Compare the cab options below to see the choices available for your trip.",
        ],
      },
      {
        eyebrow: "Travel guide",
        title: "Bangalore to Chennai Cab Booking – Everything You Need to Know",
        visual: "map",
        paragraphs: [
          "Travelling between Bangalore and Chennai is convenient with a pre-booked outstation taxi. Whether you are planning a business trip, family visit, holiday or personal journey, choosing the right cab can make your road trip more comfortable and flexible.",
          "Gocabxi provides cab booking options for travellers looking for a Bangalore to Chennai taxi. You can choose a vehicle based on your travel requirements, pickup location, number of passengers and luggage.",
        ],
      },
    ],
    farePolicy: {
      tableIntro: "Estimated one-way fares by cab type, including GST, with round-trip and airport pickup rates alongside. Check the fare breakdown before you book to see which other charges apply.",
      trustText: "Review the fare breakdown and booking terms before you confirm.",
      cta: "Check the fare for your trip before you book.",
      includedTitle: "Included in the estimate",
      included: ["GST on the estimated fare"],
      checkTitle: "Confirm before you book",
      check: [
        "Tolls and state tax",
        "Driver allowance",
        "Fuel charges",
        "Parking and airport entry fees",
        "Night driving charge after 10 PM, if applicable",
        "Extra stops beyond the route",
      ],
    },
    from: "Bangalore",
    to: "Chennai",
    fromCity: "Bengaluru",
    toCity: "Chennai",
    distanceKm: 345,
    duration: "6–7 hrs",
    hours: "6 to 7 hours",
    highway: "NH 48",
    trafficNote: "depending on traffic at Hosur and Vellore",
    stops: [
      { place: "Krishnagiri", distance: "90 km", note: "Highway restaurants for breakfast" },
      { place: "Ambur", distance: "190 km", note: "Famous for biryani, a good lunch stop" },
      { place: "Vellore", distance: "215 km", note: "Vellore Fort and fuel stations" },
      { place: "Kanchipuram", distance: "Detour", note: "Silk sarees and old temples" },
    ],
    fromAreas: "the airport, Whitefield, Electronic City and Majestic",
    toAreas: "the airport, T Nagar and OMR",
    toSights:
      "Marina Beach, Kapaleeshwara Temple, Fort St. George, the Government Museum, San Thome Basilica, Guindy National Park and Elliot's Beach",
    fromAirport: "Kempegowda Airport",
  },
  {
    slug: "bengaluru-to-mysuru",
    from: "Bengaluru",
    to: "Mysuru",
    fromCity: "Bengaluru",
    toCity: "Mysuru",
    distanceKm: 145,
    duration: "3 hrs",
    hours: "about 3 hours",
    highway: "NH 275 (the expressway)",
    trafficNote: "depending on morning traffic around Bengaluru",
    stops: [
      { place: "Ramanagara", distance: "50 km", note: "Breakfast stops and the rocky hills" },
      { place: "Channapatna", distance: "60 km", note: "The toy town, known for wooden toys" },
      { place: "Maddur", distance: "80 km", note: "Famous for crisp Maddur vada" },
      { place: "Srirangapatna", distance: "125 km", note: "Ranganathaswamy temple and Tipu Sultan's summer palace" },
    ],
    fromAreas: "the airport, Whitefield, Electronic City and Majestic",
    toAreas: "the palace area, the railway station and Vijayanagar",
    toSights: "Mysuru Palace, Chamundi Hill, Brindavan Gardens, St. Philomena's Church and Mysuru Zoo",
    fromAirport: "Kempegowda Airport",
  },
  {
    slug: "mumbai-to-pune",
    from: "Mumbai",
    to: "Pune",
    fromCity: "Mumbai",
    toCity: "Pune",
    distanceKm: 150,
    duration: "2.5–3 hrs",
    hours: "2.5 to 3 hours",
    highway: "the Mumbai–Pune Expressway",
    trafficNote: "depending on traffic near Navi Mumbai and Pune",
    stops: [
      { place: "Khalapur", distance: "60 km", note: "Food plazas and fuel stations" },
      { place: "Lonavala", distance: "85 km", note: "Famous for chikki and monsoon views" },
      { place: "Talegaon", distance: "115 km", note: "A last easy fuel stop before Pune" },
    ],
    fromAreas: "the airport, Bandra, Andheri and Navi Mumbai",
    toAreas: "the airport, Koregaon Park and Hinjewadi",
    toSights: "Shaniwar Wada, Aga Khan Palace, Sinhagad Fort, Dagdusheth Ganpati Temple and Koregaon Park",
    fromAirport: "Chhatrapati Shivaji Maharaj Airport",
  },
  {
    slug: "delhi-to-agra",
    from: "Delhi",
    to: "Agra",
    fromCity: "Delhi",
    toCity: "Agra",
    distanceKm: 230,
    duration: "3.5–4 hrs",
    hours: "3.5 to 4 hours",
    highway: "the Yamuna Expressway",
    trafficNote: "depending on traffic leaving Delhi and Noida",
    stops: [
      { place: "Noida", distance: "40 km", note: "The last big city stop and fuel" },
      { place: "Mathura", distance: "145 km", note: "Temples and the famous peda sweets" },
      { place: "Expressway service areas", distance: "Midway", note: "Clean restrooms and quick food" },
    ],
    fromAreas: "the airport, Connaught Place, Noida and Gurugram",
    toAreas: "the Taj Mahal area, Agra Cantt station and Fatehabad Road",
    toSights: "the Taj Mahal, Agra Fort, Itimad-ud-Daulah, Mehtab Bagh and Fatehpur Sikri",
    fromAirport: "Indira Gandhi International Airport",
  },
  {
    slug: "chennai-to-puducherry",
    from: "Chennai",
    to: "Puducherry",
    fromCity: "Chennai",
    toCity: "Puducherry",
    distanceKm: 155,
    duration: "3–3.5 hrs",
    hours: "3 to 3.5 hours",
    highway: "the East Coast Road (ECR)",
    trafficNote: "depending on weekend traffic on the ECR",
    stops: [
      { place: "Mahabalipuram", distance: "55 km", note: "Shore Temple and rock carvings" },
      { place: "Marakkanam", distance: "100 km", note: "Salt pans and quiet coastal views" },
      { place: "Auroville", distance: "Detour", note: "Matrimandir and peaceful forest trails" },
    ],
    fromAreas: "the airport, T Nagar, OMR and Central",
    toAreas: "White Town, the beach promenade and the railway station",
    toSights: "the Promenade Beach, Auroville, Paradise Beach, White Town and Sri Aurobindo Ashram",
    fromAirport: "Chennai Airport",
  },
];
