export type TabKey = "buy" | "rent_daily" | "rent_monthly" | "flights" | "activities";

export type CatalogItem = {
  id: string;
  title: string;
  location: string;
  subtitle: string;
  image: string;
  priceEur?: string;
  priceBtc?: string;
  kind: TabKey;
};

export const CATALOG: Record<TabKey, CatalogItem[]> = {
  buy: [
    { id: "buy-bg-apt", kind: "buy", title: "Riverside Apartment", location: "Belgrade, Serbia", subtitle: "2BR • Premium view", image: "/images/beograd.jpg", priceEur: "€185,000", priceBtc: "4.25 BTC" },
    { id: "buy-bud-loft", kind: "buy", title: "City Loft", location: "Budapest, Hungary", subtitle: "1BR • Modern interior", image: "/images/budapest.jpg", priceEur: "€210,000", priceBtc: "4.83 BTC" },
    { id: "buy-kotor", kind: "buy", title: "Bay Home", location: "Kotor, Montenegro", subtitle: "Sea view • Quiet area", image: "/images/kotor.jpg", priceEur: "€320,000", priceBtc: "7.36 BTC" },
  ],
  rent_daily: [
    { id: "rdub-1", kind: "rent_daily", title: "Weekend Loft", location: "Novi Sad, Serbia", subtitle: "Central • Fast check-in", image: "/images/ns.jpg", priceEur: "€79/night", priceBtc: "0.0018 BTC/night" },
    { id: "rdub-2", kind: "rent_daily", title: "Old Town Studio", location: "Dubrovnik, Croatia", subtitle: "Walkable • Cozy", image: "/images/dubrovnik.jpg", priceEur: "€110/night", priceBtc: "0.0025 BTC/night" },
    { id: "rdth-1", kind: "rent_daily", title: "Hillside Escape", location: "Thessaloniki, Greece", subtitle: "View • Chill", image: "/images/thessaloniki.jpg", priceEur: "€95/night", priceBtc: "0.0022 BTC/night" },
  ],
  rent_monthly: [
    { id: "rmbg-1", kind: "rent_monthly", title: "Business Apartment", location: "Belgrade, Serbia", subtitle: "Furnished • Long stay", image: "/images/beograd2.jpg", priceEur: "€1,200/mo", priceBtc: "0.028 BTC/mo" },
    { id: "rmsk-1", kind: "rent_monthly", title: "Modern Flat", location: "Skopje, N. Macedonia", subtitle: "New build • Quiet", image: "/images/skopje.jpg", priceEur: "€780/mo", priceBtc: "0.018 BTC/mo" },
    { id: "rmsa-1", kind: "rent_monthly", title: "Central Studio", location: "Sarajevo, BiH", subtitle: "Old town • Stylish", image: "/images/sarajevo.jpg", priceEur: "€690/mo", priceBtc: "0.016 BTC/mo" },
  ],
  flights: [
    { id: "fl-1", kind: "flights", title: "BEG → ATH", location: "Belgrade to Athens", subtitle: "Direct • 1h 50m", image: "/images/flight.jpg", priceEur: "€149", priceBtc: "0.0034 BTC" },
    { id: "fl-2", kind: "flights", title: "BEG → DBV", location: "Belgrade to Dubrovnik", subtitle: "1 stop • 3h 20m", image: "/images/flight.jpg", priceEur: "€129", priceBtc: "0.0030 BTC" },
    { id: "fl-3", kind: "flights", title: "SOF → BUD", location: "Sofia to Budapest", subtitle: "Direct • 1h 20m", image: "/images/flight.jpg", priceEur: "€99", priceBtc: "0.0023 BTC" },
  ],
  activities: [
    { id: "act-1", kind: "activities", title: "Danube Sunset Cruise", location: "Belgrade, Serbia", subtitle: "2 hours • Drinks", image: "/images/activity1.jpg", priceEur: "€35", priceBtc: "0.0008 BTC" },
    { id: "act-2", kind: "activities", title: "Old Town Walking Tour", location: "Budapest, Hungary", subtitle: "3 hours • Guide", image: "/images/activity2.jpg", priceEur: "€25", priceBtc: "0.0006 BTC" },
    { id: "act-3", kind: "activities", title: "Bay Kayak Experience", location: "Kotor, Montenegro", subtitle: "Half day • Gear included", image: "/images/activity.jpg", priceEur: "€45", priceBtc: "0.0010 BTC" },
  ],
};
