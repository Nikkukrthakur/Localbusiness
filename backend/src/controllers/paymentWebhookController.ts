import { Request, Response } from "express";
import { createHmac, timingSafeEqual } from "crypto";
import { supabase } from "../config/supabase";
import { razorpay } from "../config/razorpay";

interface GatewayPayment {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
  captured?: boolean;
}

interface GatewayOrder {
  id: string;
  amount: number;
  currency: string;
  status: string;
}

// interface WebhookPayload {
//   event: string;
//   payment?: {
//     entity?: GatewayPayment;
//   };
//   order?: {
//     entity?: {
//       id?: string;
//     };
//   };
// }

interface WebhookPayload {
  event: string;

  payload?: {
    payment?: {
      entity?: GatewayPayment;
    };

    order?: {
      entity?: {
        id?: string;
      };
    };
  };
}

const verifyWebhookSignature = (
  rawBody: Buffer,
  signature: string,
  secret: string,
): boolean => {
  try {
    // Razorpay HMAC-SHA256 signatures contain exactly 64 hexadecimal characters.
    if (!/^[a-f0-9]{64}$/i.test(signature)) {
      console.error("Invalid Razorpay webhook signature format");
      return false;
    }

    const expected = createHmac("sha256", secret).update(rawBody).digest();

    const received = Buffer.from(signature, "hex");

    return (
      received.length === expected.length && timingSafeEqual(received, expected)
    );
  } catch {
    return false;
  }
};

const getGatewayPayment = async (
  paymentId: string,
): Promise<GatewayPayment> => {
  return (await razorpay.payments.fetch(
    paymentId,
  )) as unknown as GatewayPayment;
};

const getGatewayOrder = async (orderId: string): Promise<GatewayOrder> => {
  return (await razorpay.orders.fetch(orderId)) as unknown as GatewayOrder;
};

const findLocalPayment = async (orderId: string) => {
  const { data, error } = await supabase
    .from("payments")
    .select(
      "id, razorpay_order_id, razorpay_payment_id, amount_paise, currency, status, customer_id",
    )
    .eq("razorpay_order_id", orderId)
    .maybeSingle();

  if (error) {
    console.error("Local payment lookup failed:", error.message);
    throw new Error("Unable to retrieve LocalLink payment");
  }

  if (!data) {
    throw new Error("LocalLink payment not found");
  }

  return data;
};

const validateGatewayPayment = async (
  paymentId: string,
  expectedOrderId: string,
  expectedAmount: number,
  expectedCurrency: string,
  expectedStatus: "captured" | "failed",
) => {
  const payment = await getGatewayPayment(paymentId);

  if (
    payment.id !== paymentId ||
    payment.order_id !== expectedOrderId ||
    payment.amount !== expectedAmount ||
    payment.currency !== expectedCurrency ||
    payment.status !== expectedStatus
  ) {
    throw new Error("Razorpay payment verification failed");
  }

  if (expectedStatus === "captured" && payment.captured !== true) {
    throw new Error("Razorpay payment is not captured");
  }

  return payment;
};

// --------------------------------------------------
// 1. PROCESS SUCCESSFUL PAYMENT
// --------------------------------------------------

const processCapturedPayment = async (gatewayPayment: GatewayPayment) => {
  if (
    !gatewayPayment.id ||
    !gatewayPayment.order_id ||
    !Number.isSafeInteger(gatewayPayment.amount)
  ) {
    throw new Error("Invalid captured payment details");
  }

  const localPayment = await findLocalPayment(gatewayPayment.order_id);

  // Verify the captured payment directly with Razorpay first.
  await validateGatewayPayment(
    gatewayPayment.id,
    localPayment.razorpay_order_id,
    Number(localPayment.amount_paise),
    localPayment.currency,
    "captured",
  );

  // Safely handle duplicate webhook events.
  if (
    localPayment.status === "refund_pending" ||
    localPayment.status === "paid"
  ) {
    if (localPayment.razorpay_payment_id !== gatewayPayment.id) {
      throw new Error("Razorpay payment ID does not match LocalLink payment");
    }

    console.log("Payment already handled:", {
      localPaymentId: localPayment.id,
      razorpayPaymentId: gatewayPayment.id,
      status: localPayment.status,
    });

    return;
  }

  // Finalize payment and commit inventory reservations atomically.
  const { data, error } = await supabase.rpc("finalize_payment_success_v1", {
    p_payment_id: localPayment.id,
    p_razorpay_payment_id: gatewayPayment.id,
  });

  if (error) {
    console.error("Payment finalization failed:", error.message);
    throw new Error("Unable to finalize captured payment");
  }

  if (data?.refund_required === true) {
    console.error(
      "REFUND REQUIRED: Payment captured but inventory unavailable",
      {
        localPaymentId: localPayment.id,
        razorpayPaymentId: gatewayPayment.id,
      },
    );

    return;
  }

  if (data?.success !== true) {
    throw new Error("Payment finalization was unsuccessful");
  }

  console.log("LocalLink payment finalized:", localPayment.id);
};

