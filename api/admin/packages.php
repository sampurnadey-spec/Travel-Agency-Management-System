<?php
require_once __DIR__ . '/../config/rules.php';
allow('GET', 'POST', 'PUT', 'DELETE');
$me = require_role('admin');

function list_packages(): array
{
    $packages = rows(
        'SELECT p.*, a.Username AS Managed_By FROM Tour_Package p
         INNER JOIN Account a ON a.Account_ID = p.Admin_ID ORDER BY p.Package_ID');
    foreach ($packages as &$p) {
        $p['destinations'] = rows('SELECT Country, Place_Name, Attractions FROM Tour_Package_Destination WHERE Package_ID = ?', [$p['Package_ID']]);
        $p['hotel_ids'] = query('SELECT Accommodation_ID FROM Package_Accommodation WHERE Package_ID = ?', [$p['Package_ID']])->fetchAll(PDO::FETCH_COLUMN);
    }
    return $packages;
}

if (method() === 'GET') respond(list_packages());
$in = body();

if (method() === 'DELETE') {
    $id = integer($in, 'Package_ID');
    $picture = value('SELECT Image_Path FROM Tour_Package WHERE Package_ID = ?', [$id]);
    query('DELETE FROM Tour_Package WHERE Package_ID = ?', [$id]);
    delete_package_picture($picture ?: null);
    respond(list_packages());
}

$values = [text($in, 'Package_Name', 120), integer($in, 'Capacity', 1, 200), number($in, 'Price'), integer($in, 'Duration_Days', 1, 90)];
$destinations = $in['destinations'] ?? [];
if (!is_array($destinations) || !$destinations) fail('Add at least one destination.');

transaction(function () use ($in, $values, $destinations, $me) {
    if (method() === 'POST') {
        query('INSERT INTO Tour_Package (Package_Name, Capacity, Price, Duration_Days, Admin_ID) VALUES (?, ?, ?, ?, ?)', [...$values, $me]);
        $id = (int) db()->lastInsertId();
    } else {
        $id = integer($in, 'Package_ID');
        if (!row('SELECT 1 FROM Tour_Package WHERE Package_ID = ? FOR UPDATE', [$id])) fail('Package not found.', 404);
        $booked = taken_seats($id);
        if (array_diff($booked, seat_labels($values[1]))) fail('Capacity is too small: some booked seats would disappear.');
        query('UPDATE Tour_Package SET Package_Name = ?, Capacity = ?, Price = ?, Duration_Days = ?, Admin_ID = ? WHERE Package_ID = ?',
            [...$values, $me, $id]);
    }
    query('DELETE FROM Tour_Package_Destination WHERE Package_ID = ?', [$id]);
    foreach ($destinations as $d) {
        query('INSERT INTO Tour_Package_Destination (Package_ID, Country, Place_Name, Attractions) VALUES (?, ?, ?, ?)',
            [$id, text($d, 'Country', 80), text($d, 'Place_Name', 100), text($d, 'Attractions', 150)]);
    }
    query('DELETE FROM Package_Accommodation WHERE Package_ID = ?', [$id]);
    foreach (array_unique((array) ($in['hotel_ids'] ?? [])) as $hotelId) {
        query('INSERT INTO Package_Accommodation VALUES (?, ?)', [$id, (int) $hotelId]);
    }
});
respond(list_packages());
