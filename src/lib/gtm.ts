/** Browser-only integration helper. Import from a Next.js client component.
 * No GTM/Pixel loader here: keep the existing GTM installation exactly once.
 * All prices must be major currency units, e.g. INR 499, not paise 49900.
 */

declare global {
  interface Window {
    dataLayer: any[];
    __ledoPurchases?: Set<string>;
    /** Set by the GTM loader in app/layout.tsx: loads GTM now if not yet loaded. */
    lvLoadGtm?: () => void;
  }
}

const events: Record<string, string | null> = {
  view_item: 'ViewContent',
  add_to_cart: 'AddToCart',
  view_cart: null,
  begin_checkout: 'InitiateCheckout',
  purchase: 'Purchase',
  remove_from_cart: 'RemoveFromCart' // Adding support for removal
};

const strings = ['affiliation', 'coupon', 'item_brand', 'item_category', 'item_category2', 'item_category3', 'item_category4', 'item_category5', 'item_list_id', 'item_list_name', 'item_variant', 'location_id'];

function amount(v: any, name: string): number {
  if (v === '' || v == null || typeof v === 'boolean') throw Error(name + ' is missing');
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) throw Error(name + ' must be a nonnegative number');
  return n;
}

function item(raw: any) {
  if (raw.item_id == null || String(raw.item_id).trim() === '') throw Error('item_id required for catalog matching');
  if (!raw.item_name) throw Error('item_name required by this implementation');

  const out: any = {
    item_id: String(raw.item_id),
    item_name: String(raw.item_name),
    price: amount(raw.price, 'price'),
    quantity: amount(raw.quantity ?? 1, 'quantity')
  };

  if (!Number.isInteger(out.quantity) || out.quantity < 1) throw Error('quantity must be a positive integer');

  strings.forEach(k => {
    if (raw[k] != null && raw[k] !== '') out[k] = String(raw[k]);
  });

  ['discount', 'index'].forEach(k => {
    if (raw[k] != null) out[k] = amount(raw[k], k);
  });

  return out;
}

function push(data: any) {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  // GTM v2 merges objects; clear prior cart/order/meta fields before each event.
  window.dataLayer.push({ ecommerce: null, meta: null });
  window.dataLayer.push(data);
  // A sale must reach Google/Meta even if the buyer closes the page quickly.
  if (data?.event === 'purchase') window.lvLoadGtm?.();
}

