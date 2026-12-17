import type { APIRoute } from "astro";
import Stripe from "stripe";
import { sendEmail } from "../../utils/emails";
import { getOrderReference } from "../../utils/order-reference";
import { appendOrderRow } from "../../utils/sheet";

export const prerender = false;

const stripe = new Stripe(import.meta.env.STRIPE_SECRET_KEY);
const webhookSecret = import.meta.env.STRIPE_WEBHOOK_SECRET;

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });

const formatAmount = (amount: number, currency: string) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amount / 100);

export const POST: APIRoute = async ({ request }) => {
  if (!webhookSecret) {
    console.error("Missing STRIPE_WEBHOOK_SECRET configuration");
    return Response.json({ error: "Webhook is not configured" }, { status: 500 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return Response.json({ error: "Missing Stripe signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    const payload = await request.text();
    event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);
  } catch (error) {
    console.error("Invalid Stripe webhook signature:", error);
    return Response.json({ error: "Invalid webhook signature" }, { status: 400 });
  }

  if (
    event.type !== "checkout.session.completed" &&
    event.type !== "checkout.session.async_payment_succeeded"
  ) {
    return Response.json({ received: true });
  }

  console.info("Received Stripe Checkout event for order processing", {
    eventId: event.id,
    eventType: event.type,
    livemode: event.livemode,
  });

  try {
    const completedSession = event.data.object as Stripe.Checkout.Session;
    const session = await stripe.checkout.sessions.retrieve(completedSession.id, {
      expand: ["line_items.data.price.product"],
    });

    if (session.payment_status !== "paid") {
      return Response.json({ received: true, paid: false });
    }

    const currency = session.currency ?? "gbp";
    const orderReference = getOrderReference(
      session.client_reference_id,
      session.id,
    );
    const items = session.line_items?.data ?? [];
    let orderMetadata = { ...session.metadata };
    if (orderMetadata.order_recorded !== "true") {
      try {
        const orderItems = items
          .map((item) => `${item.description ?? "Store item"} × ${item.quantity ?? 1}`)
          .join("; ");
        await appendOrderRow(
          [
            orderReference,
            session.id,
            new Date(session.created * 1000).toISOString(),
            orderItems,
            formatAmount(session.amount_total ?? 0, currency),
            session.livemode ? "Live" : "Test",
          ],
          orderReference,
        );
        orderMetadata = { ...orderMetadata, order_recorded: "true" };
        await stripe.checkout.sessions.update(session.id, {
          metadata: orderMetadata,
        });
      } catch (error) {
        console.error(
          `Could not record order ${orderReference} in Google Sheets:`,
          error,
        );
      }
    }

    if (orderMetadata.order_confirmation_email_sent === "true") {
      return Response.json({ received: true, alreadySent: true });
    }

    const customerEmail = session.customer_details?.email ?? session.customer_email;
    if (!customerEmail) {
      console.error(`Paid Checkout Session ${session.id} has no customer email`);
      return Response.json({ received: true, emailSent: false });
    }

    const shippingAddress =
      session.shipping_details?.address ?? session.customer_details?.address;
    const shippingAddressLines = shippingAddress
      ? [
        shippingAddress.line1,
        shippingAddress.line2,
        shippingAddress.city,
        shippingAddress.state,
        shippingAddress.postal_code,
        shippingAddress.country,
      ].filter((line): line is string => Boolean(line))
      : [];
    const shippingName =
      session.shipping_details?.name ?? session.customer_details?.name;
    const shippingAddressHtml = shippingAddressLines.length
      ? `<p>${shippingName ? `${escapeHtml(shippingName)}<br>` : ""}${shippingAddressLines.map(escapeHtml).join("<br>")}</p>`
      : "<p>We couldn't retrieve a shipping address for your order. Please contact us if you need help.</p>";
    const itemRows = items
      .map((item) => {
        const name = escapeHtml(item.description ?? "Store item");
        const quantity = item.quantity ?? 1;
        const amount = formatAmount(item.amount_total ?? 0, currency);
        const product = item.price?.product;
        const imageUrl =
          typeof product === "object" &&
            product !== null &&
            !("deleted" in product)
            ? product.images.find((image) => image.startsWith("https://"))
            : undefined;
        const image = imageUrl
          ? `<img src="${escapeHtml(imageUrl)}" width="56" height="56" alt="" style="display:block;width:56px;height:56px;object-fit:cover;border-radius:6px">`
          : "";

        return `<tr><td style="padding:8px 12px 8px 0;border-bottom:1px solid #e5e7eb;vertical-align:middle">${image}</td><td style="padding:8px 0;border-bottom:1px solid #e5e7eb;vertical-align:middle">${name} × ${quantity}</td><td style="padding:8px 0;border-bottom:1px solid #e5e7eb;text-align:right;vertical-align:middle">${amount}</td></tr>`;
      })
      .join("");
    const total = formatAmount(session.amount_total ?? 0, currency);

    await sendEmail({
      to: customerEmail,
      subject: "Your We Make Kids Club order is confirmed",
      headers: { "Resend-Idempotency-Key": `order-confirmation/${session.id}` },
      html: `
        <div style="max-width:600px;margin:0 auto;font-family:Arial,sans-serif;color:#252525;line-height:1.6">
          <h1 style="color:#2c5f2d">Thank you for your order!</h1>
          <p>We've received your payment. Here are your order details:</p>
          <table style="width:100%;border-collapse:collapse">
            <thead><tr><th colspan="2" style="padding:8px 0;text-align:left">Item</th><th style="padding:8px 0;text-align:right">Amount</th></tr></thead>
            <tbody>${itemRows}</tbody>
            <tfoot><tr><th style="padding-top:12px;text-align:left">Total paid</th><th style="padding-top:12px;text-align:right">${total}</th></tr></tfoot>
          </table>
          <p>Thank you for supporting handmade, low-waste making.</p>
          <p>Additionally, I kindly ask you to review your email and shipping address below. If anything is missing or incorrect, please do not hesitate to notify me by contacting <a href="mailto:wemakekidsclub@gmail.com">wemakekidsclub@gmail.com</a>.</p>
          <h2 style="margin-top:24px;color:#2c5f2d">Shipping address</h2>
          ${shippingAddressHtml}
          <h2 style="margin-top:24px;color:#2c5f2d">Delivery</h2>
          <p>Free UK delivery. Orders are usually dispatched within 3–5 working days (Monday to Friday, excluding UK bank holidays). Estimated delivery is 2–4 working days after dispatch.</p>
          <p style="margin-top:24px">Your order number is <strong>${escapeHtml(orderReference)}</strong>.</p>
          <p>We'll be in touch with any updates about your order.</p>
          <p>We Make Kids Club</p>
        </div>
      `,
    });

    await stripe.checkout.sessions.update(session.id, {
      metadata: {
        ...orderMetadata,
        order_confirmation_email_sent: "true",
      },
    });

    return Response.json({ received: true, emailSent: true });
  } catch (error) {
    console.error("Stripe order confirmation failed:", error);
    return Response.json({ error: "Order confirmation failed" }, { status: 500 });
  }
};
