import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import fs from 'node:fs';
import path from 'node:path';
import {
  BlogPost,
  CreateBlogPostDto,
  UpdateBlogPostDto,
  GalleryItem,
  CreateGalleryItemDto,
  UpdateGalleryItemDto,
  AdminActivityRecord,
  ReviewItem,
  ReviewStatus,
  CreateReviewDto,
  UpdateReviewStatusDto,
  AdminReviewsQueryDto,
  PublicReviewsQueryDto,
  BlogQueryDto,
  GalleryQueryDto,
  ActivityQueryDto,
} from './content.types.js';
import { JwtPayload } from '../auth/decorators/current-user.decorator.js';
import { EventsService } from '../events/events.service.js';

@Injectable()
export class ContentService {
  private readonly logger = new Logger(ContentService.name);
  private readonly dataDir = path.resolve(process.cwd(), 'data');
  private readonly blogFilePath = path.join(this.dataDir, 'blog.json');
  private readonly galleryFilePath = path.join(this.dataDir, 'gallery.json');
  private readonly activityFilePath = path.join(this.dataDir, 'activity.json');
  private readonly reviewsFilePath = path.join(this.dataDir, 'reviews.json');

  private blogPosts: BlogPost[] = [];
  private galleryItems: GalleryItem[] = [];
  private activityRecords: AdminActivityRecord[] = [];
  private reviews: ReviewItem[] = [];
  private lastBlogFileMtime = 0;
  private lastGalleryFileMtime = 0;
  private lastBlogStatCheck = 0;
  private lastGalleryStatCheck = 0;
  private readonly STAT_CHECK_INTERVAL_MS = 30_000;

  constructor(private readonly eventsService?: EventsService) {
    this.ensureDataDirectory();
    this.loadOrSeedData();
  }

  private ensureDataDirectory() {
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
  }

  private loadOrSeedData() {
    // 1. Blog posts
    if (fs.existsSync(this.blogFilePath)) {
      try {
        const raw = fs.readFileSync(this.blogFilePath, 'utf-8');
        this.blogPosts = JSON.parse(raw);
      } catch (err) {
        this.logger.error('Failed to parse blog.json, initializing seeds', err);
        this.blogPosts = this.getInitialBlogSeeds();
        this.saveBlogPosts();
      }
    } else {
      this.blogPosts = this.getInitialBlogSeeds();
      this.saveBlogPosts();
    }

    // 2. Gallery items
    if (fs.existsSync(this.galleryFilePath)) {
      try {
        const raw = fs.readFileSync(this.galleryFilePath, 'utf-8');
        this.galleryItems = JSON.parse(raw);
      } catch (err) {
        this.logger.error('Failed to parse gallery.json, initializing seeds', err);
        this.galleryItems = this.getInitialGallerySeeds();
        this.saveGalleryItems();
      }
    } else {
      this.galleryItems = this.getInitialGallerySeeds();
      this.saveGalleryItems();
    }

    // 3. Activity Records
    if (fs.existsSync(this.activityFilePath)) {
      try {
        const raw = fs.readFileSync(this.activityFilePath, 'utf-8');
        this.activityRecords = JSON.parse(raw);
      } catch (err) {
        this.logger.error('Failed to parse activity.json', err);
        this.activityRecords = [];
      }
    } else {
      this.activityRecords = [];
    }
      // 4. Customer Reviews
    if (fs.existsSync(this.reviewsFilePath)) {
      try {
        const raw = fs.readFileSync(this.reviewsFilePath, 'utf-8');
        this.reviews = JSON.parse(raw);
      } catch (err) {
        this.logger.error('Failed to parse reviews.json, initializing seeds', err);
        this.reviews = this.getInitialReviewSeeds();
        this.saveReviews();
      }
    } else {
      this.reviews = this.getInitialReviewSeeds();
      this.saveReviews();
    }
  }

  private saveBlogPosts() {
    const data = JSON.stringify(this.blogPosts, null, 2);
    this.lastBlogStatCheck = Date.now();
    this.lastBlogFileMtime = Date.now();
    try {
      fs.writeFileSync(this.blogFilePath, data, 'utf-8');
    } catch (err) {
      this.logger.error('Error writing blog.json', err);
    }
  }

  private saveGalleryItems() {
    const data = JSON.stringify(this.galleryItems, null, 2);
    this.lastGalleryStatCheck = Date.now();
    this.lastGalleryFileMtime = Date.now();
    try {
      fs.writeFileSync(this.galleryFilePath, data, 'utf-8');
    } catch (err) {
      this.logger.error('Error writing gallery.json', err);
    }
  }

  private saveActivityRecords() {
    const data = JSON.stringify(this.activityRecords, null, 2);
    try {
      fs.writeFileSync(this.activityFilePath, data, 'utf-8');
    } catch (err) {
      this.logger.error('Error writing activity.json', err);
    }
  }

  // Activity Logger
  public logActivity(
    user: JwtPayload,
    contentType: 'BLOG' | 'GALLERY' | 'REVIEW',
    itemId: string,
    itemTitle: string,
    action: 'CREATE' | 'UPDATE' | 'PUBLISH' | 'UNPUBLISH' | 'DELETE' | 'UPLOAD_IMAGE',
    summary: string,
    details?: Record<string, any>,
  ) {
    const record: AdminActivityRecord = {
      id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      adminId: user?.sub || 'usr-admin-vishal',
      adminName: user?.name || 'Dr. Pandit Vishal Dubey',
      adminEmail: user?.email || 'vishal.dubey@astrovd.com',
      adminRole: user?.role || 'ADMIN',
      contentType,
      itemId,
      itemTitle,
      action,
      timestamp: new Date().toISOString(),
      summary,
      details,
    };

    this.activityRecords.unshift(record);
    // Keep last 1000 activity logs
    if (this.activityRecords.length > 1000) {
      this.activityRecords = this.activityRecords.slice(0, 1000);
    }
    this.saveActivityRecords();
    return record;
  }

  // --- BLOG OPERATIONS ---