export function trackEcommerce(event: string, input: any) {
  if (typeof window === 'undefined') return false;
  if (!(event in events)) throw Error(`Unsupported ecommerce event: ${event}`);
  if (!/^[A-Z]{3}$/.test(input.currency || '')) throw Error('Use actual ISO 4217 currency');
  if (!Array.isArray(input.items)) throw Error('items must be an array');
  if (!input.items.length && event !== 'view_cart') throw Error('items cannot be empty');
  if (input.items.length > 200) throw Error('GA4 supports up to 200 items; resolve large orders explicitly');

  const items = input.items.map(item);
  const value = Math.round(items.reduce((sum: number, i: any) => sum + i.price * i.quantity, 0) * 100) / 100;
  const ecommerce: any = { currency: input.currency, value, items };

  if (input.coupon != null) ecommerce.coupon = String(input.coupon);

  let eventId = input.event_id || (window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`);

  if (event === 'purchase') {
    if (!input.transaction_id || !String(input.transaction_id).trim()) throw Error('purchase requires a stable transaction_id');
    ecommerce.transaction_id = String(input.transaction_id);
    ['tax', 'shipping'].forEach(k => { if (input[k] != null) ecommerce[k] = amount(input[k], k); });
    eventId = input.event_id || 'purchase:' + ecommerce.transaction_id;

    // Best-effort same-browser suppression, not a delivery acknowledgement.
    const key = 'ledo:purchase:' + ecommerce.transaction_id;
    if (window.__ledoPurchases?.has(key)) return false;
    try { if (window.localStorage.getItem(key)) return false; } catch (_) { }
    window.__ledoPurchases = window.__ledoPurchases || new Set();
    window.__ledoPurchases.add(key);
    try { window.localStorage.setItem(key, 'queued'); } catch (_) { }
  }

  const params = {
    currency: input.currency,
    value,
    content_ids: items.map((i: any) => i.item_id),
    content_type: 'product',
    contents: items.map((i: any) => ({ id: i.item_id, quantity: i.quantity, item_price: i.price })),
    content_name: items.map((i: any) => i.item_name).join(', '),
    content_category: [...new Set(items.map((i: any) => i.item_category).filter(Boolean))].join(', '),
    num_items: items.reduce((sum: number, i: any) => sum + i.quantity, 0)
  };

  push({
    event,
    ecommerce,
    meta: events[event] ? { event_name: events[event], event_id: eventId, parameters: params } : null,
    page_location: window.location.origin + window.location.pathname,
    page_title: document.title
  });

  return true;
}

/** Invoke once after each completed navigation and after the title is ready.
 * Supply the previous virtual URL as referrer on SPA navigation.
 * Remove any customer data from URLs/titles before supplying them.
 */
export function trackPageView({ location, title, referrer }: any = {}) {
  if (typeof window === 'undefined') return;
  const clean = (v: string) => { if (!v) return ''; try { const u = new URL(v, window.location.origin); return u.origin + u.pathname; } catch { return ''; } };

  push({
    event: 'virtual_page_view',
    page_location: clean(location || window.location.href),
    page_title: title ?? document.title,
    page_referrer: clean(referrer ?? document.referrer),
    meta: {
      event_name: 'PageView',
      event_id: window.crypto?.randomUUID?.() || String(Date.now()),
      parameters: {}
    }
  });
}

// ============================================================================
// WRAPPERS FOR OUR EXISTING COMPONENT CALLS
// ============================================================================

export const trackViewItem = (product: any) => {
  try {
    trackEcommerce('view_item', {
      currency: "INR",
      items: [{
        item_id: product._id || product.id,
        item_name: product.name,
        price: product.price,
        item_category: product.category?.name || product.category || 'Tea',
        item_brand: "Ledo Valley",
        quantity: 1
      }]
    });
  } catch (err) { console.error("GTM trackViewItem Error", err); }
};

export const trackAddToCart = (product: any, quantity: number = 1) => {
  try {
    trackEcommerce('add_to_cart', {
      currency: "INR",
      items: [{
        item_id: product.id || product._id || product.productId,
        item_name: product.name,
        price: product.price,
        item_category: product.category?.name || product.category || 'Tea',
        item_brand: "Ledo Valley",
        quantity: quantity
      }]
    });
  } catch (err) { console.error("GTM trackAddToCart Error", err); }
};

export const trackRemoveFromCart = (product: any, quantity: number = 1) => {
  try {
    trackEcommerce('remove_from_cart', {
      currency: "INR",
      items: [{
        item_id: product.id || product._id || product.productId,
        item_name: product.name,
        price: product.price,
        item_category: product.category?.name || product.category || 'Tea',
        item_brand: "Ledo Valley",
        quantity: quantity
      }]
    });
  } catch (err) { console.error("GTM trackRemoveFromCart Error", err); }
};

export const trackViewCart = (cartItems: any[], totalValue: number) => {
  try {
    trackEcommerce('view_cart', {
      currency: "INR",
      items: cartItems.map((item) => ({
        item_id: item.productId || item._id,
        item_name: item.name,
        price: item.price,
        item_brand: "Ledo Valley",
        quantity: item.quantity,
      }))
    });
  } catch (err) { console.error("GTM trackViewCart Error", err); }
};

export const trackBeginCheckout = (cartItems: any[], totalValue: number) => {
  if (!cartItems || cartItems.length === 0) return;
  try {
    trackEcommerce('begin_checkout', {
      currency: "INR",
      items: cartItems.map((item) => ({
        item_id: item.productId || item._id,
        item_name: item.name,
        price: item.price,
        item_brand: "Ledo Valley",
        quantity: item.quantity,
      }))
    });
  } catch (err) { console.error("GTM trackBeginCheckout Error", err); }
};

/*
 * Each order is reported as a sale only once in this browser: reloading or
 * reopening the "Payment successful" page used to send the same purchase to
 * Google / Meta again, inflating ad results.
 */
const PURCHASES_SENT_KEY = "lv_purchases_sent";
const purchaseAlreadySent = (id: string): boolean => {
  try {
    const sent: string[] = JSON.parse(localStorage.getItem(PURCHASES_SENT_KEY) || "[]");
    if (sent.includes(id)) return true;
    localStorage.setItem(PURCHASES_SENT_KEY, JSON.stringify([...sent, id].slice(-50)));
    return false;
  } catch {
    return false; // storage blocked: send it (as before)
  }
};

export const trackPurchase = (order: any) => {
  if (!order || !order.items || order.items.length === 0) return;
  const purchaseId = String(order.orderNumber || order._id || "");
  if (purchaseId && purchaseAlreadySent(purchaseId)) return;
  try {
    // Report what the customer actually paid for the tea: the sale price
    // (finalPrice, after any product discount) less their share of the
    // coupon. Shipping and tax are sent separately, as GA4/Meta expect.
    const itemsTotal = Number(order.itemsTotal) || order.items.reduce(
      (sum: number, i: any) => sum + (Number(i.finalPrice ?? i.price) || 0) * (Number(i.quantity) || 0), 0);
    const couponOff = Math.min(Number(order.discountAmount) || 0, itemsTotal);
    const keep = itemsTotal > 0 ? 1 - couponOff / itemsTotal : 1;
    trackEcommerce('purchase', {
      currency: "INR",
      transaction_id: order.orderNumber || order._id,
      tax: order.tax?.totalGst ?? order.gstAmount ?? 0,
      shipping: order.shippingAmount || 0,
      ...(order.coupon?.code ? { coupon: order.coupon.code } : {}),
      items: order.items.map((item: any) => {
        const listPrice = Number(item.price) || 0;
        const paid = Math.round((Number(item.finalPrice ?? item.price) || 0) * keep * 100) / 100;
        return {
          item_id: item.productId,
          item_name: item.productName,
          item_variant: item.weight ? `${item.weight.value}${item.weight.unit}` : undefined,
          price: paid,
          ...(listPrice > paid ? { discount: Math.round((listPrice - paid) * 100) / 100 } : {}),
          item_brand: "Ledo Valley",
          quantity: item.quantity,
        };
      })
    });
  } catch (err) { console.error("GTM trackPurchase Error", err); }
};

export const trackPurchaseFailed = (order: any, errorMsg?: string) => {
  if (!order || !order.items || order.items.length === 0) return;

  if (typeof window !== 'undefined') {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ ecommerce: null }); // Clear previous

    window.dataLayer.push({
      event: "purchase_failed",
      error_data: {
        error_code: "PAYMENT_FAILED",
        error_message: errorMsg || order.payment?.failureReason || "Payment failed or was declined",
        payment_gateway: "PayU",
        payment_method: "online"
      },
      ecommerce: {
        transaction_id: order.orderNumber || order._id || "",
        value: Number(order.grandTotal) || 0,
        currency: "INR",
        items: order.items.map((item: any, index: number) => ({
          item_id: String(item.productId || item.id),
          item_name: item.productName || item.name,
          item_brand: "Ledo Valley",
          item_category: "Tea",
          item_variant: "",
          price: Number(item.price),
          quantity: Number(item.quantity),
          index: index
        }))
      },
      fb_data: {
        content_type: "product",
        contents: order.items.map((item: any) => ({
          id: String(item.productId || item.id),
          quantity: Number(item.quantity),
          item_price: Number(item.price)
        })),
        content_ids: order.items.map((item: any) => String(item.productId || item.id)),
        num_items: order.items.reduce((total: number, i: any) => total + Number(i.quantity), 0),
        value: Number(order.grandTotal) || 0,
        currency: "INR"
      },
      user_data: {
        email: order.customer?.email ? order.customer.email.trim().toLowerCase() : "",
        phone: order.customer?.phone ? order.customer.phone.replace(/[^0-9+]/g, "") : "",
        first_name: order.customer?.firstName ? order.customer.firstName.trim().toLowerCase() : "",
        last_name: order.customer?.lastName ? order.customer.lastName.trim().toLowerCase() : ""
      }
    });
  }
};
