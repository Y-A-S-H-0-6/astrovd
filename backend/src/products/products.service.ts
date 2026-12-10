import * as fs from 'fs';
import * as path from 'path';
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import {
  ProductItem,
  ProductsFilterDto,
  PaginatedProductsResponse,
  SPIRITUAL_PRODUCT_CATEGORIES,
} from './products.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EventsService } from '../events/events.service.js';
import type { JwtPayload } from '../auth/decorators/current-user.decorator.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { ListProductsQueryDto } from './dto/list-products-query.dto.js';

export const CANONICAL_PRODUCTS: ProductItem[] = [
    {
      id: 'tiger_eye',
      slug: 'tiger-eye',
      name: 'TIGER EYE BRACELET',
      nameHi: 'टाइगर आई सिद्ध ब्रेसलेट',
      tag: 'NATURAL GEMSTONE • SOLAR ENERGY',
      tagHi: 'प्राकृतिक रत्न • सौर ऊर्जा व आत्मविश्वास',
      desc: 'Brings fierce confidence, unwavering willpower & grounded solar energy. Crafted with Grade-A chatoyant golden tiger eye beads.',
      descHi: 'प्रबल आत्मविश्वास, अटूट इच्छाशक्ति एवं सौर ऊर्जा प्रदान करता है। वैदिक आचार्यों द्वारा प्राण-प्रतिष्ठित ए-ग्रेड प्राकृतिक मनके।',
      image: '/products/prod-tiger-eye-macro.jpg',
      category: 'wealth',
      categoryLabel: 'Courage & Wealth',
      categoryLabelHi: 'साहस एवं धन लाभ',
      price: 1299,
      priceFormatted: '₹1,299',
      originalPrice: 2499,
      originalPriceFormatted: '₹2,499',
      discountPercent: 48,
      planet: 'Sun (Surya) & Mars (Mangal)',
      planetHi: 'सूर्य एवं मंगल ग्रह',
      chakra: 'Solar Plexus (Manipura)',
      chakraHi: 'मणिपूर चक्र (नाभि)',
      mantra: 'ॐ सूर्याय नमः (Om Suryaya Namaha)',
      dayToWear: 'Sunday or Tuesday Morning',
      dayToWearHi: 'रविवार अथवा मंगलवार प्रातः',
      beadSize: '8mm Natural Beads',
      beadSizeHi: '8 मिमी प्राकृतिक मनके',
      rating: 4.9,
      reviewsCount: 342,
      inStock: true,
      stock: 45,
      isFeatured: true,
      benefits: [
        'Ignites personal courage, willpower, and leadership presence',
        'Channels solar energy to overcome procrastination and self-doubt',
        'Pacifies weak Surya in birth charts, boosting career reputation',
      ],
      benefitsHi: [
        'आत्मविश्वास, साहस और निर्णय लेने की क्षमता में वृद्धि',
        'सूर्य व मंगल की सकारात्मक ऊर्जा से आलस्य व संकोच का नाश',
        'कुंडली में कमजोर सूर्य को बलवान कर करियर व मान-सम्मान दिलाता है',
      ],
    },
    {
      id: 'black_tourmaline',
      slug: 'black-tourmaline',
      name: 'BLACK TOURMALINE BRACELET',
      nameHi: 'ब्लैक टूमलाइन रक्षा ब्रेसलेट',
      tag: 'AURA SHIELD • NAZAR DOSHA RAKSHA',
      tagHi: 'औरा कवच • नज़र दोष व नकारात्मकता रक्षा',
      desc: 'The ultimate psychic shield against evil eye (Buri Nazar), heavy vibrations, and negative psychic frequencies.',
      descHi: 'बुरी नज़र, तांत्रिक दोष और नकारात्मक तरंगों के विरुद्ध सर्वोत्तम सुरक्षा कवच। मन को शांत एवं ऊर्जावान रखता है।',
      image: '/products/prod-black-tourmaline.png',
      category: 'protection',
      categoryLabel: 'Nazar & Protection',
      categoryLabelHi: 'नज़र दोष व सुरक्षा',
      price: 1499,
      priceFormatted: '₹1,499',
      originalPrice: 2799,
      originalPriceFormatted: '₹2,799',
      discountPercent: 46,
      planet: 'Saturn (Shani) & Rahu',
      planetHi: 'शनि एवं राहु ग्रह',
      chakra: 'Root Chakra (Muladhara)',
      chakraHi: 'मूलाधार चक्र',
      mantra: 'ॐ शं शनैश्चराय नमः (Om Sham Shanaishcharaya Namaha)',
      dayToWear: 'Saturday Evening',
      dayToWearHi: 'शनिवार सायंकाल',
      beadSize: '8mm Natural Shield Beads',
      beadSizeHi: '8 मिमी प्राकृतिक सुरक्षा मनके',
      rating: 5.0,
      reviewsCount: 489,
      inStock: true,
      stock: 38,
      isFeatured: true,
      benefits: [
        'Deflects psychic attacks, jealousy, and heavy low vibrations',
        'Grounds spiritual energy directly through the root chakra',
        'Protects homes and workplaces from unseen energetic toxins',
      ],
      benefitsHi: [
        'ईर्ष्या, बुरी नजर और नकारात्मक तांत्रिक ऊर्जा से अभेद्य सुरक्षा',
        'मूलाधार चक्र को संतुलित कर भय और घबराहट दूर करता है',
        'कार्यक्षेत्र एवं घर में सकारात्मक ऊर्जा का आभामंडल बनाता है',
      ],
    },
    {
      id: 'golden_pyrite',
      slug: 'golden-pyrite',
      name: 'GOLDEN PYRITE BRACELET',
      nameHi: 'गोल्डन पाइराइट धन योग ब्रेसलेट',
      tag: 'MONEY MAGNET • WEALTH & ABUNDANCE',
      tagHi: 'धन चुंबक • व्यापार वृद्धि व समृद्धि',
      desc: 'Known as the stone of wealth and luck. Golden Pyrite stimulates the solar plexus, attracting career breakthroughs and financial growth.',
      descHi: 'धन, व्यापारिक सफलता और सौभाग्य का महा-रत्न। मणिपूर चक्र को जाग्रत कर अटके हुए धन को आकर्षित करने में सहायक।',
      image: '/products/prod-pyrite.png',
      category: 'wealth',
      categoryLabel: 'Wealth & Prosperity',
      categoryLabelHi: 'धन एवं समृद्धि',
      price: 1599,
      priceFormatted: '₹1,599',
      originalPrice: 2999,
      originalPriceFormatted: '₹2,999',
      discountPercent: 47,
      planet: 'Sun & Jupiter (Guru)',
      planetHi: 'सूर्य एवं बृहस्पति (गुरु)',
      chakra: 'Solar Plexus (Manipura)',
      chakraHi: 'मणिपूर चक्र',
      mantra: 'ॐ श्रीं ह्रीं क्लीं महालक्ष्म्यै नमः',
      dayToWear: 'Thursday Morning',
      dayToWearHi: 'गुरुवार प्रातः',
      beadSize: '8mm High-Grade Pyrite',
      beadSizeHi: '8 मिमी उच्च श्रेणी पाइराइट',
      rating: 4.9,
      reviewsCount: 521,
      inStock: true,
      stock: 50,
      isFeatured: true,
      benefits: [
        'Known globally as the Fool Gold Wealth Magnet',
        'Stimulates rapid business deal closures and promotions',
        'Manifests gold-level prosperity and financial abundance',
      ],
      benefitsHi: [
        'व्यापार में नए ग्राहक व धन लाभ के अप्रत्याशित अवसर',
        'अटके हुए पैतृक अथवा व्यावसायिक धन की शीघ्र प्राप्ति',
        'महालक्ष्मी एवं कुबेर देव की दिव्य कृपा का अनुभव',
      ],
    },
    {
      id: 'rose_quartz',
      slug: 'rose-quartz',
      name: 'ROSE QUARTZ BRACELET',
      nameHi: 'रोज क्वार्ट्ज प्रेम एवं शांति ब्रेसलेट',
      tag: 'DIVINE LOVE • HEART CHAKRA HEALING',
      tagHi: 'दिव्य प्रेम • हृदय चक्र व संबंध शुद्धि',
      desc: 'Stone of unconditional love, emotional tenderness, and relationship harmony. Deeply pacifies emotional wounds and attracts soulful love.',
      descHi: 'सच्चे प्रेम, दांपत्य मधुरता और भावनात्मक शांति का पावन रत्न। मानसिक तनाव दूर कर संबंधों में विश्वास बढ़ाता है।',
      image: '/products/prod-rose-quartz.png',
      category: 'love',
      categoryLabel: 'Love & Peace',
      categoryLabelHi: 'प्रेम एवं शांति',
      price: 1199,
      priceFormatted: '₹1,199',
      originalPrice: 2199,
      originalPriceFormatted: '₹2,199',
      discountPercent: 45,
      planet: 'Venus (Shukra)',
      planetHi: 'शुक्र ग्रह',
      chakra: 'Heart Chakra (Anahata)',
      chakraHi: 'अनाहत चक्र (हृदय)',
      mantra: 'ॐ शुं शुक्राय नमः (Om Shum Shukraya Namaha)',
      dayToWear: 'Friday Morning',
      dayToWearHi: 'शुक्रवार प्रातः',
      beadSize: '8mm Translucent Rose Quartz',
      beadSizeHi: '8 मिमी पारभासी रोज क्वार्ट्ज',
      rating: 4.8,
      reviewsCount: 295,
      inStock: true,
      stock: 40,
      isFeatured: true,
      benefits: [
        'Opens heart chakra to radiate and receive compassionate love',
        'Resolves marital misunderstandings and brings emotional sweetness',
        'Helps overcome relationship trauma and inner anxiety',
      ],
      benefitsHi: [
        'हृदय चक्र को जाग्रत कर दांपत्य जीवन में मधुरता व प्रेम बढ़ाता है',
        'पारिवारिक कलह और कटुता को समाप्त कर शांति प्रदान करता है',
        'विवाह बाधा दूर करने में शुक्र ग्रह को विशेष बल प्रदान करता है',
      ],
    },
    {
      id: 'green_aventurine',
      slug: 'green-aventurine',
      name: 'GREEN AVENTURINE BRACELET',
      nameHi: 'ग्रीन एवेंट्यूरिन सौभाग्य ब्रेसलेट',
      tag: 'OPPORTUNITY STONE • FORTUNE & LUCK',
      tagHi: 'अवसर व भाग्य रत्न • नवीन व्यापार वृद्धि',
      desc: 'The stone of pure opportunity. Strongly aligned with luck in new business, property investments, and releasing old mental blocks.',
      descHi: 'नवीन अवसरों, नौकरी में पदोन्नति एवं आर्थिक लाभ का प्रामाणिक रत्न। बुध ग्रह को बलवान कर वाणी व बुद्धि निखारता है।',
      image: '/products/prod-aventurine.png',
      category: 'wealth',
      categoryLabel: 'Wealth & Prosperity',
      categoryLabelHi: 'धन एवं समृद्धि',
      price: 1299,
      priceFormatted: '₹1,299',
      originalPrice: 2399,
      originalPriceFormatted: '₹2,399',
      discountPercent: 46,
      planet: 'Mercury (Budha)',
      planetHi: 'बुध ग्रह',
      chakra: 'Heart Chakra (Anahata)',
      chakraHi: 'अनाहत चक्र',
      mantra: 'ॐ बुं बुधाय नमः (Om Bum Budhaya Namaha)',
      dayToWear: 'Wednesday Morning',
      dayToWearHi: 'बुधवार प्रातः',
      beadSize: '8mm Natural Aventurine',
      beadSizeHi: '8 मिमी प्राकृतिक एवेंट्यूरिन',
      rating: 4.9,
      reviewsCount: 218,
      inStock: true,
      stock: 35,
      isFeatured: false,
      benefits: [
        'The Stone of Opportunity and fortunate luck',
        'Strengthens communicative skills and Mercury intelligence',
        'Assists financial investors and enterprise founders',
      ],
      benefitsHi: [
        'व्यापार, शेयर बाजार और नए निवेश में लाभ के योग',
        'बुध ग्रह को अनुकूल बनाकर वाणी व बुद्धिमत्ता में निखार',
        'हृदय को शीतलता और मानसिक शांति प्रदान करता है',
      ],
    },
    {
      id: 'carnelian',
      slug: 'carnelian',
      name: 'CARNELIAN FIRE BRACELET',
      nameHi: 'कार्नेलियन अग्नि ब्रेसलेट',
      tag: 'VITALITY & PASSION • SACRAL CHAKRA',
      tagHi: 'ऊर्जा व पराक्रम • स्वाधिष्ठान चक्र',
      desc: 'Awakens suppressed vitality, ignites creative fire, and removes social fear and hesitation with warm solar energy.',
      descHi: 'सुप्त ऊर्जा व रचनात्मकता को जाग्रत करता है। भय, संकोच और आलस्य दूर कर मंगल का पराक्रम प्रदान करता है।',
      image: '/products/prod-carnelian.png',
      category: 'wealth',
      categoryLabel: 'Courage & Vitality',
      categoryLabelHi: 'साहस एवं ऊर्जा',
      price: 1349,
      priceFormatted: '₹1,349',
      originalPrice: 2499,
      originalPriceFormatted: '₹2,499',
      discountPercent: 46,
      planet: 'Mars (Mangal)',
      planetHi: 'मंगल ग्रह',
      chakra: 'Sacral Chakra (Svadhisthana)',
      chakraHi: 'स्वाधिष्ठान चक्र',
      mantra: 'ॐ अं अंगारकाय नमः (Om Am Angarakaya Namaha)',
      dayToWear: 'Tuesday Morning',
      dayToWearHi: 'मंगलवार प्रातः',
      beadSize: '8mm Fire Agate Beads',
      beadSizeHi: '8 मिमी अग्नि अकीक मनके',
      rating: 4.8,
      reviewsCount: 176,
      inStock: true,
      stock: 28,
      isFeatured: false,
      benefits: [
        'Restores physical motivation, passion, and artistic spark',
        'Clears the sacral chakra of lethargy and past guilt',
        'Aids athletes and performers in expressing peak confidence',
      ],
      benefitsHi: [
        'मंगल दोष का शमन कर शौर्य व पराक्रम में वृद्धि',
        'रचनात्मकता, उत्साह और मानसिक दृढ़ता को जाग्रत करता है',
        'रक्त संचार एवं शारीरिक ऊर्जा को संतुलित रखता है',
      ],
    },
    {
      id: 'rainbow_moonstone',
      slug: 'rainbow-moonstone',
      name: 'RAINBOW MOONSTONE BRACELET',
      nameHi: 'इंद्रधनुषी मूनस्टोन चंद्र ब्रेसलेट',
      tag: 'INTUITION & SERENITY • LUNAR HARMONY',
      tagHi: 'अंतर्ज्ञान व शीतलता • चंद्र शांति',
      desc: 'Channels serene lunar cooling energy. Calms turbulent mindwaves, aids restful sleep, and deepens meditative awareness.',
      descHi: 'शीतल चंद्र ऊर्जा से मन की अशांति, अनिद्रा और भावनात्मक उथल-पुथल शांत करता है। ध्यान व अंतर्ज्ञान बढ़ाता है।',
      image: '/products/prod-moonstone.png',
      category: 'love',
      categoryLabel: 'Love & Peace',
      categoryLabelHi: 'प्रेम एवं शांति',
      price: 1699,
      priceFormatted: '₹1,699',
      originalPrice: 3199,
      originalPriceFormatted: '₹3,199',
      discountPercent: 47,
      planet: 'Moon (Chandra)',
      planetHi: 'चंद्रमा',
      chakra: 'Crown & Third Eye Chakra',
      chakraHi: 'आज्ञा एवं सहस्रार चक्र',
      mantra: 'ॐ सों सोमाय नमः (Om Som Somaya Namaha)',
      dayToWear: 'Monday Morning or Full Moon Night',
      dayToWearHi: 'सोमवार प्रातः अथवा पूर्णिमा',
      beadSize: '8mm Iridescent Moonstone',
      beadSizeHi: '8 मिमी प्राकृतिक मूनस्टोन',
      rating: 5.0,
      reviewsCount: 312,
      inStock: true,
      stock: 22,
      isFeatured: true,
      benefits: [
        'Deep lunar cooling balm for stressful and overthinking minds',
        'Enhances psychic intuition, dream recall, and gentle inner wisdom',
        'Supports hormonal balance and emotional stillness',
      ],
      benefitsHi: [
        'चंद्रमा को बलवान कर मानसिक तनाव, भय व अवसाद से मुक्ति',
        'गहरी व शांत निद्रा प्रदान करता है, ध्यान साधना में सहायक',
        'अंतःप्रेरणा व भावनात्मक संतुलन को मजबूत करता है',
      ],
    },
    {
      id: 'sulemani_hakik',
      slug: 'sulemani-hakik',
      name: 'SULEMANI HAKIK BRACELET',
      nameHi: 'सुलेमानी हकीक रक्षा ब्रेसलेट',
      tag: 'RAHU-KETU SHIELD • EVIL EYE DEFENSE',
      tagHi: 'राहु-केतु शांति • तंत्र व भय निवारण',
      desc: 'Sacred Agate celebrated in classical scriptures to balance malefic Rahu-Ketu, shield against black magic, and restore inner peace.',
      descHi: 'राहु-केतु के दुष्प्रभावों और अज्ञात भय से रक्षा करता है। प्राचीन शास्त्रों में वर्णित अत्यंत प्रभावशाली सुरक्षा कवच।',
      image: '/products/prod-sulemani-hakik.png',
      category: 'protection',
      categoryLabel: 'Nazar & Protection',
      categoryLabelHi: 'नज़र दोष व सुरक्षा',
      price: 1399,
      priceFormatted: '₹1,399',
      originalPrice: 2599,
      originalPriceFormatted: '₹2,599',
      discountPercent: 46,
      planet: 'Rahu & Saturn',
      planetHi: 'राहु एवं शनि ग्रह',
      chakra: 'Root Chakra (Muladhara)',
      chakraHi: 'मूलाधार चक्र',
      mantra: 'ॐ रां राहवे नमः (Om Ram Rahave Namaha)',
      dayToWear: 'Saturday Night or Amavasya',
      dayToWearHi: 'शनिवार सायंकाल अथवा अमावस्या',
      beadSize: '8mm Banded Black Agate',
      beadSizeHi: '8 मिमी प्राकृतिक सुलेमानी अकीक',
      rating: 4.9,
      reviewsCount: 420,
      inStock: true,
      stock: 40,
      isFeatured: false,
      benefits: [
        'Neutralizes acute Rahu mahadasha disturbances and bad dreams',
        'Acts as an impenetrable shield against evil gaze (nazar)',
        'Brings deep mental stillness and courage during life trials',
      ],
      benefitsHi: [
        'राहु-केतु एवं शनि के अनिष्टकारी प्रभावों का अचूक निवारण',
        'अज्ञात भय, बुरे स्वप्न और नजर दोष से संपूर्ण रक्षा',
        'कठिन परिस्थितियों में धैर्य और मनोबल को दृढ़ रखता है',
      ],
    },
    {
      id: 'hematite',
      slug: 'hematite',
      name: 'METALLIC HEMATITE BRACELET',
      nameHi: 'मैटेलिक हेमेटाइट ग्राउंडिंग ब्रेसलेट',
      tag: 'ROOT CHAKRA • GROUNDING & MENTAL FOCUS',
      tagHi: 'मूलाधार चक्र • मानसिक एकाग्रता व स्थिरता',
      desc: 'High iron grounding crystal that grounds excessive overthinking, pulls erratic energy into the earth, and strengthens spine and blood vitality.',
      descHi: 'अत्यधिक सोच (ओवरथिंकिंग) को शांत कर एकाग्रता व शारीरिक संतुलन प्रदान करता है। रीढ़ एवं रक्त संचार हेतु हितकारी।',
      image: '/products/prod-hematite.png',
      category: 'healing',
      categoryLabel: 'Healing & Balance',
      categoryLabelHi: 'आरोग्य एवं संतुलन',
      price: 1199,
      priceFormatted: '₹1,199',
      originalPrice: 2199,
      originalPriceFormatted: '₹2,199',
      discountPercent: 45,
      planet: 'Saturn (Shani)',
      planetHi: 'शनि ग्रह',
      chakra: 'Root Chakra (Muladhara)',
      chakraHi: 'मूलाधार चक्र',
      mantra: 'ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः',
      dayToWear: 'Saturday Morning',
      dayToWearHi: 'शनिवार प्रातः',
      beadSize: '8mm Mirror Finish Hematite',
      beadSizeHi: '8 मिमी दर्पण-युक्त हेमेटाइट',
      rating: 4.7,
      reviewsCount: 165,
      inStock: true,
      stock: 30,
      isFeatured: false,
      benefits: [
        'Absorbs toxic emotional debris and roots scattered attention',
        'Strengthens focus for studies, complex coding, and strategic planning',
        'Balances physical body magnetic field',
      ],
      benefitsHi: [
        'ओवरथिंकिंग और मानसिक भटकाव को रोककर एकाग्रता बढ़ाता है',
        'विद्यार्थियों और शोधकर्ताओं हेतु ध्यान केंद्रित करने में अत्यंत उपयोगी',
        'मूलाधार चक्र को मजबूत कर स्थिरता व आत्मविश्वास देता है',
      ],
    },
    {
      id: 'moss_agate',
      slug: 'moss-agate',
      name: 'MOSS AGATE BRACELET',
      nameHi: 'मॉस अगेट प्रकृति समृद्धि ब्रेसलेट',
      tag: 'NEW BEGINNINGS • ABUNDANCE & GROWTH',
      tagHi: 'नवीन आरंभ • सतत समृद्धि व आरोग्य',
      desc: 'The crystal of organic wealth and steady growth. Balances the masculine and feminine energies and grounds spiritual seekers in nature.',
      descHi: 'स्थिर धन, व्यापारिक वृद्धि एवं प्राकृतिक ऊर्जा का संतुलन करता है। शिव एवं शक्ति तत्वों को संतुलित करता है।',
      image: '/products/prod-moss-agate.png',
      category: 'healing',
      categoryLabel: 'Healing & Balance',
      categoryLabelHi: 'आरोग्य एवं संतुलन',
      price: 1299,
      priceFormatted: '₹1,299',
      originalPrice: 2399,
      originalPriceFormatted: '₹2,399',
      discountPercent: 46,
      planet: 'Mercury & Earth Goddess',
      planetHi: 'बुध एवं भूदेवी तत्व',
      chakra: 'Heart Chakra (Anahata)',
      chakraHi: 'अनाहत चक्र',
      mantra: 'ॐ बुधाय नमः (Om Budhaya Namaha)',
      dayToWear: 'Wednesday Morning',
      dayToWearHi: 'बुधवार प्रातः',
      beadSize: '8mm Moss Dendritic Beads',
      beadSizeHi: '8 मिमी प्राकृतिक मॉस अकीक',
      rating: 4.8,
      reviewsCount: 143,
      inStock: true,
      stock: 32,
      isFeatured: false,
      benefits: [
        'Fosters steady compounding wealth and organic business growth',
        'Connects consciousness to Earth Mother restorative vibrations',
        'Releases long-held emotional baggage gently',
      ],
      benefitsHi: [
        'व्यापार में निरंतर व स्थायी प्रगति के द्वार खोलता है',
        'प्रकृति के साथ सामंजस्य स्थापित कर मानसिक शांति देता है',
        'हृदय चक्र को संतुलित कर स्वास्थ्य लाभ पहुंचाता है',
      ],
    },
    {
      id: 'dalmatian_jasper',
      slug: 'dalmatian-jasper',
      name: 'DALMATIAN JASPER BRACELET',
      nameHi: 'डालमेशियन जैस्पर आनंद ब्रेसलेट',
      tag: 'PLAYFUL JOY • EMOTIONAL REBALANCING',
      tagHi: 'प्रसन्नता • मानसिक अवसाद निवारण',
      desc: 'Breaks through rigidity and mental burnout. Reconnects you with joy, dissolves skepticism, and anchors lighthearted protection.',
      descHi: 'मानसिक तनाव और थकावट को मिटाकर जीवन में उल्लास लाता है। नकारात्मक विचारों से मन की रक्षा करता है।',
      image: '/products/prod-dalmation-jasper.png',
      category: 'healing',
      categoryLabel: 'Healing & Balance',
      categoryLabelHi: 'आरोग्य एवं संतुलन',
      price: 1249,
      priceFormatted: '₹1,249',
      originalPrice: 2299,
      originalPriceFormatted: '₹2,299',
      discountPercent: 46,
      planet: 'Earth & Mercury',
      planetHi: 'पृथ्वी एवं बुध ग्रह',
      chakra: 'Sacral & Root Chakra',
      chakraHi: 'स्वाधिष्ठान एवं मूलाधार चक्र',
      mantra: 'ॐ नमः शिवाय (Om Namah Shivaya)',
      dayToWear: 'Monday or Thursday',
      dayToWearHi: 'सोमवार अथवा गुरुवार',
      beadSize: '8mm Spotted Jasper Beads',
      beadSizeHi: '8 मिमी प्राकृतिक जैस्पर मनके',
      rating: 4.8,
      reviewsCount: 129,
      inStock: true,
      stock: 25,
      isFeatured: false,
      benefits: [
        'Dissolves cynicism, pessimism, and burnout symptoms',
        'Rekindles childlike lightness, spontaneity, and creative wonder',
        'Transmutes negative vibrations into joyful resilience',
      ],
      benefitsHi: [
        'अवसाद, मानसिक थकावट और नकारात्मक विचारों को समाप्त करता है',
        'हृदय में उल्लास, सकारात्मकता व जीवन के प्रति नया उत्साह भरता है',
        'मूलाधार व स्वाधिष्ठान चक्र का शुद्धिकरण करता है',
      ],
    },
    {
      id: 'unakite',
      slug: 'unakite',
      name: 'UNAKITE JASPER BRACELET',
      nameHi: 'यूनाकाइट जैस्पर आध्यात्मिक नवजीवन ब्रेसलेट',
      tag: 'SPIRITUAL REBIRTH • EMOTIONAL HEALING',
      tagHi: 'आध्यात्मिक नवजीवन • भावनात्मक आरोग्य',
      desc: 'Harmonious blend of pink feldspar and green epidote. Heals long-held emotional scars and promotes spiritual rebirth.',
      descHi: 'हृदय के पुराने आघातों को मिटाकर आत्म-प्रेम व नवजीवन प्रदान करता है। ध्यान एवं साधना में मन को स्थिर करता है।',
      image: '/products/prod-unakite.png',
      category: 'healing',
      categoryLabel: 'Healing & Balance',
      categoryLabelHi: 'आरोग्य एवं संतुलन',
      price: 1349,
      priceFormatted: '₹1,349',
      originalPrice: 2499,
      originalPriceFormatted: '₹2,499',
      discountPercent: 46,
      planet: 'Venus & Mars Synergy',
      planetHi: 'शुक्र व मंगल का दुर्लभ योग',
      chakra: 'Heart & Third Eye Chakra',
      chakraHi: 'अनाहत एवं आज्ञा चक्र',
      mantra: 'ॐ महादेवाय नमः (Om Mahadevaya Namaha)',
      dayToWear: 'Friday or Tuesday',
      dayToWearHi: 'शुक्रवार अथवा मंगलवार',
      beadSize: '8mm Natural Unakite',
      beadSizeHi: '8 मिमी प्राकृतिक यूनाकाइट',
      rating: 4.9,
      reviewsCount: 188,
      inStock: true,
      stock: 20,
      isFeatured: false,
      benefits: [
        'Combines Venus love energy with Mars decisive strength',
        'Aids past-life regression integration and emotional releasing',
        'Promotes healthy cell regeneration and peaceful heart space',
      ],
      benefitsHi: [
        'हृदय के पुराने आघातों को मिटाकर आत्म-विश्वास व नवजीवन देता है',
        'शुक्र एवं मंगल के शुभ योग से आकर्षण व आरोग्यता में वृद्धि',
        'ध्यान एवं प्राणायाम में मन को तुरंत एकाग्र करता है',
      ],
    },
    {
      id: 'serpentine',
      slug: 'serpentine',
      name: 'SACRED SERPENTINE BRACELET',
      nameHi: 'सिद्ध सर्पेंटाइन कुंडलिनी ब्रेसलेट',
      tag: 'KUNDALINI ENERGY • CELLULAR RENEWAL',
      tagHi: 'कुंडलिनी ऊर्जा • सुषुम्ना नाड़ी जागरण',
      desc: 'Ancient green stone utilized by Yogis to clear energetic blocks along the spinal Sushumna Nadi and awaken dormant Kundalini Shakti.',
      descHi: 'ऋषि-मुनियों द्वारा प्रयुक्त पावन रत्न। सुषुम्ना नाड़ी के अवरोधों को दूर कर प्राण ऊर्जा एवं कुंडलिनी को जाग्रत करता है।',
      image: '/products/prod-serpentine.png',
      category: 'healing',
      categoryLabel: 'Healing & Balance',
      categoryLabelHi: 'आरोग्य एवं संतुलन',
      price: 1449,
      priceFormatted: '₹1,449',
      originalPrice: 2699,
      originalPriceFormatted: '₹2,699',
      discountPercent: 46,
      planet: 'Ketu & Shiva Energy',
      planetHi: 'केतु एवं शिव तत्व',
      chakra: 'Crown & Heart Chakra',
      chakraHi: 'सहस्रार एवं हृदय चक्र',
      mantra: 'ॐ कें केतवे नमः (Om Kem Ketave Namaha)',
      dayToWear: 'Tuesday or Thursday',
      dayToWearHi: 'मंगलवार अथवा गुरुवार',
      beadSize: '8mm Olive Serpentine Beads',
      beadSizeHi: '8 मिमी प्राकृतिक सर्पेंटाइन',
      rating: 4.9,
      reviewsCount: 204,
      inStock: true,
      stock: 18,
      isFeatured: false,
      benefits: [
        'Facilitates smooth pranic circulation up the spinal Sushumna',
        'Assists Yogic practitioners in deepening meditation states',
        'Clears phantom chakra aches and biofield lethargy',
      ],
      benefitsHi: [
        'सुषुम्ना नाड़ी के अवरोधों को दूर कर प्राण ऊर्जा का संचार करता है',
        'योग, ध्यान व साधना में लीन साधकों हेतु अत्यंत सिद्ध रत्न',
        'केतु के अनिष्टकारी प्रभावों का शमन करता है',
      ],
    },
    {
      id: 'yellow_chalcedony',
      slug: 'yellow-chalcedony',
      name: 'YELLOW CHALCEDONY BRACELET',
      nameHi: 'पीला कैल्सेडोनी गुरु कृपा ब्रेसलेट',
      tag: 'JOY & CONFIDENCE • SOLAR PLEXUS',
      tagHi: 'गुरु कृपा • सुख, सौभाग्य व यश',
      desc: 'Luminescent golden chalcedony promoting benevolence, dispelling hostility, and imparting radiant optimism to your daily aura.',
      descHi: 'बृहस्पति की दिव्य कृपा से यश, प्रतिष्ठा, ज्ञान और सौभाग्य में वृद्धि करता है। मन में सकारात्मकता भरता है।',
      image: '/products/prod-yellow-chalcedony.png',
      category: 'wealth',
      categoryLabel: 'Courage & Joy',
      categoryLabelHi: 'साहस एवं उल्लास',
      price: 1399,
      priceFormatted: '₹1,399',
      originalPrice: 2599,
      originalPriceFormatted: '₹2,599',
      discountPercent: 46,
      planet: 'Jupiter (Guru) & Sun',
      planetHi: 'बृहस्पति (गुरु) एवं सूर्य',
      chakra: 'Solar Plexus (Manipura)',
      chakraHi: 'मणिपूर चक्र',
      mantra: 'ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः',
      dayToWear: 'Thursday Morning',
      dayToWearHi: 'गुरुवार प्रातः',
      beadSize: '8mm Translucent Yellow Chalcedony',
      beadSizeHi: '8 मिमी पीला कैल्सेडोनी',
      rating: 4.8,
      reviewsCount: 157,
      inStock: true,
      stock: 26,
      isFeatured: false,
      benefits: [
        'Channels Guru Jupiter generosity, wisdom, and social honor',
        'Disarms hostile workplace debates with sweet eloquence',
        'Protects travelers from unforeseen impediments',
      ],
      benefitsHi: [
        'बृहस्पति देव की कृपा से विद्या, यश व पद-प्रतिष्ठा में वृद्धि',
        'वाणी में ओज व माधुर्य लाकर दूसरों को प्रभावित करने में सहायक',
        'सौभाग्य एवं पारिवारिक सुख-शांति का विस्तार करता है',
      ],
    },
    {
      id: 'crystal_quartz',
      slug: 'crystal-quartz',
      name: 'CLEAR QUARTZ CRYSTAL BRACELET',
      nameHi: 'प्राकृतिक स्फटिक (क्रिस्टल) ब्रेसलेट',
      tag: 'MASTER HEALER • MENTAL CLARITY',
      tagHi: 'सर्वसिद्धि स्फटिक • मानसिक शांति व शुद्धि',
      desc: 'The master healing stone. Dissolves mental fog, cools planetary heat, and amplifies spiritual prayers and concentration.',
      descHi: 'मन को शांत व निर्मल रखने वाला पावन स्फटिक रत्न। शुक्र एवं चंद्र दोष का शमन कर एकाग्रता व सकारात्मक ऊर्जा का संचार करता है।',
      image: '/products/prod-moonstone.png',
      category: 'healing',
      categoryLabel: 'Healing & Clarity',
      categoryLabelHi: 'आरोग्य एवं मानसिक शुद्धि',
      price: 1199,
      priceFormatted: '₹1,199',
      originalPrice: 2199,
      originalPriceFormatted: '₹2,199',
      discountPercent: 45,
      planet: 'Venus (Shukra) & Moon (Chandra)',
      planetHi: 'शुक्र एवं चंद्रमा',
      chakra: 'Crown Chakra (Sahasrara)',
      chakraHi: 'सहस्रार चक्र (शिरोभाग)',
      mantra: 'ॐ नमः शिवाय (Om Namah Shivaya)',
      dayToWear: 'Monday or Friday Morning',
      dayToWearHi: 'सोमवार अथवा शुक्रवार प्रातः',
      beadSize: '8mm Natural Sphatik Beads',
      beadSizeHi: '8 मिमी शुद्ध प्राकृतिक स्फटिक',
      rating: 4.9,
      reviewsCount: 268,
      inStock: true,
      stock: 35,
      isFeatured: true,
      benefits: [
        'Universal amplifier of prayer mantras and spiritual focus',
        'Cools excessive bodily pitta heat and anger flare-ups',
        'Cleanses and resets other crystals worn nearby',
      ],
      benefitsHi: [
        'शुक्र व चंद्र की शीतलता से क्रोध, चिंता व रक्तचाप को नियंत्रित करता है',
        'मंत्र साधना व ध्यान में शीघ्र सिद्धि प्रदान करने वाला सिद्ध स्फटिक',
        'शरीर के सातों चक्रों का प्राकृतिक शुद्धिकरण करता है',
      ],
    },
    {
      id: 'gold_stone',
      slug: 'gold-stone',
      name: 'GOLD STONE ENERGY BRACELET',
      nameHi: 'गोल्ड स्टोन दिव्य तेज ब्रेसलेट',
      tag: 'AMBITION & DRIVE • SOLAR RADIANCE',
      tagHi: 'लक्ष्य सिद्धि • सौर तेज व आत्मविश्वास',
      desc: 'A shimmering stone of ambition and vitality. Helps overcome lethargy and instills optimism and drive for success.',
      descHi: 'लक्ष्य प्राप्ति एवं आत्मविश्वास का अद्भुत प्रेरक रत्न। आलस्य दूर कर जीवन में नवोत्साह एवं धन आकर्षण की क्षमता बढ़ाता है।',
      image: '/products/prod-carnelian.png',
      category: 'wealth',
      categoryLabel: 'Courage & Drive',
      categoryLabelHi: 'साहस एवं ऊर्जा',
      price: 1249,
      priceFormatted: '₹1,249',
      originalPrice: 2399,
      originalPriceFormatted: '₹2,399',
      discountPercent: 48,
      planet: 'Sun (Surya)',
      planetHi: 'सूर्य देव',
      chakra: 'Sacral & Solar Plexus',
      chakraHi: 'स्वाधिष्ठान एवं मणिपूर चक्र',
      mantra: 'ॐ घृणि सूर्याय नमः (Om Ghrini Suryaya Namaha)',
      dayToWear: 'Sunday Morning',
      dayToWearHi: 'रविवार प्रातः',
      beadSize: '8mm Shimmering Gold Stone',
      beadSizeHi: '8 मिमी चमकीला गोल्ड स्टोन',
      rating: 4.8,
      reviewsCount: 142,
      inStock: true,
      stock: 24,
      isFeatured: false,
      benefits: [
        'Ignites personal ambition, goal focus, and commercial drive',
        'Radiates radiant solar glints that elevate public charisma',
        'Overcomes self-sabotaging doubts and imposter feelings',
      ],
      benefitsHi: [
        'लक्ष्य प्राप्ति के लिए अटूट संकल्प और उत्साह का संचार',
        'व्यक्तिगत आकर्षण और नेतृत्व क्षमता को बढ़ाता है',
        'व्यापार एवं करियर में नई सफलताओं के द्वार खोलता है',
      ],
    },
    {
      id: 'seven_chakra_clear_quartz',
      slug: 'seven-chakra-clear-quartz',
      name: 'SEVEN CHAKRA WITH CLEAR QUARTZ',
      nameHi: 'सप्त चक्र स्फटिक ऊर्जा ब्रेसलेट',
      tag: 'COMPLETE BALANCE • 7 CHAKRA HARMONY',
      tagHi: 'समग्र संतुलन • 7 चक्र शुद्धि व स्फटिक ऊर्जा',
      desc: 'Features the 7 sacred gemstone beads amplified with clear quartz spacers for total bio-energetic alignment and aura purification.',
      descHi: 'सात प्रमुख चक्रों के पावन रत्नों के संग स्फटिक का दिव्य संगम। शरीर के संपूर्ण ऊर्जा केंद्रों का संतुलन कर औरा को शुद्ध करता है।',
      image: '/products/prod-pyrite.png',
      category: 'healing',
      categoryLabel: 'Complete Balance',
      categoryLabelHi: 'समग्र चक्र संतुलन',
      price: 1499,
      priceFormatted: '₹1,499',
      originalPrice: 2899,
      originalPriceFormatted: '₹2,899',
      discountPercent: 48,
      planet: 'All 9 Navgrahas (नवग्रह)',
      planetHi: 'समस्त 9 नवग्रह',
      chakra: 'All 7 Major Chakras',
      chakraHi: 'मूलाधार से सहस्रार तक समस्त 7 चक्र',
      mantra: 'ॐ नवग्रहाय नमः (Om Navagrahaya Namaha)',
      dayToWear: 'Any Auspicious Morning',
      dayToWearHi: 'किसी भी शुभ वार को प्रातः',
      beadSize: '8mm 7-Gemstone & Sphatik',
      beadSizeHi: '8 मिमी 7-रत्न एवं स्फटिक',
      rating: 5.0,
      reviewsCount: 384,
      inStock: true,
      stock: 36,
      isFeatured: true,
      benefits: [
        'Harmonizes all 7 internal bodily energy vortices at once',
        'Clear quartz spacer beads continuously purify adjacent mineral vibrations',
        'Protects against full biofield disharmony and energetic fatigue',
      ],
      benefitsHi: [
        'शरीर के सातों चक्रों का एक साथ संतुलन व शुद्धिकरण',
        'स्फटिक मनकों द्वारा ऊर्जा का निरंतर संवर्धन व सकारात्मकता',
        'नवग्रहों के कुप्रभावों को शांत कर समग्र स्वास्थ्य लाभ',
      ],
    },
    {
      id: 'seven_chakra',
      slug: 'seven-chakra',
      name: 'SEVEN CHAKRA HEALING BRACELET',
      nameHi: 'सप्त चक्र प्राकृतिक आरोग्य ब्रेसलेट',
      tag: 'VITALITY & WELLBEING • MULTI-GEMSTONE',
      tagHi: 'आरोग्य व सामंजस्य • बहु-रत्न संतुलन',
      desc: 'Combines 7 authentic gemstones corresponding to the 7 bodily energy centers. Relieves emotional blockages and promotes vitality.',
      descHi: 'शारीरिक व मानसिक शांति हेतु 7 चक्रों के प्राकृतिक रत्नों का दिव्य संयोजन। नकारात्मक ऊर्जा दूर कर जीवन में संतुलन लाता है।',
      image: '/products/prod-aventurine.png',
      category: 'healing',
      categoryLabel: 'Healing & Balance',
      categoryLabelHi: 'आरोग्य एवं संतुलन',
      price: 1399,
      priceFormatted: '₹1,399',
      originalPrice: 2599,
      originalPriceFormatted: '₹2,599',
      discountPercent: 46,
      planet: 'Sun to Ketu (All 9 Planets)',
      planetHi: 'सूर्य से केतु पर्यंत नवग्रह',
      chakra: 'All 7 Chakras',
      chakraHi: 'समस्त 7 चक्र',
      mantra: 'ॐ गं गणपतये नमः (Om Gam Ganapataye Namaha)',
      dayToWear: 'Wednesday or Thursday Morning',
      dayToWearHi: 'बुधवार अथवा गुरुवार प्रातः',
      beadSize: '8mm 7-Chakra Natural Beads',
      beadSizeHi: '8 मिमी 7 चक्र प्राकृतिक मनके',
      rating: 4.9,
      reviewsCount: 310,
      inStock: true,
      stock: 42,
      isFeatured: false,
      benefits: [
        'Restores balance across emotional, physical, and subtle spiritual sheaths',
        'Ideal general talisman for seekers without an exact birth time Kundli',
        'Fosters mental clarity, peace, and spiritual groundedness',
      ],
      benefitsHi: [
        'शारीरिक व मानसिक ऊर्जा का अद्भुत समन्वय',
        'जिनके पास सटीक जन्म समय नहीं है, उनके लिए सर्वोत्तम सर्वकल्याणकारी कवच',
        'तनाव व नकारात्मक विचारों से मुक्ति दिलाकर आरोग्यता प्रदान करता है',
      ],
    },
    {
      id: 'red_tiger_eye',
      slug: 'red-tiger-eye',
      name: 'RED TIGER EYE BRACELET',
      nameHi: 'लाल टाइगर आई शौर्य ब्रेसलेट',
      tag: 'STRENGTH & FOCUSED ACTION • MARS POWER',
      tagHi: 'शौर्य व पराक्रम • मंगल का तेज व विजय योग',
      desc: 'Deep russet-red chatoyant tiger eye. Stimulates physical endurance, overcomes chronic fatigue, and ignites decisive courageous action.',
      descHi: 'मंगल के शौर्य एवं पराक्रम का महा-रत्न। शारीरिक कमजोरी व आलस्य को मिटाकर दृढ़ संकल्प, साहस और कार्य में सफलता प्रदान करता है।',
      image: '/products/prod-tiger-eye-macro.jpg',
      category: 'wealth',
      categoryLabel: 'Strength & Courage',
      categoryLabelHi: 'साहस एवं पराक्रम',
      price: 1349,
      priceFormatted: '₹1,349',
      originalPrice: 2499,
      originalPriceFormatted: '₹2,499',
      discountPercent: 46,
      planet: 'Mars (Mangal)',
      planetHi: 'मंगल ग्रह',
      chakra: 'Root & Solar Plexus',
      chakraHi: 'मूलाधार एवं मणिपूर चक्र',
      mantra: 'ॐ भौं भौमाय नमः (Om Bhaum Bhaumaya Namaha)',
      dayToWear: 'Tuesday Morning',
      dayToWearHi: 'मंगलवार प्रातः',
      beadSize: '8mm Red Chatoyant Beads',
      beadSizeHi: '8 मिमी लाल टाइगर आई मनके',
      rating: 4.9,
      reviewsCount: 198,
      inStock: true,
      stock: 28,
      isFeatured: false,
      benefits: [
        'Fortifies physical stamina, athletic drive, and muscular vitality',
        'Dispels lethargy and hesitation with focused, aggressive action',
        'Pacifies malefic Mars afflictions in personal horoscopes',
      ],
      benefitsHi: [
        'शारीरिक ऊर्जा, उत्साह एवं रक्त संचार में वृद्धि करता है',
        'संकट के समय साहस व त्वरित निर्णय लेने की क्षमता प्रदान करता है',
        'कुंडली के मंगल दोष को शांत कर विजय योग का निर्माण करता है',
      ],
    },
  ];

