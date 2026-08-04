export const mockSchema = {
  tables: [
    {
      name: "users",
      x: 60, y: 40,
      fields: [
        { name: "id", type: "uuid", pk: true },
        { name: "email", type: "varchar" },
        { name: "created_at", type: "timestamp" },
      ],
    },
    {
      name: "orders",
      x: 340, y: 40,
      fields: [
        { name: "id", type: "uuid", pk: true },
        { name: "user_id", type: "uuid", fk: true },
        { name: "status", type: "text" },
        { name: "created_at", type: "timestamp" },
      ],
    },
    {
      name: "order_items",
      x: 340, y: 240,
      fields: [
        { name: "id", type: "uuid", pk: true },
        { name: "order_id", type: "uuid", fk: true },
        { name: "product_id", type: "uuid", fk: true },
      ],
    },
  ],
  links: [
    { from: "users", to: "orders" },
    { from: "orders", to: "order_items" },
  ],
};

export const defaultSql = `SELECT users.id, users.email, orders.total_amount, products.name
FROM users
JOIN orders ON users.id = orders.user_id
JOIN order_items ON orders.id = order_items.order_id
JOIN products ON order_items.product_id = products.id
WHERE orders.status = 'completed'
  AND orders.created_at > NOW() - INTERVAL '30 days';

-- AI Suggestion: add index to orders.created_at for better range-scan performance
CREATE INDEX CONCURRENTLY idx_orders_created_at ON orders(created_at);
`;

export const publicDebs = [
  { name: "Open SaaS Schema", desc: "The gold standard for multi-tenant SaaS applications, with row-level tenancy baked in.", tags: ["PostgreSQL", "AI-Optimized", "Multi-tenant"], stars: "1.2k", forks: 245 },
  { name: "Fintech Ledger Model", desc: "High-concurrency transactional model built for auditability and double-entry integrity.", tags: ["MySQL", "ACID", "Security+"], stars: "890", forks: 112 },
  { name: "LLM Memory Store", desc: "A schema for persistent AI context storage, built on pgvector for semantic recall.", tags: ["PostgreSQL", "Vector DB", "AI-Ready"], stars: "2.4k", forks: 630 },
  { name: "Commerce Headless", desc: "Flexible product catalog and order management for headless storefronts.", tags: ["PostgreSQL", "JSONB"], stars: "540", forks: 89 },
  { name: "Analytics Warehouse", desc: "Star-schema optimized for heavy read queries and OLAP-style reporting.", tags: ["PostgreSQL", "TimescaleDB", "Scalable"], stars: "1.5k", forks: 420 },
];
