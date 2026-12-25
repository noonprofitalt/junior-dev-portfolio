import React, { createContext, useState, useContext, ReactNode } from 'react';
import { Language } from '../types';

// Translation Dictionary
const translations = {
  en: {
    nav: {
      home: 'Home',
      about: 'About Us',
      countries: 'Countries',
      services: 'Our Services',
      expertise: 'Expertise',
      faq: 'FAQ',
      contact: 'Contact',
      apply: 'Apply Now'
    },
    hero: {
      title: 'Secure Your Future in Europe & The Gulf',
      subtitle: 'Suhara Foreign Employment Agency connects ambitious professionals with prestigious employers worldwide.',
      cta1: 'Find Jobs Now',
      cta2: 'Contact Us'
    },
    stats: {
      license: "License No",
      candidates: "Candidates Placed",
      success: "Success Rate",
      experience: "Years Experience"
    },
    home: {
      services: {
        title: "Our Core Services",
        subtitle: "Comprehensive foreign employment and travel solutions designed for your peace of mind."
      },
      destinations: {
        title: "Explore Destinations",
        subtitle: "Discover opportunities in top global economies.",
        viewAll: "View All Countries"
      },
      testimonials: {
        title: "Success Stories",
        subtitle: "Hear from our candidates who are now building successful careers abroad."
      },
      whyUs: {
        title: "Why Professionals Choose Suhara",
        subtitle: "We go beyond simple recruitment. We build careers and ensure your safety and success abroad.",
        items: {
          safe: { title: "Govt. Approved & Safe", desc: "Fully licensed by SLBFE (No. 2185). We strictly adhere to government regulations, ensuring your employment is legal, safe, and secure." },
          fast: { title: "Fast-Track Processing", desc: "Our experienced documentation team ensures visa applications, medicals, and bureau approvals are handled swiftly." },
          fees: { title: "Transparent Fees", desc: "No hidden charges. We maintain ethical recruitment standards with a clear, upfront fee structure." },
          network: { title: "Direct Employer Network", desc: "We work directly with reputable foreign principals in Europe and the Gulf, eliminating unauthorized middlemen." },
          training: { title: "Pre-Departure Training", desc: "We provide comprehensive orientation, language tips, and cultural awareness training to help you adapt." },
          support: { title: "Post-Arrival Support", desc: "Our relationship doesn't end at the airport. We maintain contact and provide support channels." }
        }
      },
      cta: {
        title: "Ready to Start Your Global Journey?",
        subtitle: "Join thousands of satisfied candidates who have built successful careers overseas through Suhara Agency.",
        registerTitle: "Register Today",
        registerDesc: "Don't miss out on the latest European and Gulf job vacancies.",
        registerBtn: "Register Now",
        call: "Or call us at",
        support: "24/7 Support",
        visa: "Visa Assistance"
      }
    },
    contact: {
      title: "Contact Us",
      subtitle: "Visit our office in Kurunegala or send us a message.",
      sidebar: {
        title: "Get in touch",
        desc: "Whether you are a candidate looking for a job or an employer looking for talent, we are just a message away.",
        visit: "Visit Us",
        call: "Call Us",
        email: "Email Us",
        maps: "Open in Google Maps"
      },
      form: {
        title: "Send us a Message",
        subtitle: "Our team will review your message and get in touch shortly.",
        firstName: "First Name",
        lastName: "Last Name",
        email: "Email Address",
        phone: "Phone Number",
        country: "Select Country of Interest (Optional)",
        countryDefault: "Select a country",
        cv: "Upload CV (Optional)",
        cvPlaceholder: "Click to upload your Resume (PDF/Word)",
        message: "Message",
        messagePlaceholder: "Tell us about your inquiry...",
        submit: "Send Message",
        submitting: "Sending...",
        successTitle: "Message Sent!",
        successDesc: "Thank you for contacting us. Our team has received your inquiry and will get back to you shortly.",
        redirect: "Redirecting to Home page..."
      }
    },
    converter: {
        title: 'Salary Converter',
        desc: 'Estimate your potential earnings in LKR',
        amount: 'Amount',
        currency: 'Currency',
        result: 'Equivalent in LKR'
    }
  },
  si: {
    nav: {
      home: 'මුල් පිටුව',
      about: 'අපි ගැන',
      countries: 'රටවල්',
      services: 'සේවාවන්',
      expertise: 'විශේෂඥතාව',
      faq: 'ගැටළු',
      contact: 'අමතන්න',
      apply: 'අයදුම් කරන්න'
    },
    hero: {
      title: 'යුරෝපයේ සහ මැදපෙරදිග ඔබේ අනාගතය සුරක්ෂිත කරගන්න',
      subtitle: 'සුහාරා විදේශ රැකියා ඒජන්සිය ලොව පුරා සිටින කීර්තිමත් හාම්පුතුන් සමඟ අභිලාෂකාමී වෘත්තිකයන් සම්බන්ධ කරයි.',
      cta1: 'රැකියා සොයන්න',
      cta2: 'අප හා එක්වන්න'
    },
    stats: {
      license: "බලපත්‍ර අංකය",
      candidates: "රැකියා ලැබූවන්",
      success: "සාර්ථකත්වය",
      experience: "වසරක පළපුරුද්ද"
    },
    home: {
      services: {
        title: "අපගේ මූලික සේවාවන්",
        subtitle: "ඔබගේ පහසුව උදෙසා නිර්මාණය කර ඇති පුළුල් විදේශ රැකියා සහ සංචාරක විසඳුම්."
      },
      destinations: {
        title: "ගමනාන්ත ගවේෂණය",
        subtitle: "ලොව ප්‍රමුඛතම රටවල රැකියා අවස්ථා සොයාගන්න.",
        viewAll: "සියලුම රටවල්"
      },
      testimonials: {
        title: "සාර්ථකත්වයේ කතා",
        subtitle: "විදේශයන්හි සාර්ථක වෘත්තීය ජීවිතයක් ගොඩනඟා ගත් අපගේ අයදුම්කරුවන්ගේ අදහස්."
      },
      whyUs: {
        title: "වෘත්තිකයන් සුහාරා තෝරා ගන්නේ ඇයි?",
        subtitle: "අපි රැකියාවක් ලබා දීමෙන් ඔබ්බට යන්නෙමු. අපි ඔබේ වෘත්තීය ජීවිතය ගොඩනඟා, විදේශයන්හි ඔබේ ආරක්ෂාව සහ සාර්ථකත්වය සහතික කරමු.",
        items: {
          safe: { title: "රජයේ අනුමැතිය ලත් & ආරක්ෂිත", desc: "SLBFE විසින් පූර්ණ බලපත්‍ර ලබා ඇත (අංක 2185). ඔබගේ රැකියාව නීත්‍යානුකූල සහ සුරක්ෂිත බව අපි සහතික කරමු." },
          fast: { title: "කඩිනම් ක්‍රියාවලිය", desc: "අපගේ පළපුරුදු කණ්ඩායම වීසා අයදුම්පත් සහ කාර්යාංශයේ අනුමැතිය කඩිනමින් හසුරුවයි." },
          fees: { title: "විනිවිද පෙනෙන ගාස්තු", desc: "සැඟවුණු ගාස්තු නොමැත. අපි සියලුම අපේක්ෂකයින් සඳහා පැහැදිලි ගාස්තු ව්‍යුහයක් පවත්වාගෙන යන්නෙමු." },
          network: { title: "සෘජු හාම්පුතුන්ගේ ජාලය", desc: "අපි අතරමැදියන්ගෙන් තොරව යුරෝපයේ සහ ගල්ෆ් කලාපයේ පිළිගත් විදේශීය හාම්පුතුන් සමඟ සෘජුවම කටයුතු කරන්නෙමු." },
          training: { title: "පූර්ව පිටත්වීමේ පුහුණුව", desc: "ඔබට නව රටට අනුගත වීමට උපකාර කිරීම සඳහා අපි භාෂා ඉඟි සහ සංස්කෘතික දැනුවත් කිරීමේ පුහුණුව ලබා දෙන්නෙමු." },
          support: { title: "පසු විපරම් සේවාව", desc: "අපගේ සේවාව ගුවන්තොටුපළෙන් අවසන් නොවේ. ඔබ විදේශගත වූ පසුවද අපි ඔබ සමඟ සම්බන්ධව සිටින්නෙමු." }
        }
      },
      cta: {
        title: "ඔබේ ජාත්‍යන්තර ගමන ආරම්භ කිරීමට සූදානම්ද?",
        subtitle: "සුහාරා ඒජන්සිය හරහා විදේශයන්හි සාර්ථක වෘත්තීන් ගොඩනඟා ගත් දහස් ගණනක් තෘප්තිමත් අයදුම්කරුවන් සමඟ එක්වන්න.",
        registerTitle: "අදම ලියාපදිංචි වන්න",
        registerDesc: "නවතම යුරෝපීය සහ ගල්ෆ් රැකියා පුරප්පාඩු අතපසු නොකරන්න.",
        registerBtn: "ලියාපදිංචි වන්න",
        call: "අප අමතන්න",
        support: "24/7 සහාය",
        visa: "වීසා සහාය"
      }
    },
    contact: {
      title: "අප අමතන්න",
      subtitle: "කුරුණෑගල පිහිටි අපගේ කාර්යාලයට පැමිණෙන්න හෝ අපට පණිවිඩයක් එවන්න.",
      sidebar: {
        title: "සම්බන්ධ වන්න",
        desc: "ඔබ රැකියාවක් සොයන අයදුම්කරුවෙකු වුවද හෝ දක්ෂතා සොයන හාම්පුතෙකු වුවද, අප ඔබට සහාය වීමට සූදානම්.",
        visit: "පැමිණෙන්න",
        call: "අමතන්න",
        email: "විද්‍යුත් තැපෑල",
        maps: "Google Maps හි බලන්න"
      },
      form: {
        title: "පණිවිඩයක් එවන්න",
        subtitle: "අපගේ කණ්ඩායම ඔබගේ පණිවිඩය සමාලෝචනය කර ඉක්මනින් සම්බන්ධ වනු ඇත.",
        firstName: "මුල් නම",
        lastName: "වාසගම",
        email: "විද්‍යුත් තැපෑල",
        phone: "දුරකථන අංකය",
        country: "කැමති රට තෝරන්න (විකල්ප)",
        countryDefault: "රටක් තෝරන්න",
        cv: "CV උඩුගත කරන්න (විකල්ප)",
        cvPlaceholder: "ඔබගේ අයදුම්පත (PDF/Word) උඩුගත කරන්න",
        message: "පණිවිඩය",
        messagePlaceholder: "ඔබගේ විමසීම ගැන අපට කියන්න...",
        submit: "පණිවිඩය යවන්න",
        submitting: "යවමින් පවතී...",
        successTitle: "පණිවිඩය යැවී!",
        successDesc: "අප හා සම්බන්ධ වූවාට ස්තූතියි. අපගේ කණ්ඩායම ඔබගේ විමසීම ලැබී ඇති අතර ඉක්මනින් ඔබ වෙත නැවත පැමිණෙනු ඇත.",
        redirect: "මුල් පිටුවට යොමු කෙරේ..."
      }
    },
    converter: {
        title: 'වැටුප් ගණක යන්ත්‍රය',
        desc: 'ඔබේ ඉපැයීම් LKR වලින් ගණනය කරන්න',
        amount: 'මුදල',
        currency: 'මුදල් වර්ගය',
        result: 'ආසන්න වටිනාකම (LKR)'
    }
  },
  ta: {
    nav: {
      home: 'முகப்பு',
      about: 'எங்களை பற்றி',
      countries: 'நாடுகள்',
      services: 'சேவைகள்',
      expertise: 'நிபுணத்துவம்',
      faq: 'கேள்விகள்',
      contact: 'தொடர்புக்கு',
      apply: 'விண்ணப்பிக்க'
    },
    hero: {
      title: 'ஐரோப்பா மற்றும் வளைகுடாவில் உங்கள் எதிர்காலத்தைப் பாதுகாக்கவும்',
      subtitle: 'சுஹாரா வெளிநாட்டு வேலைவாய்ப்பு நிறுவனம் லட்சிய நிபுணர்களை உலகெங்கிலும் உள்ள மதிப்புமிக்க முதலாளிகளுடன் இணைக்கிறது.',
      cta1: 'வேலைகளைத் தேடுங்கள்',
      cta2: 'எங்களை தொடர்பு கொள்ள'
    },
    stats: {
      license: "உரிம எண்",
      candidates: "வேலை பெற்றவர்கள்",
      success: "வெற்றி விகிதம்",
      experience: "வருட அனுபவம்"
    },
    home: {
      services: {
        title: "எங்கள் முக்கிய சேவைகள்",
        subtitle: "உங்கள் மன அமைதிக்காக வடிவமைக்கப்பட்ட விரிவான வெளிநாட்டு வேலைவாய்ப்பு மற்றும் பயண தீர்வுகள்."
      },
      destinations: {
        title: "இலக்குகளை ஆராயுங்கள்",
        subtitle: "சிறந்த உலகப் பொருளாதாரங்களில் உள்ள வாய்ப்புகளைக் கண்டறியவும்.",
        viewAll: "அனைத்து நாடுகளையும் காண்க"
      },
      testimonials: {
        title: "வெற்றிக் கதைகள்",
        subtitle: "வெளிநாடுகளில் வெற்றிகரமான வாழ்க்கையை உருவாக்கி வரும் எங்கள் விண்ணப்பதாரர்களிடமிருந்து கேளுங்கள்."
      },
      whyUs: {
        title: "தொழில் வல்லுநர்கள் ஏன் சுஹாராவைத் தேர்ந்தெடுக்கிறார்கள்",
        subtitle: "நாங்கள் எளிய ஆட்சேர்ப்புக்கு அப்பாற்பட்டவர்கள். நாங்கள் வேலைவாய்ப்புகளை உருவாக்கி, வெளிநாட்டில் உங்கள் பாதுகாப்பையும் வெற்றியையும் உறுதி செய்கிறோம்.",
        items: {
          safe: { title: "அரசு அங்கீகரிக்கப்பட்டது & பாதுகாப்பானது", desc: "SLBFE (எண் 2185) மூலம் முழுமையாக உரிமம் பெற்றது. உங்கள் வேலைவாய்ப்பு சட்டப்பூர்வமானது மற்றும் பாதுகாப்பானது என்பதை நாங்கள் உறுதிசெய்கிறோம்." },
          fast: { title: "விரைவான செயல்முறை", desc: "எங்கள் அனுபவம் வாய்ந்த ஆவணப்படுத்தல் குழு விசா விண்ணப்பங்கள் மற்றும் பணியக ஒப்புதல்களை விரைவாகக் கையாளுகிறது." },
          fees: { title: "வெளிப்படையான கட்டணம்", desc: "மறைக்கப்பட்ட கட்டணங்கள் இல்லை. அனைத்து வேட்பாளர்களுக்கும் தெளிவான கட்டண முறையை நாங்கள் பராமரிக்கிறோம்." },
          network: { title: "நேரடி முதலாளி நெட்வொர்க்", desc: "நாங்கள் ஐரோப்பா மற்றும் வளைகுடாவில் உள்ள புகழ்பெற்ற வெளிநாட்டு அதிபர்களுடன் நேரடியாக வேலை செய்கிறோம்." },
          training: { title: "புறப்படுவதற்கு முன் பயிற்சி", desc: "நீங்கள் புதிய நாட்டிற்கு ஏற்ப மாற உதவும் வகையில் விரிவான நோக்குநிலை, மொழி குறிப்புகள் மற்றும் கலாச்சார விழிப்புணர்வு பயிற்சியை நாங்கள் வழங்குகிறோம்." },
          support: { title: "வருகைக்குப் பிந்தைய ஆதரவு", desc: "விமான நிலையத்தில் எங்கள் உறவு முடிவதில்லை. நாங்கள் தொடர்பைப் பேணுவதோடு ஆதரவு சேனல்களையும் வழங்குகிறோம்." }
        }
      },
      cta: {
        title: "உங்கள் உலகளாவிய பயணத்தைத் தொடங்கத் தயாரா?",
        subtitle: "சுஹாரா ஏஜென்சி மூலம் வெளிநாடுகளில் வெற்றிகரமான வாழ்க்கையை உருவாக்கிய ஆயிரக்கணக்கான திருப்திகரமான விண்ணப்பதாரர்களுடன் இணையுங்கள்.",
        registerTitle: "இன்று பதிவு செய்யுங்கள்",
        registerDesc: "சமீபத்திய ஐரோப்பிய மற்றும் வளைகுடா வேலை காலியிடங்களைத் தவறவிடாதீர்கள்.",
        registerBtn: "பதிவு செய்யுங்கள்",
        call: "எங்களை அழைக்கவும்",
        support: "24/7 ஆதரவு",
        visa: "விசா உதவி"
      }
    },
    contact: {
      title: "எங்களைத் தொடர்பு கொள்ள",
      subtitle: "குருநாகலில் உள்ள எங்கள் அலுவலகத்தைப் பார்வையிடவும் அல்லது எங்களுக்கு ஒரு செய்தியை அனுப்பவும்.",
      sidebar: {
        title: "தொடர்பு கொள்ளவும்",
        desc: "நீங்கள் வேலையைத் தேடும் வேட்பாளராக இருந்தாலும் சரி அல்லது திறமையைத் தேடும் முதலாளியாக இருந்தாலும் சரி, நாங்கள் ஒரு செய்தி தூரத்தில் உள்ளோம்.",
        visit: "பார்வையிடவும்",
        call: "அழைக்கவும்",
        email: "மின்னஞ்சல்",
        maps: "Google Maps இல் திறக்கவும்"
      },
      form: {
        title: "ஒரு செய்தியை அனுப்பவும்",
        subtitle: "எங்கள் குழு உங்கள் செய்தியை மதிப்பாய்வு செய்து விரைவில் தொடர்பு கொள்ளும்.",
        firstName: "முதல் பெயர்",
        lastName: "கடைசி பெயர்",
        email: "மின்னஞ்சல் முகவரி",
        phone: "தொலைபேசி எண்",
        country: "விருப்பமான நாட்டைத் தேர்ந்தெடுக்கவும் (விரும்பினால்)",
        countryDefault: "நாட்டைத் தேர்ந்தெடுக்கவும்",
        cv: "CV ஐ பதிவேற்றவும் (விரும்பினால்)",
        cvPlaceholder: "உங்கள் CV (PDF/Word) பதிவேற்ற கிளிக் செய்யவும்",
        message: "செய்தி",
        messagePlaceholder: "உங்கள் விசாரணையைப் பற்றி எங்களிடம் கூறுங்கள்...",
        submit: "செய்தியை அனுப்பவும்",
        submitting: "அனுப்பப்படுகிறது...",
        successTitle: "செய்தி அனுப்பப்பட்டது!",
        successDesc: "எங்களைத் தொடர்பு கொண்டதற்கு நன்றி. எங்கள் குழு உங்கள் விசாரணையைப் பெற்றுள்ளது, விரைவில் உங்களைத் தொடர்புகொள்வோம்.",
        redirect: "முகப்புப் பக்கத்திற்குத் திரும்புகிறது..."
      }
    },
    converter: {
        title: 'சம்பள மாற்றி',
        desc: 'உங்கள் வருவாயை LKR இல் மதிப்பிடவும்',
        amount: 'தொகை',
        currency: 'நாணயம்',
        result: 'மதிப்பு (LKR)'
    }
  }
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>('en');

  const t = (path: string): string => {
    const keys = path.split('.');
    let current: any = translations[language];
    
    for (const key of keys) {
      if (current[key] === undefined) {
        // Fallback to English if translation missing
        let fallback: any = translations['en'];
        for (const fbKey of keys) {
             if(fallback && fallback[fbKey]) {
                fallback = fallback[fbKey];
             } else {
                fallback = undefined;
                break;
             }
        }
        return (typeof fallback === 'string' || typeof fallback === 'number') ? String(fallback) : path;
      }
      current = current[key];
    }
    
    return (typeof current === 'string' || typeof current === 'number') ? String(current) : path;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};