@Injectable()
export class ProductsService {
  private readonly logger = new Logger(ProductsService.name);
  private readonly productsFilePath = path.resolve(process.cwd(), 'data', 'products.json');
  private products: ProductItem[] = [];
  private cachedDefaultResponse: PaginatedProductsResponse | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly eventsService?: EventsService,
  ) {
    this.initProductsCatalog();
  }

  private initProductsCatalog() {
    try {
      const dir = path.dirname(this.productsFilePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

      if (fs.existsSync(this.productsFilePath)) {
        const raw = fs.readFileSync(this.productsFilePath, 'utf-8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const existingIds = new Set(parsed.map((p: any) => p.id));
          const missing = CANONICAL_PRODUCTS.filter((c) => !existingIds.has(c.id));
          this.products = [
            ...parsed.map((p: any) => ({
              ...p,
              inStock: p.inStock !== undefined ? p.inStock : (p.stock !== undefined ? p.stock > 0 : true),
            })),
            ...missing,
          ];
          if (missing.length > 0) {
            this.saveProductsCatalog();
          }
          void this.syncCatalogToPostgres();
          return;
        }
      }

      this.products = [...CANONICAL_PRODUCTS];
      this.saveProductsCatalog();
      void this.syncCatalogToPostgres();
    } catch (e) {
      this.logger.error('Failed to initialize products catalogue, falling back to canonical', e);
      this.products = [...CANONICAL_PRODUCTS];
    }
  }

  private async syncCatalogToPostgres() {
    try {
      if (typeof (this.prisma as any).product?.upsert !== 'function') return;
      for (const p of this.products) {
        await (this.prisma as any).product.upsert({
          where: { id: p.id },
          update: {},
          create: {
            id: p.id,
            name: p.name,
            category: p.category || 'bracelets',
            price: Number(p.price) || 1399,
            originalPrice: p.originalPrice ? Number(p.originalPrice) : null,
            rating: Number(p.rating) || 5.0,
            reviewCount: Number(p.reviewsCount) || 0,
            inStock: p.inStock !== false,
            stockCount: Number(p.stock) || 50,
            image: p.image || '/products/prod-tiger-eye-macro.jpg',
            description: p.desc || '',
          },
        }).catch(() => null);
      }
    } catch {}
  }

  private saveProductsCatalog() {
    this.cachedDefaultResponse = null;
    try {
      const dir = path.dirname(this.productsFilePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(this.productsFilePath, JSON.stringify(this.products, null, 2), 'utf-8');
    } catch (e) {
      this.logger.error('Failed to save products catalogue to disk', e);
    }
  }

  /**
   * Retrieves products with filters, search, pagination, and language localization (?lang=hi)
   */
  findAll(query: ProductsFilterDto): PaginatedProductsResponse {
    const { category, search, q, minPrice, maxPrice, inStock, featured, sort, page = 1, limit = 12, lang = 'en' } = query;

    const isDefaultQuery =
      (!category || category === 'all') &&
      !search &&
      !q &&
      minPrice === undefined &&
      maxPrice === undefined &&
      inStock === undefined &&
      featured === undefined &&
      !sort &&
      (!page || Number(page) === 1) &&
      (!limit || Number(limit) === 12) &&
      (!lang || lang === 'en');

    let filtered = [...this.products];

    // 1. Category Filter
    if (category && category !== 'all') {
      filtered = filtered.filter(
        (p) => p.category.toLowerCase() === category.toLowerCase(),
      );
    }

    // 2. Search query (search or q)
    const searchTerm = (search || q || '').trim().toLowerCase();
    if (searchTerm) {
      filtered = filtered.filter((p) => {
        return (
          p.name.toLowerCase().includes(searchTerm) ||
          p.nameHi.includes(searchTerm) ||
          p.desc.toLowerCase().includes(searchTerm) ||
          p.descHi.includes(searchTerm) ||
          p.tag.toLowerCase().includes(searchTerm) ||
          p.tagHi.includes(searchTerm) ||
          p.planet.toLowerCase().includes(searchTerm) ||
          p.mantra.toLowerCase().includes(searchTerm) ||
          p.benefits.some((b) => b.toLowerCase().includes(searchTerm)) ||
          p.benefitsHi.some((b) => b.includes(searchTerm))
        );
      });
    }

    // 3. Price Range Filters
    if (minPrice !== undefined && !isNaN(minPrice)) {
      filtered = filtered.filter((p) => p.price >= minPrice);
    }
    if (maxPrice !== undefined && !isNaN(maxPrice)) {
      filtered = filtered.filter((p) => p.price <= maxPrice);
    }

    // 4. In-Stock Filter
    if (inStock !== undefined) {
      filtered = filtered.filter((p) => p.inStock === inStock);
    } else {
      // By default for public shoppers, only show in-stock products
      filtered = filtered.filter((p) => p.inStock !== false);
    }

    // 5. Featured Filter
    if (featured !== undefined) {
      filtered = filtered.filter((p) => p.isFeatured === featured);
    }

    // 6. Sorting
    if (sort) {
      switch (sort) {
        case 'price_asc':
          filtered.sort((a, b) => a.price - b.price);
          break;
        case 'price_desc':
          filtered.sort((a, b) => b.price - a.price);
          break;
        case 'rating':
          filtered.sort((a, b) => b.rating - a.rating);
          break;
        case 'popular':
          filtered.sort((a, b) => b.reviewsCount - a.reviewsCount);
          break;
        case 'newest':
          // default order or customized
          break;
      }
    }

    const total = filtered.length;
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 12));
    const totalPages = total === 0 ? 0 : Math.ceil(total / safeLimit);
    const startIndex = (safePage - 1) * safeLimit;
    const paginatedItems = startIndex < total ? filtered.slice(startIndex, startIndex + safeLimit) : [];

    // Apply localization if lang === 'hi'
    const localizedData = paginatedItems.map((item) => this.localizeProduct(item, lang));

    const response: PaginatedProductsResponse = {
      data: localizedData,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPreviousPage: safePage > 1,
      hasPrevPage: safePage > 1,
      filters: {
        category,
        search: searchTerm || undefined,
        lang,
        sort,
      },
    };

    if (isDefaultQuery) {
      this.cachedDefaultResponse = response;
    }

    return response;
  }

  /**
   * Retrieves single product by slug or id, localized by ?lang=hi
   */
  findBySlugOrId(slugOrId: string, lang: 'en' | 'hi' = 'en'): ProductItem & { relatedProducts: ProductItem[] } {
    const cleanParam = slugOrId.trim().toLowerCase().replace(/-/g, '_');
    const exactParam = slugOrId.trim().toLowerCase();

    const product = this.products.find(
      (p) =>
        p.id.toLowerCase() === cleanParam ||
        p.id.toLowerCase() === exactParam ||
        p.slug.toLowerCase() === exactParam ||
        p.slug.toLowerCase() === cleanParam ||
        p.name.toLowerCase().replace(/\s+/g, '-') === exactParam,
    );

    if (!product) {
      throw new NotFoundException(`Product with slug or ID '${slugOrId}' not found.`);
    }

    // Find related products
    const related = this.products
      .filter((p) => p.id !== product.id && p.category === product.category)
      .slice(0, 4);

    const fallbackRelated = related.length < 4
      ? [
          ...related,
          ...this.products.filter((p) => p.id !== product.id && p.category !== product.category),
        ].slice(0, 4)
      : related;

    return {
      ...this.localizeProduct(product, lang),
      relatedProducts: fallbackRelated.map((r) => this.localizeProduct(r, lang)),
    };
  }

  findRecentlyViewed(
    ids: string[] = [],
    lang: 'en' | 'hi' = 'en',
    limit: number = 8,
  ): ProductItem[] {
    const safeLimit = Math.min(24, Math.max(1, limit || 8));
    const matched: ProductItem[] = [];
    const seen = new Set<string>();

    for (const rawId of ids) {
      const target = rawId.trim();
      if (!target) continue;
      const found = this.products.find(
        (p) => (p.id === target || p.slug === target) && (p as any).isActive !== false,
      );
      if (found && !seen.has(found.id)) {
        seen.add(found.id);
        matched.push(found);
      }
      if (matched.length >= safeLimit) break;
    }

    if (matched.length === 0) {
      for (const p of this.products) {
        if ((p as any).isActive === false) continue;
        if (p.isFeatured || p.inStock !== false) {
          if (!seen.has(p.id)) {
            seen.add(p.id);
            matched.push(p);
          }
        }
        if (matched.length >= safeLimit) break;
      }
    }

    return matched.slice(0, safeLimit).map((item) => this.localizeProduct(item, lang));
  }

  /**
   * Returns category summaries with counts
   */
  getCategories(lang: 'en' | 'hi' = 'en') {
    const inStockProducts = this.products.filter((p) => p.inStock !== false);
    const counts: Record<string, number> = {};
    const customSamples: Record<string, ProductItem> = {};
    for (const p of inStockProducts) {
      const cat = (p.category || '').toLowerCase();
      counts[cat] = (counts[cat] || 0) + 1;
      if (!customSamples[cat]) {
        customSamples[cat] = p;
      }
    }

    const builtInIds = new Set<string>(SPIRITUAL_PRODUCT_CATEGORIES.map((c) => c.id));
    const customCategories = Object.keys(counts)
      .filter((cat) => cat && !builtInIds.has(cat))
      .map((cat) => {
        const sample = customSamples[cat];
        const count = counts[cat] || 0;
        const labelEn = sample?.categoryLabel?.trim() || this.formatCategoryLabel(cat);
        const labelHi = sample?.categoryLabelHi?.trim() || labelEn;
        return {
          id: cat,
          labelEn,
          labelHi,
          label: lang === 'hi' ? `${labelHi} (${count})` : `${labelEn} (${count})`,
          count,
        };
      });

    return [
      {
        id: 'all',
        labelEn: 'All Products',
        labelHi: 'सभी उत्पाद',
        label: lang === 'hi' ? `सभी उत्पाद (${inStockProducts.length})` : `All Products (${inStockProducts.length})`,
        count: inStockProducts.length,
      },
      ...SPIRITUAL_PRODUCT_CATEGORIES.map((cat) => {
        const count = counts[cat.id] || 0;
        return {
          id: cat.id,
          labelEn: cat.labelEn,
          labelHi: cat.labelHi,
          label: lang === 'hi' ? `${cat.labelHi} (${count})` : `${cat.labelEn} (${count})`,
          count,
        };
      }),
      ...customCategories,
    ];
  }

  private localizeProduct(item: ProductItem, lang: 'en' | 'hi'): ProductItem {
    if (lang === 'hi') {
      return {
        ...item,
        name: item.nameHi || item.name,
        desc: item.descHi || item.desc,
        tag: item.tagHi || item.tag,
        categoryLabel: item.categoryLabelHi || item.categoryLabel,
        planet: item.planetHi || item.planet,
        chakra: item.chakraHi || item.chakra,
        dayToWear: item.dayToWearHi || item.dayToWear,
        beadSize: item.beadSizeHi || item.beadSize,
        benefits: item.benefitsHi && item.benefitsHi.length > 0 ? item.benefitsHi : item.benefits,
      };
    }
    return item;
  }

  /**
   * Admin: List all products with search, category filtering, and inStock filtering
   */
  listAdminProducts(query: ListProductsQueryDto) {
    let filtered = [...this.products];
    const { category, search, inStock, page = 1, limit = 10 } = query;

    if (category && category !== 'ALL') {
      filtered = filtered.filter((p) => p.category.toLowerCase() === category.toLowerCase());
    }

    if (inStock && inStock !== 'ALL') {
      const isStock = inStock === 'true';
      filtered = filtered.filter((p) => p.inStock === isStock);
    }

    const searchTerm = (search || '').trim().toLowerCase();
    if (searchTerm) {
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(searchTerm) ||
          p.nameHi.includes(searchTerm) ||
          p.desc.toLowerCase().includes(searchTerm) ||
          p.id.toLowerCase().includes(searchTerm) ||
          p.slug.toLowerCase().includes(searchTerm),
      );
    }

    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
    const totalCount = filtered.length;
    const totalPages = Math.ceil(totalCount / safeLimit) || 1;
    const boundedPage = Math.max(1, Math.min(safePage, totalPages));
    const startIndex = (boundedPage - 1) * safeLimit;
    const paginatedItems = filtered.slice(startIndex, startIndex + safeLimit);

    return {
      products: paginatedItems,
      totalCount,
      page: boundedPage,
      limit: safeLimit,
      totalPages,
    };
  }

  /**
   * Admin: Create new product with validation, slug generation, and audit logging
   */
  async createAdminProduct(actor: JwtPayload, dto: CreateProductDto, ipAddress?: string) {
    const slug = (dto.name || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `prod-${Date.now()}`;

    const id = dto.id?.trim() || slug.replace(/-/g, '_');

    // Duplicate check
    const existing = this.products.find(
      (p) => p.id.toLowerCase() === id.toLowerCase() || p.slug.toLowerCase() === slug.toLowerCase(),
    );
    if (existing) {
      throw new ConflictException(`A product with ID '${id}' or slug '${slug}' already exists.`);
    }

    const price = Number(dto.price);
    const originalPrice = dto.originalPrice ? Number(dto.originalPrice) : Math.round(price * 1.5);
    const discountPercent = originalPrice > price
      ? Math.round(((originalPrice - price) / originalPrice) * 100)
      : 0;

    const newProduct: ProductItem = {
      id,
      slug,
      name: dto.name.trim(),
      nameHi: dto.nameHi?.trim() || dto.name.trim(),
      tag: dto.tag?.trim() || 'SACRED ENERGY • ENERGIZED',
      tagHi: dto.tagHi?.trim() || 'पवित्र ऊर्जा • प्राण-प्रतिष्ठित',
      desc: dto.desc.trim(),
      descHi: dto.descHi?.trim() || dto.desc.trim(),
      image: dto.image.trim(),
      images: dto.images && dto.images.length > 0 ? dto.images : [dto.image.trim()],
      category: dto.category.trim().toLowerCase(),
      categoryLabel: dto.categoryLabel?.trim() || this.formatCategoryLabel(dto.category),
      categoryLabelHi: dto.categoryLabelHi?.trim() || this.formatCategoryLabelHi(dto.category),
      price,
      priceFormatted: `₹${price.toLocaleString('en-IN')}`,
      originalPrice,
      originalPriceFormatted: `₹${originalPrice.toLocaleString('en-IN')}`,
      discountPercent,
      planet: dto.planet?.trim() || 'Vedic Astrology Alignment',
      planetHi: dto.planetHi?.trim() || 'वैदिक ज्योतिष अनुरूप',
      chakra: dto.chakra?.trim() || 'All Chakras',
      chakraHi: dto.chakraHi?.trim() || 'सर्व चक्र',
      mantra: dto.mantra?.trim() || 'ॐ नमः शिवाय',
      mantraSiddhiPrice:
        dto.mantraSiddhiPrice !== undefined && dto.mantraSiddhiPrice !== null
          ? Math.max(0, Number(dto.mantraSiddhiPrice) || 0)
          : 251,
      dayToWear: dto.dayToWear?.trim() || 'Any auspicious morning after bath',
      dayToWearHi: dto.dayToWearHi?.trim() || 'स्नान के पश्चात शुभ मुहूर्त में',
      beadSize: dto.beadSize?.trim() || '8mm Natural Certified Beads',
      beadSizeHi: dto.beadSizeHi?.trim() || '8 मिमी प्राकृतिक सिद्ध मनके',
      rating: 5.0,
      reviewsCount: 1,
      inStock: dto.inStock !== undefined ? dto.inStock : dto.stock > 0,
      stock: Number(dto.stock) || 0,
      isFeatured: Boolean(dto.isFeatured),
      benefits: dto.benefits && dto.benefits.length > 0 ? dto.benefits : ['Channels positive vibrational alignment', 'Energized by Varanasi Vedic Acharyas'],
      benefitsHi: dto.benefitsHi && dto.benefitsHi.length > 0 ? dto.benefitsHi : ['सकारात्मक ऊर्जा का प्रवाह बढ़ाता है', 'वैदिक आचार्यों द्वारा प्राण-प्रतिष्ठित'],
      ...(Array.isArray(dto.sizeVariants) && dto.sizeVariants.length > 0
        ? {
            sizeVariants: dto.sizeVariants.map((v) => ({
              id: v.id,
              label: v.label,
              price: Number(v.price) || price,
              originalPrice: v.originalPrice ? Number(v.originalPrice) : undefined,
              subtitle: v.subtitle || '',
              spec: v.spec || undefined,
            })),
          }
        : {}),
      ...(dto.certificate && (dto.certificate.imageUrl || dto.certificate.reportNo)
        ? {
            certificate: {
              imageUrl: dto.certificate.imageUrl || '',
              thumbUrl: dto.certificate.thumbUrl || dto.certificate.imageUrl || '',
              labName: dto.certificate.labName || 'RC Gems Laboratory',
              labCity: dto.certificate.labCity || 'Jaipur',
              reportNo: dto.certificate.reportNo || '',
              itemName: dto.certificate.itemName || dto.name.trim(),
              verifyUrl: dto.certificate.verifyUrl || undefined,
            },
          }
        : {}),
    };

    this.products.unshift(newProduct);
    this.saveProductsCatalog();

    // Sync with Prisma Product table if active
    try {
      if (typeof (this.prisma as any).product?.create === 'function') {
        await (this.prisma as any).product.create({
          data: {
            id: newProduct.id,
            name: newProduct.name,
            category: newProduct.category,
            price: newProduct.price,
            originalPrice: newProduct.originalPrice,
            rating: newProduct.rating,
            reviewCount: newProduct.reviewsCount,
            inStock: newProduct.inStock,
            stockCount: newProduct.stock,
            image: newProduct.image,
            description: newProduct.desc,
          },
        }).catch(() => null);
      }
    } catch {}

    await this.logAdminAudit(actor, 'PRODUCT_CREATED', newProduct.id, {
      name: newProduct.name,
      price: newProduct.price,
      stock: newProduct.stock,
    }, ipAddress);

    this.eventsService?.emitProductsChanged({ action: 'CREATED', id: newProduct.id, product: newProduct });

    return newProduct;
  }

  /**
   * Admin: Update product details and recalculate pricing / discount
   */
  async updateAdminProduct(actor: JwtPayload, id: string, dto: UpdateProductDto, ipAddress?: string) {
    const idx = this.products.findIndex(
      (p) => p.id.toLowerCase() === id.toLowerCase() || p.slug.toLowerCase() === id.toLowerCase(),
    );
    if (idx === -1) {
      throw new NotFoundException(`Product with ID '${id}' not found.`);
    }

    const current = this.products[idx];
    const price = dto.price !== undefined ? Number(dto.price) : current.price;
    const originalPrice = dto.originalPrice !== undefined ? Number(dto.originalPrice) : current.originalPrice;
    const discountPercent = originalPrice > price
      ? Math.round(((originalPrice - price) / originalPrice) * 100)
      : current.discountPercent;

    const updated: ProductItem = {
      ...current,
      name: dto.name !== undefined ? dto.name.trim() : current.name,
      nameHi: dto.nameHi !== undefined ? dto.nameHi.trim() : current.nameHi,
      tag: dto.tag !== undefined ? dto.tag.trim() : current.tag,
      tagHi: dto.tagHi !== undefined ? dto.tagHi.trim() : current.tagHi,
      desc: dto.desc !== undefined ? dto.desc.trim() : current.desc,
      descHi: dto.descHi !== undefined ? dto.descHi.trim() : current.descHi,
      image: dto.image !== undefined ? dto.image.trim() : current.image,
      images: dto.images !== undefined ? dto.images : current.images,
      category: dto.category !== undefined ? dto.category.trim().toLowerCase() : current.category,
      categoryLabel:
        dto.categoryLabel !== undefined
          ? dto.categoryLabel.trim()
          : dto.category !== undefined
            ? this.formatCategoryLabel(dto.category)
            : current.categoryLabel,
      categoryLabelHi:
        dto.categoryLabelHi !== undefined
          ? dto.categoryLabelHi.trim()
          : dto.category !== undefined
            ? this.formatCategoryLabelHi(dto.category)
            : current.categoryLabelHi,
      price,
      priceFormatted: `₹${price.toLocaleString('en-IN')}`,
      originalPrice,
      originalPriceFormatted: `₹${originalPrice.toLocaleString('en-IN')}`,
      discountPercent,
      planet: dto.planet !== undefined ? dto.planet.trim() : current.planet,
      planetHi: dto.planetHi !== undefined ? dto.planetHi.trim() : current.planetHi,
      chakra: dto.chakra !== undefined ? dto.chakra.trim() : current.chakra,
      chakraHi: dto.chakraHi !== undefined ? dto.chakraHi.trim() : current.chakraHi,
      mantra: dto.mantra !== undefined ? dto.mantra.trim() : current.mantra,
      mantraSiddhiPrice:
        dto.mantraSiddhiPrice !== undefined && dto.mantraSiddhiPrice !== null
          ? Math.max(0, Number(dto.mantraSiddhiPrice) || 0)
          : current.mantraSiddhiPrice ?? 251,
      dayToWear: dto.dayToWear !== undefined ? dto.dayToWear.trim() : current.dayToWear,
      dayToWearHi: dto.dayToWearHi !== undefined ? dto.dayToWearHi.trim() : current.dayToWearHi,
      beadSize: dto.beadSize !== undefined ? dto.beadSize.trim() : current.beadSize,
      beadSizeHi: dto.beadSizeHi !== undefined ? dto.beadSizeHi.trim() : current.beadSizeHi,
      stock: dto.stock !== undefined ? Number(dto.stock) : current.stock,
      inStock: dto.inStock !== undefined ? dto.inStock : (dto.stock !== undefined ? Number(dto.stock) > 0 : current.inStock),
      isFeatured: dto.isFeatured !== undefined ? Boolean(dto.isFeatured) : current.isFeatured,
      benefits: dto.benefits !== undefined ? dto.benefits : current.benefits,
      benefitsHi: dto.benefitsHi !== undefined ? dto.benefitsHi : current.benefitsHi,
      sizeVariants:
        dto.sizeVariants !== undefined
          ? dto.sizeVariants.map((v) => ({
              id: v.id,
              label: v.label,
              price: Number(v.price) || price,
              originalPrice: v.originalPrice ? Number(v.originalPrice) : undefined,
              subtitle: v.subtitle || '',
              spec: v.spec || undefined,
            }))
          : current.sizeVariants,
      certificate:
        dto.certificate !== undefined
          ? dto.certificate && (dto.certificate.imageUrl || dto.certificate.reportNo)
            ? {
                imageUrl: dto.certificate.imageUrl || '',
                thumbUrl: dto.certificate.thumbUrl || dto.certificate.imageUrl || '',
                labName: dto.certificate.labName || 'RC Gems Laboratory',
                labCity: dto.certificate.labCity || 'Jaipur',
                reportNo: dto.certificate.reportNo || '',
                itemName: dto.certificate.itemName || (dto.name !== undefined ? dto.name.trim() : current.name),
                verifyUrl: dto.certificate.verifyUrl || undefined,
              }
            : undefined
          : current.certificate,
    };

    this.products[idx] = updated;
    this.saveProductsCatalog();

    try {
      if (typeof (this.prisma as any).product?.update === 'function') {
        await (this.prisma as any).product.update({
          where: { id: updated.id },
          data: {
            name: updated.name,
            price: updated.price,
            originalPrice: updated.originalPrice,
            stockCount: updated.stock,
            inStock: updated.inStock,
            category: updated.category,
            description: updated.desc,
            image: updated.image,
          },
        }).catch(() => null);
      }
    } catch {}

    await this.logAdminAudit(actor, 'PRODUCT_UPDATED', updated.id, {
      name: updated.name,
      price: updated.price,
      stock: updated.stock,
      inStock: updated.inStock,
    }, ipAddress);

    this.eventsService?.emitProductsChanged({ action: 'UPDATED', id: updated.id, product: updated });

    return updated;
  }

  /**
   * Admin: Toggle product in-stock status
   */
  async toggleAdminProductStock(actor: JwtPayload, id: string, inStock: boolean, ipAddress?: string) {
    const idx = this.products.findIndex(
      (p) => p.id.toLowerCase() === id.toLowerCase() || p.slug.toLowerCase() === id.toLowerCase(),
    );
    if (idx === -1) {
      throw new NotFoundException(`Product with ID '${id}' not found.`);
    }

    this.products[idx].inStock = inStock;
    this.saveProductsCatalog();

    try {
      if (typeof (this.prisma as any).product?.update === 'function') {
        await (this.prisma as any).product.update({
          where: { id: this.products[idx].id },
          data: { inStock },
        }).catch(() => null);
      }
    } catch {}

    await this.logAdminAudit(actor, 'PRODUCT_STOCK_TOGGLED', this.products[idx].id, {
      inStock,
    }, ipAddress);

    this.eventsService?.emitProductsChanged({
      action: 'STOCK_CHANGED',
      id: this.products[idx].id,
      product: this.products[idx],
    });

    return this.products[idx];
  }

  /**
   * Admin: Safely delete product if not referenced by historical orders
   */
  async deleteAdminProduct(actor: JwtPayload, id: string, ipAddress?: string, force = false) {
    const idx = this.products.findIndex(
      (p) => p.id.toLowerCase() === id.toLowerCase() || p.slug.toLowerCase() === id.toLowerCase(),
    );
    if (idx === -1) {
      throw new NotFoundException(`Product with ID '${id}' not found.`);
    }

    const prodId = this.products[idx].id;

    // Check if referenced in Prisma OrderItem
    try {
      if (typeof (this.prisma as any).orderItem?.count === 'function') {
        const orderCount = await (this.prisma as any).orderItem.count({
          where: { productId: prodId },
        });
        if (orderCount > 0) {
          if (force) {
            await (this.prisma as any).orderItem.deleteMany({
              where: { productId: prodId },
            });
          } else {
            throw new BadRequestException(
              `Cannot delete product '${this.products[idx].name}'. It is referenced by ${orderCount} existing customer order record(s). Mark it out of stock instead to preserve historical records, or confirm Force Delete.`,
            );
          }
        }
      }
    } catch (e: any) {
      if (e instanceof BadRequestException) throw e;
    }

    const [deleted] = this.products.splice(idx, 1);
    this.saveProductsCatalog();

    try {
      if (typeof (this.prisma as any).product?.delete === 'function') {
        await (this.prisma as any).product.delete({
          where: { id: prodId },
        }).catch(() => null);
      }
    } catch {}

    await this.logAdminAudit(actor, 'PRODUCT_DELETED', prodId, {
      name: deleted.name,
    }, ipAddress);

    this.eventsService?.emitProductsChanged({ action: 'DELETED', id: prodId });

    return { success: true, message: `Product '${deleted.name}' deleted successfully.` };
  }

  private formatCategoryLabel(cat: string): string {
    const matched = SPIRITUAL_PRODUCT_CATEGORIES.find((c) => c.id === cat.toLowerCase());
    if (matched) return matched.labelEn;
    return cat.charAt(0).toUpperCase() + cat.slice(1);
  }

  private formatCategoryLabelHi(cat: string): string {
    const matched = SPIRITUAL_PRODUCT_CATEGORIES.find((c) => c.id === cat.toLowerCase());
    if (matched) return matched.labelHi;
    return cat;
  }

  private async logAdminAudit(
    actor: JwtPayload,
    action: string,
    targetId: string,
    details: Record<string, any>,
    ipAddress?: string,
  ) {
    try {
      if (typeof (this.prisma as any).auditLog?.create === 'function') {
        await (this.prisma as any).auditLog.create({
          data: {
            action,
            actorId: actor?.sub || null,
            actorEmail: actor?.email || 'vishal.dubey@astrovd.com',
            targetId,
            details,
            ipAddress: ipAddress || '127.0.0.1',
          },
        }).catch(() => null);
      }
    } catch {}
  }
}

