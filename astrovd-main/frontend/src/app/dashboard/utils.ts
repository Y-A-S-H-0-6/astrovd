import { PRODUCTS_CATALOG } from '@/data/products';

export const DEFAULT_GURUJI_MEET_LINK = 'https://meet.google.com/bef-dybz-ziu';

const LEGACY_INVALID_LINKS = new Set([
  'https://meet.google.com/zrg-vfdz-jky',
  'https://meet.google.com/meet/hui-smdn-gtp',
]);

export function formatGoogleMeetLink(bookingId?: string): string {
  if (bookingId && bookingId.trim().startsWith('http')) {
    const trimmed = bookingId.trim();
    if (!LEGACY_INVALID_LINKS.has(trimmed)) {
      return trimmed;
    }
  }
  return DEFAULT_GURUJI_MEET_LINK;
}

const LEGACY_PRODUCT_IMAGE_PATHS = new Set([
  '/products/prod-black-tourmaline.png',
  '/products/prod-pyrite.png',
  '/products/prod-tiger-eye-macro.jpg',
  '/products/prod-rose-quartz.png',
  '/products/prod-moonstone.png',
  '/products/prod-sulemani-hakik.png',
  '/products/tiger_eye.jpg',
  '/products/tiger_eye_bracelet.jpg',
]);

export function resolveProductImage(item: any): string {
  const itId = String(item?.productId || item?.product?.id || item?.id || '').toLowerCase().trim();
  const name = String(
    item?.product?.name ||
    item?.name ||
    item?.productName ||
    item?.title ||
    item?.product?.title ||
    ''
  ).toLowerCase().trim();

  // Match against live site catalog so updated site images (.webp, etc.) always show in dashboard
  const catalogMatch =
    (itId ? PRODUCTS_CATALOG.find((p) => p.id.toLowerCase() === itId) : undefined) ||
    (name
      ? PRODUCTS_CATALOG.find(
          (p) =>
            p.name.toLowerCase() === name ||
            name.includes(p.name.toLowerCase()) ||
            p.name.toLowerCase().includes(name)
        )
      : undefined);

  const direct =
    item?.product?.imageUrl ||
    item?.product?.image ||
    (Array.isArray(item?.product?.images) ? item.product.images[0] : null) ||
    item?.imageUrl ||
    item?.image ||
    item?.productImage ||
    (Array.isArray(item?.images) ? item.images[0] : null);

  if (
    direct &&
    typeof direct === 'string' &&
    (direct.startsWith('/') || direct.startsWith('http://') || direct.startsWith('https://')) &&
    !direct.includes('undefined')
  ) {
    if (catalogMatch?.image && LEGACY_PRODUCT_IMAGE_PATHS.has(direct)) {
      return catalogMatch.image;
    }
    return direct;
  }

  if (catalogMatch?.image) {
    return catalogMatch.image;
  }

  if (name.includes('tourmaline') || name.includes('black') || name.includes('nazar')) return '/products/black-tourmaline.webp';
  if (name.includes('pyrite') || name.includes('golden') || name.includes('wealth')) return '/products/golden-pyrite.webp';
  if (name.includes('tiger')) return '/products/04-golden-tiger-eye.webp';
  if (name.includes('rose') || name.includes('quartz') || name.includes('love')) return '/products/rose-quartz.webp';
  if (name.includes('aventurine') || name.includes('green') || name.includes('luck')) return '/products/prod-aventurine.png';
  if (name.includes('carnelian') || name.includes('fire')) return '/products/prod-carnelian.png';
  if (name.includes('moonstone')) return '/products/rainbow-moonstone.webp';
  if (name.includes('hakik') || name.includes('sulemani')) return '/products/sulemani-hakik.webp';
  if (name.includes('hematite')) return '/products/prod-hematite.png';
  if (name.includes('moss') || name.includes('agate')) return '/products/prod-moss-agate.png';
  if (name.includes('jasper') || name.includes('dalmation')) return '/products/prod-dalmation-jasper.png';
  if (name.includes('unakite')) return '/products/prod-unakite.png';
  if (name.includes('serpentine')) return '/products/prod-serpentine.png';
  if (name.includes('chalcedony')) return '/products/prod-yellow-chalcedony.png';
  if (name.includes('yantra') || name.includes('shree') || name.includes('copper')) return '/products/shree-yantra.jpg';
  if (name.includes('rudraksha') || name.includes('mala') || name.includes('mukhi')) return '/products/rudraksha-mala.jpg';
  return '/products/04-golden-tiger-eye.webp';
}

export const DEFAULT_SAMPLE_ORDERS: any[] = [];

export function getCombinedOrders(backendOrders: any[] = []): any[] {
  if (Array.isArray(backendOrders) && backendOrders.length > 0) {
    return backendOrders;
  }
  return [];
}

export function getCombinedBookings(backendBookings: any[] = []): any[] {
  if (!Array.isArray(backendBookings)) return [];
  return backendBookings
    .filter((b) => b && b.id !== '9ead962f-2896-4652-a8f9-2651723508fd')
    .map((b) => ({
      ...b,
      meetLink:
        b.meetLink && b.meetLink.startsWith('http')
          ? formatGoogleMeetLink(b.meetLink)
          : formatGoogleMeetLink(b.id || b._id || ''),
    }));
}
