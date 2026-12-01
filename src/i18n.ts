import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import ptMZ from "./locales/pt-MZ.json";

const resources = {
  "pt-MZ": { translation: ptMZ },
};

const storedLanguage = localStorage.getItem("omniscience-language");
const language = storedLanguage in resources ? storedLanguage : "pt-MZ";

i18n.use(initReactI18next).init({
  resources,
  lng: language,
  fallbackLng: "pt-MZ",
  supportedLngs: Object.keys(resources),
  keySeparator: false,
  nsSeparator: false,
  interpolation: { escapeValue: false },
  returnNull: false,
});

i18n.on("languageChanged", (nextLanguage) => {
  document.documentElement.lang = nextLanguage;
  localStorage.setItem("omniscience-language", nextLanguage);
});

export default i18n;
