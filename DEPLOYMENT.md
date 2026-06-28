# Production Deployment Guide: Woven Banaras Full-Stack System

This guide outlines exactly how to deploy your full-stack system—including the **PostgreSQL database**, **Express backend API**, **Next.js admin panel**, and **Android mobile client**—to production-ready live environments.

---

## Architecture Overview

```
                      +-----------------------------+
                      |     Next.js Admin Panel     |
                      |   (Deployed on Vercel)     |
                      +--------------+--------------+
                                     |
                                     | (REST API Calls)
                                     v
+------------------------+    +--------------+--------------+
|   Android App Client   |--->|    Express Backend API      |
|  (Kotlin/Compose APK)  |    |    (Deployed on Render)     |
+------------------------+    +--------------+--------------+
                                     |
                                     | (Database Pool Connection)
                                     v
                              +--------------+--------------+
                              |     PostgreSQL DB           |
                              |  (Neon, Supabase, Render)   |
                              +-----------------------------+
```

---

## Phase 1: PostgreSQL Database Deployment

The Express backend application is backed by a relational PostgreSQL database. You can host this on any cloud provider offering managed PG database instances (e.g., [Neon](https://neon.tech), [Supabase](https://supabase.com), [Render](https://render.com), or [AWS RDS](https://aws.amazon.com/rds/)).

### Step 1: Provision a Postgres Instance
1. Sign up/Log in to your preferred provider (e.g., **Neon** is recommended for rapid serverless PostgreSQL provisioning).
2. Create a new project and select your preferred region.
3. Once initialized, your host will generate a PostgreSQL Connection String resembling:
   ```text
   postgres://username:password@your-database-host.com/database_name?sslmode=require
   ```

### Step 2: Initialize the Database Schema
Execute the commands specified in `backend/schema.sql` to initialize your database structure.
* **Via Provider GUI:** Most modern hosts (like Neon or Supabase) have a built-in **SQL Editor / Console** in their dashboard. Copy the contents of `/backend/schema.sql` and run them.
* **Via Command Line (`psql`):**
  ```bash
  psql "postgres://username:password@your-database-host.com/database_name" -f backend/schema.sql
  ```

---

## Phase 2: Express Backend Server Deployment

The Express API serves raw product inventories, order logs, categories, and shopping configuration payloads.

### Recommended Host: Render (Web Service) or Railway
We will use [Render](https://render.com) for these instructions.

### Step 1: Push Project to GitHub
Initialize your Git repository, make sure your `.gitignore` excludes `node_modules` and localized `.env` secrets, and push your repository to your private or public GitHub profile.

### Step 2: Create a New Web Service on Render
1. Log in to Render and click **New > Web Service**.
2. Connect your GitHub repository.
3. Specify the following configuration:
   * **Name:** `woven-banaras-backend`
   * **Root Directory:** `backend` *(Critical: points to backend directory containing package.json)*
   * **Runtime:** `Node`
   * **Build Command:** `npm install`
   * **Start Command:** `npm start`

### Step 3: Configure Environment Variables
In the **Environment** tab of your Render Web Service dashboard, add the following key-value pairs using the credentials given by your Postgres provider:

| Variable | Recommended Value | Description |
| :--- | :--- | :--- |
| `NODE_ENV` | `production` | Sets Node to production mode |
| `PORT` | `3000` | The port the server binds to |
| `DB_USER` | `[Your_Database_User]` | Username from Postgres connection string |
| `DB_HOST` | `[Your_Database_Host]` | Managed domain name of the database host |
| `DB_NAME` | `[Your_Database_Name]` | Target database/schema name |
| `DB_PASSWORD` | `[Your_Database_Password]` | Database credentials secret |
| `DB_PORT` | `5432` | Standard PostgreSQL port |

> **Production Tip (SSL Connection):** If your provider (like Neon or Supabase) requires SSL/TLS encrypted traffic, make sure to add `?sslmode=require` if your libraries parsed connection strings. Since `backend/server.js` initializes the DB pool using standard parameters, you may optionally edit `backend/server.js` to enable SSL natively:
> ```js
> const pool = new Pool({
>   user: process.env.DB_USER,
>   host: process.env.DB_HOST,
>   database: process.env.DB_NAME,
>   password: process.env.DB_PASSWORD,
>   port: process.env.DB_PORT,
>   ssl: { rejectUnauthorized: false } // Required by some hosted suppliers
> });
> ```

Once environment keys are saved, the service will build and provide a live URL matching: `https://woven-banaras-backend.onrender.com`

---

## Phase 3: Next.js Admin Panel Deployment

The Next.js template offers a comprehensive Dashboard for administrative operators to adjust inventories, update prices, manage order states, and organize categorization schemes.

### Recommended Host: Vercel

### Step 1: Create a Vercel Web Project
1. Log in to your [Vercel](https://vercel.com) dashboard.
2. Select **Add New > Project** and link your GitHub repository.

### Step 2: Project Build Settings
By default, Vercel targets the repository root. Since the admin system is in its own subdirectory, customize the project setup page:
1. **Framework Preset:** `Next.js`
2. **Root Directory:** Click *Edit* and select `admin_panel`. Vercel automatically adjusts build parameters dynamically.
3. Keep default Build and Install commands:
   * **Build Command:** `npm run build`
   * **Output Directory:** `.next`
   * **Install Command:** `npm install`

### Step 3: Configure Environment Variables
Vercel requires the API address of your live backend API. Under the **Environment Variables** section, add:

| Key | Example Value | Description |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | `https://woven-banaras-backend.onrender.com` | Base backend server address (**No trailing slash**) |

Click **Deploy**. Vercel will build the Next.js bundle and deploy it to a live production URL (e.g., `https://woven-banaras-admin.vercel.app`).

---

## Phase 4: Connecting the Android App Client

The Jetpack Compose Android client needs to point to your live deployed backend to load products, save user wishlists, and register customers.

### Step 1: Define Your API Endpoint in Code
1. Open the file: `/app/src/main/java/com/example/data/ShopRepository.kt`
2. Find the database/API initialization constant inside the `companion object` (around line 147):
   ```kotlin
   // BEFORE (Local Emulator loopback)
   val retrofit = Retrofit.Builder()
       .baseUrl("http://10.0.2.2:3000/") 
       .addConverterFactory(MoshiConverterFactory.create(moshi))
       .build()
   ```
3. Change it to your live deployed backend URL (**Must end with a trailing slash `/` for Retrofit standard parsing**):
   ```kotlin
   // AFTER (Production Live Base URL)
   val retrofit = Retrofit.Builder()
       .baseUrl("https://woven-banaras-backend.onrender.com/") 
       .addConverterFactory(MoshiConverterFactory.create(moshi))
       .build()
   ```

### Step 2: Safe Mobile Protocols (HTTPS)
* **Encryption standard:** Modern Android prevents cleartxt (unencrypted `http://`) transmissions by default to safeguard user transactions. Deploying your backend Server over HTTPS (default on Render/Railway) makes certain the app integrates seamlessly without modifying Android's target security files.
* If using test environments over raw HTTP, you must declare Cleartext permission in `/app/src/main/AndroidManifest.xml`:
  ```xml
  <application
      android:usesCleartextTraffic="true"
      ... >
  ```

### Step 3: Building your Production APK
You can run a local build and output the raw APK directly in your environment.
Run the compilation task using Gradle:
```bash
gradle assembleDebug
```
The compiled output is stored in:
`/app/build/outputs/apk/debug/app-debug.apk`

---

## Verification & Workflow Checklist

After complete configuration, verify your pipeline is operating securely:

1. **Category Mapping:** Visit the deployed Admin Panel. Create a new Category (e.g., "Wedding Special Collection").
2. **Server Sync:** Check your Postgres Database using your GUI or console to verify the new category row contains a serial state.
3. **Product Inventory:** Create a new Saree item in the Admin Panel. Assign it the category "Wedding Special Collection".
4. **Mobile Query:** Launch the Android Client on a physical device or emulator. Navigate to the **Products Library (Product Grid Screen)**.
5. **Real-time Status:** Verify the newly-added Saree and the custom "Wedding Special Collection" category filter appear successfully inside the Compose view!