// --------------------------------------------------
// 2. PROCESS FAILED PAYMENT ATTEMPT
// --------------------------------------------------

const processFailedPayment = async (gatewayPayment: GatewayPayment) => {
  if (
    !gatewayPayment.id ||
    !gatewayPayment.order_id ||
    !Number.isSafeInteger(gatewayPayment.amount)
  ) {
    throw new Error("Invalid failed payment details");
  }

  const localPayment = await findLocalPayment(gatewayPayment.order_id);

  // Verify the failed attempt directly with Razorpay.
  await validateGatewayPayment(
    gatewayPayment.id,
    localPayment.razorpay_order_id,
    Number(localPayment.amount_paise),
    localPayment.currency,
    "failed",
  );

  // IMPORTANT:
  // A failed payment attempt does not mean the entire checkout failed.
  // Customer may retry using the same Razorpay Order.
  // Preserve inventory reservations.
  // Do not call release_payment_reservations_v1 here.

  console.log("Razorpay payment attempt failed:", {
    localLinkPaymentId: localPayment.id,
    razorpayPaymentId: gatewayPayment.id,
    checkoutStatus: localPayment.status,
    inventoryReservationsPreserved: true,
  });
};

// --------------------------------------------------
// 3. PROCESS PAID RAZORPAY ORDER
// --------------------------------------------------

const processPaidOrder = async (orderId: string) => {
  const order = await getGatewayOrder(orderId);

  if (order.id !== orderId || order.status !== "paid") {
    throw new Error("Razorpay order is not paid");
  }

  const localPayment = await findLocalPayment(orderId);

  if (
    order.amount !== Number(localPayment.amount_paise) ||
    order.currency !== localPayment.currency
  ) {
    throw new Error("Razorpay order amount or currency mismatch");
  }

  // Retrieve payments associated with this Razorpay Order.
  const result = await razorpay.orders.fetchPayments(orderId);

  const response = result as unknown as {
    items?: GatewayPayment[];
  };

  const capturedPayment = response.items?.find(
    (payment) => payment.status === "captured" && payment.order_id === orderId,
  );

  if (!capturedPayment) {
    throw new Error("No captured payment found for paid order");
  }

  await processCapturedPayment(capturedPayment);
};

// --------------------------------------------------
// 4. RAZORPAY WEBHOOK HANDLER
// --------------------------------------------------

