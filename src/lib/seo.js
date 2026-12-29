import { businessContact, findTourBySlug, localizePath, routes, stripLanguagePrefix } from "./site";
import { getPageTitle, translateText } from "./nativeI18n";
import { getLanding, landingTitle, landingDescription, transportHub, aboutPath, hubTitle, hubDescription, aboutTitle, aboutDescription } from "./transportLandings";

export const siteBaseUrl = "https://alsamatourscr.com/";
export const siteName = "Alsama Tours";

const pageSeo = {
  home: {
    path: routes.home,
    description: "Plan Costa Rica tours, private transport, shared shuttles, hotels and car rentals with Alsama Tours, a local travel team.",
    image: "og.jpg"
  },
  shuttle: {
    path: routes.shuttle,
    title: {
      en: "Costa Rica Shared Shuttles & Airport Transfers | Alsama Tours",
      es: "Shuttles en Costa Rica y traslados SJO | Alsama Tours",
      fr: "Navettes et transferts aéroport au Costa Rica | Alsama Tours"
    },
    description: {
      en: "Book shared shuttles from San José and SJO Airport to Jacó, Manuel Antonio, La Fortuna and Monteverde. Compare routes and request pickup details.",
      es: "Reserva shuttles desde San José y el aeropuerto SJO hacia Jacó, Manuel Antonio, La Fortuna y Monteverde. Consulta rutas y puntos de recogida.",
      fr: "Réservez des navettes depuis San José et l'aéroport SJO vers Jacó, Manuel Antonio, La Fortuna et Monteverde. Comparez les trajets et prises en charge."
    },
    image: "img/hero/3.webp"
  },
  privateTransport: {
    path: routes.privateTransport,
    title: {
      en: "Costa Rica Private Transfers & SJO Airport Pickup | Alsama Tours",
      es: "Transporte privado en Costa Rica y Aeropuerto SJO | Alsama Tours",
      fr: "Transferts privés et aéroport SJO au Costa Rica | Alsama Tours"
    },
    description: {
      en: "Request door-to-door private transfers from SJO, San José or Jacó to La Fortuna, Manuel Antonio and Monteverde. Compare routes for families and groups.",
      es: "Cotiza transporte privado puerta a puerta desde SJO, San José o Jacó a La Fortuna, Manuel Antonio y Monteverde. Traslados para familias y grupos.",
      fr: "Demandez un transfert privé depuis SJO, San José ou Jacó vers La Fortuna, Manuel Antonio et Monteverde, pour familles et groupes."
    },
    image: "img/tours/sj/Manuel_Antonio/1.webp"
  },
  rentACar: {
    path: routes.rentACar,
    description: "Request Costa Rica rent a car options with local route guidance for city, beach, mountain and multi-destination travel.",
    image: "img/hero/2.webp"
  },
  tours: {
    path: routes.tours,
    description: "Explore Costa Rica tours from San Jose and Jaco, including beaches, volcanoes, wildlife, waterfalls and adventure experiences.",
    image: "img/tours/sj/Arenal_Volcano_and_Hot_Springs/Arenal.webp"
  },
  hotels: {
    path: routes.hotels,
    description: "Browse Costa Rica hotel options by region and add lodging to your trip request with Alsama Tours.",
    image: "img/hotels/Hotel_Manuel_Antonio.webp"
  },
  privacy: {
    path: routes.privacy,
    description: "Read the Alsama Tours privacy policy for website forms, cart requests, WhatsApp messages and travel service coordination.",
    image: "og.jpg"
  },
  thankYou: {
    path: routes.thankYou,
    title: {
      en: "Thank You | Alsama Tours",
      es: "Gracias | Alsama Tours",
      fr: "Merci | Alsama Tours"
    },
    description: "Thank you for contacting Alsama Tours. Our local team will review your Costa Rica travel request.",
    image: "og.jpg",
    robots: "noindex, follow"
  },
  toursSanJose: {
    path: routes.toursSanJose,
    title: {
      en: "Tours from San Jose, Costa Rica | Alsama Tours",
      es: "Tours desde San José, Costa Rica | Alsama Tours",
      fr: "Excursions depuis San José, Costa Rica | Alsama Tours"
    },
    description: {
      en: "Compare day tours from San Jose to volcanoes, wildlife, beaches, waterfalls and cultural attractions across Costa Rica.",
      es: "Compara tours desde San José a volcanes, vida silvestre, playas, cataratas y atracciones culturales de Costa Rica.",
      fr: "Comparez les excursions depuis San José vers volcans, faune, plages, cascades et sites culturels du Costa Rica."
    },
    image: "img/tours/sj/Arenal_Volcano_and_Hot_Springs/Arenal.webp"
  },
  toursJaco: {
    path: routes.toursJaco,
    title: {
      en: "Tours from Jaco, Costa Rica | Alsama Tours",
      es: "Tours desde Jacó, Costa Rica | Alsama Tours",
      fr: "Excursions depuis Jacó, Costa Rica | Alsama Tours"
    },
    description: {
      en: "Explore tours from Jaco for rafting, waterfalls, wildlife, rainforest, national parks and ocean experiences on Costa Rica's Central Pacific.",
      es: "Explora tours desde Jacó de rafting, cataratas, vida silvestre, bosque tropical, parques nacionales y experiencias marinas.",
      fr: "Découvrez les excursions depuis Jacó: rafting, cascades, faune, forêt tropicale, parcs nationaux et expériences marines."
    },
    image: "img/tours/jaco/White _Water_Rafting/Rafting-1.webp"
  },
  manuelAntonioDestination: {
    path: routes.manuelAntonioDestination,
    title: {
      en: "Manuel Antonio Tours & Day Trips | Alsama Tours",
      es: "Tours y excursiones a Manuel Antonio | Alsama Tours",
      fr: "Excursions à Manuel Antonio | Alsama Tours"
    },
    description: {
      en: "Plan Manuel Antonio tours with guided wildlife walks, Pacific scenery, beaches and day-trip options from San Jose.",
      es: "Planea tours a Manuel Antonio con caminatas guiadas, vida silvestre, playas del Pacífico y opciones desde San José.",
      fr: "Planifiez Manuel Antonio avec balades guidées, faune tropicale, plages du Pacifique et options depuis San José."
    },
    image: "img/tours/sj/Manuel_Antonio/1.webp"
  },
  arenalDestination: {
    path: routes.arenalDestination,
    title: {
      en: "Arenal Volcano & Hot Springs Tours from San José | Alsama Tours",
      es: "Tours al Volcán Arenal y aguas termales desde San José | Alsama Tours",
      fr: "Volcan Arenal et sources chaudes depuis San José | Alsama Tours"
    },
    description: {
      en: "Explore a 13-hour Arenal Volcano and hot springs tour from San José, including scenic viewpoints and La Fortuna. Request dates and pickup information.",
      es: "Tour de 13 horas desde San José al Volcán Arenal, La Fortuna y aguas termales. Consulta fechas disponibles, inclusiones y puntos de recogida.",
      fr: "Excursion de 13 heures depuis San José au volcan Arenal, à La Fortuna et aux sources chaudes. Demandez les dates et la prise en charge."
    },
    image: "img/tours/sj/Arenal_Volcano_and_Hot_Springs/Arenal.webp"
  },
  privateTransferGuide: {
    path: routes.privateTransferGuide,
    title: {
      en: "Costa Rica Private Transfer Guide | Alsama Tours",
      es: "Guía de transporte privado en Costa Rica | Alsama Tours",
      fr: "Guide des transferts privés au Costa Rica | Alsama Tours"
    },
    description: {
      en: "Compare common private transfer routes from San Jose to Jaco, Manuel Antonio, Arenal and Monteverde, with planning tips for pickups, stops and luggage.",
      es: "Compara rutas de transporte privado desde San José a Jacó, Manuel Antonio, Arenal y Monteverde, con consejos sobre recogida, paradas y equipaje.",
      fr: "Comparez les transferts privés depuis San José vers Jacó, Manuel Antonio, Arenal et Monteverde, avec conseils sur prise en charge, arrêts et bagages."
    },
    image: "img/gallery/Buseta.webp"
  },
  sjoAirportGuide: {
    path: routes.sjoAirportGuide,
    title: {
      en: "SJO Airport Transportation Guide | Alsama Tours",
      es: "Guía de transporte desde el Aeropuerto SJO | Alsama Tours",
      fr: "Guide des transports depuis l'aéroport SJO | Alsama Tours"
    },
    description: {
      en: "Plan transportation from SJO airport to San Jose, Jaco, Arenal, Monteverde and Manuel Antonio with arrival, luggage and pickup planning tips.",
      es: "Planea transporte desde el aeropuerto SJO hacia San José, Jacó, Arenal, Monteverde y Manuel Antonio con consejos de llegada, equipaje y recogida.",
      fr: "Planifiez le transport depuis l'aéroport SJO vers San José, Jacó, Arenal, Monteverde et Manuel Antonio avec conseils d'arrivée et de prise en charge."
    },
    image: "img/gallery/Private.webp"
  }
};

