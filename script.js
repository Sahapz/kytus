const calculateButton = document.querySelector("#calculate");
const fuelTypeInput = document.querySelector("#fuelType");
const consumptionInput = document.querySelector("#consumption");
const distanceInput = document.querySelector("#distance");
const result = document.querySelector("#result");
const averageStatus = document.querySelector("#averageStatus");
const cheapestStatus = document.querySelector("#cheapestStatus");
const cheapestDetails = document.querySelector("#cheapestDetails");
const fuelTypeStorageKey = "fuelCalculator.fuelType";

try {
    const savedFuelType = localStorage.getItem(fuelTypeStorageKey);
    if ([...fuelTypeInput.options].some((option) => option.value === savedFuelType)) {
        fuelTypeInput.value = savedFuelType;
    }
} catch (error) {
    console.error("Kütuse tüübi laadimine localStorage'ist ebaõnnestus:", error);
}

fuelTypeInput.addEventListener("change", () => {
    try {
        localStorage.setItem(fuelTypeStorageKey, fuelTypeInput.value);
    } catch (error) {
        console.error("Kütuse tüübi salvestamine localStorage'i ebaõnnestus:", error);
    }
});

const averagePriceElements = {
    "95": document.querySelector("#average95"),
    "98": document.querySelector("#average98"),
    diesel: document.querySelector("#averageDiesel")
};

const cheapestPriceElements = {
    "95": {
        price: document.querySelector("#cheapest95"),
        updated: document.querySelector("#cheapest95Updated")
    },
    "98": {
        price: document.querySelector("#cheapest98"),
        updated: document.querySelector("#cheapest98Updated")
    },
    diesel: {
        price: document.querySelector("#cheapestDiesel"),
        updated: document.querySelector("#cheapestDieselUpdated")
    }
};

async function loadFuelSummary() {
    const response = await fetch("fuel-summary.json", { cache: "no-cache" });
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error || `Kütuseandmete laadimine ebaõnnestus (${response.status}).`);
    }

    return data;
}

function showFuelSummary(summary) {
    for (const [fuelType, element] of Object.entries(averagePriceElements)) {
        const average = summary.averages[fuelType];
        element.textContent = average ? `${average.price.toFixed(3)} €/l` : "Andmed puuduvad";
    }
    averageStatus.textContent = "Eesti keskmine hind";

    document.querySelector("#cheapestStation").textContent = summary.cheapest.station;
    document.querySelector("#cheapestAddress").textContent = summary.cheapest.address;
    document.querySelector("#cheapestCity").textContent = summary.cheapest.city;

    for (const [fuelType, elements] of Object.entries(cheapestPriceElements)) {
        const fuelPrice = summary.cheapest.prices[fuelType];
        elements.price.textContent = fuelPrice ? `${fuelPrice.price.toFixed(3)} €/l` : "Andmed puuduvad";
        elements.updated.textContent = fuelPrice ? fuelPrice.updated : "";
    }

    cheapestStatus.textContent = "Odavaim tankla allika esilehe näidatud linnas:";
    cheapestDetails.hidden = false;
}

async function refreshFuelSummary() {
    try {
        const summary = await loadFuelSummary();
        showFuelSummary(summary);
        return summary;
    } catch (error) {
        averageStatus.textContent = error.message;
        cheapestStatus.textContent = error.message;
        throw error;
    }
}

refreshFuelSummary().catch((error) => {
    console.error("Kütuseandmete kuvamine ebaõnnestus:", error);
});

calculateButton.addEventListener("click", async () => {
    const consumption = Number(consumptionInput.value);
    const distance = Number(distanceInput.value);

    if (!consumptionInput.value || !distanceInput.value || consumption <= 0 || distance < 0) {
        result.textContent = "Sisesta kütusekulu ja distants.";
        return;
    }

    calculateButton.disabled = true;
    result.textContent = "Laadin keskmist kütusehinda...";

    try {
        const summary = await refreshFuelSummary();
        const data = summary.averages[fuelTypeInput.value];

        if (!data || !Number.isFinite(data.price) || data.price <= 0) {
            throw new Error("Server tagastas vigase kütusehinna.");
        }

        const cost = (consumption * distance / 100) * data.price;
        result.textContent = `Sõidu kütusekulu: ${cost.toFixed(2)} €.`;
    } catch (error) {
        result.textContent = error instanceof TypeError
            ? "Kütuseandmeid ei saanud laadida. Proovi hiljem uuesti."
            : error.message;
    } finally {
        calculateButton.disabled = false;
    }
});