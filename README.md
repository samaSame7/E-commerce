# Aperture & Tone: Online Marketplace

A small online marketplace where people can **list products and buy products** with the same account.
Admins check the users and the products, and visitors can browse without an account.

I built it with HTML, Tailwind CSS and JavaScript. The backend is a fake REST API made with
**JSON Server** and **JSON Server Auth**.

## What each person can do

### Guest (no account)

- See the approved products only
- Search products, filter them by category and sort them by price
- Open a product page

### Registered user (one account to sell and to buy)

- Sign up and log in
- **Sell:** add a product (title, description, category, price, stock and a picture), edit it later, change its stock
- See the orders that other people made on my products
- **Buy:** choose a quantity, confirm in a payment window (it is only a demo, no real money), and the order is saved
- See my order history
- I cannot buy my own product, and I cannot buy more than the stock

### Admin

- See all users, all products and all orders
- **Ban** or unban a user (a banned user cannot log in)
- **Approve** or **reject** a product (only approved products are shown to visitors)
- **Delete** a product

## Technologies

- HTML5
- Tailwind CSS (built with the Tailwind CLI)
- JavaScript (ES6)
- JSON Server 0.17 + JSON Server Auth (the mock backend)
- Font Awesome (icons)

## How to run it

1. Install the packages:
   ```
   npm install
   ```
2. Build the CSS (you only need this if `src/output.css` is missing or you changed the design):
   ```
   npm run build-css
   ```
3. Start the API:
   ```
   npm start
   ```
   It runs on `http://localhost:3000`.
4. Open `public/index.html` with the **Live Server** extension of VS Code
   (right click on the file, then "Open with Live Server").

> **Tip:** the API writes every change into `db.json`, and Live Server refreshes the page when a file changes.
> To stop that, the project has a `.vscode/settings.json` file that tells Live Server to ignore `db.json`.
> If the page still reloads after you press a button, restart Live Server.

## Demo accounts

| Role        | Email              | Password  |
| ----------- | ------------------ | --------- |
| Admin       | admin@aperture.com | Admin@123 |
| Banned User | user@gmail.com     | user123   |
| User        | user2@gmail.com    | user123   |

(user is banned on purpose, so you can see the "Your account has been banned" message.)

## Project structure

```
E-commerce_project/
├── db.json                  the database (users, products, orders)
├── package.json
├── tailwind.config.js
├── src/
│   ├── input.css            Tailwind input
│   └── output.css           the built CSS
└── public/
    ├── index.html           home page (products list)
    ├── index.js
    ├── auth.js              used by every page: the navbar and the page protection
    └── pages/
        ├── log-in-page/     login and sign up
        ├── product-page/    one product and the payment window
        ├── my-store-page/   list, edit my products and see their orders
        ├── my-orders-page/  my order history
        └── dashboard-page/  the admin dashboard
```

## API endpoints used

| What                           | Request                                                                           |
| ------------------------------ | --------------------------------------------------------------------------------- |
| Sign up / log in               | `POST /register`, `POST /login`                                                   |
| Visitors see approved products | `GET /products?isApproved=true`                                                   |
| Search, category, sort         | `GET /products?isApproved=true&q=headphones&category=home&_sort=price&_order=asc` |
| One product                    | `GET /products/:id`                                                               |
| My products                    | `GET /products?sellerId=:id`                                                      |
| Add a product                  | `POST /products`                                                                  |
| Edit a product                 | `PATCH /products/:id`                                                             |
| Buy a product                  | `POST /orders` (then `PATCH /products/:id` to lower the stock)                    |
| My order history               | `GET /orders?userId=:id`                                                          |
| Orders of one product          | `GET /orders?productId=:id`                                                       |
| Admin: all data                | `GET /users`, `GET /products`, `GET /orders`                                      |
| Admin: ban / unban             | `PATCH /users/:id` with `isActive`                                                |
| Admin: approve / reject        | `PATCH /products/:id` with `isApproved`                                           |
| Admin: delete a product        | `DELETE /products/:id`                                                            |

## Some things I did

- **Pictures** are saved as Base64 text inside the product. Before saving, the picture is made smaller
  (900 pixels, JPEG), so `db.json` and the home page stay small.
- **Buying** lowers the stock first and then saves the order. If saving the order fails, the stock goes back.
- **Pages are protected** by `auth.js`. For example, a visitor cannot open the dashboard,
  and the admin cannot open "My Store".
- **Search:** JSON Server's `?q=` looks inside every field of a product (even the picture text),
  so the page also checks that the words are really in the title or the description.

## Limits of this project

It is a learning project. The rules (who can buy, who can ban...) are checked in the JavaScript of the pages,
and the mock API has no real security: anyone who knows the address can open `/users` in the browser.
A real project would check everything on a real server.

## Author

Sama Sameh
