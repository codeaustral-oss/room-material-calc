// Zero-dependency Room Paint, Tile, Flooring & Molding Calculator (Metric & Imperial)
// MIT License — CodeAustral OSS (https://github.com/codeaustral-oss/room-material-calc)

export const SQFT_PER_SQM = 10.7639104167;
export const FT_PER_M = 3.280839895;
export const L_PER_GAL = 3.785411784;

export const LAYOUT_WASTE = {
  straight: 0.10,
  diagonal: 0.15,
  herringbone: 0.20,
};

/**
 * Calculate paint, flooring/tile, molding, and material budget for a rectangular room.
 * All length inputs are interpreted in `unit` ("imperial" = ft, "metric" = m).
 */
export function calculateRoomMaterials(input = {}) {
  const unit = input.unit === "metric" ? "metric" : "imperial";
  const length = Math.max(0.1, Number(input.length) || (unit === "metric" ? 4.5 : 15));
  const width = Math.max(0.1, Number(input.width) || (unit === "metric" ? 3.6 : 12));
  const height = Math.max(0.1, Number(input.height) || (unit === "metric" ? 2.7 : 9));

  const doors = Math.max(0, Math.floor(Number(input.doors ?? 1)));
  const windows = Math.max(0, Math.floor(Number(input.windows ?? 2)));
  const doorWidth = Number(input.doorWidth) || (unit === "metric" ? 0.9 : 3);
  const doorHeight = Number(input.doorHeight) || (unit === "metric" ? 2.1 : 6.7);
  const windowWidth = Number(input.windowWidth) || (unit === "metric" ? 1.2 : 4);
  const windowHeight = Number(input.windowHeight) || (unit === "metric" ? 1.2 : 4);

  const coats = Math.max(1, Math.min(4, Math.floor(Number(input.coats ?? 2))));
  const includeCeiling = Boolean(input.includeCeiling);
  const includePrimer = Boolean(input.includePrimer);
  const paintCoverage = Math.max(1, Number(input.paintCoverage) || (unit === "metric" ? 10 : 350)); // m2/L or sqft/gal
  const paintWaste = Number(input.paintWaste ?? 0.10);

  const layout = LAYOUT_WASTE[input.layout] !== undefined ? input.layout : "straight";
  const flooringWaste = LAYOUT_WASTE[layout];
  const boxCoverage = Math.max(0.1, Number(input.boxCoverage) || (unit === "metric" ? 1.85 : 20)); // m2/box or sqft/box

  const paintUnitPrice = Math.max(0, Number(input.paintUnitPrice ?? (unit === "metric" ? 14 : 42)));
  const primerUnitPrice = Math.max(0, Number(input.primerUnitPrice ?? (unit === "metric" ? 10 : 28)));
  const boxUnitPrice = Math.max(0, Number(input.boxUnitPrice ?? 58));
  const trimUnitPrice = Math.max(0, Number(input.trimUnitPrice ?? (unit === "metric" ? 6.5 : 2.1)));

  const perimeter = 2 * (length + width);
  const floorArea = length * width;
  const grossWallArea = perimeter * height;
  const doorArea = doors * doorWidth * doorHeight;
  const windowArea = windows * windowWidth * windowHeight;
  const netWallArea = Math.max(0, grossWallArea - doorArea - windowArea);
  const paintableArea = netWallArea + (includeCeiling ? floorArea : 0);

  const rawPaintUnits = (paintableArea * coats * (1 + paintWaste)) / paintCoverage;
  const paintContainers = Math.max(1, Math.ceil(rawPaintUnits));
  const rawPrimerUnits = includePrimer ? (paintableArea * (1 + paintWaste)) / paintCoverage : 0;
  const primerContainers = includePrimer ? Math.max(1, Math.ceil(rawPrimerUnits)) : 0;

  const flooringNeededArea = floorArea * (1 + flooringWaste);
  const rawBoxes = flooringNeededArea / boxCoverage;
  const nearestBoxes = Math.round(rawBoxes);
  const flooringBoxes = Math.max(1, Math.abs(rawBoxes - nearestBoxes) <= Number.EPSILON * rawBoxes * 2
    ? nearestBoxes : Math.ceil(rawBoxes));
  const purchasedArea = flooringBoxes * boxCoverage;

  const baseboardLinear = Math.max(0, perimeter - doors * doorWidth) * 1.10;
  const crownLinear = perimeter * 1.10;

  const paintCost = paintContainers * paintUnitPrice;
  const primerCost = primerContainers * primerUnitPrice;
  const flooringCost = flooringBoxes * boxUnitPrice;
  const baseboardCost = baseboardLinear * trimUnitPrice;
  const totalCost = paintCost + primerCost + flooringCost + baseboardCost;

  const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
  const areaUnit = unit === "metric" ? "m²" : "sq ft";
  const lenUnit = unit === "metric" ? "m" : "ft";
  const paintUnit = unit === "metric" ? "L" : "gal";

  return {
    unit,
    labels: { areaUnit, lenUnit, paintUnit },
    geometry: {
      length: round(length),
      width: round(width),
      height: round(height),
      perimeter: round(perimeter),
      floorArea: round(floorArea),
      grossWallArea: round(grossWallArea),
      openingsArea: round(doorArea + windowArea),
      netWallArea: round(netWallArea),
      paintableArea: round(paintableArea),
    },
    paint: {
      coats,
      includeCeiling,
      includePrimer,
      exactUnits: round(rawPaintUnits, 2),
      containers: paintContainers,
      primerContainers,
      unitLabel: paintUnit,
      estimatedCost: round(paintCost + primerCost, 2),
    },
    flooring: {
      layout,
      wastePct: Math.round(flooringWaste * 100),
      neededArea: round(flooringNeededArea),
      wasteArea: round(floorArea * flooringWaste),
      purchasedArea: round(purchasedArea),
      cartonRoundingArea: round(Math.max(0, purchasedArea - flooringNeededArea)),
      boxCoverage: round(boxCoverage),
      boxes: flooringBoxes,
      estimatedCost: round(flooringCost, 2),
    },
    molding: {
      baseboardLinear: round(baseboardLinear),
      crownLinear: round(crownLinear),
      estimatedCost: round(baseboardCost, 2),
    },
    totals: {
      estimatedMaterialCost: round(totalCost, 2),
      costPerAreaUnit: round(totalCost / floorArea, 2),
    },
  };
}

