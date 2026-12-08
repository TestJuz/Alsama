import { Link } from "react-router-dom";
import { SiteLayout } from "../components/SiteLayout";
import { useLanguage } from "../context/LanguageContext";
import { homeLinks, routes } from "../lib/site";

const policyContent = {
  en: {
    title: "Privacy Policy",
    back: "Back to home",
    updated: "Last updated: December 8, 2026",
    intro:
      "This policy explains how Alsama Tours collects and uses information when you visit this website, contact us, request a reservation, build a trip cart or ask for tours, hotels, transport, shuttle service or car rental support.",
    sections: [
      {
        heading: "Information we collect",
        body: [
          "We collect the information you choose to send through our forms, cart requests, WhatsApp links or direct messages. This may include your name, email address, phone number, travel dates, pickup or hotel details, destinations, number of travelers, selected services, room or vehicle preferences and any other details needed to answer your request or coordinate a reservation.",
          "The site also uses normal technical information required to operate online, such as browser type, device information, pages visited, IP address, language preference, cart contents saved on your device and basic interaction data from maps, routes and forms."
        ]
      },
      {
        heading: "How we use information",
        list: [
          "To respond to questions and quote requests.",
          "To coordinate reservations for tours, hotels, shuttles, private transport, car rentals and vacation packages.",
          "To send confirmations, follow up about availability, clarify pickup details and provide customer support.",
          "To improve the website, fix errors, understand which services travelers request and keep the site secure.",
          "To comply with legal, accounting, tax, fraud prevention or safety obligations when they apply."
        ]
      },
      {
        heading: "Reservations, payments and sensitive details",
        body: [
          "Some reservation details are necessary to complete a booking. If you do not provide the information needed for a requested service, we may not be able to quote, reserve or coordinate that service.",
          "Please do not send full credit card numbers, passport numbers, medical details or other sensitive information through the general contact form unless we specifically ask for it through an appropriate booking process. Payment or supplier information may be handled by third-party providers, hotels, tour operators, transport companies or reservation partners."
        ]
      },
      {
        heading: "Sharing information",
        body: [
          "We share information only as reasonably needed to operate the website, respond to you, complete reservations or protect the business. This can include service providers such as Cloudflare for website infrastructure and analytics, Resend for reservation emails, WhatsApp when you choose to message us, map or route providers, hosting providers, email services, hotels, tour suppliers, transport companies, rental car partners, payment processors, professional advisers or public authorities when required by law.",
          "Third-party websites and services have their own privacy practices. Their policies apply when you leave our site, open WhatsApp, use a payment link, interact with maps or complete a booking with a supplier."
        ]
      },
      {
        heading: "Cookies and local storage",
        body: [
          "The site may use cookies, similar technologies or browser storage for normal functions such as saving your language choice, keeping your trip cart available on your device, loading maps, measuring basic site performance and preventing misuse.",
          "We use Cloudflare Web Analytics to measure aggregate page views, referral sources and site performance. It does not use cookies to track visitors. We do not transmit the contents of reservation forms or cart details through this analytics integration."
        ]
      },
      {
        heading: "Retention and security",
        body: [
          "We keep personal information only as long as reasonably needed for the purpose collected, including reservation support, customer service, legal records, accounting, fraud prevention and business administration. We use reasonable technical and organizational measures to protect information, but no website, email or messaging service can be guaranteed completely secure."
        ]
      },
      {
        heading: "Your choices",
        body: [
          "You may ask us to review, correct or delete information you have sent to us, subject to information we need to keep for legal, accounting, security or reservation reasons. You can also clear browser storage from your device to remove local language and cart preferences."
        ]
      },
      {
        heading: "Children",
        body: [
          "This website is intended for travel planning by adults. We do not knowingly collect personal information from children without the involvement of a parent, guardian or responsible adult traveler."
        ]
      },
      {
        heading: "Contact",
        body: [
          "For privacy questions or requests, contact Alsama Tours at jeaustin.rdz@gmail.com. We may update this policy from time to time, and the updated version will be posted on this page."
        ]
      }
    ]
  },
  es: {
    title: "Politica de privacidad",
    back: "Volver al inicio",
    updated: "Última actualización: 8 de diciembre de 2026",
    intro:
      "Esta politica explica como Alsama Tours recopila y usa informacion cuando visitas este sitio web, nos contactas, solicitas una reserva, armas un carrito de viaje o preguntas por tours, hoteles, transporte, shuttle o alquiler de autos.",
    sections: [
      {
        heading: "Informacion que recopilamos",
        body: [
          "Recopilamos la informacion que decides enviar por formularios, solicitudes del carrito, enlaces de WhatsApp o mensajes directos. Esto puede incluir nombre, correo, telefono, fechas de viaje, hotel o punto de recogida, destinos, cantidad de viajeros, servicios seleccionados, preferencias de habitacion o vehiculo y cualquier otro detalle necesario para responder o coordinar una reserva.",
          "El sitio tambien usa informacion tecnica normal para operar en linea, como tipo de navegador, datos del dispositivo, paginas visitadas, direccion IP, preferencia de idioma, contenido del carrito guardado en tu dispositivo y datos basicos de interaccion con mapas, rutas y formularios."
        ]
      },
      {
        heading: "Como usamos la informacion",
        list: [
          "Para responder preguntas y solicitudes de cotizacion.",
          "Para coordinar reservas de tours, hoteles, shuttles, transporte privado, alquiler de autos y paquetes vacacionales.",
          "Para enviar confirmaciones, dar seguimiento a disponibilidad, aclarar detalles de recogida y brindar soporte.",
          "Para mejorar el sitio, corregir errores, entender que servicios solicitan los viajeros y mantener el sitio seguro.",
          "Para cumplir obligaciones legales, contables, tributarias, de prevencion de fraude o seguridad cuando apliquen."
        ]
      },
      {
        heading: "Reservas, pagos y detalles sensibles",
        body: [
          "Algunos datos de reserva son necesarios para completar una reservacion. Si no brindas la informacion requerida para un servicio solicitado, es posible que no podamos cotizar, reservar o coordinar ese servicio.",
          "No envies numeros completos de tarjeta, pasaportes, datos medicos u otra informacion sensible por el formulario general, salvo que la solicitemos especificamente mediante un proceso de reserva adecuado. La informacion de pago o de proveedor puede ser gestionada por terceros como hoteles, operadores de tours, empresas de transporte, socios de alquiler de autos, procesadores de pago o proveedores de reservas."
        ]
      },
      {
        heading: "Con quien compartimos informacion",
        body: [
          "Compartimos informacion solo cuando es razonablemente necesario para operar el sitio, responderte, completar reservas o proteger el negocio. Esto puede incluir proveedores como Cloudflare para infraestructura web y analítica, Resend para correos de reserva, WhatsApp cuando decides escribirnos, proveedores de mapas o rutas, hosting, servicios de correo, hoteles, operadores de tours, empresas de transporte, rent-a-car, procesadores de pago, asesores profesionales o autoridades publicas cuando la ley lo requiera.",
          "Los sitios y servicios de terceros tienen sus propias practicas de privacidad. Sus politicas aplican cuando sales de nuestro sitio, abres WhatsApp, usas un enlace de pago, interactuas con mapas o completas una reserva con un proveedor."
        ]
      },
      {
        heading: "Cookies y almacenamiento local",
        body: [
          "El sitio puede usar cookies, tecnologias similares o almacenamiento del navegador para funciones normales como guardar tu idioma, mantener disponible tu carrito de viaje en tu dispositivo, cargar mapas, medir funcionamiento basico del sitio y prevenir usos indebidos.",
          "Utilizamos Cloudflare Web Analytics para medir visitas, fuentes de tráfico y rendimiento de forma agregada, sin cookies de seguimiento. Esta integración no envía el contenido de los formularios de reserva ni los detalles del carrito."
        ]
      },
      {
        heading: "Conservacion y seguridad",
        body: [
          "Conservamos informacion personal solo durante el tiempo razonablemente necesario para el proposito para el que fue recopilada, incluyendo soporte de reservas, atencion al cliente, registros legales, contabilidad, prevencion de fraude y administracion del negocio. Usamos medidas tecnicas y organizativas razonables para proteger la informacion, pero ningun sitio web, correo o servicio de mensajeria puede garantizar seguridad absoluta."
        ]
      },
      {
        heading: "Tus opciones",
        body: [
          "Puedes pedirnos revisar, corregir o eliminar informacion que nos hayas enviado, sujeto a datos que debamos conservar por razones legales, contables, de seguridad o de reserva. Tambien puedes borrar el almacenamiento del navegador en tu dispositivo para eliminar preferencias locales de idioma y carrito."
        ]
      },
      {
        heading: "Menores de edad",
        body: [
          "Este sitio esta pensado para planificacion de viajes por adultos. No recopilamos intencionalmente informacion personal de menores sin la participacion de un padre, tutor o adulto responsable del viaje."
        ]
      },
      {
        heading: "Contacto",
        body: [
          "Para preguntas o solicitudes de privacidad, contacta a Alsama Tours en jeaustin.rdz@gmail.com. Podemos actualizar esta politica ocasionalmente, y la version actualizada se publicara en esta pagina."
        ]
      }
    ]
  },
  fr: {
    title: "Politique de confidentialite",
    back: "Retour a l'accueil",
    updated: "Dernière mise à jour : 8 décembre 2026",
    intro:
      "Cette politique explique comment Alsama Tours collecte et utilise les informations lorsque vous visitez ce site, nous contactez, demandez une reservation, creez un panier de voyage ou demandez de l'aide pour des excursions, hotels, transports, navettes ou locations de voiture.",
    sections: [
      {
        heading: "Informations que nous collectons",
        body: [
          "Nous collectons les informations que vous choisissez d'envoyer par formulaires, demandes du panier, liens WhatsApp ou messages directs. Cela peut inclure votre nom, e-mail, telephone, dates de voyage, hotel ou lieu de prise en charge, destinations, nombre de voyageurs, services selectionnes, preferences de chambre ou de vehicule et tout autre detail necessaire pour repondre ou coordonner une reservation.",
          "Le site utilise aussi des informations techniques normales pour fonctionner en ligne, comme le type de navigateur, les donnees de l'appareil, les pages consultees, l'adresse IP, la preference de langue, le contenu du panier conserve sur votre appareil et des donnees de base liees aux cartes, itineraires et formulaires."
        ]
      },
      {
        heading: "Comment nous utilisons les informations",
        list: [
          "Pour repondre aux questions et demandes de devis.",
          "Pour coordonner les reservations d'excursions, hotels, navettes, transports prives, locations de voiture et forfaits vacances.",
          "Pour envoyer des confirmations, verifier les disponibilites, clarifier les details de prise en charge et fournir une assistance.",
          "Pour ameliorer le site, corriger les erreurs, comprendre les services demandes par les voyageurs et proteger le site.",
          "Pour respecter les obligations legales, comptables, fiscales, de prevention de fraude ou de securite lorsqu'elles s'appliquent."
        ]
      },
      {
        heading: "Reservations, paiements et details sensibles",
        body: [
          "Certaines informations de reservation sont necessaires pour finaliser une demande. Si vous ne fournissez pas les informations requises pour un service, nous pourrions ne pas pouvoir fournir un devis, reserver ou coordonner ce service.",
          "N'envoyez pas de numeros complets de carte bancaire, passeports, informations medicales ou autres donnees sensibles par le formulaire general, sauf si nous les demandons specifiquement dans un processus de reservation approprie. Les informations de paiement ou de fournisseur peuvent etre traitees par des tiers comme hotels, operateurs d'excursions, transporteurs, partenaires de location de voiture, processeurs de paiement ou fournisseurs de reservation."
        ]
      },
      {
        heading: "Partage des informations",
        body: [
          "Nous partageons les informations seulement lorsque cela est raisonnablement necessaire pour exploiter le site, vous repondre, finaliser des reservations ou proteger l'entreprise. Cela peut inclure Cloudflare pour l’infrastructure web et les statistiques, Resend pour les e-mails de réservation, WhatsApp lorsque vous choisissez de nous ecrire, des fournisseurs de cartes ou d'itineraires, l'hebergement, les services e-mail, hotels, operateurs d'excursions, transporteurs, partenaires de location, processeurs de paiement, conseillers professionnels ou autorites publiques lorsque la loi l'exige.",
          "Les sites et services tiers ont leurs propres pratiques de confidentialite. Leurs politiques s'appliquent lorsque vous quittez notre site, ouvrez WhatsApp, utilisez un lien de paiement, interagissez avec des cartes ou finalisez une reservation avec un fournisseur."
        ]
      },
      {
        heading: "Cookies et stockage local",
        body: [
          "Le site peut utiliser des cookies, technologies similaires ou stockage du navigateur pour des fonctions normales, comme conserver votre choix de langue, garder votre panier disponible sur votre appareil, charger les cartes, mesurer le fonctionnement de base du site et prevenir les abus.",
          "Nous utilisons Cloudflare Web Analytics pour mesurer les visites, les sources de trafic et les performances de façon agrégée, sans cookies de suivi. Cette intégration ne transmet pas le contenu des formulaires de réservation ni les détails du panier."
        ]
      },
      {
        heading: "Conservation et securite",
        body: [
          "Nous conservons les informations personnelles seulement aussi longtemps que raisonnablement necessaire pour l'objectif initial, y compris l'assistance aux reservations, le service client, les dossiers legaux, la comptabilite, la prevention de fraude et l'administration de l'entreprise. Nous utilisons des mesures techniques et organisationnelles raisonnables pour proteger les informations, mais aucun site, e-mail ou service de messagerie ne peut etre garanti completement securise."
        ]
      },
      {
        heading: "Vos choix",
        body: [
          "Vous pouvez nous demander de consulter, corriger ou supprimer les informations que vous nous avez envoyees, sous reserve des informations que nous devons conserver pour des raisons legales, comptables, de securite ou de reservation. Vous pouvez aussi effacer le stockage du navigateur sur votre appareil pour supprimer les preferences locales de langue et de panier."
        ]
      },
      {
        heading: "Enfants",
        body: [
          "Ce site est destine a la planification de voyages par des adultes. Nous ne collectons pas sciemment d'informations personnelles d'enfants sans l'implication d'un parent, tuteur ou adulte responsable du voyage."
        ]
      },
      {
        heading: "Contact",
        body: [
          "Pour toute question ou demande relative a la confidentialite, contactez Alsama Tours a jeaustin.rdz@gmail.com. Nous pouvons mettre a jour cette politique de temps en temps, et la version actualisee sera publiee sur cette page."
        ]
      }
    ]
  }
};

function renderSection(section) {
  return (
    <section className="privacy-section" key={section.heading}>
      <h2>{section.heading}</h2>
      {section.body?.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      {section.list ? (
        <ul>
          {section.list.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export function PrivacyPolicyPage() {
  const { localize } = useLanguage();
  const { language } = useLanguage();
  const content = policyContent[language] || policyContent.en;

  return (
    <SiteLayout
      homeTo={homeLinks.home}
      contactTo={homeLinks.contact}
      brandTo={routes.home}
      footerBackToTop="#privacy-top"
      footerLabel="Copyright"
    >
      <main className="privacy-page" id="privacy-top" data-no-translate>
        <section className="privacy-hero">
          <div className="container privacy-hero__inner">
            <Link className="privacy-back" to={localize(routes.home)}>{content.back}</Link>
            <p>{content.updated}</p>
            <h1>{content.title}</h1>
            <span>{content.intro}</span>
          </div>
        </section>

        <div className="container privacy-content">
          {content.sections.map(renderSection)}
        </div>
      </main>
    </SiteLayout>
  );
}
