# Room Material & Renovation Calculator

[![CI](https://github.com/codeaustral-oss/room-material-calc/actions/workflows/ci.yml/badge.svg)](https://github.com/codeaustral-oss/room-material-calc/actions/workflows/ci.yml)

**Live Interactive Calculator:** https://codeaustral-oss.github.io/room-material-calc/

Zero-dependency JavaScript ES module and browser tool that computes an accurate Bill of Materials (BOM) for interior room renovations in both **Imperial (`ft / sq ft / gal`)** and **Metric (`m / m² / L`)** units.

## What It Calculates

- **Wall & Ceiling Paint:** Net paintable wall area minus doors and windows, configurable coats (1–4), optional ceiling and primer coat, coverage rate (`350 sq ft/gal` or `10 m²/L`), and +10% reserve.
- **Tile, Hardwood & LVP Flooring:** Exact box count using industry pattern waste factors — **Straight (+10%)**, **Diagonal (+15%)**, or **Herringbone (+20%)**.
- **Baseboard & Crown Molding:** Linear footage/meters minus door openings with +10% miter-cut allowance.
- **Instant Export:** Download a CSV Bill of Materials, copy JSON, or print a hardware-store shopping list.

## JavaScript Library Usage

```js
import { calculateRoomMaterials, formatBomCsv } from "./calc.mjs";

const bom = calculateRoomMaterials({
  unit: "imperial",
  length: 15,
  width: 12,
  height: 9,
  doors: 1,
  windows: 2,
  coats: 2,
  includePrimer: true,
  layout: "herringbone",
  boxCoverage: 20,
});

console.log(bom.paint.containers, "gal");
console.log(bom.flooring.boxes, "boxes");
console.log(formatBomCsv(bom));
```

## Run Unit Tests

```bash
node --test
```

## Related

- Want to preview paint colors, tile patterns, and flooring materials directly on a real photo of your room with editable layers? Visit **[RoomRenovation AI](https://roomrenovation.ai/)**.

## License

MIT © [CodeAustral](https://codeaustral.com/)
