# HydroMax Shop – ST0525 DBS CA1

HydroMax Shop is an e-commerce web application for a stainless steel bottle shop. This individual assignment extends the existing application with review management, comment management and an administrator sales order summary dashboard.

## Features

### Member
- Register and log in.
- Browse products and view product reviews.
- Create reviews for products purchased in completed orders.
- Retrieve, update and delete personal reviews.
- Comment on other members' reviews and reply to comments.
- Delete personal comments.

### Administrator
- View sales order records and summary statistics.
- Filter by date range, product category, gender and order status.
- Sort by order date, total amount, customer name or status.
- Export the displayed results as a CSV file.

## Technologies

- Frontend: HTML, CSS and JavaScript
- Backend: Node.js and Express.js
- Database: PostgreSQL (PL/pgSQL functions and stored procedures)
- Authentication: JWT and bcrypt
- Version control: Git and GitHub

## Installation and Setup

### Prerequisites
- Node.js and npm
- PostgreSQL
- pgAdmin (or another PostgreSQL client)
- Git

### 1. Clone the repository

```bash
git clone https://github.com/LWK1N/DBS-CA1-ay2627s2.git
cd DBS-CA1-ay2627s2/ecommerce
npm ci
```

If using the submitted source ZIP, extract it and open the folder containing `package.json` instead.

### 2. Set up the database

Create a PostgreSQL database named `ecommerce`.

Choose one of the following methods:

- **Recommended:** Restore the submitted final database backup into a new database, using the appropriate import or restore method for its format.
- **Fresh setup:** Execute the updated `CreateDbTable.sql` script, followed by `SeedData.sql`. Ensure that all the required functions and stored procedures are installed. If they are not already included in the setup script, import the exported `functions_&_stored_procedures.sql` file.

**Important:** The table creation script contains DROP TABLE statements. Run it only on a new or disposable database. Do not run it on a database containing data that you want to preserve.

### 3. Configure environment variables

Create a `.env` file in the same directory as `package.json`.

```env
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_postgresql_password
DB_NAME=ecommerce
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1d
```

Replace the database settings and JWT secret with your own local values. Do not commit the `.env` file or actual credentials to GitHub.

### 4. Start the application

```bash
npm start
```

For development with automatic restart:

```bash
npm run dev
```

Open http://localhost:3000 in your browser. If you configured another port, use that port instead.

## Application Pages

| Page | URL |
| --- | --- |
| Login | /auth/login |
| Register | /auth/register |
| Products and reviews | /product/retrieve |
| Create review | /review/create |
| My reviews | /review/retrieve/all |
| Update review | /review/update |
| Delete review | /review/delete |
| Admin dashboard | /admin/dashboard/salesOrderSummary |

The review update and delete pages can be accessed through My Reviews. Use a configured test member account (for example, johnsmith) or the configured admin account to test the relevant features. Test account passwords must match the hashes in the restored database. Do not publish private credentials in this README.

## Database Design

The database contains seven tables:

- member
- member_role
- product
- sale_order
- sale_order_item
- review
- comment

The review and comment tables were added to the existing database. Primary keys, foreign keys and constraints maintain data integrity.

| Function or procedure | Purpose |
| --- | --- |
| create_review | Creates a review for an eligible completed purchase |
| get_reviewable_products | Retrieves products eligible for review |
| get_reviews | Retrieves a member's reviews |
| update_review | Updates a member's own review |
| delete_review | Deletes a member's own review and its associated comments |
| create_comment | Creates a comment or reply with business-rule validation |
| get_comments | Retrieves comments and their parent relationships |
| delete_comment | Deletes a member's own comment while preserving other members' replies |
| get_sale_order_summary | Filters, sorts, groups and summarizes sales data |

## Design Assumptions

- Each member may submit one review per product, provided the product was purchased in a completed order.
- A review author cannot create a top-level comment on their own review but may reply to comments made by other members.
- A deleted comment with replies is retained as a placeholder to preserve the discussion thread; a comment without replies is removed.
- Sales summaries group order items by order and product. Revenue and average order value are based on completed orders within the selected filters.
- Sales amounts use the current product unit price because the existing order-item table does not store the historical purchase price.

## Testing

Verify that members can perform authorized review and comment operations and that invalid or unauthorized operations are rejected. Log in as admin to test the sales summary filters, sorting, statistics and CSV export. Non-admin accounts must be denied access to the admin API.

The original seeded order dates are in 2025. If necessary, select a date range covering 2025 or clear the date filters before searching.

## Module

ST0525 Database Systems – CA1  
Singapore Polytechnic | AY 2026/2027 Semester 2