function normalizePath(pathname) {
  const cleaned = String(pathname || routes.home).replace(/\/+$/, "");
  return cleaned || routes.home;
}

function runtimeOrigin() { return new URL(siteBaseUrl).origin; }

function runtimeBaseUrl() { return siteBaseUrl; }

export function absoluteUrl(value = "") {
  if (/^https?:\/\//i.test(value)) return value;
  if (String(value).startsWith("/")) return new URL(value, runtimeOrigin()).href;
  return new URL(value, runtimeBaseUrl()).href;
}

function canonicalUrl(pathname) {
  const normalized = normalizePath(pathname);
  const canonicalPath = normalized === "/" ? "/" : `${normalized}/`;
  return new URL(canonicalPath.replace(/^\/+/, ""), runtimeBaseUrl()).href;
}

function routeKeyFromPath(pathname) {
  const path = normalizePath(pathname);
  return Object.entries(pageSeo).find(([, value]) => value.path === path)?.[0] || null;
}

function localizedDescription(value, language) {
  const source = typeof value === "object" ? (value[language] || value.en) : translateText(value, language);
  return source.length > 160 ? `${source.slice(0, 157).trim()}...` : source;
}

function buildAlternates(basePath) {
  return {
    en: canonicalUrl(localizePath(basePath, "en")),
    es: canonicalUrl(localizePath(basePath, "es")),
    fr: canonicalUrl(localizePath(basePath, "fr")),
    "x-default": canonicalUrl(localizePath(basePath, "en"))
  };
}

export function getRouteSeo(pathname, language = "en") {
  const localizedPathname = normalizePath(pathname);
  const basePath = normalizePath(stripLanguagePrefix(localizedPathname));
  const landing=getLanding(basePath);
  if(landing||basePath===transportHub||basePath===aboutPath){
    const title=(landing?landingTitle(landing,language):basePath===transportHub?hubTitle[language]:aboutTitle[language])+" | "+siteName;
    const description=localizedDescription(landing?landingDescription(landing,language):basePath===transportHub?hubDescription[language]:aboutDescription[language],language);
    return {title,description,canonical:canonicalUrl(localizePath(basePath,language)),alternates:buildAlternates(basePath),image:absoluteUrl("og.jpg"),type:"website",schema:buildSchema(basePath,language,title,description)};
  }
  const routeKey = routeKeyFromPath(basePath);

  if (routeKey) {
    const meta = pageSeo[routeKey];
    const title = meta.title?.[language] || getPageTitle(routeKey, language);
    const description = localizedDescription(meta.description, language);
    return {
      title,
      description,
      canonical: canonicalUrl(localizePath(basePath, language)),
      alternates: buildAlternates(basePath),
      image: absoluteUrl(meta.image),
      type: "website",
      robots: meta.robots,
      schema: buildSchema(basePath, language, title, description)
    };
  }

  const tourPrefix = `${routes.tours}/`;
  if (basePath.startsWith(tourPrefix)) {
    const tour = findTourBySlug(basePath.slice(tourPrefix.length));
    if (tour) {
      const origin= tour.origin==="jaco"?"Jacó":"San José";
      const tourTitle = translateText(tour.title,language);
      const title = ({en:`${tourTitle}${/\btour\b/i.test(tourTitle) ? "" : " Tour"} from ${origin}`,es:`${tourTitle} desde ${origin}`,fr:`${tourTitle} depuis ${origin}`})[language]+" | "+siteName;
      const excerpt = translateText(tour.excerpt, language);
      const description = localizedDescription(({en:`Book ${tourTitle} from ${origin}, Costa Rica. ${excerpt}`,es:`Reserva ${tourTitle} desde ${origin}, Costa Rica. ${excerpt}`,fr:`Réservez ${tourTitle} depuis ${origin}, Costa Rica. ${excerpt}`})[language] || excerpt, "en");
      return {
        title,
        description,
        canonical: canonicalUrl(localizePath(basePath, language)),
        alternates: buildAlternates(basePath),
        image: absoluteUrl(tour.image),
        type: "article",
        schema: buildSchema(basePath, language, title, description, tour)
      };
    }
  }

  const title = `Page Not Found | ${siteName}`;
  return {
    title,
    description: "This Alsama Tours page could not be found.",
    canonical: canonicalUrl(localizePath(routes.home, language)),
    alternates: buildAlternates(routes.home),
    image: absoluteUrl("og.jpg"),
    type: "website",
    robots: "noindex, follow",
    schema: buildSchema(routes.home, language, title, "This Alsama Tours page could not be found.")
  };
}

function buildSchema(basePath, language, title, description, tour) {
  const localizedPagePath = localizePath(basePath, language);
  const business = {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    "@id": `${siteBaseUrl}#local-business`,
    name: siteName,
    url: siteBaseUrl,
    image: absoluteUrl("og.jpg"),
    email: "info@alsamatourscr.com",
    telephone: businessContact.phoneHref.replace("tel:", ""),
    priceRange: "$$",
    sameAs: [
      "https://www.visitcostarica.com/planning-your-trip/local-agency/alsama-tours",
      "https://www.tripadvisor.com/Attraction_Review-g309293-d23810882-Reviews-Alsama_Tours-San_Jose_San_Jose_Metro_Province_of_San_Jose.html",
      "https://www.getyourguide.com/ro-ro/alsama-tours-s308586/",
      businessContact.facebook,
      businessContact.instagram
    ],
    areaServed: [
      { "@type": "Country", name: "Costa Rica" },
      { "@type": "City", name: "San Jose" },
      { "@type": "City", name: "Jaco" }
    ],
    address: {
      "@type": "PostalAddress",
      addressCountry: "CR"
    },
    makesOffer: [
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "Costa Rica tours" } },
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "Private transportation" } },
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "Shared shuttles" } },
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "Hotels and car rentals" } }
    ]
  };

  const webPage = {
    "@context": "https://schema.org",
    "@type": tour ? "TouristTrip" : "WebPage",
    "@id": `${canonicalUrl(localizedPagePath)}#webpage`,
    inLanguage: language,
    name: title,
    description,
    url: canonicalUrl(localizedPagePath),
    image: tour ? absoluteUrl(tour.image) : absoluteUrl("og.jpg"),
    provider: { "@id": business["@id"] }
  };

  if (tour) {
    webPage.touristType = "Travelers in Costa Rica";
    webPage.offers = {
      "@type": "Offer",
      price: tour.price,
      priceCurrency: "USD",
      url: canonicalUrl(localizedPagePath)
    };
    webPage.itinerary = tour.locations.map((name) => ({ "@type": "Place", name }));
  }

  const breadcrumbItems = [{ name: translateText("Home", language), path: routes.home }];

  if (tour) {
    breadcrumbItems.push(
      { name: translateText("Tours", language), path: routes.tours },
      { name: title.replace(` | ${siteName}`, ""), path: basePath }
    );
  } else if (basePath !== routes.home) {
    breadcrumbItems.push({ name: title.replace(` | ${siteName}`, ""), path: basePath });
  }

  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${canonicalUrl(localizedPagePath)}#breadcrumbs`,
    itemListElement: breadcrumbItems.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: canonicalUrl(localizePath(item.path, language))
    }))
  };

  return [business, webPage, breadcrumbs];
}

