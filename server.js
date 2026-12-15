import { getFuelSummary } from "./fuel-data.js";

Bun.serve({
    port: Number(Bun.env.PORT || 3000),
    async fetch(request) {
        const { pathname } = new URL(request.url);

        if (request.method === "GET" && (pathname === "/api/fuel-summary" || pathname === "/fuel-summary.json")) {
            try {
                const summary = await getFuelSummary();
                return Response.json(summary);
            } catch (error) {
                console.error("Kütuseandmete laadimine ebaõnnestus:", error);
                return Response.json(
                    { error: error.message || "Kütuseandmete laadimine ebaõnnestus." },
                    { status: 502 }
                );
            }
        }

        if (request.method === "GET" && pathname === "/") {
            return new Response(Bun.file("index.html"), {
                headers: { "Content-Type": "text/html; charset=utf-8" }
            });
        }

        if (request.method === "GET" && pathname === "/script.js") {
            return new Response(Bun.file("script.js"), {
                headers: { "Content-Type": "text/javascript; charset=utf-8" }
            });
        }

        return new Response("Not found", { status: 404 });
    }
});

console.log(`Fuel calculator available at http://localhost:${Bun.env.PORT || 3000}`);
