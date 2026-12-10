import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Res,
  NotFoundException,
  Header,
} from '@nestjs/common';
import type { Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { ContentService } from './content.service.js';
import {
  CreateBlogPostDto,
  UpdateBlogPostDto,
  CreateGalleryItemDto,
  UpdateGalleryItemDto,
  CreateReviewDto,
  UpdateReviewStatusDto,
  AdminReviewsQueryDto,
  PublicReviewsQueryDto,
  BlogQueryDto,
  GalleryQueryDto,
  ActivityQueryDto,
} from './content.types.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { JwtPayload } from '../auth/decorators/current-user.decorator.js';

// Setup uploads directory path
const uploadsDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer disk storage configuration
const multerStorage = diskStorage({
  destination: (_req: any, _file: any, cb: (error: Error | null, destination: string) => void) => {
    cb(null, uploadsDir);
  },
  filename: (_req: any, file: any, cb: (error: Error | null, filename: string) => void) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const sanitizedBase = path
      .basename(file.originalname, ext)
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '_');
    const uniqueFilename = `${Date.now()}-${sanitizedBase}${ext}`;
    cb(null, uniqueFilename);
  },
});

// Strictly whitelist safe raster image formats; reject SVG to eliminate Stored XSS attack vectors
const allowedMimeTypes = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
];

@Controller('content')
export class ContentController {
  constructor(private readonly contentService: ContentService) {}

  // ================= BLOG ENDPOINTS =================

  @Get('blog')
  getBlogPosts(
    @Query() query?: BlogQueryDto,
    @Res({ passthrough: true }) res?: Response,
  ) {
    const shouldInclude = query?.includeUnpublished === 'true' || query?.includeUnpublished === true;
    const isPrivateOrDraft = shouldInclude || query?.status === 'DRAFT' || query?.status === 'ALL';
    if (res) {
      if (isPrivateOrDraft) {
        res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
      } else {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      }
    }
    if (query?.page !== undefined || query?.limit !== undefined) {
      return this.contentService.getBlogPostsPaginated(query);
    }
    return this.contentService.getBlogPosts(shouldInclude);
  }

  @Get('blog/:id')
  @Header('Cache-Control', 'no-cache, no-store, must-revalidate')
  getBlogPostById(@Param('id') id: string) {
    return this.contentService.getBlogPostById(id);
  }

  @Post('blog')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPERADMIN')
  createBlogPost(@Body() dto: CreateBlogPostDto, @CurrentUser() user: JwtPayload) {
    return this.contentService.createBlogPost(dto, user);
  }

  @Put('blog/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPERADMIN')
  updateBlogPost(
    @Param('id') id: string,
    @Body() dto: UpdateBlogPostDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.contentService.updateBlogPost(id, dto, user);
  }

  @Patch('blog/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPERADMIN')
  patchBlogPost(
    @Param('id') id: string,
    @Body() dto: UpdateBlogPostDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.contentService.updateBlogPost(id, dto, user);
  }

  @Patch('blog/:id/publish')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPERADMIN')
  toggleBlogPublish(
    @Param('id') id: string,
    @Body() body: { isPublished: boolean },
    @CurrentUser() user: JwtPayload,
  ) {
    const isPublished = body?.isPublished;
    if (typeof isPublished !== 'boolean') {
      throw new BadRequestException('Field "isPublished" must be a boolean');
    }
    return this.contentService.setBlogPostPublishStatus(id, isPublished, user);
  }

  @Delete('blog/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPERADMIN')
  deleteBlogPost(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.contentService.deleteBlogPost(id, user);
  }

  // ================= GALLERY ENDPOINTS =================

  @Get('gallery')
  getGalleryItems(
    @Query() query?: GalleryQueryDto,
    @Res({ passthrough: true }) res?: Response,
  ) {
    const shouldInclude = query?.includeUnpublished === 'true' || query?.includeUnpublished === true;
    const isPrivateOrDraft = shouldInclude;
    if (res) {
      if (isPrivateOrDraft) {
        res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
      } else {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      }
    }
    if (query?.page !== undefined || query?.limit !== undefined) {
      return this.contentService.getGalleryItemsPaginated(query);
    }
    return this.contentService.getGalleryItems(shouldInclude);
  }

  @Get('gallery/:id')
  @Header('Cache-Control', 'no-cache, no-store, must-revalidate')
  getGalleryItemById(@Param('id') id: string) {
    return this.contentService.getGalleryItemById(id);
  }

  @Post('gallery')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPERADMIN')
  createGalleryItem(@Body() dto: CreateGalleryItemDto, @CurrentUser() user: JwtPayload) {
    return this.contentService.createGalleryItem(dto, user);
  }

