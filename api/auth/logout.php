<?php
require_once __DIR__ . '/../config/bootstrap.php';
allow('POST');
body();
$_SESSION = [];
session_destroy();
respond();
