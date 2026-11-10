import { Response } from "express";
import { randomUUID } from "crypto";
import { AuthenticatedRequest } from "../middleware/authMiddleware";
import { supabase } from "../config/supabase";
import { razorpay, razorpayPublicKeyId } from "../config/razorpay";

interface CheckoutItem {
  productId: string;
  quantity: number;
}

interface CheckoutRequestBody {
  items: CheckoutItem[];
  deliveryAddress: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const sendError = (res: Response, status: number, message: string) => {
  return res.status(status).json({
    success: false,
    message,
  });
};

const getExistingCheckout = async (paymentId: string, customerId: string) => {
  const { data, error } = await supabase
    .from("payments")
    .select(
      "id, customer_id, amount_paise, currency, status, razorpay_order_id, expires_at",
    )
    .eq("id", paymentId)
    .eq("customer_id", customerId)
    .maybeSingle();

  if (error || !data) {
    throw new Error("Unable to retrieve checkout payment");
  }

  return data;
};

const sendExistingCheckout = (
  res: Response,
  payment: Awaited<ReturnType<typeof getExistingCheckout>>,
) => {
  if (
    !payment.razorpay_order_id ||
    payment.status !== "pending" ||
    new Date(payment.expires_at).getTime() <= Date.now()
  ) {
    return sendError(
      res,
      409,
      "Checkout is no longer payable. Start a new checkout.",
    );
  }

  return res.status(200).json({
    success: true,
    existingCheckout: true,
    paymentId: payment.id,
    razorpayOrderId: payment.razorpay_order_id,
    razorpayKeyId: razorpayPublicKeyId,
    amount: Number(payment.amount_paise),
    currency: payment.currency,
    expiresAt: payment.expires_at,
  });
};

export const createCheckout = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    // 1. Verify authenticated user.
    const customerId = req.userId;

    if (!customerId) {
      return sendError(res, 401, "Authentication required");
    }

    // 2. Verify customer role.
    const { data: customer, error: customerError } = await supabase
      .from("users")
      .select("id, role")
      .eq("id", customerId)
      .maybeSingle();

    if (customerError) {
      console.error("Customer lookup failed:", customerError.message);
      return sendError(res, 500, "Unable to verify customer account");
    }

    if (!customer || customer.role !== "customer") {
      return sendError(res, 403, "Only customer accounts can create checkout");
    }

    // 3. Validate idempotency key.
    const idempotencyKey = req.headers["x-idempotency-key"];

    if (
      typeof idempotencyKey !== "string" ||
      idempotencyKey.length < 16 ||
      idempotencyKey.length > 128
    ) {
      return sendError(
        res,
        400,
        "A valid X-Idempotency-Key header is required",
      );
    }

    // 4. Validate request body.
    const body = req.body as CheckoutRequestBody;

    if (
      !body ||
      !Array.isArray(body.items) ||
      body.items.length < 1 ||
      body.items.length > 50
    ) {
      return sendError(
        res,
        400,
        "Checkout must contain between 1 and 50 products",
      );
    }

    if (
      typeof body.deliveryAddress !== "string" ||
      body.deliveryAddress.trim().length < 1 ||
      body.deliveryAddress.trim().length > 1000
    ) {
      return sendError(res, 400, "Invalid delivery address");
    }

    const productIds = new Set<string>();

    for (const item of body.items) {
      if (
        !item ||
        typeof item !== "object" ||
        typeof item.productId !== "string" ||
        !UUID_REGEX.test(item.productId) ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 1000000
      ) {
        return sendError(res, 400, "Invalid checkout item");
      }

      const normalizedId = item.productId.toLowerCase();

      if (productIds.has(normalizedId)) {
        return sendError(res, 400, "Duplicate products are not allowed");
      }

      productIds.add(normalizedId);
    }

    // 5. Create or retrieve LocalLink checkout atomically.
    const { data: checkout, error: checkoutError } = await supabase.rpc(
      "create_multi_seller_checkout_v1",
      {
        p_customer_id: customerId,
        p_idempotency_key: idempotencyKey,
        p_items: body.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        p_delivery_address: body.deliveryAddress.trim(),
      },
    );

    if (checkoutError) {
      console.error("Checkout RPC failed:", checkoutError.message);

      const message = checkoutError.message || "";

      if (
        message.includes("Insufficient stock") ||
        message.includes("Product or inventory not found")
      ) {
        return sendError(
          res,
          409,
          "One or more products are no longer available",
        );
      }

      if (message.includes("different checkout")) {
        return sendError(
          res,
          409,
          "This idempotency key was already used for another checkout",
        );
      }

      return sendError(res, 400, "Unable to create checkout");
    }

    if (
      !checkout ||
      checkout.success !== true ||
      typeof checkout.paymentId !== "string"
    ) {
      console.error("Unexpected checkout RPC response:", checkout);
      return sendError(res, 500, "Invalid checkout response");
    }

    // 6. Retrieve payment belonging to this customer.
    const payment = await getExistingCheckout(checkout.paymentId, customerId);

    // 7. Return an existing valid Razorpay Order on safe retries.
    if (payment.razorpay_order_id) {
      return sendExistingCheckout(res, payment);
    }

    if (
      payment.status !== "creating" ||
      new Date(payment.expires_at).getTime() <= Date.now()
    ) {
      return sendError(
        res,
        409,
        "This checkout cannot be reused. Start a new checkout.",
      );
    }

    const amountPaise = Number(payment.amount_paise);

