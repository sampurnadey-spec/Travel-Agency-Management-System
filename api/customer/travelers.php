<?php
require_once __DIR__ . '/../config/bootstrap.php';
allow('GET', 'POST', 'PUT', 'DELETE');
$me = require_role('customer');

if (method() !== 'GET') {
    $in = body();
    if (method() === 'DELETE') {
        query('DELETE FROM Saved_Traveler WHERE Traveler_ID = ? AND Customer_ID = ?', [integer($in, 'Traveler_ID'), $me]);
    } else {
        $values = [text($in, 'Traveler_Name', 100), strtoupper(text($in, 'Passport_No', 20))];
        if (method() === 'POST') {
            query('INSERT INTO Saved_Traveler (Traveler_Name, Passport_No, Customer_ID) VALUES (?, ?, ?)', [...$values, $me]);
        } else {
            query('UPDATE Saved_Traveler SET Traveler_Name = ?, Passport_No = ? WHERE Traveler_ID = ? AND Customer_ID = ?',
                [...$values, integer($in, 'Traveler_ID'), $me]);
        }
    }
}

respond(rows('SELECT Traveler_ID, Traveler_Name, Passport_No FROM Saved_Traveler WHERE Customer_ID = ? ORDER BY Traveler_ID', [$me]));
