<?php
// Dashboard totals plus report queries. The SQL is sent along so it can be shown on screen.
require_once __DIR__ . '/../config/rules.php';
allow('GET');
require_role('admin');
auto_complete_bookings();

$reports = [
    ['Revenue by package', 'LEFT JOIN + GROUP BY: packages with no sales still appear.', "
SELECT p.Package_Name,
       COUNT(DISTINCT b.Booking_ID) AS Bookings,
       COALESCE(SUM(x.Amount), 0) AS Revenue
FROM Tour_Package p
LEFT JOIN Booking b ON b.Package_ID = p.Package_ID AND b.Booking_Status <> 'Cancelled'
LEFT JOIN Payment x ON x.Booking_ID = b.Booking_ID AND x.Payment_Status = 'Completed'
GROUP BY p.Package_ID, p.Package_Name
ORDER BY Revenue DESC"],
    ['Passenger list for upcoming bookings', '5-table INNER JOIN, plus LEFT JOIN because a hotel is optional.', "
SELECT p.Package_Name, b.Booking_ID, t.Traveler_Name, bd.Seat_No,
       a.Username AS Booked_By, ac.Hotel_Name
FROM Booking_Details bd
INNER JOIN Booking b ON b.Booking_ID = bd.Booking_ID
INNER JOIN Tour_Package p ON p.Package_ID = b.Package_ID
INNER JOIN Saved_Traveler t ON t.Traveler_ID = bd.Traveler_ID
INNER JOIN Account a ON a.Account_ID = b.Customer_ID
LEFT JOIN Accommodation ac ON ac.Accommodation_ID = bd.Accommodation_ID
WHERE b.Booking_Status IN ('Pending', 'Confirmed')
ORDER BY p.Package_Name, bd.Seat_No"],
    ['Top customers', 'GROUP BY + HAVING: customers who have paid more than 10,000 BDT.', "
SELECT a.Username, a.Email, COUNT(DISTINCT b.Booking_ID) AS Trips, SUM(x.Amount) AS Total_Paid
FROM Account a
INNER JOIN Booking b ON b.Customer_ID = a.Account_ID
INNER JOIN Payment x ON x.Booking_ID = b.Booking_ID
WHERE x.Payment_Status = 'Completed'
GROUP BY a.Account_ID, a.Username, a.Email
HAVING SUM(x.Amount) > 10000
ORDER BY Total_Paid DESC"],
    ['Premium packages', 'Subquery: packages priced above the average price.', "
SELECT Package_Name, Price, Duration_Days
FROM Tour_Package
WHERE Price > (SELECT AVG(Price) FROM Tour_Package)
ORDER BY Price DESC"],
];

respond([
    'stats' => row("SELECT
        (SELECT COUNT(*) FROM Customer) AS customers,
        (SELECT COUNT(*) FROM Tour_Package) AS packages,
        (SELECT COUNT(*) FROM Booking WHERE Booking_Status IN ('Pending','Confirmed')) AS active_bookings,
        (SELECT COUNT(*) FROM Payment WHERE Payment_Status = 'Pending') AS pending_payments,
        (SELECT COALESCE(SUM(Amount),0) FROM Payment WHERE Payment_Status = 'Completed') AS revenue"),
    'reports' => array_map(fn($r) => ['title' => $r[0], 'note' => $r[1], 'sql' => trim($r[2]), 'rows' => rows($r[2])], $reports),
]);
