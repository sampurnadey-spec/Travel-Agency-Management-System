<?php
require_once __DIR__ . '/../config/bootstrap.php';
allow('POST');
$in = body();

$username = text($in, 'username', 60);
$email = text($in, 'email', 120);
$phone = text($in, 'phone', 20);
$password = text($in, 'password', 72);
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Please enter a valid email address.');
if (strlen($password) < 8) fail('Password must be at least 8 characters.');

// @travel.com is reserved: only the four listed admin emails may use it.
$isAdmin = is_staff_email($email);
if ($isAdmin && !is_admin_email($email)) fail('This @travel.com address is not an admin account.', 403);

if ($isAdmin) {
    // Admin sign-up: Account + Admin, and the admin chooses their own password.
    $id = transaction(function () use ($username, $email, $phone, $password) {
        query('INSERT INTO Account (Username, Phone, Email, Password_Hash) VALUES (?, ?, ?, ?)',
            [$username, $phone, $email, password_hash($password, PASSWORD_DEFAULT)]);
        $id = (int) db()->lastInsertId();
        query('INSERT INTO Admin (Admin_ID) VALUES (?)', [$id]);
        return $id;
    });
} else {
    $address = text($in, 'address');
    $passport = strtoupper(text($in, 'passport_no', 20));
    // Account -> Customer -> New_Customer must all succeed or none.
    $id = transaction(function () use ($username, $email, $phone, $address, $passport, $password) {
        query('INSERT INTO Account (Username, Phone, Email, Password_Hash) VALUES (?, ?, ?, ?)',
            [$username, $phone, $email, password_hash($password, PASSWORD_DEFAULT)]);
        $id = (int) db()->lastInsertId();
        query('INSERT INTO Customer VALUES (?, ?, ?, CURDATE())', [$id, $address, $passport]);
        query('INSERT INTO New_Customer VALUES (?)', [$id]);
        query('INSERT INTO Saved_Traveler (Traveler_Name, Passport_No, Customer_ID) VALUES (?, ?, ?)', [$username, $passport, $id]);
        return $id;
    });
}

session_regenerate_id(true);
$_SESSION['account_id'] = $id;
respond(current_user(), 201);
