import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowRight, MapPinned, Navigation as NavigationIcon } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { asset, homeLinks, routes } from "../lib/site";
import { destinationImageAlt } from "../lib/imageAlt";
import { Map, MapControls, MapMarker, MapRoute, MarkerContent, MarkerPopup } from "./ui/map";
const destinations = [
  {
    id: "san-jose",
    name: "San Jose",
    label: "Airport + city base",
    coords: [-84.0907, 9.9281],
    tone: "hub",
    image: asset("img/gallery/City-bus.webp"),
    bestFor: "Arrivals, city nights and Central Valley day trips.",
    services: ["Airport pickup", "Hotels", "City tours"],
    cta: "Plan from San Jose",
    to: routes.toursSanJose,
    route: [[-84.0907, 9.9281], [-84.2207, 10.0081], [-84.7032, 10.4678]]
  },
  {
    id: "jaco",
    name: "Jaco",
    label: "Pacific beach hub",
    coords: [-84.6356, 9.6148],
    tone: "beach",
    image: asset("img/gallery/Day_Tour.webp"),
    bestFor: "Beach days, adventure parks and quick Pacific transfers.",
    services: ["Shuttle", "Private transport", "Day tours"],
    cta: "Explore Jaco tours",
    to: routes.toursJaco,
    route: [[-84.0907, 9.9281], [-84.36, 9.78], [-84.6356, 9.6148]]
  },
  {
    id: "arenal",
    name: "Arenal",
    label: "Volcano + hot springs",
    coords: [-84.7032, 10.4678],
    tone: "volcano",
    image: asset("img/tours/sj/Arenal_Volcano_and_Hot_Springs/Arenal.webp"),
    bestFor: "Volcano views, hot springs and mountain scenery.",
    services: ["Private route", "Full-day tour", "Hotel pairing"],
    cta: "See Arenal tour",
    to: routes.arenalDestination,
    route: [[-84.0907, 9.9281], [-84.31, 10.1], [-84.7032, 10.4678]]
  },
  {
    id: "monteverde",
    name: "Monteverde",
    label: "Cloud forest",
    coords: [-84.8255, 10.3005],
    tone: "forest",
    image: asset("img/gallery/Private.webp"),
    bestFor: "Cloud forest walks, hanging bridges and cooler nights.",
    services: ["Private transport", "Hotels", "Custom route"],
    cta: "Ask for route",
    to: homeLinks.contact,
    route: [[-84.0907, 9.9281], [-84.49, 10.08], [-84.8255, 10.3005]]
  },
  {
    id: "manuel-antonio",
    name: "Manuel Antonio",
    label: "Wildlife + beach",
    coords: [-84.1557, 9.3894],
    tone: "beach",
    image: asset("img/tours/sj/Manuel_Antonio/1.webp"),
    bestFor: "Wildlife trails, ocean views and family-friendly beach time.",
    services: ["Day tour", "Private pickup", "Hotel stay"],
    cta: "See Manuel Antonio",
    to: routes.manuelAntonioDestination,
    route: [[-84.0907, 9.9281], [-84.36, 9.78], [-84.6356, 9.6148], [-84.1557, 9.3894]]
  },
  {
    id: "tortuguero",
    name: "Tortuguero",
    label: "Canals + rainforest",
    coords: [-83.505, 10.541],
    tone: "forest",
    image: asset("img/gallery/Vacation_packages.webp"),
    bestFor: "Multi-day rainforest plans, canals and nature-focused stays.",
    services: ["Package planning", "Transfers", "Hotels"],
    cta: "Build this route",
    to: homeLinks.contact,
    route: [[-84.0907, 9.9281], [-83.86, 10.19], [-83.505, 10.541]]
  }
];

const mapRoutes = destinations.map((destination) => destination.route).filter(Boolean);

const costaRicaMapStyle = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "&copy; OpenStreetMap contributors"
    }
  },
  layers: [
    {
      id: "osm",
      type: "raster",
      source: "osm"
    }
  ]
};

