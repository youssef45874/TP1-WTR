import { JsonDB, Config } from "node-json-db";
import type { User, Product, Order } from "./types.js";

const db = new JsonDB(new Config("data/db", true, true, "/"));

const defaultUsers: User[] = [
  { id: 1, name: "Léa Martin", username: "lea", email: "lea.martin@mail.fr" },
  { id: 2, name: "Karim Haddad", username: "karim", email: "karim.haddad@mail.fr" },
];

const defaultProducts: Product[] = [
  { id: 1, name: "Casque audio", stock: 8 },
  { id: 2, name: "Clé USB 64 Go", stock: 15 },
  { id: 3, name: "Webcam HD", stock: 3 },
];

export async function initDb() {
  if (await db.exists("/users")) return;

  await db.push("/users", defaultUsers);
  await db.push("/products", defaultProducts);
  await db.push("/orders", []);
  console.log("Base créée avec les données de départ");
}

export async function getUsers() {
  return db.getObject<User[]>("/users");
}

export async function getProducts() {
  return db.getObject<Product[]>("/products");
}

export async function getOrders() {
  return db.getObject<Order[]>("/orders");
}

export async function saveProducts(products: Product[]) {
  await db.push("/products", products);
}

export async function saveOrders(orders: Order[]) {
  await db.push("/orders", orders);
}
