<?php
require_once __DIR__ . '/../config/rules.php';
allow('GET', 'PUT');
require_role('admin');
auto_complete_bookings();

if (method() === 'PUT') {
    $in = body();
    query('UPDATE Account a INNER JOIN Customer c ON c.Account_ID = a.Account_ID SET a.Account_Status = ? WHERE a.Account_ID = ?',
        [choice($in, 'Account_Status', ['Active', 'Blocked']), integer($in, 'Account_ID', 1, 2147483647)]);
}

respond(rows(
    "SELECT a.Account_ID, a.Username, a.Email, a.Phone, a.Account_Status, c.Passport_No, c.Registered_On,
            IF(r.Account_ID IS NULL, 'New', 'Returning') AS Customer_Type,
            r.Visit_Count, r.Loyalty_Points, r.Discount_Tier,
            (SELECT COUNT(*) FROM Booking b WHERE b.Customer_ID = c.Account_ID) AS Bookings
     FROM Customer c
     INNER JOIN Account a ON a.Account_ID = c.Account_ID
     LEFT JOIN Returning_Customer r ON r.Account_ID = c.Account_ID
     ORDER BY a.Account_ID"));
