<?php
require_once __DIR__ . '/../config/rules.php';
allow('GET', 'PUT');
require_role('admin');

if (method() === 'PUT') {
    $in = body();
    $id = integer($in, 'Payment_ID');
    $action = choice($in, 'action', ['approve', 'reject']);
    transaction(function () use ($id, $action) {
        $payment = row('SELECT * FROM Payment WHERE Payment_ID = ? FOR UPDATE', [$id]);
        if (!$payment || $payment['Payment_Status'] !== 'Pending') fail('Only pending payments can be changed.');
        query('UPDATE Payment SET Payment_Status = ? WHERE Payment_ID = ?', [$action === 'approve' ? 'Completed' : 'Failed', $id]);
        confirm_if_paid((int) $payment['Booking_ID']);
    });
}

respond(rows(
    'SELECT x.*, a.Username, p.Package_Name, s.Last_4_Digit
     FROM Payment x
     INNER JOIN Booking b ON b.Booking_ID = x.Booking_ID
     INNER JOIN Account a ON a.Account_ID = b.Customer_ID
     INNER JOIN Tour_Package p ON p.Package_ID = b.Package_ID
     LEFT JOIN Saved_Payment_Method s ON s.SPM_ID = x.SPM_ID
     ORDER BY x.Payment_ID DESC'));
