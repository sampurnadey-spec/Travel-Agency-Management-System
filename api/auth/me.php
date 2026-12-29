<?php
require_once __DIR__ . '/../config/bootstrap.php';
allow('GET');
respond(current_user());
