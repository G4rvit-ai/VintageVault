const vehicles = {
  mercedes: [
    { id: "300e", name: "300E", anchorYear: 1990, reference: 24800, trend: 4.2, transmission: "automatic" },
    { id: "500e", name: "500E", anchorYear: 1992, reference: 86500, trend: 7.1, transmission: "automatic" },
    { id: "sl300", name: "300 SL", anchorYear: 1991, reference: 31500, trend: 3.5, transmission: "automatic" },
  ],
  porsche: [
    { id: "964", name: "911 Carrera (964)", anchorYear: 1991, reference: 92500, trend: 5.8, transmission: "manual" },
    { id: "911sc", name: "911 SC", anchorYear: 1982, reference: 68500, trend: 2.7, transmission: "manual" },
    { id: "944", name: "944 Turbo", anchorYear: 1988, reference: 38500, trend: 4.6, transmission: "manual" },
  ],
  bmw: [
    { id: "e30m3", name: "M3 (E30)", anchorYear: 1990, reference: 112000, trend: 6.4, transmission: "manual" },
    { id: "e30325", name: "325i (E30)", anchorYear: 1989, reference: 23500, trend: 3.1, transmission: "manual" },
    { id: "e24m6", name: "M6 (E24)", anchorYear: 1988, reference: 51000, trend: 3.9, transmission: "manual" },
  ],
  jaguar: [
    { id: "etype", name: "E-Type Series 1", anchorYear: 1966, reference: 178000, trend: 4.9, transmission: "manual" },
    { id: "xjs", name: "XJS V12", anchorYear: 1989, reference: 28500, trend: 2.2, transmission: "automatic" },
    { id: "xk150", name: "XK150", anchorYear: 1958, reference: 112000, trend: 3.8, transmission: "manual" },
  ],
};

const makes = {
  mercedes: "Mercedes-Benz",
  porsche: "Porsche",
  bmw: "BMW",
  jaguar: "Jaguar",
};

const conditionFactors = {
  concours: 1.26,
  excellent: 1,
  good: 0.82,
  driver: 0.65,
  project: 0.42,
};

const originalityFactors = {
  original: 1.08,
  restored: 1,
  modified: 0.88,
};

const form = document.querySelector("#valuation-form");
const makeInput = document.querySelector("#make");
const modelInput = document.querySelector("#model");
const yearInput = document.querySelector("#year");
const mileageInput = document.querySelector("#mileage");
const conditionInput = document.querySelector("#condition");
const transmissionInput = document.querySelector("#transmission");
const originalityInput = document.querySelector("#originality");
const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

function getSelectedVehicle() {
  return vehicles[makeInput.value].find((vehicle) => vehicle.id === modelInput.value);
}

