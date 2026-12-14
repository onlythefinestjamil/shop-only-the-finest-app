
import { parseFunctionInput } from "../../shared/functionInputs.ts";

Deno.serve(async (req) => {
  if (req.method !== "GET") return Response.json({ error: "Method not allowed" }, { status: 405 });
  try {
    const url = new URL(req.url);
    const parsed = parseFunctionInput("barcodeLookup", { barcode: url.searchParams.get("barcode") || "" });
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });

    const response = await fetch(`https://world.openfoodfacts.org/api/v2/product/${parsed.data.barcode}.json`, { signal: AbortSignal.timeout(10000) });
    const data = await response.json();

    if (!data.product) {
      return Response.json({ error: 'Product not found' }, { status: 404 });
    }

    const product = data.product;
    return Response.json({
      product: {
        id: product.code,
        title: product.product_name || 'Unknown Product',
        brand: product.brands || 'Unknown Brand',
        image: product.image_url || '',
        category: product.categories || 'Unknown',
        nutrition: product.nutriscore_grade || 'N/A'
      }
    });
  } catch (error) {
    console.error('Error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
