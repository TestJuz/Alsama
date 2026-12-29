import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { getRouteSeo } from "../lib/seo";
import { routes } from "../lib/site";
import {
  getAnalyticsConsent, isAnalyticsHost, setAnalyticsConsent,
  subscribeAnalyticsConsent, SETTINGS_EVENT, trackPageView, trackContactClick
} from "../lib/analytics";

const text = {
  en: {
    title: "Analytics preferences",
    description: "With your permission, Google Analytics helps us understand how people use Alsama Tours. Optional analytics cookies are off until you accept. You can change your choice at any time.",
    accept: "Accept analytics", reject: "Decline analytics", privacy: "Privacy policy", settings: "Change analytics preferences"
  },
  es: {
    title: "Preferencias de analítica",
    description: "Con tu permiso, Google Analytics nos ayuda a entender cómo se utiliza Alsama Tours. Las cookies de analítica son opcionales y están desactivadas hasta que aceptes. Puedes cambiar tu elección cuando quieras.",
    accept: "Aceptar analítica", reject: "Rechazar analítica", privacy: "Política de privacidad", settings: "Cambiar preferencias de analítica"
  },
  fr: {
    title: "Préférences de mesure d’audience",
    description: "Avec votre accord, Google Analytics nous aide à comprendre comment Alsama Tours est utilisé. Les cookies de mesure d’audience sont facultatifs et désactivés jusqu’à votre acceptation. Vous pouvez changer votre choix à tout moment.",
    accept: "Accepter la mesure", reject: "Refuser la mesure", privacy: "Politique de confidentialité", settings: "Modifier les préférences de mesure"
  }
};

export function AnalyticsSettingsButton({ language }) {
  if (!isAnalyticsHost()) return null;
  return <button type="button" className="privacy-back" data-no-translate onClick={() => window.dispatchEvent(new Event(SETTINGS_EVENT))}>
    {(text[language] || text.en).settings}
  </button>;
}

export function AnalyticsConsent() {
  const { language, localize } = useLanguage();
  const location = useLocation();
  const [consent, setConsent] = useState(getAnalyticsConsent);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const copy = text[language] || text.en;
  const enabled = isAnalyticsHost();

  useEffect(() => {
    if (!enabled) return;
    const sync = () => setConsent(getAnalyticsConsent());
    const open = () => setSettingsOpen(true);
    sync();
    const unsubscribe = subscribeAnalyticsConsent(sync);
    window.addEventListener(SETTINGS_EVENT, open);
    document.addEventListener("click", trackContactClick, true);
    return () => {
      unsubscribe();
      window.removeEventListener(SETTINGS_EVENT, open);
      document.removeEventListener("click", trackContactClick, true);
    };
  }, [enabled]);

  useEffect(() => {
    if (consent === "granted") {
      try { trackPageView(getRouteSeo(location.pathname, language), location.search); }
      catch (error) { console.warn("Alsama analytics unavailable", error?.message); }
    }
  }, [consent, location.pathname, location.search, language]);

  function choose(value) {
    setAnalyticsConsent(value);
    setConsent(value);
    setSettingsOpen(false);
  }

  if (!enabled || (consent !== null && !settingsOpen)) return null;
  return (
    <aside className="analytics-consent" role="region" aria-label={copy.title} data-no-translate>
      <strong>{copy.title}</strong>
      <p>{copy.description}</p>
      <div className="analytics-consent__actions">
        <button type="button" onClick={() => choose("granted")}>{copy.accept}</button>
        <button type="button" onClick={() => choose("denied")}>{copy.reject}</button>
      </div>
      <Link to={localize(routes.privacy)} onClick={() => setSettingsOpen(false)}>{copy.privacy}</Link>
    </aside>
  );
}
