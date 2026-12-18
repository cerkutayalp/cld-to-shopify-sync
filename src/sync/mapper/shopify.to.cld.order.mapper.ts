import { ShopifyOrder } from "../../shopify/Dto/ShopifyOrderResponse";
import { OrderPayload } from "../../cld/Dto/OrderPayload";

/**
 * Reduce a phone number to what CLD's validator accepts: digits with an
 * optional leading "+". "0171/123 45-67" -> "01711234567". Returns "" when
 * there are no digits at all.
 */
export function cleanPhone(raw: string | null | undefined): string {
  const trimmed = String(raw ?? "").trim();
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return "";
  return (trimmed.startsWith("+") ? "+" : "") + digits;
}

export function mapShopifyOrderToCldOrderPayload(
  order: ShopifyOrder,
  cartId: string,
  channel: string,
): OrderPayload {
  // ensure we only pass the first segment of the cartId
  const cleanCartId = cartId.split(";")[0];

  return {
    orderId: String(order.id),
    customerId: String(order.customer?.id || ""), // or 'guest'
    shippingAddress: {
      address: order.shipping_address?.address1,
      houseNumber: order.shipping_address?.address2 || "",
      postCode: order.shipping_address?.zip,
      city: order.shipping_address?.city,
      countryIso2: (order.shipping_address?.country_code).toUpperCase(),
    },
    clientInfo: {
      firstName: order.customer?.first_name,
      lastName: order.customer?.last_name,
      email: order.customer?.email,
      // CLD rejects an empty or oddly formatted phone with a 400, so use the
      // first one Shopify has that still holds digits once cleaned.
      phone:
        [
          order.customer?.phone,
          order.shipping_address?.phone,
          order.billing_address?.phone,
          order.phone,
        ]
          .map(cleanPhone)
          .find((phone) => phone !== "") ?? "",
      fax: "",
    },
    cartId: cleanCartId,
    channel: channel,
  };
}