  @Put('gallery/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPERADMIN')
  updateGalleryItem(
    @Param('id') id: string,
    @Body() dto: UpdateGalleryItemDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.contentService.updateGalleryItem(id, dto, user);
  }

  @Patch('gallery/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPERADMIN')
  patchGalleryItem(
    @Param('id') id: string,
    @Body() dto: UpdateGalleryItemDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.contentService.updateGalleryItem(id, dto, user);
  }

  @Patch('gallery/:id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPERADMIN')
  patchGalleryItemStatus(
    @Param('id') id: string,
    @Body() dto: UpdateGalleryItemDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.contentService.updateGalleryItem(id, dto, user);
  }

  @Patch('gallery/:id/publish')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPERADMIN')
  patchGalleryItemPublish(
    @Param('id') id: string,
    @Body() dto: UpdateGalleryItemDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.contentService.updateGalleryItem(id, dto, user);
  }

  @Delete('gallery/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPERADMIN')
  deleteGalleryItem(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.contentService.deleteGalleryItem(id, user);
  }

  // ================= IMAGE UPLOAD & SERVING =================

  @Post('upload')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPERADMIN')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: multerStorage,
      limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
      fileFilter: (req, file, cb) => {
        const mime = (file.mimetype || '').toLowerCase();
        if (mime === 'image/svg+xml') {
          return cb(
            new BadRequestException(
              'SVG image uploads are blocked for security (XSS protection). Please upload JPEG, PNG, or WebP images.',
            ),
            false,
          );
        }
        if (!allowedMimeTypes.includes(mime)) {
          return cb(
            new BadRequestException(
              `Invalid file type '${file.mimetype}'. Supported formats: JPEG, PNG, WebP, GIF.`,
            ),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  uploadImage(@UploadedFile() file: any, @CurrentUser() user: JwtPayload) {
    if (!file) {
      throw new BadRequestException('No image file provided in upload request');
    }

    const relativeUrl = `/api/content/uploads/${file.filename}`;

    this.contentService.logActivity(
      user,
      'GALLERY',
      file.filename,
      file.originalname,
      'UPLOAD_IMAGE',
      `Uploaded image "${file.originalname}" (${(file.size / 1024).toFixed(1)} KB)`,
      { filename: file.filename, size: file.size, mimetype: file.mimetype, url: relativeUrl },
    );

    return {
      success: true,
      filename: file.filename,
      originalName: file.originalname,
      size: file.size,
      mimetype: file.mimetype,
      url: relativeUrl,
    };
  }

  @Get('uploads/:filename')
  serveUploadedImage(@Param('filename') filename: string, @Res() res: Response) {
    // Sanitize filename to prevent directory traversal
    const safeFilename = path.basename(filename);
    const filePath = path.join(uploadsDir, safeFilename);

    if (!fs.existsSync(filePath)) {
      throw new NotFoundException(`Image '${safeFilename}' not found`);
    }

    const ext = path.extname(safeFilename).toLowerCase();
    const mimeTypes: Record<string, string> = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
      '.gif': 'image/gif',
    };

    const contentType = mimeTypes[ext] || 'application/octet-stream';
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return fs.createReadStream(filePath).pipe(res);
  }

  // ================= ADMIN ACTIVITY HISTORY =================

  @Get('activity')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPERADMIN')
  @Header('Cache-Control', 'private, no-cache, no-store, must-revalidate')
  getActivityHistory(@Query() query?: ActivityQueryDto) {
    return this.contentService.getActivityHistoryPaginated(query);
  }

  // ================= REVIEWS & FEEDBACK =================

  @Get('reviews/public')
  @Header('Cache-Control', 'no-cache, no-store, must-revalidate')
  getPublicReviews(@Query() query?: PublicReviewsQueryDto) {
    return this.contentService.getPublicReviews(query);
  }

  @Post('reviews')
  @Header('Cache-Control', 'no-store')
  submitReview(
    @Body() dto: CreateReviewDto,
    @CurrentUser() user?: JwtPayload,
  ) {
    return this.contentService.createReview(dto, user);
  }

  @Get('reviews/admin')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPERADMIN')
  @Header('Cache-Control', 'private, no-cache, no-store, must-revalidate')
  getAllReviewsForAdmin(
    @Query() query: AdminReviewsQueryDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.contentService.getAllReviewsAdmin(query, user);
  }

  @Patch('reviews/:id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPERADMIN')
  updateReviewStatus(
    @Param('id') id: string,
    @Body() dto: UpdateReviewStatusDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.contentService.updateReviewStatus(id, dto.status, user);
  }

  @Delete('reviews/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPERADMIN')
  deleteReview(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.contentService.deleteReview(id, user);
  }

}
