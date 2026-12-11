'use client';

import React, { Suspense, useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Navbar } from '../../components/Navbar';
import { Footer } from '../../components/Footer';
import { PageHeader } from '../../components/PageHeader';
import { PageHero } from '../../components/PageHero';
import { BlogArticleCard } from './components/BlogArticleCard';
import { getBlogSlug } from './data/blog-items';
import {
  Calendar,
  Clock,
  ArrowRight,
  Search,
  Filter,
  BookOpen,
  X,
  User,
  CheckCircle2,
  ChevronDown,
  Loader2,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSocketEvent } from '../../context/SocketContext';
import { publicCache, cacheKeys } from '../../lib/publicCache';

interface BlogPost {
  id: string;
  title: string;
  titleHi: string;
  category: string;
  categoryHi: string;
  author: string;
  authorHi: string;
  authorRole: string;
  authorRoleHi: string;
  date: string;
  dateHi: string;
  readTime: string;
  readTimeHi: string;
  image: string;
  excerpt: string;
  excerptHi: string;
  content: string[];
  contentHi: string[];
  keyTakeaways: string[];
  keyTakeawaysHi: string[];
  isPublished?: boolean;
}

const allArticles: BlogPost[] = [
  {
    id: 'planetary-transits-2026',
    title: 'Major Planetary Transits of 2026: Navigating Jupiter and Saturn’s Cosmic Shift',
    titleHi: 'वर्ष 2026 के प्रमुख ग्रह गोचर: देवगुरु बृहस्पति एवं शनिदेव का राशि परिवर्तन',
    category: 'Vedic Jyotish',
    categoryHi: 'वैदिक ज्योतिष',
    author: 'Dr. Pandit Vishal Dubey',
    authorHi: 'डॉ. पंडित विशाल दुबे',
    authorRole: 'PhD, Jyotishacharya',
    authorRoleHi: 'पीएचडी, ज्योतिषाचार्य',
    date: 'Oct 14, 2026',
    dateHi: '14 अक्टूबर, 2026',
    readTime: '6 min read',
    readTimeHi: '6 मिनट पठन',
    image: '/services/kundli.jpg',
    excerpt: 'Detailed overview of Jupiter transiting into Cancer and Saturn moving across Pisces, bringing immense opportunities for spiritual transformation and financial realignment.',
    excerptHi: 'कर्क राशि में उच्च के देवगुरु बृहस्पति और मीन राशि में शनिदेव के गोचर का सूक्ष्म विश्लेषण, जो आध्यात्मिक प्रगति एवं आर्थिक समृद्धि के नए द्वार खोलेगा।',
    content: [
      'In Vedic Astrology, planetary transits (Gochar) act as cosmic catalysts that activate the dormant promises inscribed in your Janam Kundli. As we advance through 2026, Jupiter (Brihaspati) occupies its exalted sign of Cancer, radiating benevolence, higher learning, and domestic peace.',
      'Simultaneously, Saturn (Shani Dev) traversing through the water element of Pisces invites deep introspection, karmic settlements, and spiritual grounding. Those experiencing Sade Sati or Kantaka Shani will find this an auspicious time for charitable service, mantra sadhana, and rectifying past life imbalances.',
      'To harness this harmonious frequency, chant the Brihaspati Beej Mantra (ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः) on Thursdays and perform regular Shani Tailabhishek on Saturdays.',
    ],
    contentHi: [
      'वैदिक ज्योतिष में ग्रह गोचर उन ब्रह्मांडीय उत्प्रेरकों का कार्य करते हैं जो आपकी जन्म कुंडली में संचित कर्म फलों को जाग्रत करते हैं। वर्ष 2026 में देवगुरु बृहस्पति अपनी उच्च राशि कर्क में विराजमान होकर आध्यात्मिक ज्ञान, पारिवारिक शांति एवं धन वृद्धि का मार्ग प्रशस्त करेंगे।',
      'वहीं शनिदेव का मीन राशि में संचरण आत्म-निरीक्षण, कर्म शुद्धि और पूर्व जन्म के बंधनों के शमन का समय है। साढ़ेसाती अथवा ढैय्या से प्रभावित जातकों हेतु यह समय सेवा, मंत्र साधना एवं दान-पुण्य द्वारा ग्रहों की कृपा प्राप्त करने का पावन अवसर है।',
      'इस दुर्लभ ग्रहीय सामंजस्य का लाभ उठाने हेतु गुरुवार को गुरु बीज मंत्र (ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः) एवं शनिवार को शनि तैलभिषेक अत्यंत फलदायी है।',
    ],
    keyTakeaways: [
      'Jupiter in Cancer blesses genuine spiritual devotees and family expansion.',
      'Saturn in Pisces dissolves rigid ego structures, calling for surrender and patience.',
      'Wearing natural Yellow Sapphire (Pukhraj) or Blue Sapphire should only follow birth chart verification.',
    ],
    keyTakeawaysHi: [
      'कर्क में गुरु का उच्च प्रभाव साधकों को ज्ञान, संतान सुख व गृह शांति प्रदान करता है।',
      'मीन में शनि अहंकार को मिटाकर आत्म-समर्पण एवं धैर्य की परीक्षा लेते हैं।',
      'पीला पुखराज अथवा नीलम धारण करने से पूर्व जन्म कुंडली का सूक्ष्म परीक्षण अनिवार्य है।',
    ],
  },
  {
    id: 'tarot-wisdom-intuitive-guide',
    title: 'The Language of the Cards: How Intuitive Tarot Bridges Past, Present & Future',
    titleHi: 'कार्ड्स की दिव्य भाषा: अंतर्ज्ञान व टैरो से जीवन के महत्वपूर्ण निर्णयों में स्पष्टता',
    category: 'Tarot Wisdom',
    categoryHi: 'टैरो ज्ञान',
    author: 'Madhuri Dubey',
    authorHi: 'माधुरी दुबे',
    authorRole: 'Tarot Card Reader & Spiritual Guide',
    authorRoleHi: 'टैरो रीडर एवं आध्यात्मिक मार्गदर्शक',
    date: 'Oct 11, 2026',
    dateHi: '11 अक्टूबर, 2026',
    readTime: '5 min read',
    readTimeHi: '5 मिनट पठन',
    image: '/services/tarot-reading.jpg',
    excerpt: 'How archetypal symbolism in the Major Arcana activates inner intuition, resolves subconscious anxieties, and provides reassurance during life-altering transitions.',
    excerptHi: 'मेजर अरकाना के 22 प्रतीकों द्वारा अवचेतन भय का निवारण और जीवन के कठिन मोड़ों पर आत्मबल एवं दिशा-निर्देश प्राप्त करने का रहस्य।',
    content: [
      'Tarot is not fortune-telling; it is a sacred mirror reflecting the unconscious currents of the soul. Each card in the 78-card deck represents an archetype of human consciousness, as mapped by Carl Jung and ancient mystical traditions.',
      'When you ask a question regarding love, career, or spiritual dilemma, the cards drawn mirror your vibrational resonance in that exact moment. They illuminate hidden motives, highlight blindspots, and unveil the highest probable trajectory.',
      'Through compassionate and intuitive readings, you gain the clarity required to make decisions with confidence, shifting fear into grounded purpose.',
    ],
    contentHi: [
      'टैरो केवल भविष्य जानने का साधन नहीं, अपितु आत्मा के अवचेतन प्रवाह को दर्शाने वाला एक पावन दर्पण है। 78 कार्ड्स की यह प्रणाली मानवीय चेतना की विविध अवस्थाओं को प्रतिबिंबित करती है।',
      'जब आप प्रेम, विवाह अथवा करियर संबंधी प्रश्न पूछते हैं, तो चयनित कार्ड्स उस क्षण आपकी ऊर्जा और संभावित मार्ग को स्पष्ट करते हैं। यह अचेतन शंकाओं का समाधान कर सत्य को उजागर करते हैं।',
      'माधुरी जी के सानिध्य में इंट्यूटिव टैरो पठन से आपको निर्णय लेने का दृढ़ विश्वास और अंतर्मन की गहन शांति प्राप्त होती है।',
    ],
    keyTakeaways: [
      'Tarot clarifies the emotional energy surrounding your present circumstances.',
      'The High Priestess and The Hermit guide inward reflection before outward action.',
      'Combine Tarot insights with Vedic astrology for a 360-degree spiritual compass.',
    ],
    keyTakeawaysHi: [
      'टैरो वर्तमान परिस्थितियों से जुड़ी भावनात्मक ऊर्जा को तत्काल स्पष्ट करता है।',
      'हाई प्रीस्टेस एवं हर्मिट कार्ड्स किसी भी निर्णय से पूर्व अंतर्मुखी चिंतन का संदेश देते हैं।',
      'वैदिक ज्योतिष एवं टैरो का संयुक्त उपयोग 360 डिग्री संपूर्ण आध्यात्मिक मार्गदर्शन प्रदान करता है।',
    ],
  },
  {
    id: 'gemstone-science-frequency',
    title: 'Vedic Gemstone Therapy: Selecting the Precise Optical Crystal for Your Kundli',
    titleHi: 'वैदिक रत्न चिकित्सा: अपनी जन्म कुंडली के अनुसार सटीक रत्न का चयन',
    category: 'Remedies & Gems',
    categoryHi: 'रत्न एवं उपाय',
    author: 'Acharya Sourabh Swami',
    authorHi: 'आचार्य सौरभ स्वामी',
    authorRole: 'Senior Vedic Puja Acharya',
    authorRoleHi: 'वरिष्ठ वैदिक पूजा आचार्य',
    date: 'Oct 04, 2026',
    dateHi: '04 अक्टूबर, 2026',
    readTime: '7 min read',
    readTimeHi: '7 मिनट पठन',
    image: '/services/gemstones.jpg',
    excerpt: 'Why unheated natural gemstones act as optical prisms capturing planetary cosmic rays and realigning physical, mental, and subtle energy meridians.',
    excerptHi: 'प्राकृतिक शुद्ध रत्न कैसे ब्रह्मांडीय किरणों को प्रिज्म की भांति अवशोषित कर शरीर, मन और भाग्य के ऊर्जा केंद्रों को पुनः संतुलित करते हैं।',
    content: [
      'Ancient Rishis understood that cosmic rays emitted by the nine grahas constantly penetrate the Earth’s atmosphere. When a planet is benefic yet weak in your horoscope, a flawless natural gemstone acts as an optical amplifier, absorbing and channeling that specific wavelength into your biofield.',
      'For instance, natural Ruby transmits cosmic red rays governed by the Sun, vitalizing the heart, spine, and leadership faculties. Emerald channels green rays for Mercury, enhancing intellect, nervous balance, and commercial acumen.',
      'Crucially, synthetic or heat-treated stones lack crystalline vitality. Every gemstone recommended at AstroVD undergoes authentic Varanasi Prana Pratishtha to awaken its celestial dormant force.',
    ],
    contentHi: [
      'प्राचीन ऋषियों ने यह प्रत्यक्ष अनुभव किया था कि नवग्रहों द्वारा उत्सर्जित रश्मियां निरंतर पृथ्वी और मानव शरीर को प्रभावित करती हैं। जब कोई कारक ग्रह कुंडली में दुर्बल होता है, तो दोषमुक्त प्राकृतिक रत्न उस ग्रह की किरणों को शरीर में अवशोषित करने का कार्य करता है।',
      'उदाहरणार्थ, प्राकृतिक माणिक्य सूर्य की लाल किरणों को संचित कर हृदय, रीढ़ एवं नेतृत्व शक्ति को जाग्रत करता है। पन्ना बुध की हरित किरणों द्वारा बुद्धि, वाणी और व्यापार में सफलता दिलाता है।',
      'सिंथेटिक अथवा हीटर-ट्रीटेड रत्नों में यह ऊर्जा नहीं होती। AstroVD द्वारा अनुशंसित प्रत्येक रत्न वैदिक यज्ञशाला में वैदिक प्राण-प्रतिष्ठा से अभिमंत्रित किया जाता है।',
    ],
    keyTakeaways: [
      'Never wear gemstones for Maraka (death-inflicting) or malefic dusthana lords.',
      'Gemstones must touch the skin to transmit photonic cosmic energy.',
      'Purify and energize your stone on its designated ruling weekday at sunrise.',
    ],
    keyTakeawaysHi: [
      'मारक अथवा क्रूर त्रिक भावों (6, 8, 12) के स्वामियों के रत्न कभी धारण न करें।',
      'रत्न का आधार त्वचा से स्पर्श होना अनिवार्य है ताकि ऊर्जा का संचार हो सके।',
      'रत्न को उसके संबंधित शुभ वार को सूर्योदय वेला में गंगाजल व कच्चे दूध से शुद्ध कर धारण करें।',
    ],
  },
  {
    id: 'understanding-mangal-dosh',
    title: 'Understanding Mangal Dosh: Scientific Analysis, Myths & Traditional Remedies',
    titleHi: 'मंगल दोष का वैज्ञानिक विश्लेषण: भ्रांतियां, शास्त्रीय सत्य एवं अचूक उपाय',
    category: 'Kundli Milan',
    categoryHi: 'कुंडली मिलान',
    author: 'Dr. Pandit Vishal Dubey',
    authorHi: 'डॉ. पंडित विशाल दुबे',
    authorRole: 'PhD in Jyotish & Rog',
    authorRoleHi: 'पीएचडी ज्योतिष एवं रोग',
    date: 'Sep 26, 2026',
    dateHi: '26 सितंबर, 2026',
    readTime: '8 min read',
    readTimeHi: '8 मिनट पठन',
    image: '/services/marriage.jpg',
    excerpt: 'Demystifying Mars placement in the 1st, 4th, 7th, 8th, and 12th houses, and traditional Vedic remedies including Kumbh Vivah and Hanuman Upasana.',
    excerptHi: '1, 4, 7, 8 एवं 12वें भाव में मंगल की स्थिति, मांगलिक दोष के भंग होने के नियम एवं कुंभ विवाह व भौम शांति के शास्त्रीय उपाय।',
    content: [
      'Few astrological terms generate as much unfounded panic as "Manglik Dosha." In classical Jyotish, Mars represents raw vitality, drive, passion, and assertiveness. When placed in houses governing relationship harmony (1st, 4th, 7th, 8th, 12th), its intense fiery nature can create friction if left unchanneled.',
      'However, classical texts enumerate dozens of automatic cancellations (Bhanga), such as Mars residing in its own signs (Aries, Scorpio) or exalted in Capricorn, or receiving the benign aspect of Jupiter.',
      'Where genuine Mangal Dosha exists, proven Vedic remedies such as Ark Vivah or Kumbh Vivah, Bhauma Yagya, and continuous Hanuman Chalisa recitation successfully neutralize disharmony.',
    ],
    contentHi: [
      'ज्योतिष में "मांगलिक दोष" को लेकर जनमानस में अनेक भ्रांतियां हैं। मंगल ऊर्जा, पराक्रम और शौर्य का कारक है। जब यह 1, 4, 7, 8 अथवा 12वें भाव में होता है, तो इसकी उग्र प्रकृति दांपत्य भाव में सामंजस्य की परीक्षा लेती है।',
      'किंतु पाराशर होरा शास्त्र के अनुसार 60% से अधिक कुंडलियों में मंगल दोष स्वतः भंग हो जाता है—जैसे अपनी स्वराशि मेष, वृश्चिक में होना, अथवा गुरु की शुभ दृष्टि पड़ना।',
      'यदि वास्तविक दोष हो, तो कुंभ विवाह, अर्क विवाह, भौम शांति हवन एवं नित्य हनुमान उपासना से पूर्ण दांपत्य सुख प्राप्त होता है।',
    ],
    keyTakeaways: [
      'Over 60% of perceived Manglik charts have astrological cancellation factors.',
      'Mutual Manglik compatibility neutralizes the energetic disparity between partners.',
      'Pooja and Sankalp performed by learned Acharyas harmonize Martian energy into courage and mutual loyalty.',
    ],
    keyTakeawaysHi: [
      'अधिकांश कुंडलियों में मंगल दोष शास्त्रोक्त नियमों के आधार पर निरस्त हो जाता है।',
      'वर एवं वधू दोनों के मांगलिक होने पर ऊर्जा का स्वतः संतुलन स्थापित होता है।',
      'विद्वान ब्राह्मणों द्वारा संकल्पित भौम शांति पूजा से वैवाहिक जीवन में मधुरता आती है।',
    ],
  },
  {
    id: 'power-of-shree-yantra',
    title: 'The Sacred Science of Shree Yantra: Geometry of Infinite Abundance & Peace',
    titleHi: 'श्री यंत्र का पावन विज्ञान: अनंत समृद्धि, वास्तु शांति एवं लक्ष्मी तत्व की ज्यामिति',
    category: 'Pooja & Rituals',
    categoryHi: 'पूजा व अनुष्ठान',
    author: 'Pandit Ji (Karamkand Specialist)',
    authorHi: 'पंडित जी (कर्मकांड विशेषज्ञ)',
    authorRole: 'Shastra Vidhan Expert',
    authorRoleHi: 'शास्त्र विधान विशेषज्ञ',
    date: 'Sep 19, 2026',
    dateHi: '19 सितंबर, 2026',
    readTime: '6 min read',
    readTimeHi: '6 मिनट पठन',
    image: '/services/puja.jpg',
    excerpt: 'Why the 9 interlocking triangles of the Sri Chakra generate an electromagnetic vortex of Lakshmi energy in homes, offices, and temples.',
    excerptHi: 'श्री चक्र के 9 परस्पर जुड़े त्रिकोण किस प्रकार घर और व्यापार स्थल पर महालक्ष्मी ऊर्जा का विद्युत-चुंबकीय आभामंडल निर्मित करते हैं।',
    content: [
      'The Shree Yantra (Sri Chakra) is regarded as the queen of all sacred yantras. Composed of nine interlocking triangles that radiate out from the central Bindu point, it represents the union of the Divine Masculine (Shiva) and Divine Feminine (Shakti).',
      'Modern physics verifies that viewing and meditating on this precise sacred geometry synchronizes the left and right hemispheres of the human brain, inducing deep alpha wave states and mental stillness.',
      'Consecrated in your northeastern Ishan corner on a Friday, an energized Maha Meru Shree Yantra clears chronic financial stagnation and protects the dwelling from negative environmental frequencies.',
    ],
    contentHi: [
      'श्री यंत्र को समस्त यंत्रों का अधिपति (यंत्रराज) कहा गया है। मध्य में स्थित बिंदु से प्रसारित 9 त्रिकोण शिव और शक्ति के दिव्य मिलन का प्रतीक हैं।',
      'आधुनिक विज्ञान भी यह प्रमाणित करता है कि श्री यंत्र की पवित्र ज्यामिति पर ध्यान केंद्रित करने से मस्तिष्क के दोनों गोलार्ध संतुलित होते हैं और मानसिक शांति प्राप्त होती है।',
      'ईशान कोण में शुक्रवार के दिन प्राण-प्रतिष्ठित महामेरु श्री यंत्र की स्थापना से आर्थिक रुकावटें दूर होती हैं और गृह में सदैव लक्ष्मी वास रहता है।',
    ],
    keyTakeaways: [
      'The central Bindu radiates primordial cosmic vibration (Para Shakti).',
      'Daily chanting of Sri Suktam or Kanakadhara Stotra before the Yantra multiplies its energetic radius.',
      'Must be placed facing East or North on clean silk cloth consecrated with chandan.',
    ],
    keyTakeawaysHi: [
      'केंद्रीय बिंदु पराशक्ति की आदि ब्रह्मांडीय तरंगों का निरंतर उत्सर्जन करता है।',
      'यंत्र के समक्ष श्री सूक्तम अथवा कनकधारा स्तोत्र का नित्य पाठ इसके प्रभाव को कई गुना बढ़ाता है।',
      'इसे पूर्व अथवा उत्तर दिशा की ओर मुख कर शुद्ध पीले या लाल रेशमी वस्त्र पर स्थापित करें।',
    ],
  },
  {
    id: 'aura-scanning-chakra-alignment',
    title: 'Aura Scanning & Subtle Energy Fields: Restoring Vitality Before Disease Manifests',
    titleHi: 'औरा स्कैनिंग एवं चक्र संतुलन: रोग प्रकट होने से पूर्व सूक्ष्म ऊर्जा का शोधन',
    category: 'Occult & Healing',
    categoryHi: 'ऊर्जा एवं गूढ़ विद्या',
    author: 'Biofield Research',
    authorHi: 'बायोफील्ड शोध',
    authorRole: 'Pranic Science',
    authorRoleHi: 'प्राणिक विज्ञान',
    date: 'Sep 12, 2026',
    dateHi: '12 सितंबर, 2026',
    readTime: '7 min read',
    readTimeHi: '7 मिनट पठन',
    image: '/services/career.jpg',
    excerpt: 'Combining ancient Prana Vidya with electro-photonic aura scanning to identify energetic imbalances and emotional blockages before they manifest physically.',
    excerptHi: 'प्राण विद्या और आधुनिक इलेक्ट्रो-फोटोनिक औरा स्कैनिंग का समन्वय कर चक्रों के अवरोध एवं नकारात्मक ऊर्जा को दूर करने की वैज्ञानिक विधि।',
    content: [
      'Long before any physical disorder manifests in the biological body, it registers as a frequency disturbance in the Pranamaya Kosha (subtle etheric double). Your aura reflects your emotional thoughts, planetary dasha influences, and psychic stress.',
      'Through advanced aura scanning and intuitive pendulum dowsing, we map the rotation, color density, and blockages of the seven major chakras (Muladhara to Sahasrara).',
      'Targeted remedies including gemstone vibration, clinical hypnotherapy, and Rudrabhishek clear negative energy cords, restoring radiant vitality and deep peace.',
    ],
    contentHi: [
      'शरीर में किसी भी व्याधि के प्रकट होने से पूर्व, उसका प्रभाव प्राणमय कोष (सूक्ष्म औरा) में एक ऊर्जा असंतुलन के रूप में दर्ज होता है। आपका आभामंडल आपके विचारों और ग्रह दशा का प्रत्यक्ष दर्पण है।',
      'उन्नत औरा स्कैनिंग एवं पेंडुलम डाउजिंग द्वारा हम मूलाधार से सहस्रार तक सातों मुख्य चक्रों की गति, रंग सघनता और ऊर्जा अवरोधों का मानचित्रण करते हैं।',
      'रत्न कंपन, हिप्नोथेरेपी और रुद्राभिषेक द्वारा नकारात्मक ऊर्जा तरंगों को निष्कासित कर पुनः ओज और शांति की पुनर्स्थापना की जाती है।',
    ],
    keyTakeaways: [
      'The human aura extends 1.5 to 3 feet around the physical body.',
      'Chakra blockages directly correspond to planetary afflictions in the horoscope.',
      'Regular meditation, salt-water cleansing, and mantra chanting strengthen your psychic shield.',
    ],
    keyTakeawaysHi: [
      'मानव आभामंडल भौतिक शरीर से 1.5 से 3 फीट परिधि तक फैला रहता है।',
      'चक्रों का अवरोध सीधे तौर पर जन्म पत्रिका में पीड़ित ग्रहों से संबंधित होता है।',
      'नित्य ध्यान, सेंधा नमक स्नान एवं वैदिक मंत्र जप से औरा का सुरक्षा कवच सुदृढ़ होता है।',
    ],
  },
  {
    id: 'rudraksha-consecration-science',
    title: 'The Science of Prana Pratishtha: How Natural Rudraksha Beads Are Energized in Varanasi',
    titleHi: 'प्राण-प्रतिष्ठा का शास्त्रीय विज्ञान: वाराणसी में रुद्राक्ष एवं वैदिक रत्नों का दिव्य सिद्धिकरण',
    category: 'Spiritual Remedies',
    categoryHi: 'आध्यात्मिक उपाय',
    author: 'Vedic Peeth',
    authorHi: 'वैदिक पीठ',
    authorRole: 'Karmakand Sanctum',
    authorRoleHi: 'कर्मकांड पीठ',
    date: 'Sep 05, 2026',
    dateHi: '05 सितंबर, 2026',
    readTime: '7 min read',
    readTimeHi: '7 मिनट पठन',
    image: '/blog/rudraksha-pratishtha.jpg',
    excerpt: 'Step-by-step exposition of Panchamrit snan, Beej mantra nyasa, and Agni Havanam performed to align mineral electromagnetic vibrations with the seeker’s biofield.',
    excerptHi: 'पंचामृत स्नान, न्यास, और बीज मंत्र आहुतियों द्वारा रुद्राक्ष व रत्नों की सूक्ष्म ऊर्जा को जाग्रत करने की प्रामाणिक वैदिक पद्धति।',
    content: [
      'A sacred bead or gemstone unaligned with personal planetary frequencies remains physically beautiful yet energetically dormant. In our sanctified Vedic sanctum, our Acharyas conduct rigorous 108-cycle Prana Pratishtha according to the Shukla Yajurveda Samhita.',
      'The ritual commences at Brahma Muhurta with Shodashopachara pujan, followed by infusion of the specific planetary Gayatri and Beej Mantras.',
    ],
    contentHi: [
      'बिना प्राण-प्रतिष्ठा के धारण किया गया रत्न अथवा रुद्राक्ष केवल एक आभूषण मात्र रहता है। पावन वैदिक तट पर यजुर्वेदीय पद्धति से 108 बार वैदिक मंत्रों की आहुति देकर रत्न में प्राण-ऊर्जा संचरित की जाती है।',
    ],
    keyTakeaways: [
      'Prana Pratishtha aligns the natural electromagnetic frequency of organic rudraksha with the wearer.',
      'Consecration includes personal Sankalp reciting your Gotra and Nakshatra.',
    ],
    keyTakeawaysHi: [
      'प्राण-प्रतिष्ठा रुद्राक्ष की चुंबकीय ऊर्जा को धारक के औरा से जोड़ती है।',
    ],
  },
  {
    id: 'solar-eclipse-2026-remedial-rituals',
    title: 'Solar & Lunar Eclipse Sadhana: Sacred Mantras & Charity for Cosmic Balance',
    titleHi: 'सूर्य एवं चंद्र ग्रहण साधना: सूतक काल में मंत्र जप, शुद्धि एवं दान का महत्व',
    category: 'Rituals & Upay',
    categoryHi: 'अनुष्ठान एवं उपाय',
    author: 'Vedic Parva Peeth',
    authorHi: 'वैदिक पर्व पीठ',
    authorRole: 'Puranic Rites',
    authorRoleHi: 'पौराणिक विधान',
    date: 'Aug 28, 2026',
    dateHi: '28 अगस्त, 2026',
    readTime: '9 min read',
    readTimeHi: '9 मिनट पठन',
    image: '/blog/eclipse-sadhana.jpg',
    excerpt: 'Comprehensive guidance on spiritual chanting, Kusha grass purification, and post-grahan snan charity during astronomical eclipses.',
    excerptHi: 'ग्रहण काल में मंत्र सिद्धि, कुश घास द्वारा शुद्धि, एवं मोक्ष उपरांत गंगा स्नान व महादान की शास्त्रीय विधि।',
    content: [
      'During Grahan (solar or lunar eclipse), the Sun or Moon is subjected to Rahu and Ketu shadow intersections. In ancient scriptures, this is considered a gateway of intense cosmic energy where any mantra japa performed is multiplied thousand-fold in efficacy.',
      'One should avoid heavy food consumption during the Sutak period, keep tulsi leaves in water storage vessels, and focus on Shiva or Gayatri Japa.',
    ],
    contentHi: [
      'ग्रहण काल में राहु और केतु की छाया से सूर्य व चंद्रमा प्रभावित होते हैं। शास्त्रों के अनुसार यह काल मंत्र सिद्धि हेतु अत्यंत शक्तिशाली माना जाता है।',
    ],
    keyTakeaways: [
      'Mantra japa during eclipse yields tenfold the merits of regular recitation.',
      'Post-eclipse charity of white sesame, clothes, and grains dissolves Rahu-Ketu dosha.',
    ],
    keyTakeawaysHi: [
      'ग्रहण के समय किया गया जप सामान्य दिनों की तुलना में सहस्त्र गुना फलदायी होता है।',
    ],
  },
];

