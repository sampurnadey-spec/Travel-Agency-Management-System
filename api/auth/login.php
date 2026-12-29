<?php
require_once __DIR__ . '/../config/bootstrap.php';
allow('POST');
$in = body();

$account = row('SELECT Account_ID, Password_Hash, Account_Status FROM Account WHERE Email = ?', [text($in, 'email', 120)]);
if (!$account || !password_verify(text($in, 'password', 72), $account['Password_Hash'])) fail('Wrong email or password.', 401);
if ($account['Account_Status'] !== 'Active') fail('This account is blocked. Contact the agency.', 403);

session_regenerate_id(true);
$_SESSION['account_id'] = $account['Account_ID'];
respond(current_user());
