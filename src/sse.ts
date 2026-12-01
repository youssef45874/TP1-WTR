import type { Response } from "express";

type Client = {
  res: Response;
  orderId: number | null;
};

const clients = new Set<Client>();
let id = 0;

export function addClient(res: Response, orderId: number | null) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  res.flushHeaders();
  res.write("retry: 5000\n\n");

  const ping = setInterval(() => {
    res.write(": ping\n\n");
  }, 15_000);

  const client: Client = { res, orderId };
  clients.add(client);
  console.log(`Abonné ajouté (${clients.size} connectés)`);

  res.on("close", () => {
    clearInterval(ping);
    clients.delete(client);
    console.log(`Abonné parti (${clients.size} connectés)`);
  });
}

export function sendEvent(event: string, data: unknown, orderId: number | null = null) {
  const msg = `id: ${++id}\nevent: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

  for (const client of clients) {
    if (client.orderId === null || client.orderId === orderId) {
      client.res.write(msg);
    }
  }
}
