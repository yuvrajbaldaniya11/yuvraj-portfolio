## Introduction

MongoDB lets you store almost any shape of document, which is exactly why a mobile backend can drift into a slow one. Collections get modelled like relational tables or like whatever JSON the first prototype sent. Then the "My orders" screen needs four queries and a populate, the feed paginates with `skip`, and each new screen adds an index nobody measured.

A better starting point is the app itself. Mobile screens are a small, known set of read patterns, and most of them are a list, a detail view or a count. Model the documents so that each screen is answered by one indexed query, and most of the hard decisions get easier. The examples use TypeScript with Mongoose 8/9, and stick to APIs that work the same in both.

## Start from the screens

Before writing a schema, list each screen with the query it runs, its sort order and how often it runs. Consider a shopping app:

| Screen | Query | Sort |
| --- | --- | --- |
| My orders (all) | orders by `userId` | newest first |
| My orders (tab) | orders by `userId` and `status` | newest first |
| Order detail | one order by `_id` with its line items | none |
| Admin: large orders | orders by `status` above an amount | newest first |

This table drives the rest of the design. The order detail screen wants line items in the same document. Both "My orders" queries want an index that starts with `userId`. The admin query is rare, so it can tolerate a slower plan.

### Embed or reference

Embed data when it is bounded and read together with its parent. Reference it when it grows without limit, changes independently or is shared.

- **Embed** order line items. An order has a bounded number of them, they are always read with the order, and they must not change afterwards.
- **Snapshot** the product name and price into each line item. This is the extended-reference pattern. The product can be renamed or repriced later, but the order must still show what the user paid.
- **Reference** the user from the order. Users have an unbounded number of orders, and documents are capped at 16 MB.
- **Reference, not embed,** comments, chat messages, notifications and anything else that grows with time. An embedded array that grows forever rewrites an ever-larger document on every push.

```ts
import { Schema, model, type InferSchemaType } from "mongoose";

const lineItemSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
  name: { type: String, required: true },      // snapshot
  unitPaise: { type: Number, required: true }, // snapshot, integer
  qty: { type: Number, required: true, min: 1 },
}, { _id: false });

const orderSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  status: {
    type: String,
    enum: ["pending", "paid", "shipped", "cancelled"],
    required: true,
  },
  items: { type: [lineItemSchema], required: true },
  totalPaise: { type: Number, required: true },
  schemaVersion: { type: Number, required: true, default: 2 },
}, { timestamps: true });

// My orders (tab): E = userId, status | S = createdAt, _id
orderSchema.index({ userId: 1, status: 1, createdAt: -1, _id: -1 });
// My orders (all): status is absent, so it needs its own prefix
orderSchema.index({ userId: 1, createdAt: -1, _id: -1 });

export type Order = InferSchemaType<typeof orderSchema>;
export const OrderModel = model("Order", orderSchema);
```

Money is stored as integer paise, never as floating-point rupees.

## Compound indexes and the ESR rule

A compound index can serve a query's filter, its sort and its range conditions, but only when the fields are in the right order. The ESR rule gives that order:

1. **Equality** fields first (`userId`, `status`).
2. **Sort** fields next (`createdAt`, then `_id` as a tie-breaker).
3. **Range** fields last (`totalPaise > 50000`).

If you put a range field before the sort fields, MongoDB has to sort the matching documents itself in a blocking `SORT` stage. That is fast on test data, then grows slower and hungrier for memory, and eventually spills to disk, as the collection grows. An index also serves any query on its *prefix*. That is why the "all orders" query, which has no `status` filter, cannot use the first index for its sort and gets its own index. Each index costs RAM and slows every write, so add one per real screen query, not one per field.

## Cursor-based pagination

`skip(n)` still reads and discards `n` index entries, so page 50 costs more than page 1. Worse, if a new order arrives while the user scrolls, every item shifts down by one, and the next page repeats an item. A cursor says "continue after this item" instead. Sorting on `(createdAt, _id)` makes that position unique even when two orders share a timestamp.

```ts
import { Types } from "mongoose";
import { OrderModel } from "./order.model.js";

type Cursor = { t: string; id: string };
const encode = (c: Cursor) =>
  Buffer.from(JSON.stringify(c)).toString("base64url");
const decode = (s: string): Cursor =>
  JSON.parse(Buffer.from(s, "base64url").toString("utf8"));

export async function listOrders(
  userId: string, limit: number, after?: string,
) {
  const filter: Record<string, unknown> = {
    userId: new Types.ObjectId(userId),
  };
  if (after) {
    const c = decode(after); // validate shape before trusting it
    const t = new Date(c.t);
    filter.$or = [
      { createdAt: { $lt: t } },
      { createdAt: t, _id: { $lt: new Types.ObjectId(c.id) } },
    ];
  }
  const docs = await OrderModel.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit + 1) // one extra row tells us if there is a next page
    .select({ status: 1, totalPaise: 1, createdAt: 1, "items.name": 1 })
    .lean();
  const page = docs.slice(0, limit);
  const last = page.at(-1);
  return {
    items: page,
    nextCursor: docs.length > limit && last
      ? encode({ t: last.createdAt.toISOString(), id: String(last._id) })
      : null,
  };
}
```

