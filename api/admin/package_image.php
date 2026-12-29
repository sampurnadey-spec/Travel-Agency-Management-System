<?php
// POST (multipart form: package_id + image) uploads a picture. DELETE (JSON: Package_ID) removes it.
require_once __DIR__ . '/../config/rules.php';
allow('POST', 'DELETE');
require_role('admin');

const MAX_BYTES = 3 * 1024 * 1024;
const TYPES = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];

if (method() === 'DELETE') {
    $id = integer(body(), 'Package_ID');
    $old = value('SELECT Image_Path FROM Tour_Package WHERE Package_ID = ?', [$id]);
    query('UPDATE Tour_Package SET Image_Path = NULL WHERE Package_ID = ?', [$id]);
    delete_package_picture($old ?: null);
    respond(['Image_Path' => null]);
}

// A custom header cannot be sent by another website's form, so this blocks cross-site uploads.
if (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'fetch') fail('Invalid request.', 400);

$id = (int) ($_POST['package_id'] ?? 0);
$old = row('SELECT Image_Path FROM Tour_Package WHERE Package_ID = ?', [$id]);
if (!$old) fail('Package not found.', 404);

$file = $_FILES['image'] ?? null;
if (!$file || $file['error'] === UPLOAD_ERR_NO_FILE) fail('Choose a picture first.');
if ($file['error'] === UPLOAD_ERR_INI_SIZE || $file['error'] === UPLOAD_ERR_FORM_SIZE || $file['size'] > MAX_BYTES) fail('The picture is too big (max 3 MB).');
if ($file['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($file['tmp_name'])) fail('The upload failed. Try again.');

// Check the real file content, not the name the browser sent.
$mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
if (!isset(TYPES[$mime]) || !@getimagesize($file['tmp_name'])) fail('Only JPG, PNG or WebP pictures are allowed.');

$name = bin2hex(random_bytes(10)) . '.' . TYPES[$mime];
if (!move_uploaded_file($file['tmp_name'], package_upload_dir() . '/' . $name)) fail('The picture could not be saved.', 500);

$path = 'uploads/packages/' . $name;
query('UPDATE Tour_Package SET Image_Path = ? WHERE Package_ID = ?', [$path, $id]);
delete_package_picture($old['Image_Path']);
respond(['Image_Path' => $path], 201);