  getBlogPosts(includeUnpublished = false): BlogPost[] {
    const now = Date.now();
    if (this.blogPosts.length === 0 || now - this.lastBlogStatCheck > this.STAT_CHECK_INTERVAL_MS) {
      this.lastBlogStatCheck = now;
      try {
        if (fs.existsSync(this.blogFilePath)) {
          const stat = fs.statSync(this.blogFilePath);
          if (stat.mtimeMs > this.lastBlogFileMtime || this.blogPosts.length === 0) {
            const raw = fs.readFileSync(this.blogFilePath, 'utf-8');
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) {
              this.blogPosts = parsed;
            }
            this.lastBlogFileMtime = stat.mtimeMs;
          }
        }
      } catch (err) {
        this.logger.error('Failed to parse blog.json', err);
      }
    }
    if (includeUnpublished) {
      return [...this.blogPosts];
    }
    return this.blogPosts.filter((post) => post.isPublished !== false);
  }

  getBlogPostsPaginated(query?: BlogQueryDto): {
    totalCount: number;
    totalRecords: number;
    totalPages: number;
    currentPage: number;
    page: number;
    limit: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    posts: BlogPost[];
  } {
    const includeUnpublished = query?.includeUnpublished === 'true' || query?.includeUnpublished === true;
    let list = this.getBlogPosts(includeUnpublished);

    // Filter by status if specified
    if (query?.status && query.status !== 'ALL') {
      if (query.status === 'PUBLISHED') {
        list = list.filter((p) => p.isPublished !== false);
      } else if (query.status === 'DRAFT') {
        list = list.filter((p) => p.isPublished === false);
      }
    }

    // Filter by category
    if (query?.category && query.category !== 'ALL' && query.category !== 'all') {
      const cat = query.category.toLowerCase();
      list = list.filter((p) => (p.category || '').toLowerCase() === cat || (p.categoryHi || '').toLowerCase() === cat);
    }

    // Filter by search
    if (query?.search && query.search.trim()) {
      const q = query.search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          (p.title || '').toLowerCase().includes(q) ||
          (p.titleHi || '').toLowerCase().includes(q) ||
          (p.excerpt || '').toLowerCase().includes(q) ||
          (p.author || '').toLowerCase().includes(q) ||
          (Array.isArray(p.content) && p.content.some((c) => c.toLowerCase().includes(q))),
      );
    }

    // Sort: newest first
    list.sort((a, b) => new Date(b.date || b.createdAt || 0).getTime() - new Date(a.date || a.createdAt || 0).getTime());

    const totalCount = list.length;
    const page = Math.max(1, Number(query?.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query?.limit) || 10));
    const totalPages = totalCount === 0 ? 0 : Math.ceil(totalCount / limit);
    const sliced = list.slice((page - 1) * limit, (page - 1) * limit + limit);

    return {
      totalCount,
      totalRecords: totalCount,
      totalPages,
      currentPage: page,
      page,
      limit,
      hasNextPage: page * limit < totalCount,
      hasPreviousPage: page > 1,
      posts: sliced,
    };
  }

  getBlogPostById(id: string): BlogPost {
    const post = this.blogPosts.find(
      (p) => p.id === id || p.title.toLowerCase().replace(/\s+/g, '-') === id.toLowerCase(),
    );
    if (!post) {
      throw new NotFoundException(`Blog post with ID '${id}' not found`);
    }
    return post;
  }

  createBlogPost(dto: CreateBlogPostDto, user: JwtPayload): BlogPost {
    const slug = dto.title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-');
    const id = `${slug}-${Date.now().toString(36)}`;

    const newPost: BlogPost = {
      id,
      title: dto.title.trim(),
      titleHi: dto.titleHi?.trim() || dto.title.trim(),
      category: dto.category.trim(),
      categoryHi: dto.categoryHi?.trim() || dto.category.trim(),
      author: dto.author?.trim() || user?.name || 'Dr. Pandit Vishal Dubey',
      authorHi: dto.authorHi?.trim() || 'डॉ. पंडित विशाल दुबे',
      authorRole: dto.authorRole?.trim() || 'Vedic Jyotishacharya',
      authorRoleHi: dto.authorRoleHi?.trim() || 'वैदिक ज्योतिषाचार्य',
      date: dto.date?.trim() || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      dateHi: dto.dateHi?.trim() || 'आज',
      readTime: dto.readTime?.trim() || '5 min read',
      readTimeHi: dto.readTimeHi?.trim() || '5 मिनट पठन',
      image: dto.image?.trim() || '/services/kundli.jpg',
      excerpt: dto.excerpt?.trim() || dto.title.trim(),
      excerptHi: dto.excerptHi?.trim() || dto.excerpt?.trim() || dto.title.trim(),
      content: Array.isArray(dto.content) && dto.content.length > 0 ? dto.content : [dto.excerpt?.trim() || dto.title.trim()],
      contentHi: Array.isArray(dto.contentHi) && dto.contentHi.length > 0 ? dto.contentHi : [dto.excerptHi?.trim() || dto.excerpt?.trim() || dto.title.trim()],
      keyTakeaways: Array.isArray(dto.keyTakeaways) ? dto.keyTakeaways : [],
      keyTakeawaysHi: Array.isArray(dto.keyTakeawaysHi) ? dto.keyTakeawaysHi : [],
      isPublished: dto.isPublished !== false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: { id: user?.sub, name: user?.name, email: user?.email },
    };

    this.blogPosts.unshift(newPost);
    this.saveBlogPosts();

    this.logActivity(
      user,
      'BLOG',
      newPost.id,
      newPost.title,
      'CREATE',
      `Created blog post "${newPost.title}" (${newPost.isPublished ? 'Published' : 'Draft'})`,
      { post: newPost },
    );

    this.eventsService?.emitBlogsChanged({ action: 'CREATED', id: newPost.id, post: newPost });

    return newPost;
  }

  updateBlogPost(id: string, dto: UpdateBlogPostDto, user: JwtPayload): BlogPost {
    const postIndex = this.blogPosts.findIndex((p) => p.id === id);
    if (postIndex === -1) {
      throw new NotFoundException(`Blog post with ID '${id}' not found`);
    }

    const current = this.blogPosts[postIndex];
    const updated: BlogPost = {
      ...current,
      title: dto.title !== undefined ? dto.title.trim() : current.title,
      titleHi: dto.titleHi !== undefined ? dto.titleHi.trim() : current.titleHi,
      category: dto.category !== undefined ? dto.category.trim() : current.category,
      categoryHi: dto.categoryHi !== undefined ? dto.categoryHi.trim() : current.categoryHi,
      author: dto.author !== undefined ? dto.author.trim() : current.author,
      authorHi: dto.authorHi !== undefined ? dto.authorHi.trim() : current.authorHi,
      authorRole: dto.authorRole !== undefined ? dto.authorRole.trim() : current.authorRole,
      authorRoleHi: dto.authorRoleHi !== undefined ? dto.authorRoleHi.trim() : current.authorRoleHi,
      date: dto.date !== undefined ? dto.date.trim() : current.date,
      dateHi: dto.dateHi !== undefined ? dto.dateHi.trim() : current.dateHi,
      readTime: dto.readTime !== undefined ? dto.readTime.trim() : current.readTime,
      readTimeHi: dto.readTimeHi !== undefined ? dto.readTimeHi.trim() : current.readTimeHi,
      image: dto.image !== undefined ? dto.image.trim() : current.image,
      excerpt: dto.excerpt !== undefined ? dto.excerpt.trim() : current.excerpt,
      excerptHi: dto.excerptHi !== undefined ? dto.excerptHi.trim() : current.excerptHi,
      content: Array.isArray(dto.content) ? dto.content : current.content,
      contentHi: Array.isArray(dto.contentHi) ? dto.contentHi : current.contentHi,
      keyTakeaways: Array.isArray(dto.keyTakeaways) ? dto.keyTakeaways : current.keyTakeaways,
      keyTakeawaysHi: Array.isArray(dto.keyTakeawaysHi) ? dto.keyTakeawaysHi : current.keyTakeawaysHi,
      isPublished: dto.isPublished !== undefined ? dto.isPublished : current.isPublished,
      updatedAt: new Date().toISOString(),
      updatedBy: { id: user?.sub, name: user?.name, email: user?.email },
    };

    this.blogPosts[postIndex] = updated;
    this.saveBlogPosts();

    this.logActivity(
      user,
      'BLOG',
      updated.id,
      updated.title,
      'UPDATE',
      `Updated blog post "${updated.title}"`,
      { changes: dto },
    );

    this.eventsService?.emitBlogsChanged({ action: 'UPDATED', id: updated.id, post: updated });

    return updated;
  }

  setBlogPostPublishStatus(id: string, isPublished: boolean, user: JwtPayload): BlogPost {
    const post = this.getBlogPostById(id);
    post.isPublished = isPublished;
    post.updatedAt = new Date().toISOString();
    post.updatedBy = { id: user?.sub, name: user?.name, email: user?.email };

    this.saveBlogPosts();

    this.logActivity(
      user,
      'BLOG',
      post.id,
      post.title,
      isPublished ? 'PUBLISH' : 'UNPUBLISH',
      `${isPublished ? 'Published' : 'Unpublished'} blog post "${post.title}"`,
    );

    this.eventsService?.emitBlogsChanged({
      action: isPublished ? 'PUBLISHED' : 'UNPUBLISHED',
      id: post.id,
      post,
    });

    return post;
  }

  deleteBlogPost(id: string, user: JwtPayload): { success: boolean; message: string } {
    const postIndex = this.blogPosts.findIndex((p) => p.id === id);
    if (postIndex === -1) {
      throw new NotFoundException(`Blog post with ID '${id}' not found`);
    }

    const [deleted] = this.blogPosts.splice(postIndex, 1);
    this.saveBlogPosts();

    this.logActivity(
      user,
      'BLOG',
      deleted.id,
      deleted.title,
      'DELETE',
      `Deleted blog post "${deleted.title}"`,
      { deletedPost: deleted },
    );

    this.eventsService?.emitBlogsChanged({ action: 'DELETED', id: deleted.id });

    return { success: true, message: `Blog post "${deleted.title}" deleted successfully.` };
  }

  // --- GALLERY OPERATIONS ---

  getGalleryItems(includeUnpublished = false): GalleryItem[] {
    const now = Date.now();
    if (this.galleryItems.length === 0 || now - this.lastGalleryStatCheck > this.STAT_CHECK_INTERVAL_MS) {
      this.lastGalleryStatCheck = now;
      try {
        if (fs.existsSync(this.galleryFilePath)) {
          const stat = fs.statSync(this.galleryFilePath);
          if (stat.mtimeMs > this.lastGalleryFileMtime || this.galleryItems.length === 0) {
            const raw = fs.readFileSync(this.galleryFilePath, 'utf-8');
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) {
              this.galleryItems = parsed;
            }
            this.lastGalleryFileMtime = stat.mtimeMs;
          }
        }
      } catch (err) {
        this.logger.error('Failed to parse gallery.json', err);
      }
    }
    if (includeUnpublished) {
      return [...this.galleryItems];
    }
    return this.galleryItems.filter((item) => item.isPublished !== false);
  }

  getGalleryItemsPaginated(query?: GalleryQueryDto): {
    totalCount: number;
    totalRecords: number;
    totalPages: number;
    currentPage: number;
    page: number;
    limit: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    items: GalleryItem[];
  } {
    const includeUnpublished = query?.includeUnpublished === 'true' || query?.includeUnpublished === true;
    let list = this.getGalleryItems(includeUnpublished);

    // Filter by category
    if (query?.category && query.category !== 'ALL' && query.category !== 'all') {
      const cat = query.category.toLowerCase();
      list = list.filter((i) => (i.category || '').toLowerCase() === cat);
    }

    // Filter by status
    if (query?.status && query.status !== 'ALL') {
      if (query.status === 'PUBLISHED') {
        list = list.filter((i) => i.isPublished !== false);
      } else if (query.status === 'DRAFT') {
        list = list.filter((i) => i.isPublished === false);
      }
    }

    // Filter by search
    if (query?.search && query.search.trim()) {
      const q = query.search.trim().toLowerCase();
      list = list.filter(
        (i) =>
          (i.title || '').toLowerCase().includes(q) ||
          (i.titleHi || '').toLowerCase().includes(q) ||
          (i.location || '').toLowerCase().includes(q) ||
          (i.locationHi || '').toLowerCase().includes(q) ||
          (i.description || '').toLowerCase().includes(q) ||
          (i.descriptionHi || '').toLowerCase().includes(q),
      );
    }

    // Sort: newest first
    list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

    const totalCount = list.length;
    const page = Math.max(1, Number(query?.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query?.limit) || 10));
    const totalPages = totalCount === 0 ? 0 : Math.ceil(totalCount / limit);
    const sliced = list.slice((page - 1) * limit, (page - 1) * limit + limit);

    return {
      totalCount,
      totalRecords: totalCount,
      totalPages,
      currentPage: page,
      page,
      limit,
      hasNextPage: page * limit < totalCount,
      hasPreviousPage: page > 1,
      items: sliced,
    };
  }

  getGalleryItemById(id: string): GalleryItem {
    const item = this.galleryItems.find((i) => i.id === id);
    if (!item) {
      throw new NotFoundException(`Gallery item with ID '${id}' not found`);
    }
    return item;
  }

  createGalleryItem(dto: CreateGalleryItemDto, user: JwtPayload): GalleryItem {
    const id = `gal-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
    const categoryLabels: Record<string, { en: string; hi: string }> = {
      pooja: { en: 'Sacred Poojas & Havan', hi: 'वैदिक पूजा व महाहवन' },
      consultation: { en: 'Vedic Consultations', hi: 'वैदिक ज्योतिष परामर्श' },
      yantra: { en: 'Yantras & Gemstones', hi: 'सिद्ध यंत्र एवं रत्न' },
      awards: { en: 'Honors & Recognitions', hi: 'राष्ट्रीय सम्मान व पुरस्कार' },
      kashi: { en: 'Temple Anushthan & Varanasi', hi: 'पावन अनुष्ठान व देवालय' },
    };

    const category = dto.category?.trim() || 'pooja';
    const labelEn = dto.categoryLabel || categoryLabels[category]?.en || 'Sacred Gallery';
    const labelHi = dto.categoryLabelHi || categoryLabels[category]?.hi || 'पावन दर्शन';

    const rawImage = dto.image || (dto as any).imageUrl || '/gallery/IMG_2542.jpg';
    const rawDesc = dto.description?.trim() || dto.title.trim();

    const newItem: GalleryItem = {
      id,
      title: dto.title.trim(),
      titleHi: dto.titleHi?.trim() || dto.title.trim(),
      category,
      categoryLabel: labelEn,
      categoryLabelHi: labelHi,
      image: rawImage.trim(),
      location: dto.location?.trim() || 'Varanasi Sanctum',
      locationHi: dto.locationHi?.trim() || 'वाराणसी',
      date: dto.date?.trim() || 'Vedic Muhurta',
      dateHi: dto.dateHi?.trim() || 'शुभ मुहूर्त',
      description: rawDesc,
      descriptionHi: dto.descriptionHi?.trim() || rawDesc,
      isPublished: dto.isPublished !== false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: { id: user?.sub, name: user?.name, email: user?.email },
    };

    this.galleryItems.unshift(newItem);
    this.saveGalleryItems();

    this.logActivity(
      user,
      'GALLERY',
      newItem.id,
      newItem.title,
      'CREATE',
      `Added new gallery entry "${newItem.title}"`,
      { item: newItem },
    );

    this.eventsService?.emitGalleryChanged({ action: 'CREATED', id: newItem.id, item: newItem });

    return newItem;
  }

  updateGalleryItem(id: string, dto: UpdateGalleryItemDto, user: JwtPayload): GalleryItem {
    const itemIndex = this.galleryItems.findIndex((i) => i.id === id);
    if (itemIndex === -1) {
      throw new NotFoundException(`Gallery item with ID '${id}' not found`);
    }

    const current = this.galleryItems[itemIndex];
    const updated: GalleryItem = {
      ...current,
      title: dto.title !== undefined ? dto.title.trim() : current.title,
      titleHi: dto.titleHi !== undefined ? dto.titleHi.trim() : current.titleHi,
      category: dto.category !== undefined ? dto.category.trim() : current.category,
      categoryLabel: dto.categoryLabel !== undefined ? dto.categoryLabel.trim() : current.categoryLabel,
      categoryLabelHi: dto.categoryLabelHi !== undefined ? dto.categoryLabelHi.trim() : current.categoryLabelHi,
      image: dto.image !== undefined ? dto.image.trim() : current.image,
      location: dto.location !== undefined ? dto.location.trim() : current.location,
      locationHi: dto.locationHi !== undefined ? dto.locationHi.trim() : current.locationHi,
      date: dto.date !== undefined ? dto.date.trim() : current.date,
      dateHi: dto.dateHi !== undefined ? dto.dateHi.trim() : current.dateHi,
      description: dto.description !== undefined ? dto.description.trim() : current.description,
      descriptionHi: dto.descriptionHi !== undefined ? dto.descriptionHi.trim() : current.descriptionHi,
      isPublished: dto.isPublished !== undefined ? dto.isPublished : current.isPublished,
      updatedAt: new Date().toISOString(),
      updatedBy: { id: user?.sub, name: user?.name, email: user?.email },
    };

    this.galleryItems[itemIndex] = updated;
    this.saveGalleryItems();

    this.logActivity(
      user,
      'GALLERY',
      updated.id,
      updated.title,
      'UPDATE',
      `Updated gallery entry "${updated.title}"`,
      { changes: dto },
    );

    this.eventsService?.emitGalleryChanged({ action: 'UPDATED', id: updated.id, item: updated });

    return updated;
  }

  deleteGalleryItem(id: string, user: JwtPayload): { success: boolean; message: string } {
    const itemIndex = this.galleryItems.findIndex((i) => i.id === id);
    if (itemIndex === -1) {
      throw new NotFoundException(`Gallery item with ID '${id}' not found`);
    }

    const [deleted] = this.galleryItems.splice(itemIndex, 1);
    this.saveGalleryItems();

    this.logActivity(
      user,
      'GALLERY',
      deleted.id,
      deleted.title,
      'DELETE',
      `Deleted gallery entry "${deleted.title}"`,
      { deletedItem: deleted },
    );

    this.eventsService?.emitGalleryChanged({ action: 'DELETED', id: deleted.id });

    return { success: true, message: `Gallery entry "${deleted.title}" deleted successfully.` };
  }

  // --- ADMIN ACTIVITY HISTORY ---

  getActivityHistory(filters?: { contentType?: string; action?: string; limit?: number }): AdminActivityRecord[] {
    let list = [...this.activityRecords];
    if (filters?.contentType) {
      const ct = filters.contentType.toUpperCase();
      list = list.filter((r) => r.contentType === ct);
    }
    if (filters?.action) {
      const act = filters.action.toUpperCase();
      list = list.filter((r) => r.action === act);
    }
    const limit = Number(filters?.limit) || 100;
    return list.slice(0, limit);
  }

  getActivityHistoryPaginated(query?: ActivityQueryDto): {
    totalCount: number;
    totalRecords: number;
    totalPages: number;
    currentPage: number;
    page: number;
    limit: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    activities: AdminActivityRecord[];
  } {
    let list = [...this.activityRecords];

    if (query?.contentType && query.contentType !== 'ALL') {
      const ct = query.contentType.toUpperCase();
      list = list.filter((r) => r.contentType === ct);
    }

    if (query?.action && query.action !== 'ALL') {
      const act = query.action.toUpperCase();
      list = list.filter((r) => r.action === act);
    }

    if (query?.search && query.search.trim()) {
      const q = query.search.trim().toLowerCase();
      list = list.filter(
        (r) =>
          (r.adminEmail || '').toLowerCase().includes(q) ||
          (r.adminName || '').toLowerCase().includes(q) ||
          (r.itemTitle || '').toLowerCase().includes(q) ||
          (r.summary || '').toLowerCase().includes(q) ||
          (r.itemId || '').toLowerCase().includes(q),
      );
    }

    // Sort: newest first
    list.sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime());

    const totalCount = list.length;
    const page = Math.max(1, Number(query?.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query?.limit) || 10));
    const totalPages = totalCount === 0 ? 0 : Math.ceil(totalCount / limit);
    const sliced = list.slice((page - 1) * limit, (page - 1) * limit + limit);

    return {
      totalCount,
      totalRecords: totalCount,
      totalPages,
      currentPage: page,
      page,
      limit,
      hasNextPage: page * limit < totalCount,
      hasPreviousPage: page > 1,
      activities: sliced,
    };
  }

  // --- SEED DATA DEFINITIONS ---

  private getInitialBlogSeeds(): BlogPost[] {
    const now = new Date().toISOString();
    return [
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
          'वहीं शनिदेव का मीन राशि में संचरण आत्म-निरीक्षण, कर्म शुद्धि और पूर्व जन्म के बंधनों के शमन का समय है।',
        ],
        keyTakeaways: [
          'Jupiter in Cancer blesses genuine spiritual seekers and family expansion.',
          'Saturn in Pisces dissolves rigid ego structures, calling for surrender and patience.',
          'Wearing natural Yellow Sapphire (Pukhraj) or Blue Sapphire should only follow birth chart verification.',
        ],
        keyTakeawaysHi: [
          'कर्क में गुरु का उच्च प्रभाव साधकों को ज्ञान, संतान सुख व गृह शांति प्रदान करता है।',
          'मीन में शनि अहंकार को मिटाकर आत्म-समर्पण एवं धैर्य की परीक्षा लेते हैं।',
        ],
        isPublished: true,
        createdAt: now,
        updatedAt: now,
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
        image: '/services/consultation.jpg',
        excerpt: 'How archetypal symbolism in the Major Arcana activates inner intuition, resolves subconscious anxieties, and provides reassurance during life-altering transitions.',
        excerptHi: 'मेजर अरकाना के 22 प्रतीकों द्वारा अवचेतन भय का निवारण और जीवन के कठिन मोड़ों पर आत्मबल एवं दिशा-निर्देश प्राप्त करने का रहस्य।',
        content: [
          'Tarot is not fortune-telling; it is a sacred mirror reflecting the unconscious currents of the soul. Each card in the 78-card deck represents an archetype of human consciousness, as mapped by Carl Jung and ancient mystical traditions.',
          'When you ask a question regarding love, career, or spiritual dilemma, the cards drawn mirror your vibrational resonance in that exact moment. They illuminate hidden motives, highlight blindspots, and unveil the highest probable trajectory.',
        ],
        contentHi: [
          'टैरो केवल भविष्य जानने का साधन नहीं, अपितु आत्मा के अवचेतन प्रवाह को दर्शाने वाला एक पावन दर्पण है। 78 कार्ड्स की यह प्रणाली मानवीय चेतना की विविध अवस्थाओं को प्रतिबिंबित करती है।',
        ],
        keyTakeaways: [
          'Tarot clarifies the emotional energy surrounding your present circumstances.',
          'Open-ended inquiry unlocks far deeper subconscious resolution than binary yes/no questions.',
        ],
        keyTakeawaysHi: [
          'टैरो आपकी वर्तमान भावनात्मक ऊर्जा व अवचेतन शंकाओं को स्पष्ट करता है।',
        ],
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'rudraksha-consecration-science',
        title: 'The Science of Prana Pratishtha: How Natural Rudraksha Beads Are Energized in Varanasi',
        titleHi: 'प्राण-प्रतिष्ठा का शास्त्रीय विज्ञान: वाराणसी में रुद्राक्ष एवं वैदिक रत्नों का दिव्य सिद्धिकरण',
        category: 'Spiritual Remedies',
        categoryHi: 'आध्यात्मिक उपाय',
        author: 'Acharya Sourabh Swami Ji',
        authorHi: 'आचार्य सौरभ स्वामी जी',
        authorRole: 'Vedic Peeth Karmakand Specialist',
        authorRoleHi: 'वैदिक पीठ कर्मकांड मर्मज्ञ',
        date: 'Oct 07, 2026',
        dateHi: '7 अक्टूबर, 2026',
        readTime: '7 min read',
        readTimeHi: '7 मिनट पठन',
        image: '/services/gemstones.jpg',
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
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
    ];
  }

  private getInitialGallerySeeds(): GalleryItem[] {
    const now = new Date().toISOString();
    return [
      {
        id: '1',
        title: 'Grand Shat Chandi Maha Yagya & Sacred Havan',
        titleHi: 'पावन देवालय में भव्य शतचंडी महायज्ञ एवं पावन हवन',
        category: 'pooja',
        categoryLabel: 'Sacred Poojas & Havan',
        categoryLabelHi: 'वैदिक पूजा व महाहवन',
        image: '/gallery/IMG_2542.jpg',
        location: 'Dashashwamedh Sanctum, Varanasi',
        locationHi: 'दशाश्वमेध घाट, वाराणसी',
        date: 'Vasant Navratri Muhurta',
        dateHi: 'चैत्र वसंत नवरात्रि मुहूर्त',
        description: 'Dr. Pandit Vishal Dubey presiding over a consecrated Vedic Havan along with initiated pandits and seeker families.',
        descriptionHi: 'विश्व शांति एवं यजमान कल्याण हेतु 11 दीक्षित वैदिक आचार्यों द्वारा दुर्गा सप्तशती के संपुटित पाठ एवं महाहवन।',
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: '2',
        title: 'National Media & TV Discourses (ETV Bharat & Hindustan Mail)',
        titleHi: 'राष्ट्रीय समाचार चैनलों पर डॉ. विशाल दुबे जी की ज्योतिष परिचर्चा',
        category: 'consultation',
        categoryLabel: 'Vedic Consultations',
        categoryLabelHi: 'वैदिक ज्योतिष परामर्श',
        image: '/gallery/IMG_2537.jpg',
        location: 'National Broadcast Studios (ETV Bharat & Prime Talk)',
        locationHi: 'राष्ट्रीय प्रसारण स्टूडियो (ईटीवी भारत एवं प्राइम टॉक)',
        date: 'Televised Special Series',
        dateHi: 'विशेष टीवी प्रसारण श्रृंखला',
        description: 'Gold Medalist Dr. Pandit Vishal Dubey (AstroVD) unraveling horoscope configurations and prescribing targeted planetary remedies on national television.',
        descriptionHi: 'स्वर्ण पदक विजेता डॉ. पंडित विशाल दुबे (AstroVD) द्वारा कुंडली विश्लेषण एवं शास्त्रोक्त सटीक उपायों का प्रत्यक्ष निरूपण।',
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: '3',
        title: 'Grand Temple Anushthan at Sacred Sacred Vedic Sanctum',
        titleHi: 'पावन मंदिर परिक्षेत्र में भव्य वैदिक अनुष्ठान',
        category: 'kashi',
        categoryLabel: 'Temple Anushthan & Varanasi',
        categoryLabelHi: 'पावन अनुष्ठान व देवालय',
        image: '/gallery/WhatsApp-Image-2024-09-30-at-5.31.21-PM-2-1024x682.jpeg',
        location: 'Sacred Temple Corridor, Varanasi',
        locationHi: 'पावन मंदिर कॉरिडोर, वाराणसी',
        date: 'Mahashivratri & Navratri Mahotsav',
        dateHi: 'महाशिवरात्रि एवं नवरात्र महोत्सव',
        description: 'Sacred Rudrabhishek oblations and high-energy Vedic peace mantras in the holy corridor of Varanasi.',
        descriptionHi: 'द्वादश ज्योतिर्लिंग की पुण्यधरा पर रुद्राभिषेक एवं नवग्रह शांति का दिव्य शास्त्रीय अनुष्ठान।',
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: '4',
        title: 'Consecrated Rudraksha & Talisman Energization Ritual',
        titleHi: 'सिद्ध रुद्राक्ष एवं सुरक्षा कवच प्राण-प्रतिष्ठा अनुष्ठान',
        category: 'yantra',
        categoryLabel: 'Yantras & Gemstones',
        categoryLabelHi: 'सिद्ध यंत्र एवं रत्न',
        image: '/gallery/WhatsApp-Image-2024-09-30-at-5.32.17-PM-1-1024x682.jpeg',
        location: 'Varanasi Peeth Shivalaya',
        locationHi: 'वाराणसी पीठ शिवालय',
        date: 'Purnima Consecration Muhurta',
        dateHi: 'पूर्णिमा सिद्धि मुहूर्त',
        description: 'Maha Mrityunjaya and Beej Mantra consecration for energized gemstones and protection talismans.',
        descriptionHi: 'प्राकृतिक रत्नों एवं रुद्राक्ष मनकों पर 108 महामृत्युंजय मंत्रों की आहुति द्वारा अभिमंत्रण।',
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: '5',
        title: 'Gold Medal Award Ceremony & Vedic Scholarly Honors',
        titleHi: 'अखिल भारतीय ज्योतिष महासम्मेलन में स्वर्ण पदक एवं सम्मान',
        category: 'awards',
        categoryLabel: 'Honors & Recognitions',
        categoryLabelHi: 'राष्ट्रीय सम्मान व पुरस्कार',
        image: '/gallery/WhatsApp-Image-2024-09-30-at-5.32.20-PM-1-1024x682.jpeg',
        location: 'National Vedic Convention Auditorium',
        locationHi: 'राष्ट्रीय वैदिक सम्मेलन सभागार',
        date: 'All India Jyotish Conclave',
        dateHi: 'अखिल भारतीय ज्योतिष महासम्मेलन',
        description: 'Prestigious gold medal and Vidya Vachaspati honors conferred upon Dr. Pandit Vishal Dubey for exemplary Jyotish research.',
        descriptionHi: 'ज्योतिष शोध एवं जनसेवा में अद्वितीय योगदान हेतु पूज्य पंडित जी को गोल्ड मेडल प्रदान किया गया।',
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
    ];
  }

  private saveReviews() {
    const data = JSON.stringify(this.reviews, null, 2);
    try {
      fs.writeFileSync(this.reviewsFilePath, data, 'utf-8');
    } catch (err) {
      this.logger.error('Error writing reviews.json', err);
    }
  }

  // Customer & Admin Review Operations
  public getPublicReviews(query?: PublicReviewsQueryDto): {
    totalCount: number;
    totalRecords: number;
    totalPages: number;
    currentPage: number;
    page: number;
    limit: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    reviews: ReviewItem[];
  } | ReviewItem[] {
    const published = this.reviews.filter((r) => r.status === 'PUBLISHED');
    if (query?.page === undefined && query?.limit === undefined) {
      return published;
    }

    const totalCount = published.length;
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 8));
    const totalPages = totalCount === 0 ? 0 : Math.ceil(totalCount / limit);
    const sliced = published.slice((page - 1) * limit, (page - 1) * limit + limit);

    return {
      totalCount,
      totalRecords: totalCount,
      totalPages,
      currentPage: page,
      page,
      limit,
      hasNextPage: page * limit < totalCount,
      hasPreviousPage: page > 1,
      reviews: sliced,
    };
  }

  public getAllReviews(user?: JwtPayload): ReviewItem[] {
    return [...this.reviews];
  }

  public getAllReviewsAdmin(
    query?: AdminReviewsQueryDto,
    user?: JwtPayload,
  ): {
    totalCount: number;
    totalRecords: number;
    totalPages: number;
    currentPage: number;
    page: number;
    limit: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    reviews: ReviewItem[];
  } {
    let list = [...this.reviews];

    // Status filter
    if (query?.status && query.status !== 'ALL') {
      const targetStatus = query.status.toUpperCase();
      list = list.filter((r) => r.status === targetStatus);
    }

    // Rating filter
    if (query?.rating && query.rating !== 'ALL') {
      const targetRating = Number(query.rating);
      if (!isNaN(targetRating)) {
        list = list.filter((r) => Number(r.rating) === targetRating);
      }
    }

    // Search query
    if (query?.search && query.search.trim()) {
      const q = query.search.trim().toLowerCase();
      list = list.filter((r) => {
        const matchesName = (r.userName || '').toLowerCase().includes(q);
        const matchesService = (r.serviceName || '').toLowerCase().includes(q);
        const matchesReview = (r.review || '').toLowerCase().includes(q);
        const matchesBooking = (r.bookingId || '').toLowerCase().includes(q);
        const matchesCity = (r.city || '').toLowerCase().includes(q);
        return matchesName || matchesService || matchesReview || matchesBooking || matchesCity;
      });
    }

    // Sort: newest first
    list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

    const totalCount = list.length;
    const page = Math.max(1, Number(query?.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query?.limit) || 10));
    const totalPages = totalCount === 0 ? 0 : Math.ceil(totalCount / limit);
    const sliced = list.slice((page - 1) * limit, (page - 1) * limit + limit);

    return {
      totalCount,
      totalRecords: totalCount,
      totalPages,
      currentPage: page,
      page,
      limit,
      hasNextPage: page * limit < totalCount,
      hasPreviousPage: page > 1,
      reviews: sliced,
    };
  }

  public createReview(dto: CreateReviewDto, user?: JwtPayload): ReviewItem {
    const now = new Date().toISOString();

    // Check if duplicate review already exists to prevent duplication
    const existingIndex = this.reviews.findIndex((r) => {
      if (dto.bookingId && r.bookingId && r.bookingId === dto.bookingId) return true;
      if (dto.orderId && r.orderId && r.orderId === dto.orderId) return true;
      if (
        r.userName?.trim().toLowerCase() === (dto.userName || user?.name || '').trim().toLowerCase() &&
        r.review?.trim().toLowerCase() === dto.review?.trim().toLowerCase()
      ) {
        return true;
      }
      return false;
    });

    if (existingIndex !== -1) {
      const existing = this.reviews[existingIndex];
      existing.rating = Math.max(1, Math.min(5, Number(dto.rating) || 5));
      existing.review = dto.review;
      existing.reviewHi = dto.reviewHi || dto.review;
      existing.status = 'PENDING';
      existing.updatedAt = now;
      this.saveReviews();
      return existing;
    }

    const newReview: ReviewItem = {
      id: `rev-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      bookingId: dto.bookingId,
      productId: dto.productId,
      orderId: dto.orderId,
      userId: user?.sub,
      userName: dto.userName || user?.name || 'Devotee',
      userEmail: dto.userEmail || user?.email,
      userPhone: dto.userPhone,
      city: dto.city || 'India',
      cityHi: dto.cityHi,
      country: dto.country || 'India',
      countryHi: dto.countryHi,
      rating: Math.max(1, Math.min(5, Number(dto.rating) || 5)),
      serviceName: dto.serviceName || (dto.productId ? `Product: ${dto.productId}` : 'Vedic Consultation'),
      serviceNameHi: dto.serviceNameHi,
      review: dto.review,
      reviewHi: dto.reviewHi || dto.review,
      status: 'PENDING',
      isVerifiedClient: true,
      createdAt: now,
      updatedAt: now,
    };

    // 1. If review is for a product, update product rating & reviewsCount in products.json
    if (dto.productId) {
      try {
        const productsFilePath = path.join(this.dataDir, 'products.json');
        if (fs.existsSync(productsFilePath)) {
          const raw = fs.readFileSync(productsFilePath, 'utf-8');
          const products = JSON.parse(raw);
          if (Array.isArray(products)) {
            const p = products.find(
              (item: any) =>
                item.id?.toLowerCase() === dto.productId?.toLowerCase() ||
                item.slug?.toLowerCase() === dto.productId?.toLowerCase(),
            );
            if (p) {
              const currentReviews = Number(p.reviewsCount) || 0;
              const currentRating = Number(p.rating) || 5;
              const newReviews = currentReviews + 1;
              const updatedRating = Number(
                (((currentRating * currentReviews) + newReview.rating) / newReviews).toFixed(1),
              );
              p.reviewsCount = newReviews;
              p.rating = updatedRating;
              fs.writeFileSync(productsFilePath, JSON.stringify(products, null, 2), 'utf-8');
              this.logger.log(`Updated product ${p.id} rating to ${p.rating} (${p.reviewsCount} reviews)`);
            }
          }
        }
      } catch (err) {
        this.logger.error('Failed to update product rating for review:', err);
      }
    }

    // 2. If review is for a booking, update booking rating & review in appointments.json
    if (dto.bookingId) {
      try {
        const appointmentsFilePath = path.join(this.dataDir, 'appointments.json');
        if (fs.existsSync(appointmentsFilePath)) {
          const raw = fs.readFileSync(appointmentsFilePath, 'utf-8');
          const appointments = JSON.parse(raw);
          if (Array.isArray(appointments)) {
            const b = appointments.find(
              (item: any) => item.id === dto.bookingId || item._id === dto.bookingId,
            );
            if (b) {
              b.rating = newReview.rating;
              b.review = newReview.review;
              b.reviewedAt = now;
              fs.writeFileSync(appointmentsFilePath, JSON.stringify(appointments, null, 2), 'utf-8');
              this.logger.log(`Updated booking ${b.id} with customer rating ${b.rating}`);
            }
          }
        }
      } catch (err) {
        this.logger.error('Failed to update appointment rating for review:', err);
      }
    }

    this.reviews.unshift(newReview);
    this.saveReviews();

    if (user) {
      this.logActivity(
        user,
        'REVIEW',
        newReview.id,
        newReview.serviceName,
        'CREATE',
        `New verified review submitted by ${newReview.userName} for ${newReview.serviceName}`,
      );
    }

    this.eventsService?.emitReviewsChanged({ action: 'CREATED', id: newReview.id, review: newReview });

    return newReview;
  }

  public updateReviewStatus(id: string, status: ReviewStatus, user: JwtPayload): ReviewItem {
    const rev = this.reviews.find((r) => r.id === id);
    if (!rev) {
      throw new NotFoundException(`Review with ID ${id} not found`);
    }

    rev.status = status;
    rev.updatedAt = new Date().toISOString();

    if (status === 'PUBLISHED') {
      rev.publishedAt = new Date().toISOString();
      rev.publishedBy = {
        id: user.sub,
        name: user.name,
        email: user.email,
      };
      this.logActivity(
        user,
        'REVIEW',
        rev.id,
        rev.serviceName,
        'PUBLISH',
        `Published review from ${rev.userName} on website for ${rev.serviceName}`
      );
    } else {
      this.logActivity(
        user,
        'REVIEW',
        rev.id,
        rev.serviceName,
        'UNPUBLISH',
        `Updated review status to ${status} for ${rev.userName}`
      );
    }

    this.saveReviews();
    this.eventsService?.emitReviewsChanged({ action: 'UPDATED', id: rev.id, review: rev });
    return rev;
  }

  public deleteReview(id: string, user: JwtPayload): { success: boolean; id: string } {
    const idx = this.reviews.findIndex((r) => r.id === id);
    if (idx === -1) {
      throw new NotFoundException(`Review with ID ${id} not found`);
    }

    const [deleted] = this.reviews.splice(idx, 1);
    this.saveReviews();

    this.logActivity(
      user,
      'REVIEW',
      deleted.id,
      deleted.serviceName,
      'DELETE',
      `Deleted review submitted by ${deleted.userName}`
    );

    this.eventsService?.emitReviewsChanged({ action: 'DELETED', id: deleted.id });

    return { success: true, id };
  }

  private getInitialReviewSeeds(): ReviewItem[] {
    const now = new Date().toISOString();
    return [
      {
        id: 'rev-seed-1',
        userName: 'Rajesh & Meenakshi Iyer',
        city: 'Dubai',
        cityHi: 'दुबई',
        country: 'UAE',
        countryHi: 'यूएई',
        rating: 5,
        review:
          'Dr. Pandit Vishal Dubey’s Kundli Milan analysis for our daughter was extraordinarily deep. He accurately pinpointed planetary dasha periods and guided us with simple, auspicious remedies. Highly recommended worldwide!',
        reviewHi:
          'हमारी सुपुत्री के लिए डॉ. पंडित विशाल दुबे जी का कुंडली मिलान एवं ग्रह गोचर विश्लेषण अत्यंत सटीक और गहरा रहा। उन्होंने दशा काल का अचूक विश्लेषण कर अत्यंत सरल व शास्त्रोक्त उपाय सुझाए। हम हृदय से आभारी हैं!',
        serviceName: 'Kundli Milan & Marriage Guidance',
        serviceNameHi: 'कुंडली मिलान व विवाह मार्गदर्शन',
        status: 'PUBLISHED',
        isVerifiedClient: true,
        createdAt: now,
        updatedAt: now,
        publishedAt: now,
      },
      {
        id: 'rev-seed-2',
        userName: 'Siddharth Varma',
        city: 'Sydney',
        cityHi: 'सिडनी',
        country: 'Australia',
        countryHi: 'ऑस्ट्रेलिया',
        rating: 5,
        review:
          'Madhuri Ji’s intuitive tarot session provided unprecedented clarity during a pivotal career crossroads. Her predictions and spiritual counsel were precise and profoundly reassuring.',
        reviewHi:
          'करियर के असमंजस भरे मोड़ पर माधुरी जी का इंट्यूटिव टैरो परामर्श अप्रत्याशित स्पष्टता लेकर आया। उनके द्वारा बताए गए संकेत और आध्यात्मिक मार्गदर्शन अत्यंत सटीक और आत्मबल बढ़ाने वाले रहे।',
        serviceName: 'Tarot Consultation with Madhuri Ji',
        serviceNameHi: 'माधुरी जी संग टैरो परामर्श',
        status: 'PUBLISHED',
        isVerifiedClient: true,
        createdAt: now,
        updatedAt: now,
        publishedAt: now,
      },
      {
        id: 'rev-seed-3',
        userName: 'Pooja Agarwal',
        city: 'Mumbai',
        cityHi: 'मुंबई',
        country: 'India',
        countryHi: 'भारत',
        rating: 5,
        review:
          'We had the Maha Mrityunjaya and Navgrah Shanti Havan conducted through AstroVD. The pandits followed complete Vedic protocols with pure devotion. The peace we felt was immediate.',
        reviewHi:
          'हमने AstroVD के माध्यम से महामृत्युंजय एवं नवग्रह शांति हवन संपन्न कराया। विद्वान वैदिक आचार्यों ने संपूर्ण वैदिक विधि-विधान और शुद्ध भाव से पूजन किया। घर में अपार शांति का अनुभव हुआ।',
        serviceName: 'Vedic Yagya & Pooja Rituals',
        serviceNameHi: 'वैदिक यज्ञ एवं पूजा अनुष्ठान',
        status: 'PUBLISHED',
        isVerifiedClient: true,
        createdAt: now,
        updatedAt: now,
        publishedAt: now,
      },
      {
        id: 'rev-seed-4',
        userName: 'Vikram Malhotra',
        city: 'London',
        cityHi: 'लंदन',
        country: 'UK',
        countryHi: 'यूके',
        rating: 5,
        review:
          'The Tiger Eye Bracelet and Yellow Sapphire recommended according to my Janam Kundli arrived with lab certification. The vibrational shift and focus in my business have been incredible.',
        reviewHi:
          'मेरी जन्म कुंडली के अनुसार सुझाया गया टाइगर आई ब्रेसलेट एवं पीला पुखराज सरकारी लैब प्रमाण-पत्र सहित प्राप्त हुआ। धारण करने के उपरांत व्यापार में एकाग्रता और सकारात्मक ऊर्जा का अद्भुत संचार हुआ।',
        serviceName: 'Energized Gemstones & Astro Store',
        serviceNameHi: 'प्राण-प्रतिष्ठित रत्न व आध्यात्मिक स्टोर',
        status: 'PUBLISHED',
        isVerifiedClient: true,
        createdAt: now,
        updatedAt: now,
        publishedAt: now,
      },
    ];
  }

}