The cursor is opaque to the client, which only stores it and sends it back. That leaves you free to change its contents later. `lean()` returns plain objects instead of hydrated Mongoose documents, so you skip change tracking, getters and the cost of building documents. Use it on every read path that only serialises JSON. The projection keeps the list payload small, because the list row does not need full line items.

## Common mistakes and pitfalls

- **Unbounded embedded arrays.** Every write rewrites a growing document, and eventually you hit the 16 MB limit.
- **`populate` in list endpoints.** Each populate is an extra query. Snapshot the few display fields the list needs instead.
- **A separate index for every field.** The query planner seldom combines single-field indexes well. One compound index shaped by ESR usually beats several single-field ones.
- **Trusting the cursor.** It is client input. Decode it inside a try/catch, validate both fields, and return a 400 for anything malformed.
- **`autoIndex` in production.** Building indexes when the app boots competes with live traffic on a large collection. Disable it in production and run `Model.createIndexes()` as a deliberate deploy step. Use `syncIndexes()` only if you also want it to drop indexes that are missing from the schema.

## Performance, consistency and schema evolution

### Transactions where they are needed

A single-document update is already atomic. You can decrement stock safely with a conditional update, `{ _id, stock: { $gte: qty } }` with `$inc`, without any transaction. Use a transaction when several documents must change together. Transactions require a replica set or a sharded cluster. Atlas clusters are replica sets, but a bare local `mongod` is not.

```ts
import mongoose from "mongoose";
import { OrderModel, ProductModel } from "./models.js";

type CartLine = {
  productId: string; name: string; unitPaise: number; qty: number;
};

export function placeOrder(userId: string, lines: CartLine[]) {
  return mongoose.connection.transaction(async (session) => {
    for (const l of lines) {
      const r = await ProductModel.updateOne(
        { _id: l.productId, stock: { $gte: l.qty } },
        { $inc: { stock: -l.qty } },
        { session },
      );
      if (r.modifiedCount !== 1) {
        throw new Error(`out_of_stock:${l.productId}`);
      }
    }
    const totalPaise = lines.reduce((s, l) => s + l.unitPaise * l.qty, 0);
    const [order] = await OrderModel.create(
      [{ userId, status: "pending", items: lines, totalPaise }],
      { session },
    );
    return order;
  });
}
```

`connection.transaction()` retries on transient errors, so the callback can run more than once. Keep it free of side effects such as push notifications or payment calls, and trigger those after the commit.

### Schema versioning

Installed app versions expect old response shapes, and old documents stay in the database. Give every document a `schemaVersion` and upgrade on read, so that the API can always serve the current shape.

```ts
type StoredOrder = {
  schemaVersion?: number;
  total?: number;       // v1: rupees as a float
  totalPaise?: number;  // v2: integer paise
};

export function toCurrentOrder<T extends StoredOrder>(doc: T) {
  if ((doc.schemaVersion ?? 1) >= 2) return doc;
  return {
    ...doc,
    schemaVersion: 2,
    totalPaise: Math.round((doc.total ?? 0) * 100),
  };
}
```

Then backfill old documents in small batches with a background script. Remove the read-time shim only once a count of `{ schemaVersion: { $lt: 2 } }` returns zero.

## Testing and debugging

Run tests against a real `mongod`, not mocks. `mongodb-memory-server` can start a single-node replica set, which you need for transaction tests. For every screen query, assert the plan as well as the result. Run `OrderModel.find(filter).sort(sort).explain("executionStats")` and check that the winning plan uses an `IXSCAN` with no `SORT` stage, and that `totalDocsExamined` is close to `nReturned`. Add a pagination test that inserts orders with identical timestamps and walks every page, asserting that there are no duplicates and no gaps.

During development, `mongoose.set("debug", true)` prints every query Mongoose sends. In production, the database profiler, or the Query Profiler and Performance Advisor on Atlas, show the slow queries. Treat a new `COLLSCAN` on a hot collection as a bug. The API layer around these queries, with validation and consistent errors, is covered in [Building Secure REST APIs with Node.js and Express](/notes/secure-rest-apis-node-express).

## Key takeaways

- Model from the screens: list each screen's filter and sort, then design documents and indexes so that each screen needs one indexed query.
- Embed bounded data that is read together, reference unbounded or shared data, and snapshot the display fields you need.
- Order compound index fields by Equality, Sort, Range, and add a separate index only when a real query needs a different prefix.
- Paginate with an opaque `(createdAt, _id)` cursor, not `skip`, and use `lean()` with projections on read paths.
- Use conditional single-document updates first, and transactions only for multi-document invariants, with callbacks that are free of side effects.
- Version documents and upgrade on read, because old data and old app builds will both outlive your migration.