function populateModels() {
  const options = vehicles[makeInput.value];
  modelInput.replaceChildren(
    ...options.map((vehicle) => {
      const option = document.createElement("option");
      option.value = vehicle.id;
      option.textContent = vehicle.name;
      return option;
    }),
  );
  yearInput.value = options[0].anchorYear;
  transmissionInput.value = options[0].transmission;
  updateValuation();
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function getEstimate(vehicle) {
  const year = Number(yearInput.value);
  const mileage = Number(mileageInput.value);
  const condition = conditionInput.value;
  const originality = originalityInput.value;
  const transmission = transmissionInput.value;
  const yearFactor = clamp(1 + (year - vehicle.anchorYear) * 0.014, 0.58, 1.45);
  const mileageFactor = clamp(1.3 - mileage / 250000, 0.62, 1.3);
  const conditionFactor = conditionFactors[condition];
  const originalityFactor = originalityFactors[originality];
  const transmissionFactor = transmission === "manual" && vehicle.transmission === "automatic"
    ? 0.94
    : transmission === "automatic" && vehicle.transmission === "manual"
      ? 0.9
      : 1;
  const value = Math.round(
    vehicle.reference * yearFactor * mileageFactor * conditionFactor * originalityFactor * transmissionFactor / 100
  ) * 100;
  const confidence = year > vehicle.anchorYear - 20 && year < vehicle.anchorYear + 15
    ? condition === "excellent" || condition === "good" ? 70 : 61
    : 49;
  const spread = Math.round(value * (1 - confidence / 100) * 0.5);

  return { value, low: value - spread, high: value + spread, confidence };
}

function formatCompact(value) {
  return `$${Math.round(value / 1000)}k`;
}

function drawTrend(vehicle, currentValue) {
  const fluctuations = [-0.01, 0.004, -0.013, 0.008, -0.006, 0.011, -0.008, 0.007, -0.01, 0.003, 0.005, 0];
  const adjustedPoints = fluctuations.map((fluctuation, index) => {
    const trendPosition = index / (fluctuations.length - 1);
    const trendFactor = 1 + (vehicle.trend / 100) * (trendPosition - 1);
    return currentValue * (trendFactor + fluctuation);
  });
  const min = Math.min(...adjustedPoints) * 0.96;
  const max = Math.max(...adjustedPoints) * 1.04;
  const chartWidth = 640;
  const chartHeight = 180;
  const coordinates = adjustedPoints.map((value, index) => ({
    x: (index / (adjustedPoints.length - 1)) * chartWidth,
    y: chartHeight - ((value - min) / (max - min)) * chartHeight,
  }));
  const line = coordinates.map((point, index) => `${index ? "L" : "M"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");
  const last = coordinates[coordinates.length - 1];

  document.querySelector("#chart-line").setAttribute("d", line);
  document.querySelector("#chart-area").setAttribute("d", `${line} L${chartWidth} ${chartHeight} L0 ${chartHeight} Z`);
  document.querySelector("#chart-point").setAttribute("cx", last.x);
  document.querySelector("#chart-point").setAttribute("cy", last.y);
  document.querySelector("#chart-high").textContent = formatCompact(max);
  document.querySelector("#chart-mid").textContent = formatCompact((max + min) / 2);
  document.querySelector("#chart-low").textContent = formatCompact(min);
  document.querySelector("#trend-change").textContent = `${vehicle.trend > 0 ? "+" : ""}${vehicle.trend.toFixed(1)}%`;
}

function updateValuation() {
  if (!form.checkValidity()) return;

  const vehicle = getSelectedVehicle();
  const make = makes[makeInput.value];
  const estimate = getEstimate(vehicle);
  const conditionLabel = conditionInput.options[conditionInput.selectedIndex].text;
  const confidenceLabel = estimate.confidence >= 68 ? "Moderate" : estimate.confidence >= 58 ? "Indicative" : "Limited";

  document.querySelector("#result-vehicle").textContent = `${yearInput.value} ${make} ${vehicle.name}`;
  document.querySelector("#estimate-value").textContent = currency.format(estimate.value);
  document.querySelector("#estimate-range").textContent = `${currency.format(estimate.low)} – ${currency.format(estimate.high)}`;
  document.querySelector("#confidence-label").textContent = confidenceLabel;
  document.querySelector("#confidence-bar").style.width = `${estimate.confidence}%`;
  document.querySelector("#trend-model").textContent = `${make} ${vehicle.name}`;
  document.querySelector("#factor-condition").textContent = conditionLabel === "Excellent" || conditionLabel === "Concours" ? "High impact" : "Very high impact";
  document.querySelector("#factor-mileage").textContent = Number(mileageInput.value) > 140000 ? "High impact" : "Medium impact";
  document.querySelector("#factor-originality").textContent = originalityInput.value === "modified" ? "Very high impact" : "High impact";
  drawTrend(vehicle, estimate.value);
}

makeInput.addEventListener("change", populateModels);
modelInput.addEventListener("change", () => {
  transmissionInput.value = getSelectedVehicle().transmission;
  updateValuation();
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  updateValuation();
});

for (const input of [yearInput, mileageInput, conditionInput, transmissionInput, originalityInput]) {
  input.addEventListener("change", updateValuation);
}

populateModels();
