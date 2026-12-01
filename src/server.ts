import express from "express";
import {
  initDb,
  getUsers,
  getProducts,
  getOrders,
  saveProducts,
  saveOrders,
} from "./db.js";
import { addClient, sendEvent } from "./sse.js";
import type { Order, Status } from "./types.js";

const app = express();
app.use(express.json());
app.use(express.static("public"));

const statuses: Status[] = ["preparing", "shipped", "delivered", "cancelled"];

function nextStatus(status: Status): Status | null {
  if (status === "preparing") return "shipped";
  if (status === "shipped") return "delivered";
  return null;
}

function scheduleDelivery(orderId: number) {
  setTimeout(async () => {
    const orders = await getOrders();
    const order = orders.find((o) => o.id === orderId);
    if (!order || order.status !== "shipped") return;

    order.status = "delivered";
    await saveOrders(orders);
    sendEvent("order-status", order, order.id);
  }, 20_000);
}

app.get("/stream", (_req, res) => {
  addClient(res, null);
});

app.get("/orders/:id/stream", async (req, res) => {
  const orders = await getOrders();
  const order = orders.find((o) => o.id === Number(req.params.id));

  if (!order) {
    res.status(404).json({ error: "Commande introuvable" });
    return;
  }
  addClient(res, order.id);
});

app.get("/users", async (_req, res) => {
  res.json(await getUsers());
});

app.get("/products", async (_req, res) => {
  res.json(await getProducts());
});

app.get("/orders", async (_req, res) => {
  res.json(await getOrders());
});

app.get("/orders/:id", async (req, res) => {
  const orders = await getOrders();
  const order = orders.find((o) => o.id === Number(req.params.id));

  if (!order) {
    res.status(404).json({ error: "Commande introuvable" });
    return;
  }
  res.json(order);
});

app.post("/orders", async (req, res) => {
  const userId: number = req.body?.userId;
  const productId: number = req.body?.productId;
  const quantity: number = req.body?.quantity;

  if (
    !Number.isInteger(userId) ||
    !Number.isInteger(productId) ||
    !Number.isInteger(quantity) ||
    quantity <= 0
  ) {
    res.status(400).json({
      error: "userId, productId et quantity sont obligatoires (nombres entiers)",
    });
    return;
  }

  const users = await getUsers();
  if (!users.some((u) => u.id === userId)) {
    res.status(404).json({ error: "Client introuvable" });
    return;
  }

  const products = await getProducts();
  const product = products.find((p) => p.id === productId);
  if (!product) {
    res.status(404).json({ error: "Produit introuvable" });
    return;
  }

  if (product.stock < quantity) {
    res.status(409).json({ error: `Stock insuffisant (reste ${product.stock})` });
    return;
  }

  product.stock -= quantity;
  await saveProducts(products);

  const orders = await getOrders();
  const order: Order = {
    id: orders.length + 1,
    userId,
    productId,
    quantity,
    status: "preparing",
    createdAt: new Date().toISOString(),
  };
  orders.push(order);
  await saveOrders(orders);

  sendEvent("order-created", order, order.id);
  sendEvent("stock-updated", { productId: product.id, stock: product.stock });

  res.status(201).json(order);
});

app.patch("/orders/:id/status", async (req, res) => {
  const status: Status = req.body?.status;

  if (!statuses.includes(status)) {
    res.status(400).json({ error: `status doit valoir : ${statuses.join(", ")}` });
    return;
  }

  const orders = await getOrders();
  const order = orders.find((o) => o.id === Number(req.params.id));
  if (!order) {
    res.status(404).json({ error: "Commande introuvable" });
    return;
  }

  if (nextStatus(order.status) !== status) {
    res.status(409).json({ error: `Impossible de passer de ${order.status} à ${status}` });
    return;
  }

  order.status = status;
  await saveOrders(orders);

  sendEvent("order-status", order, order.id);
  if (status === "shipped") scheduleDelivery(order.id);

  res.json(order);
});

app.patch("/orders/:id/cancel", async (req, res) => {
  const orders = await getOrders();
  const order = orders.find((o) => o.id === Number(req.params.id));

  if (!order) {
    res.status(404).json({ error: "Commande introuvable" });
    return;
  }

  if (order.status !== "preparing") {
    res.status(409).json({ error: `Une commande ${order.status} ne peut plus être annulée` });
    return;
  }

  const products = await getProducts();
  const product = products.find((p) => p.id === order.productId);
  if (!product) {
    res.status(404).json({ error: "Produit introuvable" });
    return;
  }

  product.stock += order.quantity;
  await saveProducts(products);

  order.status = "cancelled";
  await saveOrders(orders);

  sendEvent("order-cancelled", order, order.id);
  sendEvent("stock-updated", { productId: product.id, stock: product.stock });

  res.json(order);
});

const PORT = Number(process.env.PORT) || 3000;

initDb().then(async () => {
  const orders = await getOrders();
  for (const order of orders) {
    if (order.status === "shipped") scheduleDelivery(order.id);
  }

  app.listen(PORT, () => console.log(`http://localhost:${PORT}`));
});
