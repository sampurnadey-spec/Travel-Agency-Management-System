<?php
// Public catalogue. ?id= returns one package with everything needed to book it.
require_once __DIR__ . '/../config/rules.php';
allow('GET');
auto_complete_bookings();

$seatsLeft = "p.Capacity - (SELECT COUNT(*) FROM Booking_Details bd
    INNER JOIN Booking b ON b.Booking_ID = bd.Booking_ID
    WHERE b.Package_ID = p.Package_ID AND b.Booking_Status IN " . ACTIVE . ')';

if (isset($_GET['id'])) {
    $id = (int) $_GET['id'];
    $package = row("SELECT p.*, $seatsLeft AS Seats_Left FROM Tour_Package p WHERE p.Package_ID = ?", [$id]);
    if (!$package) fail('Package not found.', 404);
    $package['destinations'] = rows('SELECT Country, Place_Name, Attractions FROM Tour_Package_Destination WHERE Package_ID = ?', [$id]);
    $package['hotels'] = rows(
        'SELECT a.Accommodation_ID, a.Hotel_Name, a.Address, a.Star_Rating, a.Room_Type, a.Price_Per_Night,
                a.Capacity - (SELECT COUNT(*) FROM Booking_Details bd INNER JOIN Booking b ON b.Booking_ID = bd.Booking_ID
                              WHERE bd.Accommodation_ID = a.Accommodation_ID AND b.Booking_Status IN ' . ACTIVE . ') AS Places_Left
         FROM Package_Accommodation pa
         INNER JOIN Accommodation a ON a.Accommodation_ID = pa.Accommodation_ID
         WHERE pa.Package_ID = ? AND a.Is_Available = 1', [$id]);
    $package['schedules'] = rows(
        'SELECT s.Schedule_ID, s.Pickup_Point, s.Departure_Time, s.Arrival_Time, r.Vehicle_Type, r.Driver_Name, r.Driver_Rating
         FROM Travel_Schedule s INNER JOIN Route_Management r ON r.Plate_No = s.Plate_No
         WHERE s.Package_ID = ? ORDER BY s.Departure_Time', [$id]);
    $package['seats'] = seat_labels((int) $package['Capacity']);
    $package['taken_seats'] = taken_seats($id);
    $user = current_user();
    $package['discount'] = $user && $user['role'] === 'customer' ? discount_for((int) $user['Account_ID']) : 0;
    respond($package);
}

respond(rows(
    "SELECT p.Package_ID, p.Package_Name, p.Image_Path, p.Price, p.Duration_Days, p.Capacity, $seatsLeft AS Seats_Left,
            GROUP_CONCAT(DISTINCT d.Country SEPARATOR ', ') AS Countries,
            GROUP_CONCAT(DISTINCT d.Place_Name SEPARATOR ', ') AS Places
     FROM Tour_Package p
     LEFT JOIN Tour_Package_Destination d ON d.Package_ID = p.Package_ID
     GROUP BY p.Package_ID
     ORDER BY p.Package_ID"
));