    if (
      !Number.isSafeInteger(amountPaise) ||
      amountPaise <= 0 ||
      payment.currency !== "INR"
    ) {
      console.error("Invalid payment amount or currency:", payment.id);
      return sendError(res, 500, "Invalid payment configuration");
    }

    // 8. Atomically claim Razorpay Order creation.
    const attemptToken = randomUUID();

    const { data: claim, error: claimError } = await supabase.rpc(
      "claim_razorpay_order_creation_v1",
      {
        p_payment_id: payment.id,
        p_attempt_token: attemptToken,
      },
    );

    if (claimError) {
      console.error("Order creation claim failed:", claimError.message);

      return sendError(
        res,
        503,
        "Unable to start payment creation. Please retry shortly.",
      );
    }

    if (claim?.success !== true || claim?.claimed !== true) {
      const refreshedPayment = await getExistingCheckout(
        payment.id,
        customerId,
      );

      if (refreshedPayment.razorpay_order_id) {
        return sendExistingCheckout(res, refreshedPayment);
      }

      console.error("Razorpay Order creation was not claimed:", {
        paymentId: payment.id,
        reason: claim?.reason,
      });

      return sendError(
        res,
        503,
        "Payment creation is already in progress or requires reconciliation. Please do not retry payment yet.",
      );
    }

    // 9. Create Razorpay Order using database-calculated amount.
    let razorpayOrder;

    try {
      razorpayOrder = await razorpay.orders.create({
        amount: amountPaise,
        currency: payment.currency,
        receipt: `ll_${payment.id.replace(/-/g, "").slice(0, 24)}`,
        notes: {
          localLinkPaymentId: payment.id,
          customerId,
        },
      });
    } catch (gatewayError: unknown) {
      // The SDK may throw a non-Error object.
      // Capture gateway diagnostics without exposing them to the client.
      const gateway = gatewayError as {
        name?: string;
        message?: string;
        statusCode?: number;
        error?: {
          code?: string;
          description?: string;
          reason?: string;
          source?: string;
          step?: string;
        };
        response?: {
          status?: number;
          data?: unknown;
        };
      };

      console.error("Razorpay Order creation failed - diagnostic details:", {
        paymentId: payment.id,
        errorName: gateway?.name,
        errorMessage: gateway?.message,
        statusCode: gateway?.statusCode,
        gatewayError: gateway?.error,
        responseStatus: gateway?.response?.status,
        responseData: gateway?.response?.data,
      });

      // Do not release inventory or reset the creation lock.
      // Razorpay may have created the Order before a timeout occurred.
      return sendError(
        res,
        503,
        "Payment creation could not be confirmed. Please do not retry. Reconciliation is required.",
      );
    }

    // 10. Validate Razorpay Order response.
    if (
      !razorpayOrder.id ||
      razorpayOrder.amount !== amountPaise ||
      razorpayOrder.currency !== payment.currency
    ) {
      console.error("Razorpay Order response mismatch:", {
        paymentId: payment.id,
        razorpayOrderId: razorpayOrder.id,
      });

      return sendError(
        res,
        503,
        "Payment Order requires reconciliation. Please do not retry.",
      );
    }

    // 11. Save Razorpay Order using the original claim token.
    const { data: completed, error: completionError } = await supabase.rpc(
      "complete_razorpay_order_creation_v1",
      {
        p_payment_id: payment.id,
        p_attempt_token: attemptToken,
        p_razorpay_order_id: razorpayOrder.id,
      },
    );

    if (completionError || completed?.success !== true) {
      console.error("Gateway Order created but database completion failed:", {
        paymentId: payment.id,
        razorpayOrderId: razorpayOrder.id,
        error: completionError?.message,
      });

      return sendError(
        res,
        503,
        "Payment Order is being reconciled. Please do not retry payment.",
      );
    }

    // 12. Return checkout details.
    return res.status(201).json({
      success: true,
      existingCheckout: false,
      paymentId: payment.id,
      razorpayOrderId: razorpayOrder.id,
      razorpayKeyId: razorpayPublicKeyId,
      amount: amountPaise,
      currency: payment.currency,
      expiresAt: payment.expires_at,
      orders: checkout.orders,
    });
  } catch (error) {
    console.error("Create checkout error:", error);

    return sendError(res, 500, "Unable to create payment checkout");
  }
};

export const getPaymentStatus = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    const customerId = req.userId;
    const paymentId = req.params.paymentId;

    if (!customerId) {
      return sendError(res, 401, "Authentication required");
    }

    if (typeof paymentId !== "string" || !UUID_REGEX.test(paymentId)) {
      return sendError(res, 400, "Invalid payment ID");
    }

    const { data: payment, error } = await supabase
      .from("payments")
      .select("id, status, amount_paise, currency, expires_at")
      .eq("id", paymentId)
      .eq("customer_id", customerId)
      .maybeSingle();

    if (error) {
      console.error("Payment status lookup failed:", error.message);

      return sendError(res, 500, "Unable to retrieve payment status");
    }

    if (!payment) {
      return sendError(res, 404, "Payment not found");
    }

    return res.status(200).json({
      success: true,
      paymentId: payment.id,
      status: payment.status,
      paid: payment.status === "paid",
      amount: Number(payment.amount_paise),
      currency: payment.currency,
      expiresAt: payment.expires_at,
    });
  } catch (error) {
    console.error("Get payment status error:", error);

    return sendError(res, 500, "Unable to retrieve payment status");
  }
};
