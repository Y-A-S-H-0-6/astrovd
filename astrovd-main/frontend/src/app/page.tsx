'use client';

import { Navbar } from '../components/Navbar';
import { HeroSection } from '../components/HeroSection';
import { ServicesCarousel } from '../components/ServicesCarousel';
import { FounderSection } from '../components/founder-section';
import { ProductsSection } from '../components/ProductsSection';
import { GallerySection } from '../components/GallerySection';
import { BlogSection } from '../components/BlogSection';
import { FeedbackSection } from '../components/FeedbackSection';
import { SectionDivider } from '../components/SectionDivider';
import { Footer } from '../components/Footer';

export default function Home() {
  return (
    <div className="relative min-h-screen flex flex-col justify-between w-full bg-[#FFF8EE] m-0 p-0 overflow-x-clip">
      {/* Subtle one-time golden light sweep across the home page on load */}
      <div className="astro-home-shine shine" aria-hidden="true" />

      {/* Floating Translucent Rounded Glassmorphic Navbar */}
      <Navbar />

      {/* Hero Section with homepage.png and elegant, uncluttered Vedic typography */}
      <HeroSection />

      {/* 1. Our Services 3D Curved Carousel Section */}
      <div id="services" className="scroll-reveal">
        <ServicesCarousel />
      </div>

      {/* 1st Divider matching the seamless warm gradient */}
      <SectionDivider />

      {/* 2. About Us Section (AstroVD Founder Section) */}
      <div id="about" className="scroll-reveal">
        <FounderSection portraitSrc="/guruji-in-frame.png" />
      </div>

      {/* Divider after About Us */}
      <SectionDivider />

      {/* 3. Products Section (Showing 8 cards on home page with explore more, no checkout bar) */}
      <div id="shop" className="scroll-reveal">
        <ProductsSection limit={8} showExploreMore={true} showCheckoutBar={true} />
      </div>

      {/* Divider after Products */}
      <SectionDivider />

      {/* 4. Divine Gallery & Sacred Rituals Showcase */}
      <div id="gallery" className="scroll-reveal">
        <GallerySection />
      </div>

      {/* Divider after Gallery */}
      <SectionDivider />

      {/* 5. Blog & Sacred Knowledge Section */}
      <div id="blog" className="scroll-reveal">
        <BlogSection />
      </div>

      {/* Divider after Blog */}
      <SectionDivider />

      {/* 6. Seeker Feedback & Reviews Section */}
      <div id="feedback" className="scroll-reveal">
        <FeedbackSection />
      </div>

      {/* Divider after Feedback */}
      <SectionDivider />

      {/* 7. Comprehensive Luxury Vedic Footer */}
      <Footer />
    </div>
  );
}