function setMeta(selector, attrs, content) {
  let element = document.head.querySelector(selector);
  if (!element) {
    element = document.createElement("meta");
    Object.entries(attrs).forEach(([name, value]) => element.setAttribute(name, value));
    document.head.appendChild(element);
  }
  element.setAttribute("content", content);
}

function setLink(selector, attrs, href) {
  let element = document.head.querySelector(selector);
  if (!element) {
    element = document.createElement("link");
    Object.entries(attrs).forEach(([name, value]) => element.setAttribute(name, value));
    document.head.appendChild(element);
  }
  element.setAttribute("href", href);
}

function setJsonLd(id, data) {
  let element = document.getElementById(id);
  if (!element) {
    element = document.createElement("script");
    element.type = "application/ld+json";
    element.id = id;
    document.head.appendChild(element);
  }
  element.textContent = JSON.stringify(data);
}

export function applySeo(seo) {
  document.title = seo.title;
  setMeta('meta[name="description"]', { name: "description" }, seo.description);
  setMeta('meta[name="robots"]', { name: "robots" }, seo.robots || "index, follow");
  setLink('link[rel="canonical"]', { rel: "canonical" }, seo.canonical);

  Object.entries(seo.alternates || {}).forEach(([hreflang, href]) => {
    setLink(
      `link[rel="alternate"][hreflang="${hreflang}"]`,
      { rel: "alternate", hreflang },
      href
    );
  });

  setMeta('meta[property="og:site_name"]', { property: "og:site_name" }, siteName);
  setMeta('meta[property="og:title"]', { property: "og:title" }, seo.title);
  setMeta('meta[property="og:description"]', { property: "og:description" }, seo.description);
  setMeta('meta[property="og:type"]', { property: "og:type" }, seo.type);
  setMeta('meta[property="og:url"]', { property: "og:url" }, seo.canonical);
  setMeta('meta[property="og:image"]', { property: "og:image" }, seo.image);
  setMeta('meta[property="og:image:alt"]', { property: "og:image:alt" }, `${siteName} Costa Rica travel services`);

  setMeta('meta[name="twitter:card"]', { name: "twitter:card" }, "summary_large_image");
  setMeta('meta[name="twitter:title"]', { name: "twitter:title" }, seo.title);
  setMeta('meta[name="twitter:description"]', { name: "twitter:description" }, seo.description);
  setMeta('meta[name="twitter:image"]', { name: "twitter:image" }, seo.image);
  setJsonLd("alsama-local-business-schema", seo.schema);
}
