"""Holbox backend API tests - auth, businesses CRUD, filters."""
import os
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://holbox-local.preview.emergentagent.com").rstrip("/")
ADMIN_EMAIL = "admin@holbox.app"
ADMIN_PASSWORD = "Holbox2026!"


@pytest.fixture(scope="module")
def s():
    return requests.Session()


@pytest.fixture(scope="module")
def token(s):
    r = s.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=15)
    assert r.status_code == 200, r.text
    return r.json()["access_token"]


# ----- Health -----
def test_health_root(s):
    r = s.get(f"{BASE_URL}/api/", timeout=10)
    assert r.status_code == 200
    assert r.json().get("status") == "ok"


# ----- Auth -----
def test_login_success(s):
    r = s.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=15)
    assert r.status_code == 200
    j = r.json()
    assert "access_token" in j and isinstance(j["access_token"], str)
    assert j["user"]["email"] == ADMIN_EMAIL
    assert j["user"]["role"] == "admin"
    assert "password_hash" not in j["user"]


def test_login_wrong_password(s):
    r = s.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": "wrong"}, timeout=15)
    assert r.status_code == 401


def test_me_with_token(s, token):
    r = s.get(f"{BASE_URL}/api/auth/me", headers={"Authorization": f"Bearer {token}"}, timeout=15)
    assert r.status_code == 200
    j = r.json()
    assert j["email"] == ADMIN_EMAIL
    assert j["role"] == "admin"
    assert "password_hash" not in j


def test_me_without_token(s):
    r = s.get(f"{BASE_URL}/api/auth/me", timeout=15)
    assert r.status_code == 401


# ----- Businesses public -----
def test_list_businesses(s):
    r = s.get(f"{BASE_URL}/api/businesses", timeout=15)
    assert r.status_code == 200
    items = r.json()
    assert isinstance(items, list)
    assert len(items) >= 25
    assert all("_id" not in i for i in items)


def test_filter_category_tours(s):
    r = s.get(f"{BASE_URL}/api/businesses", params={"category": "tours"}, timeout=15)
    assert r.status_code == 200
    items = r.json()
    assert len(items) >= 1
    assert all(i["category"] == "tours" for i in items)


def test_filter_zone_chiquila(s):
    r = s.get(f"{BASE_URL}/api/businesses", params={"zone": "chiquila"}, timeout=15)
    assert r.status_code == 200
    items = r.json()
    assert all(i["zone"] == "chiquila" for i in items)


def test_featured(s):
    r = s.get(f"{BASE_URL}/api/businesses/featured", timeout=15)
    assert r.status_code == 200
    items = r.json()
    assert len(items) >= 1
    assert all(i["featured"] is True for i in items)
    orders = [i.get("order", 0) for i in items]
    assert orders == sorted(orders)


# ----- Businesses admin write -----
def test_create_without_token(s):
    r = s.post(f"{BASE_URL}/api/businesses", json={"name": "x", "category": "tours", "zone": "holbox"}, timeout=15)
    assert r.status_code == 401


def test_create_invalid_category(s, token):
    r = s.post(
        f"{BASE_URL}/api/businesses",
        json={"name": "TEST_bad", "category": "invalid_cat", "zone": "holbox"},
        headers={"Authorization": f"Bearer {token}"},
        timeout=15,
    )
    assert r.status_code == 400


def test_create_invalid_zone(s, token):
    r = s.post(
        f"{BASE_URL}/api/businesses",
        json={"name": "TEST_bad", "category": "tours", "zone": "atlantis"},
        headers={"Authorization": f"Bearer {token}"},
        timeout=15,
    )
    assert r.status_code == 400


def test_crud_lifecycle(s, token):
    h = {"Authorization": f"Bearer {token}"}
    # Create
    payload = {"name": "TEST_BizAlpha", "description": "d", "category": "tours", "zone": "holbox",
               "whatsapp": "https://wa.me/1", "featured": False, "order": 99}
    r = s.post(f"{BASE_URL}/api/businesses", json=payload, headers=h, timeout=15)
    assert r.status_code == 200, r.text
    biz = r.json()
    assert biz["name"] == "TEST_BizAlpha"
    bid = biz["id"]

    # GET verify
    r2 = s.get(f"{BASE_URL}/api/businesses/{bid}", timeout=15)
    assert r2.status_code == 200
    assert r2.json()["name"] == "TEST_BizAlpha"

    # Update
    upd = {**payload, "name": "TEST_BizAlpha2", "featured": True, "order": 1}
    r3 = s.put(f"{BASE_URL}/api/businesses/{bid}", json=upd, headers=h, timeout=15)
    assert r3.status_code == 200
    assert r3.json()["name"] == "TEST_BizAlpha2"
    assert r3.json()["featured"] is True

    # Delete
    r4 = s.delete(f"{BASE_URL}/api/businesses/{bid}", headers=h, timeout=15)
    assert r4.status_code == 200

    # Verify deleted
    r5 = s.get(f"{BASE_URL}/api/businesses/{bid}", timeout=15)
    assert r5.status_code == 404
