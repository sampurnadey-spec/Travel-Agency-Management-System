<?php
// Business rules shared by several endpoints.
require_once __DIR__ . '/bootstrap.php';

// Bookings in these states still hold seats and rooms.
const ACTIVE = "('Pending','Confirmed')";
const DISCOUNTS = ['Bronze' => 5, 'Silver' => 10, 'Gold' => 15];

function discount_for(int $customerId): int
{
    $tier = value('SELECT Discount_Tier FROM Returning_Customer WHERE Account_ID = ?', [$customerId]);
    return $tier ? DISCOUNTS[$tier] : 0;
}

// Seat labels A1..A4, B1..B4, ... up to the package capacity.
function seat_labels(int $capacity): array
{
    $seats = [];
    for ($i = 0; $i < $capacity; $i++) {
        $row = intdiv($i, 4);
        $letter = $row < 26 ? chr(65 + $row) : 'Z' . chr(65 + $row - 26);
        $seats[] = $letter . ($i % 4 + 1);
    }
    return $seats;
}

function taken_seats(int $packageId): array
{
    return query(
        "SELECT bd.Seat_No FROM Booking_Details bd
         INNER JOIN Booking b ON b.Booking_ID = bd.Booking_ID
         WHERE b.Package_ID = ? AND b.Booking_Status IN " . ACTIVE,
        [$packageId]
    )->fetchAll(PDO::FETCH_COLUMN);
}

// Call inside a transaction after money changes: a fully paid booking becomes Confirmed.
function confirm_if_paid(int $bookingId): void
{
    query(
        "UPDATE Booking SET Booking_Status = 'Confirmed'
         WHERE Booking_ID = ? AND Booking_Status = 'Pending'
           AND Total_Cost <= (SELECT COALESCE(SUM(Amount), 0) FROM Payment
                              WHERE Booking_ID = ? AND Payment_Status = 'Completed')",
        [$bookingId, $bookingId]
    );
}

function cancel_booking(int $bookingId): void
{
    query("UPDATE Booking SET Booking_Status = 'Cancelled' WHERE Booking_ID = ?", [$bookingId]);
    query(
        "UPDATE Payment SET Payment_Status = IF(Payment_Status = 'Completed', 'Refunded', 'Failed')
         WHERE Booking_ID = ? AND Payment_Status IN ('Completed','Pending')",
        [$bookingId]
    );
}

// EER specialization: a completed trip moves New_Customer -> Returning_Customer (disjoint).
function record_visit(int $customerId, float $spent): void
{
    $points = (int) floor($spent / 1000);
    $current = row('SELECT Visit_Count FROM Returning_Customer WHERE Account_ID = ? FOR UPDATE', [$customerId]);
    $visits = ($current['Visit_Count'] ?? 0) + 1;
    $tier = $visits >= 6 ? 'Gold' : ($visits >= 3 ? 'Silver' : 'Bronze');

    if ($current) {
        query(
            'UPDATE Returning_Customer SET Visit_Count = ?, Loyalty_Points = Loyalty_Points + ?, Discount_Tier = ?
             WHERE Account_ID = ?',
            [$visits, $points, $tier, $customerId]
        );
    } else {
        query('DELETE FROM New_Customer WHERE Account_ID = ?', [$customerId]);
        query('INSERT INTO Returning_Customer VALUES (?, ?, ?, ?)', [$customerId, $visits, $points, $tier]);
    }
}

// One booking with its travelers (Booking_Details) and payments.
function booking_details(int $bookingId): ?array
{
    $booking = row(
        "SELECT b.*, p.Package_Name, p.Duration_Days, p.Price, a.Username, a.Email, a.Phone,
                (SELECT COALESCE(SUM(Amount),0) FROM Payment x WHERE x.Booking_ID = b.Booking_ID AND x.Payment_Status='Completed') AS Paid,
                (SELECT COALESCE(SUM(Amount),0) FROM Payment x WHERE x.Booking_ID = b.Booking_ID AND x.Payment_Status='Pending') AS Awaiting
         FROM Booking b
         INNER JOIN Tour_Package p ON p.Package_ID = b.Package_ID
         INNER JOIN Account a ON a.Account_ID = b.Customer_ID
         WHERE b.Booking_ID = ?",
        [$bookingId]
    );
    if (!$booking) return null;
    $booking['travelers'] = rows(
        "SELECT bd.Detail_ID, bd.Seat_No, t.Traveler_Name, t.Passport_No, ac.Hotel_Name, ac.Room_Type
         FROM Booking_Details bd
         INNER JOIN Saved_Traveler t ON t.Traveler_ID = bd.Traveler_ID
         LEFT JOIN Accommodation ac ON ac.Accommodation_ID = bd.Accommodation_ID
         WHERE bd.Booking_ID = ? ORDER BY bd.Detail_ID",
        [$bookingId]
    );
    $booking['payments'] = rows('SELECT * FROM Payment WHERE Booking_ID = ? ORDER BY Payment_ID', [$bookingId]);
    $booking['schedules'] = rows(
        'SELECT Pickup_Point, Departure_Time, Arrival_Time, Plate_No FROM Travel_Schedule WHERE Package_ID = ? ORDER BY Departure_Time',
        [$booking['Package_ID']]
    );
    return $booking;
}

// A confirmed booking completes by itself once its trip has arrived. A booking's trip is the
// first schedule of its package that departs on or after the booking date (Booking has no Schedule_ID).
function auto_complete_bookings(): void
{
    $due = rows(
        "SELECT b.Booking_ID FROM Booking b
         WHERE b.Booking_Status = 'Confirmed'
           AND (SELECT s.Arrival_Time FROM Travel_Schedule s
                WHERE s.Package_ID = b.Package_ID AND s.Departure_Time >= b.Booking_Date
                ORDER BY s.Departure_Time LIMIT 1) < ?",
        [date('Y-m-d H:i:s')]
    );
    foreach ($due as $d) {
        transaction(function () use ($d) {
            $b = row("SELECT * FROM Booking WHERE Booking_ID = ? AND Booking_Status = 'Confirmed' FOR UPDATE", [$d['Booking_ID']]);
            if (!$b) return; // someone else completed it first
            query("UPDATE Booking SET Booking_Status = 'Completed' WHERE Booking_ID = ?", [$b['Booking_ID']]);
            record_visit((int) $b['Customer_ID'], (float) $b['Total_Cost']);
        });
    }
}

// ---- package pictures ----
function project_root(): string
{
    return realpath(__DIR__ . '/../..');
}

function package_upload_dir(): string
{
    $dir = project_root() . '/uploads/packages';
    if (!is_dir($dir) && !mkdir($dir, 0755, true)) fail('The uploads folder cannot be created.', 500);
    return $dir;
}

function delete_package_picture(?string $path): void
{
    if ($path && preg_match('#^uploads/packages/[a-f0-9]+\.(jpg|png|webp)$#', $path)) {
        $file = project_root() . '/' . $path;
        if (is_file($file)) unlink($file);
    }
}
