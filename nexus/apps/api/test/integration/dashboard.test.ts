import { readFileSync } from "node:fs";
import request from "supertest";
import { createServer } from "../../src/server.js";
import {
  resetTestDb,
  seedIntegrationFixture,
  testDb,
} from "./helpers/database.js";

const documents = {
  creators: readFileSync(
    new URL(
      "../../../web/src/app/features/creators/creators.graphql",
      import.meta.url,
    ),
    "utf8",
  ),
  campaigns: readFileSync(
    new URL(
      "../../../web/src/app/features/campaigns/campaigns.graphql",
      import.meta.url,
    ),
    "utf8",
  ),
  insights: readFileSync(
    new URL(
      "../../../web/src/app/features/insights/insights.graphql",
      import.meta.url,
    ),
    "utf8",
  ),
};

describe("the frontend dashboard operations", () => {
  let app: Awaited<ReturnType<typeof createServer>>;
  let fixture: Awaited<ReturnType<typeof seedIntegrationFixture>>;
  beforeAll(async () => {
    app = await createServer(testDb);
  });
  beforeEach(async () => {
    await resetTestDb();
    fixture = await seedIntegrationFixture();
  });
  afterAll(async () => {
    await resetTestDb();
    await testDb.$disconnect();
  });

  it("sums campaign-board assignments and returns zero without assignments", async () => {
    const second = await testDb.creator.create({
      data: {
        handle: "second",
        displayName: "Second Creator",
        primaryPlatform: "YOUTUBE",
        followerCount: 100,
        engagementRate: 0.05,
        ratePerPost: 1000,
      },
    });
    await testDb.campaignCreator.create({
      data: {
        campaignId: fixture.campaign.id,
        creatorId: second.id,
        agreedRateCents: 5000,
      },
    });
    const empty = await testDb.campaign.create({
      data: {
        brandId: fixture.brand.id,
        name: "No assignments",
        budgetCents: 10000,
        startDate: fixture.campaign.startDate,
        endDate: fixture.campaign.endDate,
      },
    });
    const response = await request(app)
      .post("/graphql")
      .send({
        query: documents.campaigns,
        operationName: "CampaignBoard",
        variables: { page: { limit: 50 } },
      });
    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.campaigns.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: fixture.campaign.id, spentCents: 55000 }),
        expect.objectContaining({ id: empty.id, spentCents: 0 }),
      ]),
    );
  });

  it("returns the nested campaign detail used by the chart and checklist", async () => {
    await testDb.metricsSnapshot.create({
      data: {
        deliverableId: fixture.deliverable.id,
        capturedAt: new Date("2026-01-20T00:00:00Z"),
        views: 120,
        likes: 20,
        comments: 4,
        shares: 2,
        watchTimeSeconds: 500,
      },
    });
    const response = await request(app)
      .post("/graphql")
      .send({
        query: documents.campaigns,
        operationName: "CampaignDetail",
        variables: { id: fixture.campaign.id },
      });
    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.campaign.spentCents).toBe(50000);
    expect(response.body.data.campaign.creators.items[0].creator.id).toBe(
      fixture.creator.id,
    );
    expect(
      response.body.data.campaign.deliverables.items[0].metrics.items[0].views,
    ).toBe(120);
  });

  it.each(["CreatorRoster", "CreatorDetail"] as const)(
    "executes the exact %s document",
    async (operationName) => {
      const response = await request(app)
        .post("/graphql")
        .send({
          query: documents.creators,
          operationName,
          variables:
            operationName === "CreatorDetail"
              ? { id: fixture.creator.id }
              : { page: { limit: 20 } },
        });
      expect(response.body.errors).toBeUndefined();
      expect(response.body.data).not.toBeNull();
    },
  );

  it("returns insight payloads and an empty result for nonexistent scope IDs", async () => {
    await testDb.insight.create({
      data: {
        scope: "CAMPAIGN",
        scopeId: fixture.campaign.id,
        model: "mock",
        summaryText: "Test insight",
        payloadJson: {
          sentiment: "positive",
          confidence: 0.9,
          highlights: ["Good reach"],
        },
      },
    });
    const response = await request(app)
      .post("/graphql")
      .send({
        query: documents.insights,
        operationName: "InsightsPanel",
        variables: { scope: "CAMPAIGN" },
      });
    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.insights.items).toHaveLength(1);
    const empty = await request(app)
      .post("/graphql")
      .send({
        query: documents.insights,
        operationName: "InsightsPanel",
        variables: { scopeId: "nonexistent" },
      });
    expect(empty.body.errors).toBeUndefined();
    expect(empty.body.data.insights.items).toEqual([]);
  });
});
