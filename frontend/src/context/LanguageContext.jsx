import React, { createContext, useContext, useState, useEffect } from 'react';
import { translations } from '../utils/translations';

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(() => {
    return localStorage.getItem('boli_lang') || 'hi'; // Default Hindi / friendly for Indian shopkeepers
  });

  const [speechEnabled, setSpeechEnabled] = useState(true);

  useEffect(() => {
    localStorage.setItem('boli_lang', lang);
  }, [lang]);

  const t = (key) => {
    const langDict = translations[lang] || translations.en;
    return langDict[key] || translations.en[key] || key;
  };

  const getSpeechLangCode = () => {
    switch (lang) {
      case 'hi': return 'hi-IN';
      case 'mr': return 'mr-IN';
      default: return 'en-IN';
    }
  };

  const speak = (text, onEnd) => {
    if (!speechEnabled || !window.speechSynthesis || !text) {
      if (onEnd) onEnd();
      return;
    }

    window.speechSynthesis.cancel(); // Stop ongoing speech
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = getSpeechLangCode();
    utterance.rate = 0.95; // Clear natural shopkeeper cadence
    utterance.pitch = 1.0;

    // Find voice matching exact language code first
    const voices = window.speechSynthesis.getVoices();
    const langCode = getSpeechLangCode();
    const matchingVoice = voices.find(v => v.lang.toLowerCase() === langCode.toLowerCase())
      || voices.find(v => v.lang.toLowerCase().startsWith(lang.toLowerCase()))
      || voices.find(v => v.lang.includes('IN'));
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }

    if (onEnd) {
      utterance.onend = () => onEnd();
      utterance.onerror = () => onEnd();
    }

    window.speechSynthesis.speak(utterance);
  };

  return (
    <LanguageContext.Provider value={{
      lang,
      setLang,
      t,
      getSpeechLangCode,
      speak,
      speechEnabled,
      setSpeechEnabled
    }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
