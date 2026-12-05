<?php
declare(strict_types=1);
require __DIR__ . '/../database/connection.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
ini_set('session.use_strict_mode', '1');
session_set_cookie_params([
    'httponly' => true, 'samesite' => 'Lax',
    'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    'path' => '/',
]);
session_start();
$_SESSION['csrf'] ??= bin2hex(random_bytes(32));

function reply(int $status, array $data): never
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function productId(mixed $value): ?int
{
    if (!is_string($value) && !is_int($value)) return null;
    $value = (string) $value;
    if (!preg_match('/^[1-9][0-9]{0,9}$/D', $value) || (int) $value > 4294967295) return null;
    return (int) $value;
}

function collection(mysqli $db, int $userId): array
{
    $stmt = $db->prepare('SELECT product_id FROM user_favorites WHERE user_id = ? ORDER BY product_id');
    $stmt->bind_param('i', $userId);
    $stmt->execute();
    $favorites = array_map(static fn($row) => (string) $row['product_id'], $stmt->get_result()->fetch_all(MYSQLI_ASSOC));
    $stmt = $db->prepare('SELECT product_id, quantity FROM user_cart WHERE user_id = ?');
    $stmt->bind_param('i', $userId);
    $stmt->execute();
    $cart = [];
    foreach ($stmt->get_result()->fetch_all(MYSQLI_ASSOC) as $row) $cart[(string) $row['product_id']] = (int) $row['quantity'];
    return ['favorites' => $favorites, 'cart' => (object) $cart];
}