function BlogPageContent() {
  const { t, language } = useLanguage();
  const searchParams = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState<string>(
    () => searchParams.get('category') || 'All'
  );
  const [query, setQuery] = useState<string>(() => searchParams.get('q') || '');

  // Dynamic Content State
  const [articles, setArticles] = useState<BlogPost[]>(allArticles);

  // Build return query string so "Back to all articles" restores exact category & search
  const returnQuery = React.useMemo(() => {
    const p = new URLSearchParams();
    if (selectedCategory && selectedCategory !== 'All') p.set('category', selectedCategory);
    if (query.trim()) p.set('q', query.trim());
    return p.toString();
  }, [selectedCategory, query]);

  // Sync category & search to URL query without triggering scroll jump
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = returnQuery ? `/blog?${returnQuery}` : '/blog';
    window.history.replaceState(null, '', url);
  }, [returnQuery]);

  // Restore scroll position when returning to the blog list
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const savedY = sessionStorage.getItem('astro_blog_scroll_y');
      if (savedY) {
        const y = Number(savedY);
        sessionStorage.removeItem('astro_blog_scroll_y');
        if (!Number.isNaN(y) && y > 0) {
          requestAnimationFrame(() => window.scrollTo({ top: y, behavior: 'auto' }));
        }
      }
    } catch { }
  }, []);

  const saveBlogScrollPosition = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      sessionStorage.setItem('astro_blog_scroll_y', String(window.scrollY));
    } catch { }
  }, []);

  // Pagination & Loading-Pattern State
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(allArticles.length);
  const [totalPages, setTotalPages] = useState(Math.ceil(allArticles.length / 6));
  const [hasNextPage, setHasNextPage] = useState(allArticles.length > 6);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const isFetchingRef = useRef(false);
  const BLOGS_PER_PAGE = 6;

  const backendUrl = (
    process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api'
  ).replace(/\/api\/?$/, '');

  const fetchArticles = useCallback(
    async (pageToFetch: number, isAppend = false, forceRefresh = false) => {
      const cacheKey = cacheKeys.blogs({
        page: pageToFetch,
        limit: BLOGS_PER_PAGE,
        category: selectedCategory,
        search: query,
      });

      // SWR: If initial page load and not force refresh, use cached data immediately
      if (!isAppend && !forceRefresh) {
        const cached = publicCache.getStale<{
          posts: BlogPost[];
          totalCount: number;
          totalPages: number;
          page: number;
          hasNextPage: boolean;
        }>(cacheKey);
        if (cached?.data) {
          setArticles(cached.data.posts);
          setTotalCount(cached.data.totalCount);
          setTotalPages(cached.data.totalPages);
          setCurrentPage(cached.data.page);
          setHasNextPage(cached.data.hasNextPage);
          setIsLoading(false);
          if (!cached.isStale) {
            return;
          }
        }
      }

      if (isFetchingRef.current) return;
      isFetchingRef.current = true;
      if (isAppend) {
        setIsLoadingMore(true);
      } else if (!publicCache.get(cacheKey)) {
        setIsLoading(true);
      }

      try {
        const fetcher = async () => {
          const params = new URLSearchParams();
          params.set('page', String(pageToFetch));
          params.set('limit', String(BLOGS_PER_PAGE));
          if (selectedCategory && selectedCategory !== 'All') {
            params.set('category', selectedCategory);
          }
          if (query.trim()) {
            params.set('search', query.trim());
          }

          const res = await fetch(`${backendUrl}/api/content/blog?${params.toString()}`, {
            cache: 'no-store',
          });
          if (!res.ok) throw new Error('Non-OK response');
          const data = await res.json();
          if (data && Array.isArray(data.posts)) {
            return {
              posts: data.posts,
              totalCount: data.totalCount ?? data.posts.length,
              totalPages: data.totalPages ?? Math.ceil(data.posts.length / BLOGS_PER_PAGE),
              page: data.page ?? pageToFetch,
              hasNextPage: Boolean(data.hasNextPage),
            };
          } else if (Array.isArray(data)) {
            const filteredLocal = data.filter((a: BlogPost) => {
              if (a.isPublished === false) return false;
              const matchCat = selectedCategory === 'All' || a.category === selectedCategory;
              const matchQuery =
                !query.trim() ||
                a.title.toLowerCase().includes(query.toLowerCase()) ||
                a.excerpt.toLowerCase().includes(query.toLowerCase());
              return matchCat && matchQuery;
            });
            const start = (pageToFetch - 1) * BLOGS_PER_PAGE;
            const sliced = filteredLocal.slice(start, start + BLOGS_PER_PAGE);
            return {
              posts: sliced,
              totalCount: filteredLocal.length,
              totalPages: Math.ceil(filteredLocal.length / BLOGS_PER_PAGE),
              page: pageToFetch,
              hasNextPage: start + BLOGS_PER_PAGE < filteredLocal.length,
            };
          }
          throw new Error('Unrecognized blog response');
        };

        const { data } = await publicCache.fetchDeduplicated(cacheKey, fetcher, { forceRefresh });

        setArticles((prev) => {
          if (!isAppend) return data.posts;
          const existingIds = new Set(prev.map((p) => p.id));
          const fresh = data.posts.filter((p: BlogPost) => !existingIds.has(p.id));
          return [...prev, ...fresh];
        });
        setTotalCount(data.totalCount);
        setTotalPages(data.totalPages);
        setCurrentPage(data.page);
        setHasNextPage(data.hasNextPage);

        if (typeof window !== 'undefined' && (window as any).__lenis) {
          (window as any).__lenis.resize();
        }
      } catch {
        const filteredLocal = allArticles.filter((a) => {
          if (a.isPublished === false) return false;
          const matchCat = selectedCategory === 'All' || a.category === selectedCategory;
          const matchQuery =
            !query.trim() ||
            a.title.toLowerCase().includes(query.toLowerCase()) ||
            a.excerpt.toLowerCase().includes(query.toLowerCase());
          return matchCat && matchQuery;
        });
        const start = (pageToFetch - 1) * BLOGS_PER_PAGE;
        const sliced = filteredLocal.slice(start, start + BLOGS_PER_PAGE);
        setArticles((prev) => {
          if (!isAppend) return sliced;
          const existingIds = new Set(prev.map((p) => p.id));
          return [...prev, ...sliced.filter((p) => !existingIds.has(p.id))];
        });
        setTotalCount(filteredLocal.length);
        setTotalPages(Math.ceil(filteredLocal.length / BLOGS_PER_PAGE));
        setCurrentPage(pageToFetch);
        setHasNextPage(start + BLOGS_PER_PAGE < filteredLocal.length);
      } finally {
        isFetchingRef.current = false;
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [backendUrl, selectedCategory, query]
  );

  useEffect(() => {
    fetchArticles(1, false);
  }, [fetchArticles]);

  // Invalidate and refresh cache on global invalidation or socket event
  useEffect(() => {
    const handleInvalidate = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (!detail?.prefix || detail.prefix === 'blogs') {
        fetchArticles(1, false, true);
      }
    };
    window.addEventListener('astro:cache_invalidated', handleInvalidate);
    return () => {
      window.removeEventListener('astro:cache_invalidated', handleInvalidate);
    };
  }, [fetchArticles]);

  // Real-time WebSocket sync: update blog articles when admin creates, edits, publishes, or deletes
  useSocketEvent('blogs:changed', () => {
    publicCache.invalidate('blogs');
    fetchArticles(1, false, true);
  });

  const loadMoreArticles = useCallback(() => {
    if (isFetchingRef.current || !hasNextPage || isLoadingMore || isLoading) return;
    fetchArticles(currentPage + 1, true);
  }, [hasNextPage, isLoadingMore, isLoading, currentPage, fetchArticles]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasNextPage || isLoadingMore || isLoading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !isFetchingRef.current && hasNextPage) {
          fetchArticles(currentPage + 1, true);
        }
      },
      { root: null, rootMargin: '250px', threshold: 0 }
    );
    observer.observe(sentinel);
    return () => {
      observer.disconnect();
    };
  }, [hasNextPage, isLoadingMore, isLoading, currentPage, fetchArticles]);

  const categories = [
    { id: 'All', label: `${t('All Articles', 'सभी लेख')} (${totalCount})` },
    { id: 'Vedic Jyotish', label: t('Vedic Jyotish', 'वैदिक ज्योतिष') },
    { id: 'Tarot Wisdom', label: t('Tarot Wisdom', 'टैरो ज्ञान') },
    { id: 'Remedies & Gems', label: t('Remedies & Gems', 'रत्न एवं उपाय') },
    { id: 'Kundli Milan', label: t('Kundli Milan', 'कुंडली मिलान') },
    { id: 'Pooja & Rituals', label: t('Pooja & Rituals', 'पूजा व अनुष्ठान') },
    { id: 'Occult & Healing', label: t('Occult & Healing', 'ऊर्जा एवं गूढ़ विद्या') },
  ];

  const featured = articles[0] || allArticles[0];

  return (
    <div className="relative min-h-screen flex flex-col justify-between w-full bg-[#FCF8ED] m-0 p-0 overflow-x-clip selection:bg-amber-400">
      <Navbar />
      {/* HERO BANNER SECTION */}
      <PageHero
        eyebrow={t('SACRED VEDIC SCRIPTURES • JYOTISH SHASTRA • TIMELESS WISDOM', 'पावन वैदिक शास्त्र • ज्योतिष दर्शन • शाश्वत ज्ञान')}
        title={t('Vedic Wisdom & Astrological Articles', 'वैदिक ज्ञान, शोध पत्र एवं ज्योतिषीय लेख')}
        description={t(
          'Scholarly discourses on Kundali analysis, planetary transits, intuitive Tarot, Vastu energy, and ancient mantra sciences by AstroVD Acharyas.',
          'जन्म कुंडली विश्लेषण, ग्रह गोचर, इंट्यूटिव टैरो, वास्तु ऊर्जा एवं प्राचीन मंत्र विज्ञान पर AstroVD आचार्यों के प्रामाणिक शोध लेख।'
        )}
        imageDesktop="/images/blog-hero-banner.webp"
        imageMobile="/images/blog-hero-mobile.webp"
        hideTextOnMobile
        theme="light"
      />

      <main className="w-full min-w-0 box-border max-w-7xl mx-auto px-4 md:px-6 lg:px-12 pt-6 pb-[88px] md:py-10 space-y-4 md:space-y-8">

        {/* Featured Article Hero Banner */}
        {featured && (
          <div className="relative w-full min-w-0 max-w-full box-border rounded-[20px] md:rounded-3xl overflow-hidden bg-gradient-to-br from-[#1C090C] via-[#2D0D12] to-[#1C090C] border-2 border-amber-500/40 shadow-2xl text-white">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
              {/* Left Content */}
              <div className="lg:col-span-7 px-4 py-5 md:p-10 lg:p-12 space-y-3 md:space-y-4 min-w-0">
                <h2 className="font-serif text-[24px] leading-[1.25] md:text-3xl lg:text-4xl font-bold text-amber-100 md:leading-tight line-clamp-4 md:line-clamp-none">
                  {language === 'hi' ? featured.titleHi : featured.title}
                </h2>

                <p className="text-[14px] leading-[1.55] md:text-sm text-stone-300 md:leading-relaxed max-w-xl line-clamp-4 md:line-clamp-none">
                  {language === 'hi' ? featured.excerptHi : featured.excerpt}
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 md:gap-4 text-[13px] md:text-xs text-stone-400 pt-1 md:pt-2">
                  <span className="flex items-center gap-1.5 font-semibold text-amber-300">
                    <User className="w-3.5 h-3.5 shrink-0" />
                    <span>{language === 'hi' ? `${featured.authorHi} (${featured.authorRoleHi})` : `${featured.author} (${featured.authorRole})`}</span>
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    {language === 'hi' ? featured.dateHi : featured.date}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    {language === 'hi' ? featured.readTimeHi : featured.readTime}
                  </span>
                </div>

                <div className="pt-2 mb-4 md:mb-0">
                  <Link
                    href={`/blog/${encodeURIComponent(getBlogSlug(featured))}${returnQuery ? `?${returnQuery}` : ''}`}
                    onClick={saveBlogScrollPosition}
                    className="shine shine-md shine-light w-full max-w-[320px] md:w-auto md:max-w-none h-12 md:h-auto px-6 py-3 rounded-full bg-gradient-to-r from-amber-400 to-amber-600 md:hover:from-amber-300 md:hover:to-amber-500 text-stone-950 font-bold text-xs sm:text-sm shadow-xl inline-flex items-center justify-center gap-2 transition-all md:hover:scale-105 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4 shrink-0" />
                    <span>{t('Read Full Discourse', 'संपूर्ण लेख पढ़ें')}</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </Link>
                </div>
              </div>

              {/* Right Image */}
              <Link
                href={`/blog/${encodeURIComponent(getBlogSlug(featured))}${returnQuery ? `?${returnQuery}` : ''}`}
                onClick={saveBlogScrollPosition}
                className="lg:col-span-5 aspect-[16/10] md:aspect-auto md:h-64 lg:h-full w-full relative overflow-hidden cursor-pointer block"
              >
                <img
                  src={featured.image?.startsWith('/api') ? `${backendUrl}${featured.image}` : featured.image}
                  alt={language === 'hi' ? featured.titleHi : featured.title}
                  className="w-full h-full object-cover object-center opacity-85 md:hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#1C090C] via-transparent to-transparent"></div>
              </Link>
            </div>
          </div>
        )}

        {/* Search & Category Filter Bar */}
        <div className="w-full min-w-0 box-border flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5 md:gap-3 bg-white/85 backdrop-blur-md p-3 md:px-5 md:py-3.5 rounded-2xl md:rounded-3xl border border-stone-200/70 shadow-sm">
          {/* Search Input */}
          <div className="relative w-full md:max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute left-4 md:left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder={t('Search articles (Kundli, Tarot...)', 'लेख खोजें (कुंडली, टैरो...)')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full h-12 md:h-auto pl-[44px] md:pl-10 pr-9 py-2.5 rounded-full bg-stone-50 border border-stone-200 text-[16px] md:text-sm text-stone-800 placeholder-stone-400 shadow-xs focus:bg-white focus:outline-none focus:border-stone-400 focus:ring-1 focus:ring-stone-200 transition-colors"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-0.5"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Category Dropdown with Snug Auto-Fitting Arrow */}
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <div className="flex items-center gap-1.5 text-stone-700 text-xs sm:text-sm font-semibold">
              <Filter className="w-4 h-4 text-stone-600" />
              <span>{t('Category:', 'श्रेणी:')}</span>
            </div>
            {(() => {
              const activeCat = categories.find((c) => c.id === selectedCategory) || categories[0];
              const label = activeCat ? activeCat.label : '';
              return (
                <div className="relative group inline-flex items-center">
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 text-xs sm:text-sm"
                    aria-label={t('Category filter', 'श्रेणी फिल्टर')}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-full bg-white border border-stone-200 group-hover:border-stone-300 text-xs sm:text-sm font-semibold text-stone-800 shadow-xs transition-colors pointer-events-none">
                    <span>{label}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        {/* Category Pills & Admin Actions Bar */}
        <div className="relative w-full min-w-0">
          <div
            className="flex items-center gap-2 overflow-x-auto snap-x snap-proximity -mx-4 px-4 md:mx-0 md:px-0 pb-1 no-scrollbar [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden scroll-smooth"
            role="tablist"
            aria-label="Blog Categories"
          >
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={(e) => {
                    setSelectedCategory(cat.id);
                    e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                  }}
                  role="tab"
                  aria-selected={isSelected}
                  className={`snap-start rounded-full h-10 md:h-auto px-4 md:px-3.5 md:py-1.5 text-[14px] md:text-xs font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer shrink-0 flex items-center ${
                    isSelected
                      ? 'bg-[#522311] text-white shadow-xs border border-[#522311]'
                      : 'bg-white md:hover:bg-[#FAF6ED] text-[#4A3B32] border border-[#EAE0D0] shadow-2xs md:hover:border-[#D6C4AD]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Articles Grid */}
        <div id="articles-heading" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-8 w-full min-w-0">
          {articles.map((post, idx) => (
            <BlogArticleCard
              key={post.id}
              post={post}
              backendUrl={backendUrl}
              returnQuery={returnQuery}
              onNavigate={saveBlogScrollPosition}
              priority={idx === 0}
            />
          ))}
        </div>

        {/* Empty State */}
        {articles.length === 0 && !isLoading && (
          <div className="text-center py-12 px-4 max-w-md mx-auto space-y-3 bg-white rounded-2xl border border-[#EAE0D0] p-6 shadow-xs">
            <BookOpen className="w-10 h-10 text-stone-300 mx-auto" />
            <h3 className="font-serif font-bold text-base text-[#2D1408]">
              {t('No Articles Found', 'कोई लेख नहीं मिला')}
            </h3>
            <p className="text-xs text-[#706256]">
              {t('Try searching for different keywords or select another category.', 'कृपया अन्य कीवर्ड खोजें या अन्य श्रेणी चुनें।')}
            </p>
          </div>
        )}

        {/* Loading-Pattern Pagination & Infinite Scroll */}
        {articles.length > 0 && (
          <div
            ref={sentinelRef}
            className="w-full pt-6 border-t border-[#EAE0D0] flex flex-col items-center justify-center gap-4"
            aria-live="polite"
            data-total-pages={totalPages}
          >
            <p className="text-xs text-[#8C7E72]">
              {language === 'hi' ? (
                <>कुल <strong className="text-stone-800">{totalCount}</strong> में से <strong className="text-[#5B0D15]">{articles.length}</strong> लेख प्रदर्शित</>
              ) : (
                <>Showing <strong className="text-[#5B0D15]">{articles.length}</strong> of <strong className="text-stone-800">{totalCount}</strong> articles</>
              )}
            </p>

            {isLoadingMore && (
              <div className="flex items-center gap-3 px-6 py-3 rounded-full bg-amber-50/90 border border-amber-300/80 text-[#5B0D15] shadow-md animate-pulse">
                <Loader2 className="w-5 h-5 animate-spin text-amber-700" />
                <span className="text-xs sm:text-sm font-semibold">
                  {t('Loading more sacred articles...', 'अधिक वैदिक लेख लोड हो रहे हैं...')}
                </span>
              </div>
            )}

            {hasNextPage && !isLoadingMore && (
              <button
                type="button"
                onClick={loadMoreArticles}
                disabled={isLoading}
                className="shine shine-md w-full max-w-[320px] md:w-auto md:max-w-none h-12 md:h-auto px-6 py-2.5 rounded-full bg-[#522311] md:hover:bg-[#3D1A0D] text-white text-xs sm:text-sm font-semibold shadow-sm md:hover:shadow-md transition-all cursor-pointer disabled:opacity-50"
              >
                {t('Load More Articles', 'और लेख लोड करें')}
              </button>
            )}

            {!hasNextPage && totalCount > 0 && (
              <div className="flex items-center gap-2 text-xs text-stone-500 bg-stone-100/80 px-4 py-1.5 rounded-full border border-stone-200/80">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                <span>{t('All sacred articles loaded', 'सभी वैदिक लेख लोड हो चुके हैं')}</span>
              </div>
            )}
          </div>
        )}

      </main>

      <Footer />
    </div>
  );
}

export default function BlogPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FCF8ED] text-[#5B0D15]">
          <div className="animate-pulse font-serif text-lg">Loading sacred articles...</div>
        </div>
      }
    >
      <BlogPageContent />
    </Suspense>
  );
}
