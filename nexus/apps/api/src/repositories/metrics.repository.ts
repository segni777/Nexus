import type { MetricsSnapshot, PrismaClient } from "@prisma/client";
import type { Page, PageRequest } from "./page.js";

export type NewMetricsSnapshot = {
  deliverableId: string;
  capturedAt: Date;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  watchTimeSeconds: number;
};

export interface MetricsRepository {
  withSnapshotLock<T>(
    deliverableId: string,
    write: (snapshots: SnapshotWriter) => Promise<T>,
  ): Promise<T>;
  listForDeliverable(
    deliverableId: string,
    page: PageRequest,
  ): Promise<Page<MetricsSnapshot>>;
  findLatestForDeliverable(
    deliverableId: string,
  ): Promise<MetricsSnapshot | null>;
  create(input: NewMetricsSnapshot): Promise<MetricsSnapshot>;
}

export type SnapshotWriter = Pick<
  MetricsRepository,
  "findLatestForDeliverable" | "create"
>;

export class PrismaMetricsRepository implements MetricsRepository {
  constructor(private readonly db: PrismaClient) {}

  withSnapshotLock<T>(
    deliverableId: string,
    write: (snapshots: SnapshotWriter) => Promise<T>,
  ): Promise<T> {
    return this.db.$transaction(async (tx) => {
      // Lock the parent even before its first snapshot exists.
      await tx.$queryRaw`SELECT "id" FROM "deliverables" WHERE "id" = ${deliverableId} FOR UPDATE`;
      return write({
        findLatestForDeliverable: (id) =>
          tx.metricsSnapshot.findFirst({
            where: { deliverableId: id },
            orderBy: [{ capturedAt: "desc" }, { id: "desc" }],
          }),
        create: (input) => tx.metricsSnapshot.create({ data: input }),
      });
    });
  }

  async listForDeliverable(
    deliverableId: string,
    page: PageRequest,
  ): Promise<Page<MetricsSnapshot>> {
    const where = { deliverableId };

    const [items, totalCount] = await Promise.all([
      this.db.metricsSnapshot.findMany({
        where,
        orderBy: [{ capturedAt: "desc" }, { id: "asc" }],
        skip: page.offset,
        take: page.limit,
      }),
      this.db.metricsSnapshot.count({ where }),
    ]);

    return {
      ...page,
      items,
      totalCount,
    };
  }

  findLatestForDeliverable(deliverableId: string) {
    return this.db.metricsSnapshot.findFirst({
      where: { deliverableId },
      orderBy: [{ capturedAt: "desc" }, { id: "desc" }],
    });
  }

  create(input: NewMetricsSnapshot) {
    return this.db.metricsSnapshot.create({
      data: input,
    });
  }
}
