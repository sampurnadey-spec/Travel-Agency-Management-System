<?php
require_once __DIR__ . '/../config/bootstrap.php';
allow('GET', 'POST', 'PUT', 'DELETE');
$me = require_role('admin');

if (method() !== 'GET') {
    $in = body();
    $plate = strtoupper(text($in, 'Plate_No', 30));
    if (method() === 'DELETE') {
        query('DELETE FROM Route_Management WHERE Plate_No = ?', [$plate]);
    } else {
        $values = [
            text($in, 'Vehicle_Type', 40), integer($in, 'Seat_Capacity', 1, 500),
            choice($in, 'Status', ['Available', 'Maintenance', 'Retired']),
            text($in, 'Driver_Name', 100), number($in, 'Driver_Rating', 0, 5), $me,
        ];
        if (method() === 'POST') {
            query('INSERT INTO Route_Management (Vehicle_Type, Seat_Capacity, Status, Driver_Name, Driver_Rating, Admin_ID, Plate_No)
                   VALUES (?, ?, ?, ?, ?, ?, ?)', [...$values, $plate]);
        } else { // the plate number is the primary key, so it is not editable
            query('UPDATE Route_Management SET Vehicle_Type=?, Seat_Capacity=?, Status=?, Driver_Name=?, Driver_Rating=?, Admin_ID=? WHERE Plate_No=?',
                [...$values, $plate]);
        }
    }
}
respond(rows('SELECT * FROM Route_Management ORDER BY Plate_No'));
