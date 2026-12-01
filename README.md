# TP noté 1 - Suivi de commandes en SSE

Dépôt Git : https://github.com/youssef45874/TP1-WTR

## Lancement

```
docker compose up --build -d
```

Puis ouvrir http://localhost:3000 (boutique) ou http://localhost:3000/suivi.html?id=1 (suivi d'une commande).

Sans Docker : `npm install` puis `npm run dev`.

## API

Les erreurs renvoient `{ "error": "message" }`.

- `GET /users` : liste des clients (200)
- `GET /products` : liste des produits et leur stock (200)
- `GET /orders` : liste des commandes (200)
- `GET /orders/:id` : une commande (200, 404 si introuvable)
- `POST /orders` : body `{ "userId": 1, "productId": 2, "quantity": 1 }`
  - 201 commande créée, le stock baisse
  - 400 champ manquant ou invalide
  - 404 client ou produit introuvable
  - 409 stock insuffisant
- `PATCH /orders/:id/status` : body `{ "status": "shipped" }`, avance d'un statut (preparing -> shipped -> delivered)
  - 200 ok
  - 400 statut inconnu
  - 404 commande introuvable
  - 409 pas le statut suivant
- `PATCH /orders/:id/cancel` : annule une commande en préparation et rend le stock
  - 200 ok
  - 404 commande introuvable
  - 409 commande déjà expédiée, livrée ou annulée

Une commande expédiée passe en `delivered` toute seule au bout de 20 secondes.

## SSE

- `GET /stream` : tous les événements
- `GET /orders/:id/stream` : seulement ceux de la commande (404 si elle n'existe pas)

Événements : `order-created`, `order-status`, `order-cancelled` et `stock-updated`.
