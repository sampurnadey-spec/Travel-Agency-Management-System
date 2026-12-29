# Safar Travel: Travel Agency Management System (CSE370)

Tour package booking with hotels, transport, payments and loyalty discounts.
**Stack:** React + Vite + Tailwind CSS, plain PHP 8 REST API (PDO), MySQL/MariaDB.

## Run it with XAMPP
1. Unzip and copy the `travel-agency` folder into `C:\xampp\htdocs\`.
2. In the XAMPP Control Panel start **Apache** and **MySQL**.
3. Open http://localhost/phpmyadmin, go to **Import**, choose `database/travel_agency.sql`, click **Import**.
4. Open http://localhost/travel-agency/

Node.js is **not** needed to run the project: the built site is already in `app/`.
If your MySQL root user has a password, set it in `api/config/db.php`.

## Edit it in VS Code
Open the `travel-agency` folder (File > Open Folder).
- PHP or SQL changes: save and refresh the browser (re-import after SQL changes).
- React changes (needs [Node.js](https://nodejs.org) 22.12 or newer), with Apache and MySQL running:

```
cd frontend
npm install
npm run dev      # live preview at http://localhost:5173
npm run build    # updates app/ so XAMPP shows your changes
```
The live preview expects the folder to be at `htdocs/travel-agency`.

## Test accounts
| Role | Email | Password | Notes |
|---|---|---|---|
| Admin | admin1@travel.com, Fahim@travel.com, Sampurna@travel.com, Noman@travel.com | admin123 | change it in Admin > My account |
| Customer | rahim@example.com | customer123 | Returning, Silver (10% off) |
| Customer | nusrat@example.com | customer123 | Returning, Bronze (5% off) |
| Customer | tanvir@example.com | customer123 | New customer |

## Admin accounts
The `@travel.com` domain is reserved for exactly four admins, all created by the SQL file with the password `admin123`:
`admin1@travel.com`, `Fahim@travel.com`, `Sampurna@travel.com`, `Noman@travel.com`.
- Each admin changes their own password in **Admin > My account** (the email is fixed).
- Any other `@travel.com` address is rejected on sign-up, and customers cannot use it.
- The allowed list is `ADMIN_EMAILS` in `api/config/bootstrap.php`.

## Package pictures
Admin > Packages > Add/Edit has a **Picture** box (JPG, PNG or WebP, up to 3 MB). The file is saved in `uploads/packages/`
and its path in `Tour_Package.Image_Path`. Customers see it on the package list and detail page.
Already imported an older database? Run `database/add_package_images.sql` once.

## Features
**Visitors:** browse, search and filter packages; view destinations, hotels and schedules; sign up.
**Customers:** book several travelers with seat and hotel choice; pay in full or in parts; cash or saved method;
cancel bookings; manage saved travelers, payment methods and profile; earn loyalty discounts.
**Admin:** dashboard with SQL reports; manage packages, hotels, vehicles and schedules; complete or cancel
bookings; approve cash payments; block customers.

## Demo script
1. Log in as `tanvir`, book a package, pay with **Cash**.
2. Log in as admin: **Payments > Approve**. The booking becomes Confirmed.
3. **Bookings > Complete**. In **Customers**, Tanvir moves from New to Returning.
4. Log in as `tanvir` again: the next booking gets 5% off.

## From EER to tables
| EER concept | Implementation |
|---|---|
| Account specialization (disjoint) | `Admin` and `Customer` share `Account`'s primary key |
| Customer specialization (disjoint, total) | `New_Customer` and `Returning_Customer`; a row moves between them |
| Weak entity Booking_Details | Primary key `(Booking_ID, Detail_ID)`, cascade delete |
| Multivalued composite Destinations | `Tour_Package_Destination` |
| Composite attribute Driver | `Driver_Name`, `Driver_Rating` |
| M:N Located_In | `Package_Accommodation` |

### Differences from the schema diagram (update the diagram to match)
1. `Account.Password_Hash` added, needed for login.
2. `Package_Accommodation(Package_ID, Accommodation_ID)` added. The EER shows Located_In as M:N, but the schema has no table for it.
3. `Payment.Booking_ID` references `Booking`. The diagram's arrow points to `Booking_Details`, while the EER links Payment to Booking.

## Business rules
- Total = (price x travelers + hotel price per guest per night x (days - 1)) minus loyalty discount, calculated on the server.
- Pending becomes Confirmed when fully paid; an admin marks it Completed after the trip. Cancelling marks payments Refunded.
- Tiers by completed trips: Bronze 1-2 (5%), Silver 3-5 (10%), Gold 6+ (15%). 1 point per 1,000 BDT.
- Seats and hotel places are held by Pending and Confirmed bookings. Because `Booking` has no `Schedule_ID`,
  capacity is counted per package, not per departure date.

## SQL used
| Technique | Where |
|---|---|
| INNER JOIN across several tables | Passenger list (`api/admin/reports.php`) |
| LEFT JOIN + GROUP BY | Revenue by package, package catalogue |
| HAVING | Top customers |
| Subquery | Premium packages, seats left |
| Transactions + `SELECT ... FOR UPDATE` | Booking and payment (`api/customer/`) |
| PK, FK, UNIQUE, CHECK, ENUM | `database/travel_agency.sql` |

## Structure
```
travel-agency/
  api/         PHP REST API: config, auth, public, customer, admin
  database/    travel_agency.sql (schema + sample data)
  uploads/     package pictures added by admins
  frontend/    React source
  app/         built website served by Apache
```

## Security and limits
Passwords are hashed, queries use prepared statements, and the server checks the role on every protected request.
Payments are simulated (no real gateway).