export function getBomTableRows(res) {
  const { areaUnit, lenUnit } = res.labels;
  const { flooring, geometry, paint, molding } = res;
  const boxWord = flooring.boxes === 1 ? "box" : "boxes";
  const roundingValue = flooring.cartonRoundingArea === 0
    ? `0 ${areaUnit} (exact multiple)`
    : `+${flooring.cartonRoundingArea} ${areaUnit}`;
  return [
    ["Floor area", `${geometry.floorArea} ${areaUnit}`],
    [`Layout waste (+${flooring.wastePct}% ${flooring.layout})`, `+${flooring.wasteArea} ${areaUnit}`],
    ["Flooring needed incl. waste", `${flooring.neededArea} ${areaUnit}`],
    ["Full-carton rounding", roundingValue],
    [`Purchased flooring (${flooring.boxes} ${boxWord} × ${flooring.boxCoverage} ${areaUnit})`, `${flooring.purchasedArea} ${areaUnit}`],
    ["Room perimeter", `${geometry.perimeter} ${lenUnit}`],
    ["Gross wall area", `${geometry.grossWallArea} ${areaUnit}`],
    ["Doors & windows subtracted", `-${geometry.openingsArea} ${areaUnit}`],
    ["Net paintable surface", `${geometry.paintableArea} ${areaUnit}`],
    ["Paint + primer cost", `$${paint.estimatedCost.toFixed(2)}`],
    ["Flooring / tile boxes cost", `$${flooring.estimatedCost.toFixed(2)}`],
    ["Baseboard molding cost", `$${molding.estimatedCost.toFixed(2)}`],
  ];
}

export function formatBomCsv(res) {
  const rows = [
    ["Category", "Item", "Quantity", "Unit", "Est. Cost (USD)"],
    ["Paint", `Wall/Ceiling Paint (${res.paint.coats} coats, +10% reserve)`, res.paint.containers, res.paint.unitLabel, res.paint.estimatedCost],
  ];
  if (res.paint.includePrimer) {
    rows.push(["Paint", "Primer Coat (+10% reserve)", res.paint.primerContainers, res.paint.unitLabel, "Included above"]);
  }
  rows.push(
    ["Flooring / Tile", `Boxes (${res.flooring.layout}, +${res.flooring.wastePct}% waste, ${res.flooring.boxCoverage} ${res.labels.areaUnit}/box)`, res.flooring.boxes, "boxes", res.flooring.estimatedCost],
    ["Flooring / Tile", `Layout waste (+${res.flooring.wastePct}% ${res.flooring.layout})`, res.flooring.wasteArea, res.labels.areaUnit, "Included above"],
    ["Flooring / Tile", "Full-carton rounding", res.flooring.cartonRoundingArea, res.labels.areaUnit, "Included above"],
    ["Trim", "Baseboard Molding (+10% cuts)", res.molding.baseboardLinear, res.labels.lenUnit, res.molding.estimatedCost],
    ["Trim", "Crown Molding (optional, +10% cuts)", res.molding.crownLinear, res.labels.lenUnit, ""],
    ["TOTAL", "Estimated Material Budget", "", "", res.totals.estimatedMaterialCost],
  );
  return rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n") + "\n";
}
