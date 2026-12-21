# Metrics ingestion: ordered appends

Status: accepted, December 20, 2026.

## Context

Cumulative counters must remain ordered over capture time. Comparing counters
against the latest record without validating timestamps permitted a larger
counter to be inserted at an earlier date. Concurrent calls could also validate
against the same previous snapshot.

## Decision

The service requires strictly increasing capture timestamps and nondecreasing
counters. The repository wraps validation and insertion in a transaction and
locks the parent deliverable row with `FOR UPDATE`. This works even before the
first snapshot exists. The service's callback reads and writes through that
transaction; SQL remains inside the repository.

Duplicate and backdated timestamps return 409. Unchanged counters are valid at
a later timestamp. Historical backfills and idempotent timestamp retries are
not supported by this API policy.

## Consequences

Webhook writes for one deliverable serialize, while different deliverables
can be ingested independently. The controlled bulk seed bypasses the webhook.
A future backfill API must validate both neighboring observations rather than
loosening this append-only contract.
