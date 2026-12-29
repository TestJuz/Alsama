import { useState, useRef } from "react";
import { trackLead } from "../lib/analytics";
import { buildWebRequest, sendWebRequest, requestLinkError } from "../lib/webReservations";
import { useNavigate } from "react-router-dom";
import { Mail, MessageSquareText, Phone, Send, User } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useLanguage } from "../context/LanguageContext";
import { businessContact, routes } from "../lib/site";

export function ContactForm({ title = "Contact", text, placeholder, buttonLabel = "Send" }) {
  const [hint, setHint] = useState("");
  const [isSending, setIsSending] = useState(false);
  const navigate = useNavigate();
  const { items, count, clearCart } = useCart();
  const { t, language, localize } = useLanguage();
  const reservationRef=useRef(null);

  async function handleSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);

    if (data.get("_honey")) return;

    const name = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim();
    const phone = String(data.get("phone") || "").trim();
    const hasWhatsApp = String(data.get("hasWhatsApp") || "").trim();
    const message = String(data.get("message") || "").trim();

    setIsSending(true);
    setHint("Sending your request...");

    try {
      if(data.get('consent')!=='on')throw Error('Consent required');
      const receipt = await sendWebRequest(buildWebRequest({items,name,email,phone,whatsapp:hasWhatsApp,language:data.get('email_language')==='es'?'es':'en',message}),reservationRef);

      trackLead(count ? "reservation_request" : "contact_inquiry", receipt.reference);
      setHint("Thanks. Your request was sent to Alsama Tours.");
      form.reset();
      if (count) clearCart();
      navigate(localize(routes.thankYou), { state: count ? { reservationReference: receipt.reference } : { inquiryReceived: true } });
    } catch (error) {
      setHint(error?.message === "PRICE_LOADING" ? t("Updating live prices. Please try again in a moment.") : error?.message === "LINK_NOT_ALLOWED" ? requestLinkError(language) : "We could not send the message. Please email info@alsamatourscr.com or try again.");
    } finally {
      setIsSending(false);
    }
  }

  function handleClearForm(event) {
    event.currentTarget.form?.reset();
    setHint("");
    clearCart();
  }
  return (
    <section className="section section--alt" id="contact">
      <div className="container contact">
        <div className="contact__copy">
          <span className="contact__eyebrow">{t("Ready when you are")}</span>
          <h2>{t(title)}</h2>
          <p className="muted">{t(text)}</p>
          <div className="contact__note">
            <span className="contact__noteIcon" aria-hidden="true">
              <MessageSquareText size={18} />
            </span>
            <p>{t("Tell us where you are going, your dates and the kind of trip you have in mind.")}</p>
          </div>
          <div className="contact__note">
            <span className="contact__noteIcon" aria-hidden="true">
              <Phone size={18} />
            </span>
            <p>
              <a href={businessContact.phoneHref}>{businessContact.phoneDisplay}</a>
              {" · "}
              <a href={businessContact.facebook} target="_blank" rel="noreferrer">Facebook</a>
              {" · "}
              <a href={businessContact.instagram} target="_blank" rel="noreferrer">Instagram</a>
            </p>
          </div>
        </div>

        <form className="form" onSubmit={handleSubmit}>
          <input type="text" name="_honey" tabIndex={-1} autoComplete="off" className="sr-only" aria-hidden="true" />

          <label className="form__field">
            <span>{t("Name")}</span>
            <div className="form__control">
              <User size={18} aria-hidden="true" />
              <input name="name" required placeholder={t("Your name")} />
            </div>
          </label>
          <label className="form__field">
            <span>{t("Email")}</span>
            <div className="form__control">
              <Mail size={18} aria-hidden="true" />
              <input name="email" type="email" required placeholder={t("you@email.com")} />
            </div>
          </label>
          <label className="form__field">
            <span>{t("Phone")}</span>
            <div className="form__control">
              <Phone size={18} aria-hidden="true" />
              <input
                name="phone"
                type="tel"
                required
                autoComplete="tel"
                placeholder={t("Your phone number")}
              />
            </div>
          </label>
          <label className="control">
            {t("Does this phone number have WhatsApp?")}
            <div className="rate-choice">
              <label>
                <input type="radio" name="hasWhatsApp" value="yes" required />
                <span>{t("Yes")}</span>
              </label>
              <label>
                <input type="radio" name="hasWhatsApp" value="no" />
                <span>{t("No")}</span>
              </label>
            </div>
          </label>
          <label className="form__field form__field--message">
            <span>{t("Message")}</span>
            <div className="form__control form__control--textarea">
              <MessageSquareText size={18} aria-hidden="true" />
              <textarea name="message" rows="5" required placeholder={t(placeholder)}></textarea>
            </div>
          </label>

          {items.length ? (
            <div className="form-cart">
              <div className="form-cart__head">
                <strong>{t("Selected items")} ({count})</strong>
                <button type="button" onClick={handleClearForm}>{t("Clear")}</button>
              </div>
              <ul>
                {items.map((item) => (
                  <li key={item.id}>
                    <span>{item.type}: {item.title}</span>
                    <small>{item.meta?.join(" | ")}</small>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <label className="form__field"><span>{language === "es" ? "Idioma del correo de reserva" : "Booking email language"}</span><select name="email_language" defaultValue="en"><option value="en">English</option><option value="es">Español</option></select></label>
          <label style={{display:"flex",gap:8,alignItems:"center"}}><input type="checkbox" name="consent" required/>{t("I agree that Alsama Tours may process my contact details to respond to this request.")}</label>
          <button className="btn btn--primary form__submit" type="submit" disabled={isSending}>
            {isSending ? t("Sending...") : t(buttonLabel)}
            <Send size={17} aria-hidden="true" />
          </button>
          <p className="form__hint muted" role="status">{hint}</p>
        </form>
      </div>
    </section>
  );
}
