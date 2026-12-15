import { getFuelSummary } from "./fuel-data.js";

const summary = await getFuelSummary();
await Bun.write("fuel-summary.json", `${JSON.stringify(summary, null, 2)}\n`);
console.log(`Updated fuel-summary.json at ${summary.updatedAt}`);
