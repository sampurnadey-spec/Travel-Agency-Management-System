<?php
// An admin's own account: name, phone and password. The email cannot be changed.
require_once __DIR__ . '/../config/bootstrap.php';
allow('GET', 'PUT');
$me = require_role('admin');

if (method() === 'PUT') {
    $in = body();
    $new = (string) ($in['new_password'] ?? '');
    transaction(function () use ($in, $new, $me) {
        query('UPDATE Account SET Username = ?, Phone = ? WHERE Account_ID = ?',
            [text($in, 'username', 60), text($in, 'phone', 20), $me]);
        if ($new !== '') {
            if (strlen($new) < 8 || strlen($new) > 72) fail('New password must be 8 to 72 characters.');
            $hash = value('SELECT Password_Hash FROM Account WHERE Account_ID = ?', [$me]);
            if (!password_verify((string) ($in['current_password'] ?? ''), $hash)) fail('Your current password is wrong.');
            query('UPDATE Account SET Password_Hash = ? WHERE Account_ID = ?', [password_hash($new, PASSWORD_DEFAULT), $me]);
        }
    });
}

respond(row('SELECT Username, Email, Phone FROM Account WHERE Account_ID = ?', [$me]));
