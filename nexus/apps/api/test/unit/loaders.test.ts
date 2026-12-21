import { mockDeep } from "jest-mock-extended";
import { createLoaders } from "../../src/graphql/loaders/index.js";
import type { Services } from "../../src/services/index.js";

describe("campaign spend loader", () => {
  it("batches once, restores missing IDs as zero, and preserves order", async () => {
    const services = mockDeep<Services>();
    services.campaigns.findSpendByCampaignIds.mockResolvedValue([
      { campaignId: "second", spentCents: 9000 },
      { campaignId: "first", spentCents: 5000 },
    ]);
    const loaders = createLoaders(services);
    await expect(
      Promise.all([
        loaders.spentCentsByCampaignId.load("first"),
        loaders.spentCentsByCampaignId.load("missing"),
        loaders.spentCentsByCampaignId.load("second"),
      ]),
    ).resolves.toEqual([5000, 0, 9000]);
    expect(services.campaigns.findSpendByCampaignIds).toHaveBeenCalledTimes(1);
    expect(services.campaigns.findSpendByCampaignIds).toHaveBeenCalledWith([
      "first",
      "missing",
      "second",
    ]);
    await loaders.spentCentsByCampaignId.load("first");
    expect(services.campaigns.findSpendByCampaignIds).toHaveBeenCalledTimes(1);
    await createLoaders(services).spentCentsByCampaignId.load("first");
    expect(services.campaigns.findSpendByCampaignIds).toHaveBeenCalledTimes(2);
  });
});
