'use client';

import React from 'react';
import Link from 'next/link';
import { Calendar, Clock, ArrowRight } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { getBlogSlug } from '../data/blog-items';
import type { BlogPostItem } from './BlogManageModal';

interface BlogArticleCardProps {
  post: BlogPostItem;
  backendUrl?: string;
  returnQuery?: string;
  onNavigate?: () => void;
}

export function BlogArticleCard({
  post,
  backendUrl = '',
  returnQuery = '',
  onNavigate,
}: BlogArticleCardProps) {
  const { t, language } = useLanguage();

  const title = language === 'hi' ? post.titleHi : post.title;
  const excerpt = language === 'hi' ? post.excerptHi : post.excerpt;
  const category = language === 'hi' ? post.categoryHi : post.category;
  const author = language === 'hi' ? post.authorHi : post.author;
  const date = language === 'hi' ? post.dateHi : post.date;
  const readTime = language === 'hi' ? post.readTimeHi : post.readTime;

  const slug = getBlogSlug(post);
  const href = `/blog/${encodeURIComponent(slug)}${returnQuery ? `?${returnQuery}` : ''}`;
  const imageSrc = post.image?.startsWith('/api')
    ? `${backendUrl}${post.image}`
    : post.image;

  return (
    <article className="rounded-2xl overflow-hidden bg-white border border-[#EAE0D0] shadow-xs hover:border-[#D6C4AD] hover:shadow-md transition-all duration-300 flex flex-col justify-between group">
      <Link
        href={href}
        onClick={onNavigate}
        className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8C263B] focus-visible:ring-inset"
      >
        <div className="relative h-52 sm:h-56 w-full overflow-hidden bg-stone-100">
          <img
            src={imageSrc}
            alt={title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-black/75 backdrop-blur-md border border-[#DCA258]/35 text-[#F5C77E] text-[10px] font-bold uppercase tracking-wider">
            {category}
          </span>
          <span className="absolute bottom-3 right-3 px-2.5 py-0.5 rounded-full bg-black/70 backdrop-blur-md text-stone-200 text-[10px] font-medium flex items-center gap-1">
            <Clock className="w-3 h-3 text-amber-300" />
            {readTime}
          </span>
        </div>

        <div className="p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-[11px] text-[#8C7E72]">
            <Calendar className="w-3.5 h-3.5 text-[#DCA258]" />
            <span>{date}</span>
            <span>•</span>
            <span className="font-semibold text-[#4A3B32]">{author}</span>
          </div>

          <h3 className="font-serif font-bold text-lg text-[#2D1408] group-hover:text-[#522311] transition-colors leading-snug line-clamp-2">
            {title}
          </h3>

          <p className="text-xs text-[#706256] leading-relaxed line-clamp-3">
            {excerpt}
          </p>
        </div>
      </Link>

      <div className="px-5 pb-4 pt-3 border-t border-[#F2ECE1] flex items-center justify-between bg-white">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500">
          <Clock className="w-3.5 h-3.5 text-amber-700" />
          <span>{readTime}</span>
        </span>

        <Link
          href={href}
          onClick={onNavigate}
          className="shine shine-sm px-4 py-1.5 rounded-full bg-[#522311] hover:bg-[#3D1A0D] text-white text-xs font-semibold shadow-xs hover:shadow-sm transition-all duration-200 flex items-center gap-1.5 group/btn focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8C263B] focus-visible:ring-offset-2"
        >
          <span>{t('Read Full Article', 'सम्पूर्ण लेख पढ़ें')}</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
        </Link>
      </div>
    </article>
  );
}
