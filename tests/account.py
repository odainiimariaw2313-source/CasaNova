"""Integration checks against a disposable, seeded CasaNova database."""
import http.cookiejar
import json
import secrets
import sys
import urllib.error
import urllib.request

base = sys.argv[1].rstrip('/')


class Client:
    def __init__(self):
        self.cookies = http.cookiejar.CookieJar()
        self.http = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.cookies))
        self.csrf = None

    def request(self, path, body=None, token=None):
        headers = {}
        data = None
        if body is not None:
            data = json.dumps(body).encode()
            headers = {'Content-Type': 'application/json', 'X-CSRF-Token': token if token is not None else self.csrf}
        request = urllib.request.Request(base + path, data=data, headers=headers)
        try:
            response = self.http.open(request)
        except urllib.error.HTTPError as error:
            response = error
        with response:
            return response.status, json.load(response)

    def state(self):
        status, result = self.request('/api/account.php')
        assert status == 200, (status, result)
        self.csrf = result['csrf']
        return result

    def action(self, action, expected=200, **values):
        status, result = self.request('/api/account.php', {'action': action, **values})
        assert status == expected, (action, status, result)
        return result


a, b = Client(), Client()
status, catalog = a.request('/api/products.php?limit=2')
assert status == 200 and len(catalog['products']) == 2
first, second = [str(product['id']) for product in catalog['products']]
suffix = secrets.token_hex(8)
email_a, email_b = f'a-{suffix}@example.test', f'b-{suffix}@example.test'
password = 'test-password-123'
assert a.state()['user'] is None
assert a.request('/api/account.php', {'action': 'register', 'email': email_a, 'password': password}, token='invalid')[0] == 403
a.action('register', email=email_a, password=password)
assert a.state()['user']['email'] == email_a
a.action('favorite', id=first, active=True)
a.action('cart', id=first, quantity=2)
a.action('cart', expected=404, id='4294967295', quantity=1)
a.action('favorite', expected=404, id='4294967295', active=True)
token = secrets.token_hex(16)
merged = a.action('merge', token=token, favorites=[first, second, '4294967295'], cart={first: 3, second: 1})
assert set(merged['favorites']) == {first, second} and merged['cart'] == {first: 5, second: 1}
assert merged['missing'] == [4294967295]
assert a.action('merge', token=token, favorites=[first, second], cart={first: 3, second: 1})['cart'] == merged['cart']
b.state()
b.action('register', email=email_b, password=password)
assert b.state()['favorites'] == [] and b.state()['cart'] == {}
b.action('cart', id=second, quantity=4)
b.action('favorite', id=second, active=True)
a.action('logout')
assert a.state()['user'] is None
a.action('cart', expected=401, id=first, quantity=1)
a.action('login', expected=401, email=email_a, password='wrong-password')
a.action('login', email=email_a, password=password)
state = a.state()
assert set(state['favorites']) == {first, second} and state['cart'] == {first: 5, second: 1}
a.action('favorite', id=first, active=False)
a.action('cart', id=first, quantity=0)
a.action('clear-cart')
assert a.state()['cart'] == {}
assert b.state()['cart'] == {second: 4} and b.state()['favorites'] == [second]
print('Account integration checks passed.')
