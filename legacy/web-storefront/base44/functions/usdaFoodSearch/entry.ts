
import { parseFunctionInput } from "../../shared/functionInputs.ts";

Deno.serve(async (req) => {
  if (req.method !== "GET") return Response.json({ error: "Method not allowed" }, { status: 405 });
  try {
    const token = Deno.env.get('USDA_API_KEY');
    if (!token) {
      return Response.json({ error: 'USDA API key not configured' }, { status: 500 });
    }

    const url = new URL(req.url);
    const parsed = parseFunctionInput("usdaFoodSearch", { q: url.searchParams.get("q") || "" });
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
    const query = parsed.data.q;

    const response = await fetch(`https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(query)}&api_key=${encodeURIComponent(token)}`, { signal: AbortSignal.timeout(10000) });
    const data = await response.json();

    const products = data.foods.map(food => ({
      id: food.fdcId,
      title: food.description,
      category: food.foodCategory || 'Unknown',
      confidence: 'high'
    }));

    return Response.json({ products });
  } catch (error) {
    console.error('Error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
