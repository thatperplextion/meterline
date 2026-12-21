import { describe, expect, it } from "vitest";
import {
  MIN_TIER_RANK,
  MODELS,
  MODEL_BY_ID,
  PROVIDERS,
  PROVIDER_IDS,
  PRICE_CHECKED_ON,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  TIER_PLACEMENTS,
  TIER_RANK,
  type ModelSlot,
} from "./catalog";

describe("catalog integrity", () => {
  it("covers at least six providers, each with a flagship, a mid-tier and a smallest model", () => {
    expect(PROVIDER_IDS.length).toBeGreaterThanOrEqual(6);
    expect(PROVIDER_IDS).toEqual(expect.arrayContaining(["openai", "anthropic", "google", "mistral", "deepseek", "groq"]));
    for (const providerId of PROVIDER_IDS) {
      const slots = new Set<ModelSlot>();
      for (const m of MODELS.filter((x) => x.providerId === providerId)) m.slots.forEach((s) => slots.add(s));
      expect(slots, `${providerId} slots`).toEqual(new Set(["flagship", "mid", "smallest"]));
      expect(PROVIDERS[providerId].pricingUrl).toMatch(/^https:\/\//);
    }
  });

  it("gives every model positive prices, a cache price below input price, and an official source", () => {
    for (const m of MODELS) {
      expect(m.rates.input, m.id).toBeGreaterThan(0);
      expect(m.rates.output, m.id).toBeGreaterThan(0);
      expect(m.rates.batchFactor, m.id).toBeGreaterThan(0);
      expect(m.rates.batchFactor, m.id).toBeLessThanOrEqual(1);
      if (m.rates.cacheRead !== null) {
        expect(m.rates.cacheRead, m.id).toBeLessThan(m.rates.input);
        expect(m.rates.cacheWrite, m.id).not.toBeNull();
      }
      expect(m.pricedOn).toBe(PRICE_CHECKED_ON);
      expect(m.pricingUrl).toMatch(/^https:\/\//);
      expect(m.pricingUrl).toBe(PROVIDERS[m.providerId].pricingUrl);
      if (m.longContext) {
        expect(m.longContext.rates.input).toBeGreaterThanOrEqual(m.rates.input);
        expect(m.longContext.thresholdInputTokens).toBeGreaterThan(1000);
      }
    }
  });

  it("backs every tier placement with evidence and a public source link", () => {
    for (const task of TASK_TYPES) {
      const placements = TIER_PLACEMENTS[task];
      const ids = placements.map((p) => p.modelId);
      // Every model appears at most once per task type.
      expect(new Set(ids).size, task).toBe(ids.length);
      for (const p of placements) {
        expect(MODEL_BY_ID[p.modelId], `${task}:${p.modelId}`).toBeDefined();
        expect(p.evidence.length, `${task}:${p.modelId}`).toBeGreaterThan(10);
        expect(p.sourceUrl, `${task}:${p.modelId}`).toMatch(/^https:\/\//);
      }
      // Every requirement has enough eligible options to give a top-three list.
      for (const req of QUALITY_REQUIREMENTS) {
        const eligible = placements.filter((p) => TIER_RANK[p.tier] >= MIN_TIER_RANK[req]);
        expect(eligible.length, `${task}/${req}`).toBeGreaterThanOrEqual(3);
      }
    }
  });
});
