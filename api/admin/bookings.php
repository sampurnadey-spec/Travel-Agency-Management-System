<?php
require_once __DIR__ . '/../config/rules.php';
allow('GET', 'PUT');
require_role('admin');
auto_complete_bookings();

if (method() === 'GET' && isset($_GET['id'])) {
    respond(booking_details((int) $_GET['id']) ?? fail('Booking not found.', 404));
}

if (method() === 'PUT') {
    $in = body();
    $id = integer($in, 'Booking_ID');
    $action = choice($in, 'action', ['complete', 'cancel']);
    transaction(function () use ($id, $action) {
        $b = row('SELECT * FROM Booking WHERE Booking_ID = ? FOR UPDATE', [$id]);
        if (!$b) fail('Booking not found.', 404);
        if ($action === 'cancel') {
            if (!in_array($b['Booking_Status'], ['Pending', 'Confirmed'])) fail('This booking can no longer be cancelled.');
            cancel_booking($id);
        } else {
            if ($b['Booking_Status'] !== 'Confirmed') fail('Only a confirmed (fully paid) booking can be completed.');
            query("UPDATE Booking SET Booking_Status = 'Completed' WHERE Booking_ID = ?", [$id]);
            record_visit((int) $b['Customer_ID'], (float) $b['Total_Cost']);
        }
    });
}

$status = $_GET['status'] ?? '';
respond(rows(
    "SELECT b.Booking_ID, b.Booking_Date, b.Total_Cost, b.Num_Travelers, b.Booking_Status, a.Username, p.Package_Name,
            COALESCE(SUM(IF(x.Payment_Status = 'Completed', x.Amount, 0)), 0) AS Paid
     FROM Booking b
     INNER JOIN Account a ON a.Account_ID = b.Customer_ID
     INNER JOIN Tour_Package p ON p.Package_ID = b.Package_ID
     LEFT JOIN Payment x ON x.Booking_ID = b.Booking_ID
     WHERE ? = '' OR b.Booking_Status = ?
     GROUP BY b.Booking_ID
     ORDER BY b.Booking_ID DESC", [$status, $status]));
