<?php
require_once __DIR__ . '/../config/rules.php';
allow('GET', 'POST');
$me = require_role('customer');
auto_complete_bookings();

if (method() === 'GET') {
    respond(rows(
        'SELECT x.*, p.Package_Name, s.Last_4_Digit
         FROM Payment x
         INNER JOIN Booking b ON b.Booking_ID = x.Booking_ID
         INNER JOIN Tour_Package p ON p.Package_ID = b.Package_ID
         LEFT JOIN Saved_Payment_Method s ON s.SPM_ID = x.SPM_ID
         WHERE b.Customer_ID = ? ORDER BY x.Payment_ID DESC', [$me]));
}

$in = body();
$bookingId = integer($in, 'booking_id', 1, 2147483647);
$amount = round(number($in, 'amount', 1), 2);

transaction(function () use ($in, $bookingId, $amount, $me) {
    $booking = row('SELECT * FROM Booking WHERE Booking_ID = ? AND Customer_ID = ? FOR UPDATE', [$bookingId, $me]);
    if (!$booking) fail('Booking not found.', 404);
    if ($booking['Booking_Status'] !== 'Pending') fail('This booking does not accept payments.');

    $covered = value("SELECT COALESCE(SUM(Amount),0) FROM Payment WHERE Booking_ID = ? AND Payment_Status IN ('Completed','Pending')", [$bookingId]);
    $due = round($booking['Total_Cost'] - $covered, 2);
    if ($amount > $due) fail("Only $due BDT is left to pay.");

    if (($in['spm_id'] ?? 'cash') === 'cash') {
        // Cash stays Pending until the admin receives it.
        query("INSERT INTO Payment (Amount, Method, Payment_Status, Booking_ID) VALUES (?, 'Cash', 'Pending', ?)", [$amount, $bookingId]);
    } else {
        $saved = row('SELECT * FROM Saved_Payment_Method WHERE SPM_ID = ? AND Customer_ID = ?', [integer($in, 'spm_id', 1, 2147483647), $me]);
        if (!$saved) fail('Unknown payment method.');
        // Demo only: there is no real payment gateway.
        query('INSERT INTO Payment (Amount, Method, Booking_ID, SPM_ID) VALUES (?, ?, ?, ?)',
            [$amount, $saved['Method_Type'], $bookingId, $saved['SPM_ID']]);
        confirm_if_paid($bookingId);
    }
});

respond(booking_details($bookingId), 201);
