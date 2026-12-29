<?php
require_once __DIR__ . '/../config/bootstrap.php';
allow('GET', 'POST', 'PUT', 'DELETE');
$me = require_role('admin');

if (method() !== 'GET') {
    $in = body();
    if (method() === 'DELETE') {
        query('DELETE FROM Accommodation WHERE Accommodation_ID = ?', [integer($in, 'Accommodation_ID')]);
    } else {
        $values = [
            text($in, 'Hotel_Name', 120), text($in, 'Address'), text($in, 'Contact_No', 20),
            integer($in, 'Star_Rating', 1, 5), text($in, 'Room_Type', 40), integer($in, 'Capacity', 1, 1000),
            number($in, 'Price_Per_Night'), (int) !empty($in['Is_Available']), $me,
        ];
        if (method() === 'POST') {
            query('INSERT INTO Accommodation (Hotel_Name, Address, Contact_No, Star_Rating, Room_Type, Capacity, Price_Per_Night, Is_Available, Admin_ID)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', $values);
        } else {
            query('UPDATE Accommodation SET Hotel_Name=?, Address=?, Contact_No=?, Star_Rating=?, Room_Type=?, Capacity=?, Price_Per_Night=?, Is_Available=?, Admin_ID=?
                   WHERE Accommodation_ID=?', [...$values, integer($in, 'Accommodation_ID')]);
        }
    }
}
respond(rows('SELECT * FROM Accommodation ORDER BY Accommodation_ID'));
