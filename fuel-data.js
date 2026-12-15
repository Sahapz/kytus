const fuelPriceUrl = "https://xn--ktusehind-q9a.ee/";
const fuelTypes = {
    "95": {
        label: "95 bensiin",
        pattern: /Eesti keskmine 95 bensiini hind on\s*([\d]+(?:[.,]\d+)?)\s*€/i
    },
    "98": {
        label: "98 bensiin",
        pattern: /98 bensiin maksab keskmiselt\s*([\d]+(?:[.,]\d+)?)\s*€/i
    },
    diesel: {
        label: "Diisel",
        pattern: /Diisel maksab keskmiselt\s*([\d]+(?:[.,]\d+)?)\s*€/i
    }
};

function toPlainText(html) {
    return html
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;|&#160;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&euro;|&#8364;|&#x20ac;/gi, "€")
        .replace(/\s+/g, " ")
        .trim();
}

export async function getFuelSummary() {
    const response = await fetch(fuelPriceUrl, {
        headers: {
            Accept: "text/html,application/xhtml+xml",
            Referer: fuelPriceUrl,
            "User-Agent": "Mozilla/5.0"
        }
    });

    if (!response.ok) {
        throw new Error(`Kütusehinna päring ebaõnnestus (${response.status}).`);
    }

    const html = await response.text();
    const text = toPlainText(html);
    const averages = {};

    for (const [fuelType, fuel] of Object.entries(fuelTypes)) {
        const match = text.match(fuel.pattern);
        const price = match ? Number(match[1].replace(",", ".")) : NaN;
        if (!Number.isFinite(price) || price <= 0) {
            throw new Error(`${fuel.label} keskmist hinda ei leitud API vastusest.`);
        }
        averages[fuelType] = { label: fuel.label, price };
    }

    const stationMatch = html.match(
        /<p\b[^>]*>\s*Odavaim linnas\s*([^<]+)<\/p>[\s\S]*?<h2\b[^>]*>([\s\S]*?)<\/h2>\s*<p\b[^>]*>([\s\S]*?)<\/p>/i
    );
    if (!stationMatch) {
        throw new Error("Odavaima tankla asukohta ei leitud API vastusest.");
    }

    const stationStart = html.indexOf(stationMatch[0]);
    const sectionEnd = html.indexOf("</section>", stationStart);
    if (sectionEnd === -1) {
        throw new Error("Odavaima tankla andmeid ei leitud API vastusest.");
    }

    const stationSection = html.slice(stationStart, sectionEnd);
    const cheapestPrices = {};
    for (const cardMatch of stationSection.matchAll(/<div class="@container[^"]*"[^>]*>([\s\S]*?)<\/div>/g)) {
        const card = cardMatch[1];
        const typeMatch = card.match(/<span\b[^>]*>\s*(95|98|D)\s*<\/span>/i);
        const priceMatch = card.match(/<span class="block[^"]*">\s*([\d]+(?:[.,]\d+)?)\s*€/i);
        if (!typeMatch || !priceMatch) {
            continue;
        }

        const fuelType = typeMatch[1].toUpperCase() === "D" ? "diesel" : typeMatch[1];
        const updatedMatch = card.match(/<span class="mt-0\.5[^"]*">([\s\S]*?)<\/span>/i);
        const price = Number(priceMatch[1].replace(",", "."));
        if (Number.isFinite(price) && price > 0) {
            cheapestPrices[fuelType] = {
                price,
                updated: updatedMatch ? toPlainText(updatedMatch[1]) : ""
            };
        }
    }

    if (Object.keys(cheapestPrices).length === 0) {
        throw new Error("Odavaima tankla hindu ei leitud API vastusest.");
    }

    return {
        averages,
        cheapest: {
            city: toPlainText(stationMatch[1]),
            station: toPlainText(stationMatch[2]),
            address: toPlainText(stationMatch[3]),
            prices: cheapestPrices
        },
        sourceUrl: fuelPriceUrl,
        updatedAt: new Date().toISOString()
    };
}