try {
    $method = $_SERVER['REQUEST_METHOD'];
    if ($method === 'GET') {
        $user = isset($_SESSION['user_id']) ? ['email' => $_SESSION['email']] : null;
        $result = ['user' => $user, 'csrf' => $_SESSION['csrf']];
        if ($user) $result += collection(connectDatabase(), (int) $_SESSION['user_id']);
        reply(200, $result);
    }
    if ($method !== 'POST') {
        header('Allow: GET, POST');
        reply(405, ['error' => 'Metodă neacceptată.']);
    }
    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!is_string($token) || !hash_equals($_SESSION['csrf'], $token)) reply(403, ['error' => 'Sesiune expirată. Reîncarcă pagina.']);
    if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/json') reply(415, ['error' => 'Format invalid.']);
    $raw = file_get_contents('php://input', false, null, 0, 100001);
    if ($raw === false || strlen($raw) > 100000) reply(400, ['error' => 'Cerere prea mare.']);
    $data = json_decode($raw, true);
    if (!is_array($data) || !is_string($data['action'] ?? null)) reply(400, ['error' => 'Cerere invalidă.']);
    $action = $data['action'];
    if ($action === 'logout') {
        unset($_SESSION['user_id'], $_SESSION['email']);
        session_regenerate_id(true);
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        reply(200, ['ok' => true]);
    }
    $db = connectDatabase();
    if ($action === 'register' || $action === 'login') {
        $email = $data['email'] ?? null;
        $password = $data['password'] ?? null;
        if (!is_string($email) || !is_string($password) || strlen($email) > 254 || !filter_var($email, FILTER_VALIDATE_EMAIL)
            || strlen($password) < 8 || strlen($password) > 72) {
            reply(400, ['error' => 'Introdu o adresă de email validă și o parolă de 8–72 de octeți.']);
        }
        $email = strtolower(trim($email));
        if ($action === 'register') {
            $hash = password_hash($password, PASSWORD_DEFAULT);
            $stmt = $db->prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)');
            $stmt->bind_param('ss', $email, $hash);
            try {
                $stmt->execute();
            } catch (mysqli_sql_exception $error) {
                if ($error->getCode() === 1062) reply(409, ['error' => 'Nu se poate crea contul cu această adresă.']);
                throw $error;
            }
            $userId = (int) $db->insert_id;
        } else {
            $key = hash('sha256', $email . '|' . ($_SERVER['REMOTE_ADDR'] ?? ''));
            $stmt = $db->prepare('SELECT failures, first_attempt > NOW() - INTERVAL 15 MINUTE AS recent FROM login_attempts WHERE attempt_key = ?');
            $stmt->bind_param('s', $key);
            $stmt->execute();
            $attempt = $stmt->get_result()->fetch_assoc();
            if ($attempt && $attempt['recent'] && (int) $attempt['failures'] >= 10) reply(429, ['error' => 'Prea multe încercări. Încearcă din nou peste 15 minute.']);
            $stmt = $db->prepare('SELECT id, password_hash FROM users WHERE email = ?');
            $stmt->bind_param('s', $email);
            $stmt->execute();
            $user = $stmt->get_result()->fetch_assoc();
            // Verify a hash even for unknown accounts.
            $hash = $user['password_hash'] ?? '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.';
            if (!password_verify($password, $hash) || !$user) {
                $stmt = $db->prepare('INSERT INTO login_attempts (attempt_key, failures) VALUES (?, 1) ON DUPLICATE KEY UPDATE failures = IF(first_attempt <= NOW() - INTERVAL 15 MINUTE, 1, failures + 1), first_attempt = IF(first_attempt <= NOW() - INTERVAL 15 MINUTE, NOW(), first_attempt)');
                $stmt->bind_param('s', $key);
                $stmt->execute();
                reply(401, ['error' => 'Email sau parolă incorectă.']);
            }
            $userId = (int) $user['id'];
            $stmt = $db->prepare('DELETE FROM login_attempts WHERE attempt_key = ?');
            $stmt->bind_param('s', $key);
            $stmt->execute();
        }
        session_regenerate_id(true);
        $_SESSION['user_id'] = $userId;
        $_SESSION['email'] = $email;
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        reply(200, ['ok' => true]);
    }
    if (!isset($_SESSION['user_id'])) reply(401, ['error' => 'Autentifică-te pentru a continua.']);
    $userId = (int) $_SESSION['user_id'];
    $missing = [];
    if ($action === 'merge') {
        $mergeToken = $data['token'] ?? null;
        $favorites = $data['favorites'] ?? null;
        $cart = $data['cart'] ?? null;
        if (!is_string($mergeToken) || !preg_match('/^[0-9a-f]{32}$/D', $mergeToken) || !is_array($favorites) || !is_array($cart)
            || count($favorites) > 500 || count($cart) > 500) reply(400, ['error' => 'Lista locală este invalidă.']);
        foreach ($favorites as $id) if (productId($id) === null) reply(400, ['error' => 'Produs invalid.']);
        foreach ($cart as $id => $quantity) if (productId($id) === null || !is_int($quantity) || $quantity < 1 || $quantity > 99) reply(400, ['error' => 'Cantitate invalidă.']);
        $db->begin_transaction();
        $ids = array_values(array_unique(array_map('intval', array_merge($favorites, array_keys($cart)))));
        if ($ids) {
            $stmt = $db->prepare('SELECT id FROM products WHERE id IN (' . implode(',', array_fill(0, count($ids), '?')) . ')');
            $stmt->bind_param(str_repeat('i', count($ids)), ...$ids);
            $stmt->execute();
            $available = array_column($stmt->get_result()->fetch_all(MYSQLI_ASSOC), 'id');
            $missing = array_values(array_diff($ids, $available));
        }
        $stmt = $db->prepare('INSERT IGNORE INTO user_guest_merges (user_id, token) VALUES (?, ?)');
        $stmt->bind_param('is', $userId, $mergeToken);
        $stmt->execute();
        if ($stmt->affected_rows) {
            $favorite = $db->prepare('INSERT IGNORE INTO user_favorites (user_id, product_id) SELECT ?, id FROM products WHERE id = ?');
            foreach ($favorites as $value) {
                $id = productId($value);
                $favorite->bind_param('ii', $userId, $id);
                $favorite->execute();
            }
            $item = $db->prepare('INSERT INTO user_cart (user_id, product_id, quantity) SELECT ?, id, ? FROM products WHERE id = ? ON DUPLICATE KEY UPDATE quantity = LEAST(99, quantity + VALUES(quantity))');
            foreach ($cart as $value => $quantity) {
                $id = productId($value);
                $item->bind_param('iii', $userId, $quantity, $id);
                $item->execute();
            }
        }
        $db->commit();
    } elseif ($action === 'favorite' || $action === 'cart') {
        $id = productId($data['id'] ?? null);
        if ($id === null) reply(400, ['error' => 'Produs invalid.']);
        if (($action === 'favorite' && ($data['active'] ?? null) === true)
            || ($action === 'cart' && is_int($data['quantity'] ?? null) && $data['quantity'] > 0)) {
            $stmt = $db->prepare('SELECT id FROM products WHERE id = ?');
            $stmt->bind_param('i', $id);
            $stmt->execute();
            if (!$stmt->get_result()->fetch_assoc()) reply(404, ['error' => 'Produsul nu mai este disponibil.']);
        }
        if ($action === 'favorite') {
            if (!is_bool($data['active'] ?? null)) reply(400, ['error' => 'Cerere invalidă.']);
            $sql = $data['active'] ? 'INSERT IGNORE INTO user_favorites (user_id, product_id) SELECT ?, id FROM products WHERE id = ?' : 'DELETE FROM user_favorites WHERE user_id = ? AND product_id = ?';
            $stmt = $db->prepare($sql);
            $stmt->bind_param('ii', $userId, $id);
        } else {
            $quantity = $data['quantity'] ?? null;
            if (!is_int($quantity) || $quantity < 0 || $quantity > 99) reply(400, ['error' => 'Cantitate invalidă.']);
            if ($quantity === 0) {
                $stmt = $db->prepare('DELETE FROM user_cart WHERE user_id = ? AND product_id = ?');
                $stmt->bind_param('ii', $userId, $id);
            } else {
                $stmt = $db->prepare('INSERT INTO user_cart (user_id, product_id, quantity) SELECT ?, id, ? FROM products WHERE id = ? ON DUPLICATE KEY UPDATE quantity = VALUES(quantity)');
                $stmt->bind_param('iii', $userId, $quantity, $id);
            }
        }
        $stmt->execute();
    } elseif ($action === 'clear-cart') {
        $stmt = $db->prepare('DELETE FROM user_cart WHERE user_id = ?');
        $stmt->bind_param('i', $userId);
        $stmt->execute();
    } else {
        reply(400, ['error' => 'Acțiune necunoscută.']);
    }
    $result = collection($db, $userId);
    if ($action === 'merge') $result['missing'] = $missing;
    reply(200, $result);
} catch (Throwable $error) {
    error_log('CasaNova account: ' . $error->getMessage());
    reply(500, ['error' => 'Serviciul de cont nu este disponibil momentan.']);
}