export function DestinationMap() {
  const { localize, language, t } = useLanguage();
  const mapRef = useRef(null);
  const [activeDestination, setActiveDestination] = useState(destinations[1]);
  const activeRoute = activeDestination.route || [];

  function selectDestination(destination) {
    setActiveDestination(destination);
    mapRef.current?.flyTo({
      center: destination.coords,
      zoom: destination.id === "san-jose" ? 7.4 : 8.05,
      pitch: 34,
      bearing: destination.id === "tortuguero" ? 14 : -8,
      duration: 950,
      essential: true
    });
  }

  return (
    <div className="home-map">
      <div className="home-map__canvas" aria-label="Interactive map of Costa Rica travel destinations">
        <Map
          ref={mapRef}
          theme="light"
          styles={{ light: costaRicaMapStyle, dark: costaRicaMapStyle }}
          center={[-84.25, 9.92]}
          zoom={6.55}
          pitch={28}
          minZoom={5.8}
          maxZoom={10}
          cooperativeGestures
        >
          {mapRoutes.map((coordinates, index) => (
            <MapRoute
              key={`route-base-${index}`}
              id={`home-route-base-${index}`}
              coordinates={coordinates}
              color="#2d9aa0"
              width={2}
              opacity={0.2}
              dashArray={[1.4, 1.4]}
              interactive={false}
            />
          ))}

          {activeRoute.length > 1 ? (
            <MapRoute
              key={activeDestination.id}
              id={`home-route-active-${activeDestination.id}`}
              coordinates={activeRoute}
              color="#d7a646"
              width={6}
              opacity={0.95}
            />
          ) : null}

          {destinations.map((destination) => {
            const isActive = activeDestination.id === destination.id;
            return (
              <MapMarker
                key={destination.id}
                longitude={destination.coords[0]}
                latitude={destination.coords[1]}
                onClick={() => selectDestination(destination)}
              >
                <MarkerContent>
                  <button
                    className={`home-map__marker home-map__marker--${destination.tone} ${isActive ? "is-active" : ""}`}
                    type="button"
                    aria-pressed={isActive}
                    aria-label={`Show ${destination.name}`}
                  />
                </MarkerContent>
                <MarkerPopup className="home-map__popup">
                  <strong>{destination.name}</strong>
                  <span>{destination.label}</span>
                </MarkerPopup>
              </MapMarker>
            );
          })}
          <MapControls showFullscreen />
        </Map>
      </div>

      <div className="home-map__panel">
        <span className="home-eyebrow">Routes we coordinate</span>
        <h2>Pick a destination. See the route.</h2>
        <p>
          Tap a place to focus the map, highlight the route and see what Alsama can coordinate there.
        </p>

        <div className="home-map__destinations" aria-label="Choose a destination">
          {destinations.map((destination) => (
            <button
              key={destination.id}
              className={activeDestination.id === destination.id ? "is-active" : ""}
              type="button"
              onClick={() => selectDestination(destination)}
            >
              <MapPinned size={16} aria-hidden="true" />
              <span>{destination.name}</span>
            </button>
          ))}
        </div>

        <motion.article
          className="home-route-card"
          key={activeDestination.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
        >
          <img src={activeDestination.image} alt={destinationImageAlt(t(activeDestination.name), language)} />
          <div className="home-route-card__body">
            <span>{activeDestination.label}</span>
            <h3>{activeDestination.name}</h3>
            <p>{activeDestination.bestFor}</p>
            <div className="home-route-card__chips">
              {activeDestination.services.map((service) => (
                <small key={service}>{service}</small>
              ))}
            </div>
            <div className="home-route-card__actions">
              <Link className="home-btn home-btn--primary" to={localize(activeDestination.to)}>
                {activeDestination.cta} <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <a className="home-btn home-btn--ghost" href="#contact">
                Quote route <NavigationIcon size={17} aria-hidden="true" />
              </a>
            </div>
          </div>
        </motion.article>
      </div>
    </div>
  );
}

