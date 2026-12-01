import { JsonDB, Config } from "node-json-db";
import type { User, Product, Order } from "./types.js";

const db = new JsonDB(new Config("data/db", true, true, "/"));

const defaultUsers: User[] = [
  { id: 1, name: "Jean Dupont", username: "jdupont", email: "jean.dupont@exemple.fr" },
  { id: 2, name: "Marie Durand", username: "mdurand", email: "marie.durand@exemple.fr" },
];

const defaultProducts: Product[] = [
  { id: 1, name: "Casque", stock: 5 },
  { id: 2, name: "Écran", stock: 2 },
  { id: 3, name: "Souris", stock: 10 },
  { id: 4, name: "Clavier", stock: 8 },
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
