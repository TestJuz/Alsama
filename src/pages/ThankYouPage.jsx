import { Link, useLocation } from "react-router-dom";
import { ArrowRight, CheckCircle2, Clock3, MessageCircle } from "lucide-react";
import { SiteLayout } from "../components/SiteLayout";
import { useLanguage } from "../context/LanguageContext";
import { homeLinks, routes } from "../lib/site";

const nextSteps = [
  "We review your dates, route and selected services.",
  "A local team member checks availability and pickup details.",
  "You receive the next steps by email, with WhatsApp support available for urgent updates."
];

const reservationCopy = {
  en: {
    kicker: "Pending verification",
    heading: "Reservation request received",
    summary: "Your request was sent to the Alsama Tours team. We’ll verify service availability before confirming your reservation.",
    reference: "Request reference",
    nextHeading: "What happens next",
    next: ["Our team reviews your request and checks availability.", "We’ll contact you about the next steps. Your reservation is not confirmed yet."],
    tours: "Keep exploring tours",
    home: "Back home",
    contact: "Contact the team"
  },
  es: {
    kicker: "Pendiente de verificación",
    heading: "Solicitud de reserva recibida",
    summary: "Enviamos tu solicitud al equipo de Alsama Tours. Revisaremos la disponibilidad de los servicios antes de confirmar tu reserva.",
    reference: "Referencia de solicitud",
    nextHeading: "¿Qué sigue?",
    next: ["Nuestro equipo revisará tu solicitud y verificará la disponibilidad.", "Te contactaremos con los siguientes pasos. Tu reserva aún no está confirmada."],
    tours: "Seguir explorando tours",
    home: "Volver al inicio",
    contact: "Contactar al equipo"
  },
  fr: {
    kicker: "En attente de vérification",
    heading: "Demande de réservation reçue",
    summary: "Votre demande a été transmise à l’équipe d’Alsama Tours. Nous vérifierons la disponibilité avant de confirmer votre réservation.",
    reference: "Référence de la demande",
    nextHeading: "Et ensuite ?",
    next: ["Notre équipe examine votre demande et vérifie la disponibilité.", "Nous vous contacterons pour la suite. Votre réservation n’est pas encore confirmée."],
    tours: "Continuer à explorer les excursions",
    home: "Retour à l’accueil",
    contact: "Contacter l’équipe"
  }
};

export function ThankYouPage() {
  const { localize, language } = useLanguage();
  const { state } = useLocation();
  const reference = state?.reservationReference;
  const booking = typeof reference === "string" && /^WEB-[A-F0-9-]{12}$/.test(reference);
  const copy = reservationCopy[language] ?? reservationCopy.en;
  const inquiry = state?.inquiryReceived === true;
  return (
    <SiteLayout
      homeTo={homeLinks.home}
      contactTo={homeLinks.contact}
      brandTo={routes.home}
      footerBackToTop="#thank-you-top"
    >
      <main className="thank-you-page" id="thank-you-top">
        <section className="thank-you-hero">
          <div className="container thank-you-hero__inner">
            <span className="thank-you-icon" aria-hidden="true">
              <CheckCircle2 size={34} />
            </span>
            <p className="thank-you-kicker">{booking ? copy.kicker : inquiry ? "Request received" : "Alsama Tours"}</p>
            <h1>{booking ? copy.heading : inquiry ? "Thank you for contacting Alsama Tours." : "Reservation requests"}</h1>
            <p>
              {booking ? copy.summary : inquiry ? "Your message was sent successfully. We aim to answer quote and planning requests within 2 business hours." : "No request receipt is available on this page. If you already sent a request, please contact our team before submitting it again."}
            </p>
            {booking && <p>{copy.reference}: <strong>{reference}</strong></p>}
            <div className="thank-you-actions">
              <Link className="btn btn--primary" to={localize(routes.tours)}>
                {booking ? copy.tours : "Keep exploring tours"} <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link className="btn btn--ghost" to={localize(routes.home)}>
                {booking ? copy.home : "Back home"}
              </Link>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container thank-you-grid">
            {!booking && <article className="thank-you-response">
              <Clock3 size={22} aria-hidden="true" />
              <h2>Response time commitment</h2>
              <p>
                Most requests receive a first reply the same business day. Urgent same-day transport
                requests are prioritized when details are complete.
              </p>
            </article>}
            <article className="thank-you-next">
              <h2>{booking ? copy.nextHeading : "What happens next"}</h2>
              <ol>
                {(booking ? copy.next : nextSteps).map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <Link to={{ ...homeLinks.contact, pathname: localize(homeLinks.contact.pathname) }}>
                {booking ? copy.contact : "Add another detail"} <MessageCircle size={16} aria-hidden="true" />
              </Link>
            </article>
          </div>
        </section>
      </main>
    </SiteLayout>
  );
}
