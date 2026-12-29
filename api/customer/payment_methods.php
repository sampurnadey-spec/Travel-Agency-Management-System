<?php
require_once __DIR__ . '/../config/bootstrap.php';
allow('GET', 'POST', 'DELETE');
$me = require_role('customer');

if (method() === 'POST') {
    $in = body();
    $type = choice($in, 'Method_Type', ['Card', 'bKash', 'Nagad', 'Bank Transfer']);
    $digits = text($in, 'Last_4_Digit', 4);
    // Only the last 4 digits are ever stored, never a full card or account number.
    if (!preg_match('/^\d{4}$/', $digits)) fail('Enter exactly the last 4 digits.');
    query('INSERT INTO Saved_Payment_Method (Method_Type, Last_4_Digit, Customer_ID) VALUES (?, ?, ?)', [$type, $digits, $me]);
} elseif (method() === 'DELETE') {
    query('DELETE FROM Saved_Payment_Method WHERE SPM_ID = ? AND Customer_ID = ?', [integer(body(), 'SPM_ID'), $me]);
}

respond(rows('SELECT SPM_ID, Method_Type, Last_4_Digit FROM Saved_Payment_Method WHERE Customer_ID = ? ORDER BY SPM_ID', [$me]));
