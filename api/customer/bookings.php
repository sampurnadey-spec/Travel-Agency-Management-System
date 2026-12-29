<?php
require_once __DIR__ . '/../config/rules.php';
allow('GET', 'POST', 'DELETE');
$me = require_role('customer');
auto_complete_bookings();

function own_booking(int $id, int $me): array
{
    $booking = booking_details($id);
    if (!$booking || (int) $booking['Customer_ID'] !== $me) fail('Booking not found.', 404);
    return $booking;
}

if (method() === 'GET') {
    if (isset($_GET['id'])) respond(own_booking((int) $_GET['id'], $me));
    respond(rows(
        "SELECT b.Booking_ID, b.Booking_Date, b.Total_Cost, b.Num_Travelers, b.Booking_Status, p.Package_Name,
                COALESCE(SUM(IF(x.Payment_Status = 'Completed', x.Amount, 0)), 0) AS Paid
         FROM Booking b
         INNER JOIN Tour_Package p ON p.Package_ID = b.Package_ID
         LEFT JOIN Payment x ON x.Booking_ID = b.Booking_ID
         WHERE b.Customer_ID = ?
         GROUP BY b.Booking_ID
         ORDER BY b.Booking_ID DESC", [$me]));
}

$in = body();

if (method() === 'DELETE') { // cancel (the row is kept for history)
    $id = integer($in, 'Booking_ID');
    transaction(function () use ($id, $me) {
        $b = row('SELECT Booking_Status FROM Booking WHERE Booking_ID = ? AND Customer_ID = ? FOR UPDATE', [$id, $me]);
        if (!$b) fail('Booking not found.', 404);
        if (!in_array($b['Booking_Status'], ['Pending', 'Confirmed'])) fail('This booking can no longer be cancelled.');
        cancel_booking($id);
    });
    respond(own_booking($id, $me));
}

// POST: create a booking and its Booking_Details rows in one transaction.
$packageId = integer($in, 'package_id');
$travelers = $in['travelers'] ?? [];
if (!is_array($travelers) || count($travelers) < 1) fail('Select at least one traveler.');

$bookingId = transaction(function () use ($packageId, $travelers, $me) {
    // The row lock stops two people from taking the last seat at the same moment.
    $package = row('SELECT * FROM Tour_Package WHERE Package_ID = ? FOR UPDATE', [$packageId]);
    if (!$package) fail('Package not found.', 404);

    $taken = taken_seats($packageId);
    $count = count($travelers);
    $left = $package['Capacity'] - count($taken);
    if ($count > $left) fail("Only $left seat(s) left on this package.");

    $nights = max($package['Duration_Days'] - 1, 0);
    $total = $count * (float) $package['Price'];
    $seenTravelers = $seenSeats = $roomRequests = $lines = [];
    $valid = seat_labels((int) $package['Capacity']);

    foreach ($travelers as $t) {
        if (!is_array($t)) fail('Invalid traveler data.');
        $travelerId = integer($t, 'traveler_id', 1, 2147483647);
        $seat = text($t, 'seat_no', 10);
        $hotelId = empty($t['accommodation_id']) ? null : integer($t, 'accommodation_id', 1, 2147483647);

        $person = row('SELECT Traveler_Name FROM Saved_Traveler WHERE Traveler_ID = ? AND Customer_ID = ?', [$travelerId, $me]);
        if (!$person) fail('Unknown traveler.');
        if (in_array($travelerId, $seenTravelers)) fail('The same traveler was selected twice.');
        if (!in_array($seat, $valid)) fail("Seat $seat does not exist on this package.");
        if (in_array($seat, $taken) || in_array($seat, $seenSeats)) fail("Seat $seat is already taken.");

        $already = value(
            "SELECT COUNT(*) FROM Booking_Details bd INNER JOIN Booking b ON b.Booking_ID = bd.Booking_ID
             WHERE bd.Traveler_ID = ? AND b.Package_ID = ? AND b.Booking_Status IN " . ACTIVE, [$travelerId, $packageId]);
        if ($already) fail($person['Traveler_Name'] . ' is already booked on this package.');

        if ($hotelId) $roomRequests[$hotelId] = ($roomRequests[$hotelId] ?? 0) + 1;
        $seenTravelers[] = $travelerId;
        $seenSeats[] = $seat;
        $lines[] = [$seat, $hotelId, $travelerId];
    }

    ksort($roomRequests); // lock hotels in a fixed order
    foreach ($roomRequests as $hotelId => $wanted) {
        $hotel = row(
            'SELECT a.* FROM Accommodation a INNER JOIN Package_Accommodation pa ON pa.Accommodation_ID = a.Accommodation_ID
             WHERE pa.Package_ID = ? AND a.Accommodation_ID = ? AND a.Is_Available = 1 FOR UPDATE', [$packageId, $hotelId]);
        if (!$hotel) fail('That hotel is not available for this package.');
        $used = value(
            "SELECT COUNT(*) FROM Booking_Details bd INNER JOIN Booking b ON b.Booking_ID = bd.Booking_ID
             WHERE bd.Accommodation_ID = ? AND b.Booking_Status IN " . ACTIVE, [$hotelId]);
        if ($used + $wanted > $hotel['Capacity']) fail($hotel['Hotel_Name'] . ' does not have enough places left.');
        $total += $wanted * $nights * (float) $hotel['Price_Per_Night'];
    }

    // Loyalty discount is always calculated on the server.
    $total = round($total * (100 - discount_for($me)) / 100, 2);

    query('INSERT INTO Booking (Total_Cost, Num_Travelers, Customer_ID, Package_ID) VALUES (?, ?, ?, ?)',
        [$total, $count, $me, $packageId]);
    $bookingId = (int) db()->lastInsertId();
    foreach ($lines as $i => [$seat, $hotelId, $travelerId]) {
        query('INSERT INTO Booking_Details VALUES (?, ?, ?, ?, ?)', [$bookingId, $i + 1, $seat, $hotelId, $travelerId]);
    }
    confirm_if_paid($bookingId); // covers free packages
    return $bookingId;
});

respond(own_booking($bookingId, $me), 201);
