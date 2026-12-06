# Ticketing Platform

A distributed ticket marketplace built with Node.js, TypeScript, React, and Kubernetes. The application is split into independently deployed services that coordinate ticket reservations and payments through events.

> **Project status:** Educational microservices project. Review the security and deployment notes before using it with real users or payments.

## Contents

- [Features](#features)
- [Architecture](#architecture)
- [Technology stack](#technology-stack)
- [API overview](#api-overview)
- [Run with Kubernetes](#run-with-kubernetes)
- [Local development](#local-development)
- [Tests and type checks](#tests-and-type-checks)
- [Configuration](#configuration)
- [Security and deployment notes](#security-and-deployment-notes)

## Features

- User registration, sign-in, sign-out, and session-aware requests.
- Ticket browsing, creation, and owner-controlled editing.
- Time-limited ticket reservations and order cancellation.
- Stripe checkout integration for eligible orders.
- Asynchronous service communication using NATS Streaming events.
- Delayed order expiration using Redis and Bull.
- Kubernetes manifests and Skaffold configuration for a multi-service development environment.

## Architecture

```mermaid
flowchart LR
    Browser[Browser] --> Ingress[NGINX Ingress<br/>ticketing.dev]
    Ingress --> Client[Next.js Client]
    Ingress --> Auth[Auth API]
    Ingress --> Tickets[Tickets API]
    Ingress --> Orders[Orders API]
    Ingress --> Payments[Payments API]
    Auth --> AuthDB[(Auth MongoDB)]
    Tickets --> TicketsDB[(Tickets MongoDB)]
    Orders --> OrdersDB[(Orders MongoDB)]
    Payments --> PaymentsDB[(Payments MongoDB)]
    Tickets <--> NATS[NATS Streaming]
    Orders <--> NATS
    Payments <--> NATS
    Expiration[Expiration Worker] <--> NATS
    Expiration --> Redis[(Redis / Bull)]
    Payments --> Stripe[Stripe]
```

Each API service owns its MongoDB database. Services maintain local copies of relevant data and exchange versioned events through NATS Streaming; those copies are updated asynchronously rather than in a cross-service database transaction.

### Services

| Service      | Responsibility                                                                                             |
| ------------ | ---------------------------------------------------------------------------------------------------------- |
| `auth`       | User accounts, password verification, and JWT-backed cookie sessions.                                      |
| `tickets`    | Ticket catalog and ticket ownership; publishes ticket changes.                                             |
| `orders`     | Reservations, order lifecycle, and order status.                                                           |
| `payments`   | Stripe charges and payment records.                                                                        |
| `expiration` | Schedules reservation expiry jobs and publishes expiration events.                                         |
| `client`     | Next.js and React storefront and account/checkout pages.                                                   |
| `common`     | Shared TypeScript errors, middleware, event contracts, and order types, published as `@zbgtickets/common`. |

### Event flow

1. Tickets publishes ticket creation and update events. Orders consumes them to maintain a local ticket copy.
2. An order reserves a ticket for 15 minutes. Orders publishes the order event; Tickets records the reservation and Expiration schedules its delayed job.
3. Payments consumes order events. After a successful eligible charge, it publishes a payment event and Orders marks the order complete.
4. Cancellation or expiration releases the reservation through events consumed by the relevant services.

## Technology stack

- **Backend:** Node.js, TypeScript, Express, Mongoose
- **Frontend:** Next.js 14, React 18, Axios, Bootstrap
- **Data and messaging:** MongoDB, NATS Streaming, Redis, Bull
- **Payments:** Stripe
- **Development and deployment:** Docker, Kubernetes, Skaffold, NGINX Ingress
- **Shared package:** `@zbgtickets/common` 1.0.12

## API overview

All API routes are served through the ingress on `ticketing.dev`.

| Method   | Path                     | Purpose                                                        |
| -------- | ------------------------ | -------------------------------------------------------------- |
| `POST`   | `/api/users/signup`      | Create an account with an email and password.                  |
| `POST`   | `/api/users/signin`      | Sign in and establish a session.                               |
| `POST`   | `/api/users/signout`     | End the current session.                                       |
| `GET`    | `/api/users/currentuser` | Return the current user, or `null`.                            |
| `GET`    | `/api/tickets`           | List tickets.                                                  |
| `POST`   | `/api/tickets`           | Create a ticket (authenticated).                               |
| `GET`    | `/api/tickets/:id`       | Retrieve a ticket.                                             |
| `PUT`    | `/api/tickets/:id`       | Update an owned, unreserved ticket (authenticated).            |
| `GET`    | `/api/orders`            | List the signed-in user's orders.                              |
| `POST`   | `/api/orders`            | Create an order for a ticket (authenticated).                  |
| `GET`    | `/api/orders/:orderId`   | Retrieve an owned order (authenticated).                       |
| `DELETE` | `/api/orders/:orderId`   | Cancel an owned, incomplete order (authenticated).             |
| `POST`   | `/api/payments`          | Charge an eligible order using a Stripe token (authenticated). |

Request validation and authorization are enforced by the corresponding service routes. See each service's `src/routes` directory for request schemas and response details.

## Run with Kubernetes

The checked-in Skaffold configuration builds the six application images and applies the manifests under `infra/k8s`. The setup expects a working Kubernetes cluster, Docker, Skaffold, and an NGINX Ingress Controller.

1. Clone the repository and enter it:

   ```sh
   git clone https://github.com/zeyadbilal/ticketing.git
   cd ticketing
   ```

2. Configure credentials as Kubernetes secrets **before** starting Skaffold. The secret manifests are intentionally ignored by Git. Supply your own values; never commit production credentials.

   ```sh
   kubectl create secret generic jwt-secret \
     --from-literal=JWT_KEY='<use-a-strong-random-secret>'

   kubectl create secret generic stripe-secret \
     --from-literal=STRIPE_KEY='<your-stripe-secret-key>'

   # Optional: without this key, checkout is unavailable in the client.
   kubectl create secret generic stripe-publishable-secret \
     --from-literal=NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY='<your-stripe-publishable-key>'
   ```

   These commands create secrets in the current Kubernetes namespace. Use Stripe test-mode credentials while developing and follow your cluster's secret-management guidance for anything beyond local learning.

3. Start the development deployment:

   ```sh
   skaffold dev
   ```

4. Configure local DNS so `ticketing.dev` resolves to the ingress controller's address, then open `http://ticketing.dev`. The correct address depends on your Kubernetes environment; check the ingress controller's documentation and status for how to reach it.

Skaffold is configured with `push: false`, so it builds images for the local cluster rather than publishing them to a registry. Stop the development session with `Ctrl+C`.

## Local development

There is no root package manifest or Docker Compose configuration. Each service is a separate Node.js package. Install dependencies and run its scripts from that service's directory, for example:

```sh
cd tickets
npm install
npm run start
```

Repeat for `auth`, `orders`, `payments`, `expiration`, or `client` as needed. The client provides `npm run dev`; backend services provide `npm run start`. The API services require reachable MongoDB instances and their configured environment variables; services using event messaging also require NATS Streaming, and `expiration` additionally requires Redis. The Kubernetes manifests provide service dependencies for the cluster-based setup.

The `common` package is consumed by services as the published npm package `@zbgtickets/common`; editing `common/src` alone does not update the dependency used by those services. Its package scripts include `npm run build`.

## Tests and type checks

Backend service packages (except `auth`) expose Jest tests and a TypeScript check. Run from each service directory:

```sh
npm test
npm run typecheck
```

The `auth` package exposes `npm test` in Jest watch mode and does not define a `typecheck` script. The `client` package currently defines `npm run dev` only.

## Configuration

| Variable                             | Used by                                       | Description                                                                            |
| ------------------------------------ | --------------------------------------------- | -------------------------------------------------------------------------------------- |
| `JWT_KEY`                            | `auth`, `tickets`, `orders`, `payments`       | Secret used for JWT signing and verification. Kubernetes reads it from `jwt-secret`.   |
| `MONGO_URI`                          | API services                                  | Connection string for that service's MongoDB database.                                 |
| `NATS_CLIENT_ID`                     | `tickets`, `orders`, `payments`, `expiration` | Unique NATS Streaming client identifier.                                               |
| `NATS_URL`                           | `tickets`, `orders`, `payments`, `expiration` | NATS Streaming server address.                                                         |
| `NATS_CLUSTER_ID`                    | `tickets`, `orders`, `payments`, `expiration` | NATS Streaming cluster name; the Kubernetes manifests use `ticketing`.                 |
| `REDIS_HOST`                         | `expiration`                                  | Redis host used by the expiration queue.                                               |
| `STRIPE_KEY`                         | `payments`                                    | Stripe secret API key; use a test key for development.                                 |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | `client`                                      | Stripe publishable key used by the checkout UI; optional in the Kubernetes deployment. |
| `COOKIE_SECURE`                      | `auth`, `orders`, `payments`                  | When set to the string `true`, enables secure cookies in these services.               |

The Kubernetes manifests set in-cluster service values for the database, NATS, and Redis URLs. For standalone local runs, set the relevant variables for each process and point them to services accessible from your development machine. See `infra/k8s` and each service's `src/index.ts` for deployment-specific details.

## Security and deployment notes

- This repository is intended for learning and development, not as a production-ready deployment template.
- Never commit `.env` files, API keys, JWT signing secrets, or Kubernetes secret manifests. Replace any credential that has been exposed.
- Use HTTPS and secure cookie settings in a real deployment; configure ingress TLS and trusted proxy behavior appropriately.
- The included Kubernetes manifests are minimal development examples. Review storage persistence, probes, resource limits, replicas, network policies, and secret management before deployment.
- NATS Streaming is used by this project; verify its lifecycle and support status before choosing it for a new production system.
