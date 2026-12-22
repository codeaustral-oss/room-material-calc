import test from "node:test";
import assert from "node:assert/strict";
import { calculateRoomMaterials, formatBomCsv, getBomTableRows } from "./calc.mjs";

test("imperial 15x12x9 room paint, flooring and baseboard calculations", () => {
  const r = calculateRoomMaterials({
    unit: "imperial",
    length: 15,
    width: 12,
    height: 9,
    doors: 1,
    windows: 2,
    coats: 2,
    includeCeiling: false,
    includePrimer: true,
    layout: "straight",
    boxCoverage: 20,
  });
  assert.equal(r.geometry.floorArea, 180);
  assert.equal(r.geometry.perimeter, 54);
  assert.equal(r.geometry.grossWallArea, 486);
  // 1 door (3*6.7=20.1) + 2 windows (2*4*4=32) = 52.1
  assert.equal(r.geometry.openingsArea, 52.1);
  assert.equal(r.geometry.netWallArea, 433.9);
  assert.equal(r.paint.containers, 3); // 433.9*2*1.1/350 = 2.727 -> 3 gal
  assert.equal(r.paint.primerContainers, 2); // 433.9*1.1/350 = 1.36 -> 2 gal
  assert.equal(r.flooring.neededArea, 198); // 180 * 1.10
  assert.equal(r.flooring.boxes, 10); // ceil(198/20)
  assert.equal(r.molding.baseboardLinear, 56.1); // (54 - 3) * 1.10
});

test("metric herringbone tile waste factor is 20% and ceiling adds floor area", () => {
  const r = calculateRoomMaterials({
    unit: "metric",
    length: 5,
    width: 4,
    height: 2.8,
    doors: 1,
    windows: 1,
    coats: 2,
    includeCeiling: true,
    layout: "herringbone",
    boxCoverage: 1.5,
  });
  assert.equal(r.geometry.floorArea, 20);
  assert.equal(r.flooring.wastePct, 20);
  assert.equal(r.flooring.neededArea, 24);
  assert.equal(r.flooring.boxes, 16);
  assert.ok(r.geometry.paintableArea > r.geometry.netWallArea);
});

test("CSV BOM export contains header and total row", () => {
  const r = calculateRoomMaterials({ unit: "imperial" });
  const csv = formatBomCsv(r);
  assert.match(csv, /^"Category","Item"/);
  assert.match(csv, /"TOTAL","Estimated Material Budget"/);
});

test("4 by 3 metre floor separates layout waste from full-carton rounding", () => {
  const { flooring } = calculateRoomMaterials({ unit: "metric", length: 4, width: 3, boxCoverage: 2 });
  assert.equal(flooring.wasteArea, 1.2);
  assert.equal(flooring.neededArea, 13.2);
  assert.equal(flooring.boxes, 7);
  assert.equal(flooring.purchasedArea, 14);
  assert.equal(flooring.cartonRoundingArea, 0.8);
});

test("exact carton multiple adds no rounding area or extra carton charge", () => {
  const { flooring } = calculateRoomMaterials({ unit: "metric", length: 4, width: 3, boxCoverage: 1.2, boxUnitPrice: 10 });
  assert.equal(flooring.wasteArea, 1.2);
  assert.equal(flooring.neededArea, 13.2);
  assert.equal(flooring.boxes, 11);
  assert.equal(flooring.purchasedArea, 13.2);
  assert.equal(flooring.cartonRoundingArea, 0);
  assert.equal(flooring.estimatedCost, 110);
});

test("BOM table rows and CSV separate layout waste from full-carton rounding on 4x3m floor", () => {
  const r = calculateRoomMaterials({ unit: "metric", length: 4, width: 3, boxCoverage: 2, boxUnitPrice: 58 });
  const rows = Object.fromEntries(getBomTableRows(r));
  assert.equal(rows["Floor area"], "12 m²");
  assert.equal(rows["Layout waste (+10% straight)"], "+1.2 m²");
  assert.equal(rows["Flooring needed incl. waste"], "13.2 m²");
  assert.equal(rows["Full-carton rounding"], "+0.8 m²");
  assert.equal(rows["Purchased flooring (7 boxes × 2 m²)"], "14 m²");

  const csv = formatBomCsv(r);
  assert.match(csv, /"Flooring \/ Tile","Layout waste \(\+10% straight\)","1\.2","m²","Included above"/);
  assert.match(csv, /"Flooring \/ Tile","Full-carton rounding","0\.8","m²","Included above"/);
  assert.match(csv, /"TOTAL","Estimated Material Budget","","","611\.67"/);
});

test("BOM table rows and CSV report zero carton rounding for exact multiples and singular 1 box", () => {
  const exact = calculateRoomMaterials({ unit: "metric", length: 4, width: 3, boxCoverage: 1.2, boxUnitPrice: 10 });
  const exactRows = Object.fromEntries(getBomTableRows(exact));
  assert.equal(exactRows["Layout waste (+10% straight)"], "+1.2 m²");
  assert.equal(exactRows["Full-carton rounding"], "0 m² (exact multiple)");
  assert.equal(exactRows["Purchased flooring (11 boxes × 1.2 m²)"], "13.2 m²");
  assert.match(formatBomCsv(exact), /"Flooring \/ Tile","Full-carton rounding","0","m²","Included above"/);

  const diag = calculateRoomMaterials({ unit: "metric", length: 4, width: 3, layout: "diagonal", boxCoverage: 2.3 });
  assert.equal(diag.flooring.boxes, 6);
  assert.equal(diag.flooring.cartonRoundingArea, 0);

  const herr = calculateRoomMaterials({ unit: "metric", length: 4, width: 3, layout: "herringbone", boxCoverage: 1.6 });
  assert.equal(herr.flooring.boxes, 9);
  assert.equal(herr.flooring.cartonRoundingArea, 0);

  const single = calculateRoomMaterials({ unit: "metric", length: 4, width: 3, boxCoverage: 15 });
  const singleRows = Object.fromEntries(getBomTableRows(single));
  assert.equal(singleRows["Purchased flooring (1 box × 15 m²)"], "15 m²");
});
