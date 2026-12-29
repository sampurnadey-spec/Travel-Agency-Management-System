<?php
// Included by every endpoint: session, JSON responses, input checks and role guards.
require_once __DIR__ . '/db.php';

date_default_timezone_set('Asia/Dhaka');
ini_set('display_errors', '0');
session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax', 'path' => '/']);
session_name('TRAVELSESSID');
session_start();

// Only these four people can be admins. The @travel.com domain is reserved for them.
const STAFF_DOMAIN = '@travel.com';
const ADMIN_EMAILS = ['admin1@travel.com', 'fahim@travel.com', 'sampurna@travel.com', 'noman@travel.com'];

function is_staff_email(string $email): bool
{
    return str_ends_with(strtolower($email), STAFF_DOMAIN);
}

function is_admin_email(string $email): bool
{
    return in_array(strtolower($email), ADMIN_EMAILS, true);
}

class ApiError extends Exception
{
    public function __construct(string $message, public int $status = 422)
    {
        parent::__construct($message);
    }
}

function respond($data = null, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode(['success' => true, 'data' => $data]);
    exit;
}

function fail(string $message, int $status = 422): void
{
    throw new ApiError($message, $status);
}

set_exception_handler(function (Throwable $e) {
    $status = 500;
    $message = 'Something went wrong on the server.';
    if ($e instanceof ApiError) {
        $status = $e->status;
        $message = $e->getMessage();
    } elseif ($e instanceof PDOException && $e->getCode() === '23000') {
        $status = 409;
        $message = str_contains($e->getMessage(), 'Duplicate')
            ? 'That value is already in use (username, email, passport or plate number).'
            : 'This record is used by other records, so it cannot be removed.';
    } elseif ($e instanceof PDOException) {
        $message = 'Database error. Is MySQL running and travel_agency.sql imported?';
        error_log($e->getMessage());
    } else {
        error_log($e->getMessage());
    }
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['success' => false, 'error' => $message]);
});

function method(): string
{
    return $_SERVER['REQUEST_METHOD'];
}

function allow(string ...$methods): void
{
    if (!in_array(method(), $methods, true)) fail('Method not allowed', 405);
}

// Write requests must be JSON, which other websites cannot send with our cookie.
function body(): array
{
    if (!str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')) fail('Expected a JSON request', 415);
    $data = json_decode(file_get_contents('php://input'), true);
    return is_array($data) ? $data : [];
}

function text(array $in, string $key, int $max = 200): string
{
    $value = isset($in[$key]) && is_scalar($in[$key]) ? trim((string) $in[$key]) : '';
    $label = str_replace('_', ' ', $key);
    if ($value === '') fail("Please enter $label.");
    if (mb_strlen($value) > $max) fail(ucfirst($label) . " is too long (max $max characters).");
    return $value;
}

function number(array $in, string $key, float $min = 0, float $max = 99999999): float
{
    $value = $in[$key] ?? null;
    $label = ucfirst(str_replace('_', ' ', $key));
    if (!is_numeric($value)) fail("$label must be a number.");
    if ($value < $min || $value > $max) fail("$label must be between $min and $max.");
    return (float) $value;
}

function integer(array $in, string $key, int $min = 1, int $max = 100000): int
{
    $value = number($in, $key, $min, $max);
    if (floor($value) != $value) fail(ucfirst(str_replace('_', ' ', $key)) . ' must be a whole number.');
    return (int) $value;
}

function choice(array $in, string $key, array $options): string
{
    $value = $in[$key] ?? '';
    if (!in_array($value, $options, true)) fail('Invalid ' . str_replace('_', ' ', $key) . '.');
    return $value;
}

function query(string $sql, array $params = []): PDOStatement
{
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    return $stmt;
}

function rows(string $sql, array $params = []): array
{
    return query($sql, $params)->fetchAll();
}

function row(string $sql, array $params = []): ?array
{
    return query($sql, $params)->fetch() ?: null;
}

function value(string $sql, array $params = [])
{
    return query($sql, $params)->fetchColumn();
}

function transaction(callable $work)
{
    db()->beginTransaction();
    try {
        $result = $work();
        db()->commit();
        return $result;
    } catch (Throwable $e) {
        db()->rollBack();
        throw $e;
    }
}

// The logged-in user, read fresh from the database so blocking takes effect immediately.
function current_user(): ?array
{
    if (empty($_SESSION['account_id'])) return null;
    $user = row(
        "SELECT a.Account_ID, a.Username, a.Email, a.Phone, a.Account_Status,
                IF(ad.Admin_ID IS NULL, 'customer', 'admin') AS role
         FROM Account a LEFT JOIN Admin ad ON ad.Admin_ID = a.Account_ID
         WHERE a.Account_ID = ?",
        [$_SESSION['account_id']]
    );
    return $user && $user['Account_Status'] === 'Active' ? $user : null;
}

// Returns the Account_ID if the user has the required role.
function require_role(string $role): int
{
    $user = current_user();
    if (!$user) fail('Please log in to continue.', 401);
    if ($user['role'] !== $role) fail('You do not have access to this page.', 403);
    return (int) $user['Account_ID'];
}
