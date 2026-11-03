
const productId = "9485c00c-0c5d-47d1-bf60-507fbd6aeb6a";

const token = process.env.SELLER_ACCESS_TOKEN;

if (!token) {
  throw new Error(
    "Missing SELLER_ACCESS_TOKEN environment variable",
  );
}

async function testDescriptionLength(): Promise<void> {
  const description = "A".repeat(5000);

  const response = await fetch(
    `http://localhost:5000/api/products/${productId}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ description }),
    },
  );

  console.log("Description length:", description.length);
  console.log("HTTP status:", response.status);
  console.log("Response:", await response.text());
}

testDescriptionLength().catch((error: unknown) => {
  console.error("Test request failed:", error);
  process.exitCode = 1;
});

export {};