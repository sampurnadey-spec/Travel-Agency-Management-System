<?php
require_once __DIR__ . '/../config/rules.php';
allow('GET', 'PUT');
$me = require_role('customer');
auto_complete_bookings();

if (method() === 'PUT') {
    $in = body();
    $email = text($in, 'email', 120);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Please enter a valid email address.');
    if (is_staff_email($email)) fail('@travel.com emails are reserved for admins.');
    $password = (string) ($in['password'] ?? '');
    if ($password !== '' && (strlen($password) < 8 || strlen($password) > 72)) fail('New password must be 8 to 72 characters.');

    transaction(function () use ($in, $email, $password, $me) {
        query('UPDATE Account SET Username = ?, Email = ?, Phone = ? WHERE Account_ID = ?',
            [text($in, 'username', 60), $email, text($in, 'phone', 20), $me]);
        query('UPDATE Customer SET Address = ?, Passport_No = ? WHERE Account_ID = ?',
            [text($in, 'address'), strtoupper(text($in, 'passport_no', 20)), $me]);
        if ($password !== '') {
            query('UPDATE Account SET Password_Hash = ? WHERE Account_ID = ?', [password_hash($password, PASSWORD_DEFAULT), $me]);
        }
    });
}

$profile = row(
    "SELECT a.Username, a.Email, a.Phone, c.Address, c.Passport_No, c.Registered_On,
            IF(r.Account_ID IS NULL, 'New', 'Returning') AS Customer_Type,
            r.Visit_Count, r.Loyalty_Points, r.Discount_Tier
     FROM Account a
     INNER JOIN Customer c ON c.Account_ID = a.Account_ID
     LEFT JOIN Returning_Customer r ON r.Account_ID = c.Account_ID
     WHERE a.Account_ID = ?", [$me]);
$profile['discount'] = discount_for($me);
respond($profile);