export const handleRazorpayWebhook = async (req: Request, res: Response) => {
  console.log("[RAZORPAY WEBHOOK] Incoming request:", {
    method: req.method,
    path: req.path,
    hasRawBody: Buffer.isBuffer(req.body),
    bodyLength: Buffer.isBuffer(req.body) ? req.body.length : 0,
    hasSignature: typeof req.headers["x-razorpay-signature"] === "string",
    hasEventId: typeof req.headers["x-razorpay-event-id"] === "string",
  });

  let eventId: string | undefined;
  let eventClaimed = false;

  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (!secret) {
      console.error("RAZORPAY_WEBHOOK_SECRET is missing");

      return res.status(500).json({
        success: false,
        message: "Webhook configuration error",
      });
    }

    // Ensure original raw request body is available.
    if (!Buffer.isBuffer(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Invalid webhook request body",
      });
    }

    const rawBody: Buffer = req.body;

    // Read Razorpay signature and event ID.
    const signature = req.headers["x-razorpay-signature"];
    const receivedEventId = req.headers["x-razorpay-event-id"];

    if (
      typeof signature !== "string" ||
      typeof receivedEventId !== "string" ||
      receivedEventId.trim().length === 0 ||
      receivedEventId.length > 255
    ) {
      return res.status(400).json({
        success: false,
        message: "Missing webhook signature or event ID",
      });
    }

    // Verify signature before trusting the payload.
    if (!verifyWebhookSignature(rawBody, signature, secret)) {
      console.error("Invalid Razorpay webhook signature");

      return res.status(401).json({
        success: false,
        message: "Invalid webhook signature",
      });
    }

    // Parse verified raw JSON.
    let payload: WebhookPayload;

    try {
      payload = JSON.parse(rawBody.toString("utf8"));
    } catch {
      return res.status(400).json({
        success: false,
        message: "Invalid webhook JSON",
      });
    }

    if (
      !payload ||
      typeof payload !== "object" ||
      Array.isArray(payload) ||
      typeof payload.event !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid webhook event payload",
      });
    }

    const eventType = payload.event;
    eventId = receivedEventId.trim();

    // --------------------------------------------------
    // Claim webhook event atomically.
    // --------------------------------------------------

    const { data: claim, error: claimError } = await supabase.rpc(
      "claim_razorpay_webhook_event_v1",
      {
        p_event_id: eventId,
        p_event_type: eventType,
        p_payload: payload,
      },
    );

    if (claimError || claim?.success !== true) {
      console.error("Webhook event claim failed:", claimError?.message);

      return res.status(503).json({
        success: false,
        message: "Unable to claim webhook event",
      });
    }

    // Handle duplicate or currently processing events.
    if (claim.should_process !== true) {
      if (claim.reason === "already_processed") {
        return res.status(200).json({
          success: true,
          message: "Event already processed",
        });
      }

      // Ask Razorpay to retry later.
      return res.status(503).json({
        success: false,
        message: "Webhook event requires retry or reconciliation",
      });
    }

    eventClaimed = true;

    // --------------------------------------------------
    // Process supported Razorpay events.
    // --------------------------------------------------

    switch (eventType) {
      case "payment.captured": {
        const payment = payload.payload?.payment?.entity;

        if (!payment) {
          throw new Error("Captured payment entity missing");
        }

        await processCapturedPayment(payment);
        break;
      }

      case "payment.failed": {
        const payment = payload.payload?.payment?.entity;

        if (!payment) {
          throw new Error("Failed payment entity missing");
        }

        await processFailedPayment(payment);
        break;
      }

      case "order.paid": {
        const orderId = payload.payload?.order?.entity?.id;

        if (typeof orderId !== "string") {
          throw new Error("Paid order ID missing");
        }

        await processPaidOrder(orderId);
        break;
      }

      default: {
        console.log("Ignoring unsupported Razorpay event:", eventType);
      }
    }

    // --------------------------------------------------
    // Mark event completed.
    // --------------------------------------------------

    const { data: completed, error: completeError } = await supabase.rpc(
      "complete_razorpay_webhook_event_v1",
      {
        p_event_id: eventId,
      },
    );

    if (completeError || completed?.success !== true) {
      throw new Error("Unable to complete webhook event");
    }

    return res.status(200).json({
      success: true,
      message: "Webhook processed",
    });
  } catch (error) {
    console.error("Razorpay webhook processing error:", error);

    // Record failure so the event can be retried.
    if (eventId && eventClaimed) {
      const message =
        error instanceof Error
          ? error.message
          : "Unknown webhook processing error";

      try {
        const { error: failError } = await supabase.rpc(
          "fail_razorpay_webhook_event_v1",
          {
            p_event_id: eventId,
            p_error: message.slice(0, 2000),
          },
        );

        if (failError) {
          console.error("Unable to record webhook failure:", failError.message);
        }
      } catch (failureError) {
        console.error("Webhook failure recording exception:", failureError);
      }
    }

    return res.status(500).json({
      success: false,
      message: "Webhook processing failed",
    });
  }
};
