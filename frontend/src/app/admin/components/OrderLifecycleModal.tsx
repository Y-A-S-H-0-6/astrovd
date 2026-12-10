import React, { useState, useEffect } from 'react';
import { useScrollLock } from '../../../lib/scrollLock';
import {
  Package,
  User as UserIcon,
  Phone,
  Mail,
  MapPin,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
  Copy,
  Check,
  CreditCard,
  Truck,
  Wallet,
  Settings,
  Calendar,
  Trash2,
  Eye,
} from 'lucide-react';
import { getFulfillmentStatusInfo, getPaymentStatusInfo } from './AdminOrdersTab';
import { resolveProductImage } from '../../dashboard/utils';

interface OrderLifecycleModalProps {
  activeOrder: any | null;
  orderStatusNotes: string;
  setOrderStatusNotes: (s: string) => void;
  orderStatusError: string | null;
  orderStatusUpdating: boolean;
  onTransitionOrderStatus: (status: string, extraData?: { courierName?: string; trackingNumber?: string }) => void;
  onClose: () => void;
  onDeleteOrder?: (order: any) => void;
}

export default function OrderLifecycleModal({
  activeOrder,
  orderStatusNotes,
  setOrderStatusNotes,
  orderStatusError,
  orderStatusUpdating,
  onTransitionOrderStatus,
  onClose,
  onDeleteOrder,
}: OrderLifecycleModalProps) {
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [courierNameInput, setCourierNameInput] = useState<string>('');
  const [trackingNumberInput, setTrackingNumberInput] = useState<string>('');
  const [shippingInputError, setShippingInputError] = useState<string | null>(null);
  const [inspectedProduct, setInspectedProduct] = useState<any | null>(null);

  // Synchronize courier fields whenever activeOrder changes
  useEffect(() => {
    if (activeOrder) {
      setCourierNameInput(
        activeOrder.courierName ||
          activeOrder.shippingAddress?.courierName ||
          activeOrder.shippingAddress?.courier ||
          '',
      );
      setTrackingNumberInput(
        activeOrder.trackingNumber ||
          activeOrder.shippingAddress?.trackingNumber ||
          activeOrder.shippingAddress?.awbNumber ||
          '',
      );
      setShippingInputError(null);
      setInspectedProduct(null);
    }
  }, [activeOrder]);

  // Lock body scroll and prevent background scroll chaining
  useScrollLock(Boolean(activeOrder));

  useEffect(() => {
    if (!activeOrder) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeOrder, onClose]);

  if (!activeOrder) return null;

  const fulfillment = getFulfillmentStatusInfo(activeOrder.status);
  const payment = getPaymentStatusInfo(
    activeOrder.paymentStatus || activeOrder.shippingAddress?.paymentStatus,
    activeOrder.status,
    activeOrder.isDemoOrder,
  );

  const handleCopy = (text: string) => {
    if (!text) return;
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
    } else {
      try {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      } catch (err) {}
    }
    setCopiedText(text);
    setTimeout(() => setCopiedText((prev) => (prev === text ? null : prev)), 2000);
  };

  const formatRupee = (val: number | string | undefined) => {
    const num = typeof val === 'number' ? val : Number(String(val || 0).replace(/[^0-9.]/g, '')) || 0;
    return `₹${num.toLocaleString('en-IN')}`;
  };

  const orderRef = activeOrder.orderReference || (activeOrder.id ? `#ORD-${activeOrder.id.slice(0, 8).toUpperCase()}` : '#ORD-N/A');
  const itemsCount = activeOrder.itemCount || activeOrder.items?.reduce((s: number, i: any) => s + (i.quantity || 1), 0) || 1;
  const subtotal = activeOrder.items?.reduce((sum: number, it: any) => sum + ((it.purchasePrice || it.price || 0) * (it.quantity || 1)), 0) || activeOrder.totalAmount;

  const recipientName = activeOrder.shippingAddress?.recipient || activeOrder.customer?.name || 'Aarav Sharma';
  const recipientEmail = activeOrder.customer?.email || 'celestial@universe.com';
  const recipientPhone = activeOrder.shippingAddress?.phone || activeOrder.customer?.phone || '+919876543210';

  const placedDate = activeOrder.createdAt
    ? new Date(activeOrder.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Nov 18, 2026';

  const paymentMethodText =
    activeOrder.paymentMethod === 'COD' || activeOrder.paymentMethod === 'cash_on_delivery'
      ? 'Cash on Delivery'
      : activeOrder.paymentMethod === 'WALLET'
      ? 'Spiritual Wallet'
      : activeOrder.paymentMethod === 'upi' || activeOrder.paymentMethod === 'UPI'
      ? 'UPI Payment'
      : 'Demo Online Payment';

  const itemsToRender =
    activeOrder.items && activeOrder.items.length > 0
      ? activeOrder.items
      : [
          {
            productName: activeOrder.productName || 'Tiger Eye Bracelet',
            productCategory: 'wealth',
            labCertified: true,
            quantity: activeOrder.itemCount || 1,
            lineTotal: activeOrder.totalAmount || 1299,
            image: '/products/prod-tiger-eye-macro.jpg',
          },
        ];

  const isTerminalState = activeOrder.status === 'DELIVERED' || activeOrder.status === 'CANCELLED';

  // Compute stage count and title matching reference
  const getStageCountLabel = (status: string) => {
    const s = (status || '').toUpperCase();
    switch (s) {
      case 'PENDING':
      case 'PENDING_PAYMENT':
      case 'ORDER_PLACED':
        return 'Stage 1/5: Order Placed';
      case 'CONFIRMED':
        return 'Stage 2/5: Order Confirmed';
      case 'PROCESSING':
        return 'Stage 3/5: Preparing & Packaging';
      case 'PACKED':
        return 'Stage 3/5: Ready for Dispatch';
      case 'SHIPPED':
        return 'Stage 4/5: Shipped & In Transit';
      case 'OUT_FOR_DELIVERY':
        return 'Stage 4/5: Out for Delivery';
      case 'DELIVERED':
        return 'Stage 5/5: Order Delivered';
      case 'CANCELLED':
        return 'Order Cancelled';
      default:
        return 'Stage 2/5: Order Confirmed';
    }
  };

  const isPaymentPaid = payment.label.toLowerCase().includes('paid') && !payment.label.toLowerCase().includes('unpaid');

  return (
    <div
      data-lenis-prevent="true"
      onWheel={(e) => e.stopPropagation()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto overscroll-contain modal-backdrop-contain animate-fadeIn font-['Manrope',sans-serif]"
    >
      {/* Modal Dialog Container - Full-width white/ivory modal with rounded corners, NO gold/yellow borders */}
      <div className="relative w-full max-w-4xl max-h-[calc(100dvh-24px)] flex flex-col rounded-3xl bg-[#FAF8F5] border border-[#E7E2E0] shadow-2xl overflow-hidden text-[#29252A]">
        
        {/* 1. Header - Deep Burgundy Bar with White Semibold Title, Ref ID, Placed Date & Close Button */}
        <div className="px-5 sm:px-6 py-4 bg-[#64143B] text-white flex items-center justify-between shrink-0 shadow-xs">
          <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
            {/* Terracotta/Burgundy rounded badge with Package Icon */}
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 text-white flex items-center justify-center shrink-0">
              <Package className="w-5 h-5 text-white stroke-[1.75]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[20px] sm:text-[22px] font-semibold text-white tracking-tight leading-tight truncate">
                Order Fulfillment &amp; Lifecycle
              </h2>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[13px] text-white/90 font-mono tracking-wide">Ref: {orderRef}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(orderRef)}
                  className="text-white/80 hover:text-white transition-colors cursor-pointer p-0.5"
                  title="Copy Order Reference"
                >
                  {copiedText === orderRef ? (
                    <Check className="w-3.5 h-3.5 text-emerald-300 stroke-[2.5]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 stroke-[1.75]" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <div className="flex items-center gap-1.5 text-xs sm:text-[13px] text-white/90 font-medium">
              <Calendar className="w-3.5 h-3.5 text-white/80 stroke-[1.75]" />
              <span>Placed {placedDate}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              title="Close modal (Esc)"
              aria-label="Close"
            >
              <X className="w-4 h-4 stroke-[2]" />
            </button>
          </div>
        </div>

        {/* Modal Body - Arranged in exact order with warm gray borders (#E7E2E0) & soft spacing */}
        <div
          data-lenis-prevent="true"
          className="p-3.5 sm:p-5 overflow-y-auto overscroll-contain modal-scroll-container space-y-3 flex-1"
        >
          {/* Submission / Status Error Banner */}
          {orderStatusError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2 shadow-2xs">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{orderStatusError}</span>
            </div>
          )}

          {/* 2. Three Summary Cards: Final Total, Payment Status, Items */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Card 1: Final Total */}
            <div className="p-3 sm:p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-xs flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-[#FAF0EB] border border-[#F5DDD2] text-[#C65A32] flex items-center justify-center shrink-0">
                <Wallet className="w-4 h-4 stroke-[1.75]" />
              </div>
              <div className="min-w-0">
                <span className="text-[12px] sm:text-[13px] font-normal text-[#77727A] block leading-tight">
                  Final Total
                </span>
                <span className="text-[18px] sm:text-[20px] font-semibold text-[#64143B] tracking-tight block truncate leading-tight mt-0.5">
                  {formatRupee(activeOrder.totalAmount)}
                </span>
              </div>
            </div>

            {/* Card 2: Payment Status */}
            <div className="p-3 sm:p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-xs flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-[#FAF0EB] border border-[#F5DDD2] text-[#C65A32] flex items-center justify-center shrink-0">
                <CreditCard className="w-4 h-4 stroke-[1.75]" />
              </div>
              <div className="min-w-0">
                <span className="text-[12px] sm:text-[13px] font-normal text-[#77727A] block leading-tight">
                  Payment Status
                </span>
                <span className="text-[15px] sm:text-[16px] font-semibold text-[#29252A] flex items-center gap-1.5 truncate leading-tight mt-0.5">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      isPaymentPaid ? 'bg-[#23815B]' : 'bg-[#23815B]' // Matches reference positive status dot
                    }`}
                  />
                  <span>{payment.label}</span>
                </span>
              </div>
            </div>

            {/* Card 3: Items */}
            <div className="p-3 sm:p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-xs flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-[#FAF0EB] border border-[#F5DDD2] text-[#C65A32] flex items-center justify-center shrink-0">
                <Package className="w-4 h-4 stroke-[1.75]" />
              </div>
              <div className="min-w-0">
                <span className="text-[12px] sm:text-[13px] font-normal text-[#77727A] block leading-tight">
                  Items
                </span>
                <span className="text-[15px] sm:text-[16px] font-semibold text-[#29252A] block truncate leading-tight mt-0.5">
                  {itemsCount} {itemsCount === 1 ? 'unit' : 'units'}
                </span>
              </div>
            </div>
          </div>

          {/* 3. One Horizontal Row: Subtotal, Shipping & Consecration, Payment Method */}
          <div className="py-3 px-4 sm:px-6 rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 sm:divide-x sm:divide-[#E7E2E0]">
            {/* Subtotal */}
            <div className="text-left sm:pr-4">
              <span className="text-[12px] font-normal text-[#77727A] block">Subtotal</span>
              <span className="text-[17px] sm:text-[18px] font-semibold text-[#64143B] tracking-tight block mt-0.5">
                {formatRupee(subtotal)}
              </span>
            </div>

            {/* Shipping & Consecration */}
            <div className="text-left sm:px-4">
              <div className="flex items-center gap-1.5 text-[12px] font-normal text-[#77727A]">
                <Truck className="w-3.5 h-3.5 text-[#23815B] stroke-[1.75] shrink-0" />
                <span>Shipping &amp; Consecration</span>
              </div>
              <span className="text-[15px] sm:text-[16px] font-semibold text-[#23815B] block mt-0.5">
                Free Delivery
              </span>
            </div>

            {/* Payment Method */}
            <div className="text-left sm:pl-4">
              <div className="flex items-center gap-1.5 text-[12px] font-normal text-[#77727A]">
                <CreditCard className="w-3.5 h-3.5 text-[#77727A] stroke-[1.75] shrink-0" />
                <span>Payment Method</span>
              </div>
              <span className="text-[15px] sm:text-[16px] font-semibold text-[#29252A] block mt-0.5">
                {paymentMethodText}
              </span>
            </div>
          </div>

          {/* 4. Customer & Attendee Information (Customer details on Left, Delivery Address on Right) */}
          <div className="p-4 sm:p-4.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-xs space-y-3">
            <div className="flex items-center gap-1.5 pb-2 border-b border-[#E7E2E0]/70">
              <UserIcon className="w-3.5 h-3.5 text-[#C65A32] stroke-[2] shrink-0" />
              <span className="text-[11px] sm:text-[12px] font-semibold text-[#64143B] uppercase tracking-wider">
                CUSTOMER &amp; ATTENDEE INFORMATION
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:divide-x sm:divide-[#E7E2E0]">
              {/* Left Side: Customer Details */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#FAF0EB] border border-[#F5DDD2] text-[#C65A32] font-semibold text-sm flex items-center justify-center shrink-0">
                    {(recipientName || 'A').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[15px] sm:text-[16px] font-semibold text-[#29252A] leading-tight truncate">
                      {recipientName}
                    </p>
                    <span className="text-[11px] text-[#77727A] font-normal block mt-0.5">
                      Verified Customer
                    </span>
                  </div>
                </div>

                <div className="space-y-1 pl-12">
                  <p className="text-[#77727A] flex items-center gap-1.5 text-[12px]">
                    <Mail className="w-3.5 h-3.5 text-[#77727A] stroke-[1.75] shrink-0" />
                    <span className="truncate">{recipientEmail}</span>
                  </p>
                  <p className="text-[#77727A] flex items-center gap-1.5 text-[12px]">
                    <Phone className="w-3.5 h-3.5 text-[#77727A] stroke-[1.75] shrink-0" />
                    <span>{recipientPhone}</span>
                  </p>
                </div>
              </div>

              {/* Right Side: Delivery Address */}
              <div className="sm:pl-4 space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] sm:text-[12px] font-semibold text-[#64143B] uppercase tracking-wider">
                  <MapPin className="w-3.5 h-3.5 text-[#C65A32] stroke-[2] shrink-0" />
                  <span>DELIVERY ADDRESS</span>
                </div>
                <p className="text-[#29252A] text-[12px] sm:text-[13px] leading-relaxed pt-0.5">
                  {activeOrder.shippingAddress?.addressLine || activeOrder.shippingAddress?.street || 'Ghat Road, Dashashwamedh'}
                  <br />
                  {activeOrder.shippingAddress?.city ? `${activeOrder.shippingAddress.city}, ` : 'Varanasi, '}
                  {activeOrder.shippingAddress?.state ? `${activeOrder.shippingAddress.state} - ` : 'Uttar Pradesh - '}
                  <span className="font-semibold text-[#29252A]">
                    {activeOrder.shippingAddress?.pincode || activeOrder.shippingAddress?.postalCode || '221001'}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* 5. Ordered Products (Product details on left, Qty & Price aligned on right) */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-xs space-y-2">
            <div className="flex items-center justify-between pb-2 border-b border-[#E7E2E0]/70">
              <div className="flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-[#C65A32] stroke-[2] shrink-0" />
                <span className="text-[14px] sm:text-[15px] font-semibold text-[#64143B]">
                  Ordered Products ({itemsCount})
                </span>
              </div>
              <span className="text-[11px] text-[#77727A] font-normal flex items-center gap-1">
                <Eye className="w-3.5 h-3.5 text-[#77727A] stroke-[1.75]" />
                <span>Hover to inspect details</span>
              </span>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {itemsToRender.map((item: any, idx: number) => {
                const itemImg = resolveProductImage(item);
                const itemTitle = item.productName || item.product?.name || 'Tiger Eye Bracelet';
                const itemCategory = item.productCategory || item.product?.categoryLabel || item.product?.category || 'wealth';
                const isCertified = item.labCertified || item.product?.labCertified !== false;
                const itemQty = item.quantity || 1;
                const itemPrice =
                  item.lineTotal ||
                  (item.purchasePrice || item.price || 0) * itemQty ||
                  activeOrder.totalAmount ||
                  1299;

                return (
                  <div
                    key={idx}
                    onMouseEnter={() => setInspectedProduct(item)}
                    onMouseLeave={() => setInspectedProduct(null)}
                    className="flex items-center justify-between gap-3 p-2 rounded-xl hover:bg-[#FAF8F6] border border-transparent hover:border-[#E7E2E0] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Product Thumbnail */}
                      <div className="w-12 h-12 rounded-xl bg-[#FAF8F6] border border-[#E7E2E0] flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
                        {itemImg ? (
                          <img
                            src={itemImg}
                            alt={itemTitle}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = '/products/prod-tiger-eye-macro.jpg';
                            }}
                          />
                        ) : (
                          <Package className="w-5 h-5 text-[#77727A]" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="text-[14px] sm:text-[15px] font-semibold text-[#29252A] truncate leading-tight" title={itemTitle}>
                          {itemTitle}
                        </p>
                        <p className="text-[11px] text-[#77727A] truncate mt-0.5">
                          {itemCategory}
                          {isCertified && ' • Certified'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <span className="text-[13px] text-[#77727A] font-medium">Qty: {itemQty}</span>
                      <span className="text-[16px] sm:text-[17px] font-semibold text-[#64143B] tracking-tight">
                        {formatRupee(itemPrice)}
                      </span>
                      <Eye className="w-3.5 h-3.5 text-[#77727A] hover:text-[#C65A32] cursor-pointer" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Optional AWB Consignment Strip if dispatched */}
          {(activeOrder.courierName ||
            activeOrder.trackingNumber ||
            activeOrder.shippingAddress?.courierName ||
            activeOrder.shippingAddress?.trackingNumber) && (
            <div className="p-2.5 sm:p-3 rounded-2xl bg-[#FAF0EB] border border-[#F5DDD2] flex items-center justify-between gap-3 text-xs shadow-2xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#FFFDF9] text-[#C65A32] flex items-center justify-center shrink-0 border border-[#F5DDD2]">
                  <Truck className="w-4 h-4 stroke-[1.75]" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-[#C65A32] uppercase tracking-wider block leading-tight">
                    Courier Consignment / AWB
                  </span>
                  <span className="text-xs font-semibold text-[#29252A] block truncate mt-0.5">
                    {activeOrder.courierName || activeOrder.shippingAddress?.courierName || 'Sacred Express'}
                    {' • '}
                    <span className="font-mono font-medium text-[#64143B]">
                      {activeOrder.trackingNumber || activeOrder.shippingAddress?.trackingNumber}
                    </span>
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    activeOrder.trackingNumber || activeOrder.shippingAddress?.trackingNumber || '',
                  )
                }
                className="px-2.5 py-1 rounded-lg bg-[#FFFDF9] border border-[#E7E2E0] text-[#64143B] text-[11px] font-semibold hover:bg-[#FAF8F6] flex items-center gap-1 cursor-pointer transition-colors shrink-0 shadow-2xs"
              >
                {copiedText ===
                (activeOrder.trackingNumber || activeOrder.shippingAddress?.trackingNumber) ? (
                  <Check className="w-3 h-3 text-emerald-600 stroke-[2.5]" />
                ) : (
                  <Copy className="w-3 h-3 stroke-[1.75]" />
                )}
                <span>Copy AWB</span>
              </button>
            </div>
          )}

          {/* 6. Fulfillment Lifecycle Stage, Current Status, Stage Count, Remarks Field & Action Buttons */}
          <div className="p-4 sm:p-4.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <Settings className="w-4 h-4 text-[#C65A32] stroke-[1.75]" />
                <span className="text-[14px] sm:text-[15px] font-semibold text-[#64143B]">
                  Fulfillment Lifecycle Stage
                </span>
                {/* Sage Green Pill for Status matching reference */}
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#E4F4EC] text-[#23815B] flex items-center gap-1.5 border border-[#CDE8D5]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#23815B]" />
                  <span>{fulfillment.label}</span>
                </span>
              </div>
              <span className="text-[12px] font-normal text-[#77727A]">
                {getStageCountLabel(activeOrder.status)}
              </span>
            </div>

            {/* Courier & Tracking Inputs if status is PACKED to allow shipping */}
            {activeOrder.status === 'PACKED' && (
              <div className="p-3 rounded-xl bg-[#FAF0EB] border border-[#F5DDD2] space-y-2">
                <div className="flex items-center gap-1.5 text-[#64143B] font-semibold text-xs">
                  <Truck className="w-3.5 h-3.5 text-[#C65A32] stroke-[1.75] shrink-0" />
                  <span>Courier &amp; Tracking / AWB Information (Required for Dispatch)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-semibold text-[#77727A] block mb-0.5">
                      Courier Service Name *
                    </label>
                    <input
                      type="text"
                      value={courierNameInput}
                      onChange={(e) => {
                        setCourierNameInput(e.target.value);
                        setShippingInputError(null);
                      }}
                      placeholder="e.g. BlueDart Express, Delhivery, DTDC"
                      className="w-full px-3 py-1.5 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] shadow-2xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-[#77727A] block mb-0.5">
                      Tracking / AWB Number *
                    </label>
                    <input
                      type="text"
                      value={trackingNumberInput}
                      onChange={(e) => {
                        setTrackingNumberInput(e.target.value);
                        setShippingInputError(null);
                      }}
                      placeholder="e.g. BD-99482019"
                      className="w-full px-3 py-1.5 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs font-mono text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] shadow-2xs"
                    />
                  </div>
                </div>
                {shippingInputError && (
                  <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 text-rose-600 shrink-0" />
                    <span>{shippingInputError}</span>
                  </p>
                )}
              </div>
            )}

            {/* Optional Remarks Input with placeholder matching reference */}
            {!isTerminalState && (
              <input
                type="text"
                value={orderStatusNotes}
                onChange={(e) => setOrderStatusNotes(e.target.value)}
                placeholder="Add optional fulfillment remarks..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
              />
            )}

            {/* Action Buttons Row matching exact colors, buttons, and placement */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
              {/* Left Action Buttons (Teal for Next Stage, Red for Cancel Order) */}
              <div className="flex items-center gap-2.5 flex-wrap">
                {/* Stage 1: Order Placed -> Accept & Confirm */}
                {(activeOrder.status === 'PENDING' ||
                  activeOrder.status === 'PENDING_PAYMENT' ||
                  activeOrder.status === 'ORDER_PLACED') && (
                  <button
                    type="button"
                    disabled={orderStatusUpdating}
                    onClick={() => onTransitionOrderStatus('CONFIRMED')}
                    className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] active:scale-[0.98] text-white font-semibold text-xs sm:text-[13px] shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all"
                  >
                    {orderStatusUpdating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5 stroke-[2]" />}
                    <span>Accept &amp; Confirm Order</span>
                  </button>
                )}

                {/* Stage 2: Confirmed -> Start Product Preparing & Packaging */}
                {activeOrder.status === 'CONFIRMED' && (
                  <button
                    type="button"
                    disabled={orderStatusUpdating}
                    onClick={() => onTransitionOrderStatus('PROCESSING')}
                    className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] active:scale-[0.98] text-white font-semibold text-xs sm:text-[13px] shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all"
                  >
                    {orderStatusUpdating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Settings className="w-3.5 h-3.5 stroke-[1.75]" />}
                    <span>Start Product Preparing &amp; Packaging</span>
                  </button>
                )}

                {/* Stage 3: Processing -> Mark Packing Complete */}
                {activeOrder.status === 'PROCESSING' && (
                  <button
                    type="button"
                    disabled={orderStatusUpdating}
                    onClick={() => onTransitionOrderStatus('PACKED')}
                    className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] active:scale-[0.98] text-white font-semibold text-xs sm:text-[13px] shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all"
                  >
                    {orderStatusUpdating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Package className="w-3.5 h-3.5 stroke-[1.75]" />}
                    <span>Mark Packing Complete</span>
                  </button>
                )}

                {/* Stage 4: Packed -> Dispatch & Ship */}
                {activeOrder.status === 'PACKED' && (
                  <button
                    type="button"
                    disabled={orderStatusUpdating}
                    onClick={() => {
                      if (!courierNameInput.trim() || !trackingNumberInput.trim()) {
                        setShippingInputError('Courier service partner and tracking/AWB number are required before dispatching.');
                        return;
                      }
                      setShippingInputError(null);
                      onTransitionOrderStatus('SHIPPED', {
                        courierName: courierNameInput.trim(),
                        trackingNumber: trackingNumberInput.trim(),
                      });
                    }}
                    className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] active:scale-[0.98] text-white font-semibold text-xs sm:text-[13px] shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all"
                  >
                    {orderStatusUpdating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Truck className="w-3.5 h-3.5 stroke-[1.75]" />}
                    <span>Dispatch &amp; Ship Order</span>
                  </button>
                )}

                {/* Stage 5: Shipped -> Out for Delivery */}
                {activeOrder.status === 'SHIPPED' && (
                  <button
                    type="button"
                    disabled={orderStatusUpdating}
                    onClick={() => onTransitionOrderStatus('OUT_FOR_DELIVERY')}
                    className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] active:scale-[0.98] text-white font-semibold text-xs sm:text-[13px] shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all"
                  >
                    {orderStatusUpdating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Truck className="w-3.5 h-3.5 stroke-[1.75]" />}
                    <span>Mark Out for Delivery</span>
                  </button>
                )}

                {/* Stage 6: Out for Delivery -> Mark Delivered */}
                {activeOrder.status === 'OUT_FOR_DELIVERY' && (
                  <button
                    type="button"
                    disabled={orderStatusUpdating}
                    onClick={() => onTransitionOrderStatus('DELIVERED')}
                    className="px-4 py-2 rounded-xl bg-[#23815B] hover:bg-[#1C6849] active:scale-[0.98] text-white font-semibold text-xs sm:text-[13px] shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all"
                  >
                    {orderStatusUpdating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5 stroke-[2]" />}
                    <span>Mark as Delivered to Customer</span>
                  </button>
                )}

                {/* Terminal State: Delivered */}
                {activeOrder.status === 'DELIVERED' && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#E4F4EC] text-[#23815B] text-xs font-semibold border border-[#CDE8D5]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#23815B] stroke-[2]" />
                    <span>Order Completed &amp; Delivered</span>
                  </span>
                )}

                {/* Terminal State: Cancelled */}
                {activeOrder.status === 'CANCELLED' && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#F3F1EF] text-[#77727A] text-xs font-semibold border border-[#E7E2E0]">
                    <X className="w-3.5 h-3.5 text-[#77727A] stroke-[2]" />
                    <span>Order Cancelled &amp; Stock Restored</span>
                  </span>
                )}
              </div>

              {/* Right Action Buttons (Pale Red for Delete Order, Neutral Gray for Close) */}
              <div className="flex items-center gap-2.5 shrink-0 sm:ml-auto">
                {onDeleteOrder && (
                  <button
                    type="button"
                    onClick={() => onDeleteOrder(activeOrder)}
                    className="px-4 py-2 rounded-xl bg-[#FEE2E2] hover:bg-[#FCD2D2] text-[#B91C1C] text-xs sm:text-[13px] font-semibold border border-[#FECACA] shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
                    title="Delete this order record"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-[#B91C1C] stroke-[1.75]" />
                    <span>Delete Order</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2 rounded-xl bg-[#F3F1EF] hover:bg-[#EAE7E4] text-[#4A454D] text-xs sm:text-[13px] font-semibold border border-[#E7E2E0] shadow-2xs transition-all cursor-pointer active:scale-95"
                >
                  Close
                </button>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
