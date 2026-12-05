SNACK BELL is a standalone React web application built to eliminate rush-hour counter bottlenecks at college canteens. Designed for ACE Engineering College (aceec.ac.in), it streamlines student ordering, digital payments, and counter fulfillment in a responsive, single-page interface backed by localStorage persistence.

Core Features:
Student Ordering & Nutrition: Students sign in using their college roll numbers, browse food photo cards with prep times, and check calorie, protein, and carbohydrate breakdowns before adding items to a cart with toggleable 5% GST.

UPI Checkout & 3-Digit Tokens:
Instant UPI QR payment generates a digital receipt and a collision-free, single-use 3-digit pickup token (100–999) to eliminate queue confusion at the counter.

Snacksy AI Assistant:
A freely draggable, context-aware circular assistant answers student questions on menu items, prices, prep times, macros, and counter pickup steps.

Admin Counter & Analytics:
Protected admin access (ADMIN01) enables one-time token redemption, live order status updates, menu CRUD with HTML5 Canvas local image compression, stock controls, and item-level sales analytics with CSV export.

Tech Stack & Deployment:
Built with React, JavaScript, HTML5 Canvas, CSS (Fredoka and Poppins typography), and browser localStorage. Because it requires no external backend, the app deploys cleanly on GitHub Pages or Vercel—clone the repository, run npm install, and launch locally with npm start.
