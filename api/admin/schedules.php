<?php
require_once __DIR__ . '/../config/bootstrap.php';
allow('GET', 'POST', 'PUT', 'DELETE');
$me = require_role('admin');

function when(array $in, string $key): string
{
    $raw = str_replace('T', ' ', text($in, $key, 19));
    $time = strtotime($raw);
    if ($time === false) fail('Invalid date and time.');
    return date('Y-m-d H:i:s', $time);
}

if (method() !== 'GET') {
    $in = body();
    if (method() === 'DELETE') {
        query('DELETE FROM Travel_Schedule WHERE Schedule_ID = ?', [integer($in, 'Schedule_ID')]);
    } else {
        $departure = when($in, 'Departure_Time');
        $arrival = when($in, 'Arrival_Time');
        if ($arrival <= $departure) fail('Arrival must be after departure.');
        $packageId = integer($in, 'Package_ID');
        $plate = text($in, 'Plate_No', 30);
        $pickup = text($in, 'Pickup_Point', 120);
        $id = method() === 'PUT' ? integer($in, 'Schedule_ID') : 0;

        transaction(function () use ($departure, $arrival, $packageId, $plate, $pickup, $id, $me) {
            $vehicle = row('SELECT Status FROM Route_Management WHERE Plate_No = ? FOR UPDATE', [$plate]);
            if (!$vehicle || $vehicle['Status'] !== 'Available') fail('That vehicle is not available.');
            // Two trips overlap if each one starts before the other ends.
            $clash = value('SELECT COUNT(*) FROM Travel_Schedule
                            WHERE Plate_No = ? AND Schedule_ID <> ? AND Departure_Time < ? AND Arrival_Time > ?',
                [$plate, $id, $arrival, $departure]);
            if ($clash) fail('This vehicle already has a trip during that time.');
            $values = [$pickup, $departure, $arrival, $packageId, $plate, $me];
            if ($id) {
                query('UPDATE Travel_Schedule SET Pickup_Point=?, Departure_Time=?, Arrival_Time=?, Package_ID=?, Plate_No=?, Admin_ID=? WHERE Schedule_ID=?',
                    [...$values, $id]);
            } else {
                query('INSERT INTO Travel_Schedule (Pickup_Point, Departure_Time, Arrival_Time, Package_ID, Plate_No, Admin_ID) VALUES (?, ?, ?, ?, ?, ?)', $values);
            }
        });
    }
}

respond(rows(
    'SELECT s.*, p.Package_Name, r.Vehicle_Type, r.Driver_Name
     FROM Travel_Schedule s
     INNER JOIN Tour_Package p ON p.Package_ID = s.Package_ID
     INNER JOIN Route_Management r ON r.Plate_No = s.Plate_No
     ORDER BY s.Departure_Time'));
