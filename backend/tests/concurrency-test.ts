
type OrderResponse = {
  success?: boolean;
  message?: string;
  order?: {
    id?: string;
    status?: string;
    totalAmount?: number;
    itemCount?: number;
  };
};

type TestResult = {
  customer: string;
  status?: number;
  body?: OrderResponse;
  error?: string;
};

const API_URL = "http://localhost:5000/api/orders";

const businessId = "3937724a-b16c-4e2f-b6c3-b166440e005b";
const productId = "ed4c5ca3-1e8c-4bd0-8aa3-2b3f366bd706";

async function placeOrder(
  token: string,
  customer: string,
): Promise<TestResult> {
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        businessId,
        items: [{ productId, quantity: 1 }],
        deliveryAddress: "Concurrency test address",
      }),
    });

    const body = (await response.json()) as OrderResponse;

    return {
      customer,
      status: response.status,
      body,
    };
  } catch (error: unknown) {
    return {
      customer,
      error: error instanceof Error ? error.message : "Unknown request error",
    };
  }
}

async function main(): Promise<void> {
  const tokenA = process.env.CUSTOMER_TOKEN_A;
  const tokenB = process.env.CUSTOMER_TOKEN_B;

  if (typeof tokenA !== "string" || tokenA.trim() === "") {
    throw new Error("CUSTOMER_TOKEN_A is missing.");
  }

  if (typeof tokenB !== "string" || tokenB.trim() === "") {
    throw new Error("CUSTOMER_TOKEN_B is missing.");
  }

  if (tokenA === tokenB) {
    throw new Error("Use two different customer access tokens.");
  }

  console.log("Starting parallel checkout test...");

  // Start both requests before waiting for either response.
  const results = await Promise.all([
    placeOrder(tokenA, "Customer A"),
    placeOrder(tokenB, "Customer B"),
  ]);

  // Never log access tokens or authorization headers.
  console.log(JSON.stringify(results, null, 2));

  const created = results.filter((result) => result.status === 201).length;
  const conflicts = results.filter((result) => result.status === 409).length;
  const unexpected = results.filter(
    (result) => result.status !== 201 && result.status !== 409,
  );

  console.log("\nConcurrency test summary:");
  console.log(`Successful orders: ${created}`);
  console.log(`Insufficient-stock responses: ${conflicts}`);

  if (created === 1 && conflicts === 1 && unexpected.length === 0) {
    console.log("PASS: exactly one checkout succeeded.");
  } else {
    console.error(
      "INCONCLUSIVE: unexpected responses. Inspect results and database state.",
    );
    process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  console.error(
    "Concurrency test failed:",
    error instanceof Error ? error.message : "Unknown error",
  );
  process.exitCode = 1;
});

export {};
