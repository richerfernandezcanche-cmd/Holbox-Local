"""
Backend tests for Holbox API – multi-image business support + engagement endpoints
(love, click tracking, admin stats) and regression for existing endpoints.
Uses public EXPO backend URL with /api prefix.
"""
import sys
import requests

BASE_URL = "https://holbox-local.preview.emergentagent.com/api"
ADMIN_EMAIL = "admin@holbox.app"
ADMIN_PASSWORD = "Holbox2026!"

results = []


def record(name, ok, detail=""):
    results.append({"test": name, "ok": ok, "detail": detail})
    status = "PASS" if ok else "FAIL"
    print(f"[{status}] {name} :: {detail}")


def main():
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})

    # ------------------- 1) Login (regression) -------------------
    try:
        r = session.post(f"{BASE_URL}/auth/login",
                         json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=20)
        ok = r.status_code == 200 and "access_token" in r.json()
        token = r.json().get("access_token") if ok else None
        record("POST /auth/login admin", ok,
               f"status={r.status_code}")
    except Exception as e:
        record("POST /auth/login admin", False, f"exception={e}")
        token = None

    if not token:
        print("Cannot continue without admin token.")
        return summarise()

    auth_headers = {"Authorization": f"Bearer {token}"}

    # Bonus: invalid creds
    try:
        r = requests.post(f"{BASE_URL}/auth/login",
                          json={"email": ADMIN_EMAIL, "password": "WrongPassword!"}, timeout=20)
        ok = r.status_code == 401
        record("POST /auth/login wrong password → 401", ok, f"status={r.status_code}")
    except Exception as e:
        record("POST /auth/login wrong password", False, f"exception={e}")

    # ------------------- 2) Featured + listing regression -------------------
    try:
        r = requests.get(f"{BASE_URL}/businesses/featured", timeout=20)
        data = r.json() if r.headers.get("content-type", "").startswith("application/json") else None
        ok = r.status_code == 200 and isinstance(data, list)
        record("GET /businesses/featured (regression)", ok,
               f"status={r.status_code} count={len(data) if ok else 'NA'}")
    except Exception as e:
        record("GET /businesses/featured (regression)", False, f"exception={e}")

    try:
        r = requests.get(f"{BASE_URL}/businesses", timeout=20)
        data = r.json() if r.headers.get("content-type", "").startswith("application/json") else None
        ok = r.status_code == 200 and isinstance(data, list) and len(data) > 0
        record("GET /businesses (regression)", ok,
               f"status={r.status_code} count={len(data) if ok else 'NA'}")
    except Exception as e:
        record("GET /businesses (regression)", False, f"exception={e}")

    try:
        r = requests.get(f"{BASE_URL}/businesses", params={"category": "taxis"}, timeout=20)
        data = r.json()
        ok = r.status_code == 200 and isinstance(data, list) and all(b.get("category") == "taxis" for b in data)
        record("GET /businesses?category=taxis (regression)", ok,
               f"status={r.status_code} count={len(data)}")
    except Exception as e:
        record("GET /businesses?category=taxis (regression)", False, f"exception={e}")

    # ------------------- 3) Create temp business with images (regression for multi-image CRUD) -------------------
    new_biz = {
        "name": "Holbox Engagement Test Co.",
        "description": "Negocio creado para validar engagement endpoints (love/click/stats).",
        "category": "tours",
        "image": "data:image/jpeg;base64,MAINBASE64==",
        "images": [
            "data:image/jpeg;base64,IMAGE1BASE64==",
            "data:image/jpeg;base64,IMAGE2BASE64==",
        ],
        "whatsapp": "https://wa.me/529998765432",
        "instagram": "https://instagram.com/holbox_eng",
        "facebook": "",
        "maps": "https://maps.google.com/?q=Holbox",
        "zone": "holbox",
        "type": "Tour de prueba",
        "price": "$1,000 MXN",
        "featured": False,
        "order": 99,
    }
    created_id = None
    try:
        r = requests.post(f"{BASE_URL}/businesses", headers=auth_headers, json=new_biz, timeout=20)
        body = r.json() if r.headers.get("content-type", "").startswith("application/json") else {}
        created_id = body.get("id")
        images_ok = body.get("images") == new_biz["images"]
        ok = r.status_code in (200, 201) and bool(created_id) and images_ok
        record("POST /businesses with images[] (regression)", ok,
               f"status={r.status_code} id={created_id} images_match={images_ok}")
    except Exception as e:
        record("POST /businesses with images[] (regression)", False, f"exception={e}")

    if not created_id:
        print("Cannot continue engagement tests without a temp business.")
        return summarise()

    # PUT regression
    try:
        upd = dict(new_biz)
        upd["images"] = ["data:image/jpeg;base64,UPDATED=="]
        r = requests.put(f"{BASE_URL}/businesses/{created_id}", headers=auth_headers, json=upd, timeout=20)
        body = r.json() if r.headers.get("content-type", "").startswith("application/json") else {}
        ok = r.status_code == 200 and body.get("images") == upd["images"]
        record("PUT /businesses/{id} update images[] (regression)", ok,
               f"status={r.status_code} match={body.get('images') == upd['images']}")
    except Exception as e:
        record("PUT /businesses/{id} update images[] (regression)", False, f"exception={e}")

    # ------------------- 4) POST /businesses/{id}/love (public, no auth) -------------------
    last_loves = None
    try:
        for i in range(1, 4):
            r = requests.post(f"{BASE_URL}/businesses/{created_id}/love", timeout=20)
            body = r.json() if r.headers.get("content-type", "").startswith("application/json") else {}
            expected = i
            ok = r.status_code == 200 and body.get("loves") == expected
            record(f"POST /businesses/{{id}}/love call #{i}", ok,
                   f"status={r.status_code} loves={body.get('loves')} expected={expected}")
            last_loves = body.get("loves")
    except Exception as e:
        record("POST /businesses/{id}/love (3 calls)", False, f"exception={e}")

    # Verify persistence via GET
    try:
        r = requests.get(f"{BASE_URL}/businesses/{created_id}", timeout=20)
        body = r.json()
        ok = r.status_code == 200 and body.get("loves") == 3
        record("GET /businesses/{id} loves==3 after 3 loves", ok,
               f"status={r.status_code} loves={body.get('loves')}")
    except Exception as e:
        record("GET /businesses/{id} loves==3 after 3 loves", False, f"exception={e}")

    # 404 on non-existing biz
    try:
        r = requests.post(f"{BASE_URL}/businesses/nonexistent-id-12345/love", timeout=20)
        ok = r.status_code == 404
        record("POST /businesses/{bad_id}/love → 404", ok, f"status={r.status_code} body={r.text[:120]}")
    except Exception as e:
        record("POST /businesses/{bad_id}/love → 404", False, f"exception={e}")

    # ------------------- 5) POST /businesses/{id}/click (public) -------------------
    actions = ["whatsapp", "instagram", "facebook", "maps"]
    for action in actions:
        try:
            r = requests.post(f"{BASE_URL}/businesses/{created_id}/click",
                              json={"action": action}, timeout=20)
            body = r.json() if r.headers.get("content-type", "").startswith("application/json") else {}
            clicks = body.get("clicks", {}) or {}
            ok = r.status_code == 200 and clicks.get(action) == 1
            record(f"POST /click action={action}", ok,
                   f"status={r.status_code} clicks={clicks}")
        except Exception as e:
            record(f"POST /click action={action}", False, f"exception={e}")

    # invalid action → 400
    try:
        r = requests.post(f"{BASE_URL}/businesses/{created_id}/click",
                          json={"action": "invalid"}, timeout=20)
        body_text = r.text
        detail = ""
        try:
            detail = r.json().get("detail", "")
        except Exception:
            pass
        mentions_valid = any(a in str(detail) for a in actions)
        ok = r.status_code == 400 and mentions_valid
        record("POST /click invalid action → 400 mentions valid actions", ok,
               f"status={r.status_code} detail={detail}")
    except Exception as e:
        record("POST /click invalid action → 400", False, f"exception={e}")

    # missing action → 422 (Pydantic)
    try:
        r = requests.post(f"{BASE_URL}/businesses/{created_id}/click",
                          json={}, timeout=20)
        ok = r.status_code == 422
        record("POST /click missing action → 422", ok,
               f"status={r.status_code} body={r.text[:120]}")
    except Exception as e:
        record("POST /click missing action → 422", False, f"exception={e}")

    # GET to verify clicks dict has all four
    try:
        r = requests.get(f"{BASE_URL}/businesses/{created_id}", timeout=20)
        body = r.json()
        clicks = body.get("clicks", {}) or {}
        ok = (
            r.status_code == 200
            and isinstance(clicks, dict)
            and clicks.get("whatsapp") == 1
            and clicks.get("instagram") == 1
            and clicks.get("facebook") == 1
            and clicks.get("maps") == 1
        )
        record("GET /businesses/{id} clicks dict has all 4 counters", ok,
               f"status={r.status_code} clicks={clicks}")
    except Exception as e:
        record("GET /businesses/{id} clicks dict", False, f"exception={e}")

    # ------------------- 6) GET /businesses/{id}/stats (admin only) -------------------
    # without auth → 401
    try:
        r = requests.get(f"{BASE_URL}/businesses/{created_id}/stats", timeout=20)
        ok = r.status_code == 401
        record("GET /stats without auth → 401", ok, f"status={r.status_code} body={r.text[:120]}")
    except Exception as e:
        record("GET /stats without auth → 401", False, f"exception={e}")

    # with admin auth → 200 and shape
    try:
        r = requests.get(f"{BASE_URL}/businesses/{created_id}/stats",
                         headers=auth_headers, timeout=20)
        body = r.json() if r.headers.get("content-type", "").startswith("application/json") else {}
        keys = set(body.keys()) if isinstance(body, dict) else set()
        expected_keys = {"id", "name", "loves", "clicks"}
        ok = r.status_code == 200 and expected_keys.issubset(keys) and body.get("loves") == 3
        record("GET /stats with admin → 200 with id/name/loves/clicks", ok,
               f"status={r.status_code} keys={sorted(list(keys))} loves={body.get('loves')} clicks={body.get('clicks')}")
    except Exception as e:
        record("GET /stats with admin", False, f"exception={e}")

    # ------------------- 6b) Hours field (POST/GET/PUT/DELETE) -------------------
    hours_biz_id = None
    initial_hours = {"mon": "09:00-22:00", "tue": "closed", "wed": "10:00-18:00"}
    hours_payload = {
        "name": "Holbox Hours Test Restaurant",
        "description": "Negocio creado para validar el campo hours.",
        "category": "restaurants",
        "image": "data:image/jpeg;base64,HOURSMAIN==",
        "images": [],
        "whatsapp": "https://wa.me/529998765499",
        "instagram": "",
        "facebook": "",
        "maps": "",
        "zone": "holbox",
        "type": "Italiana",
        "price": "$$",
        "featured": False,
        "order": 100,
        "hours": initial_hours,
    }
    try:
        r = requests.post(f"{BASE_URL}/businesses", headers=auth_headers, json=hours_payload, timeout=20)
        body = r.json() if r.headers.get("content-type", "").startswith("application/json") else {}
        hours_biz_id = body.get("id")
        hours_match = body.get("hours") == initial_hours
        ok = r.status_code in (200, 201) and bool(hours_biz_id) and hours_match
        record("POST /businesses with hours dict", ok,
               f"status={r.status_code} id={hours_biz_id} hours_match={hours_match} returned_hours={body.get('hours')}")
    except Exception as e:
        record("POST /businesses with hours dict", False, f"exception={e}")

    if hours_biz_id:
        try:
            r = requests.get(f"{BASE_URL}/businesses/{hours_biz_id}", timeout=20)
            body = r.json() if r.headers.get("content-type", "").startswith("application/json") else {}
            ok = r.status_code == 200 and body.get("hours") == initial_hours
            record("GET /businesses/{id} hours preserved", ok,
                   f"status={r.status_code} hours={body.get('hours')}")
        except Exception as e:
            record("GET /businesses/{id} hours preserved", False, f"exception={e}")

        updated_hours = {"mon": "08:00-20:00"}
        try:
            upd = dict(hours_payload)
            upd["hours"] = updated_hours
            r = requests.put(f"{BASE_URL}/businesses/{hours_biz_id}", headers=auth_headers, json=upd, timeout=20)
            body = r.json() if r.headers.get("content-type", "").startswith("application/json") else {}
            ok = r.status_code == 200 and body.get("hours") == updated_hours
            record("PUT /businesses/{id} update hours dict", ok,
                   f"status={r.status_code} hours={body.get('hours')}")
        except Exception as e:
            record("PUT /businesses/{id} update hours dict", False, f"exception={e}")

        # Verify GET reflects the PUT
        try:
            r = requests.get(f"{BASE_URL}/businesses/{hours_biz_id}", timeout=20)
            body = r.json() if r.headers.get("content-type", "").startswith("application/json") else {}
            ok = r.status_code == 200 and body.get("hours") == updated_hours
            record("GET /businesses/{id} hours updated after PUT", ok,
                   f"status={r.status_code} hours={body.get('hours')}")
        except Exception as e:
            record("GET /businesses/{id} hours updated after PUT", False, f"exception={e}")

        # Cleanup hours temp biz
        try:
            r = requests.delete(f"{BASE_URL}/businesses/{hours_biz_id}", headers=auth_headers, timeout=20)
            ok = r.status_code in (200, 204)
            record("DELETE /businesses/{id} hours-temp cleanup", ok, f"status={r.status_code}")
        except Exception as e:
            record("DELETE /businesses/{id} hours-temp cleanup", False, f"exception={e}")

    # ------------------- 7) Cleanup: DELETE temp business -------------------
    try:
        r = requests.delete(f"{BASE_URL}/businesses/{created_id}", headers=auth_headers, timeout=20)
        ok = r.status_code in (200, 204)
        record("DELETE /businesses/{id} cleanup", ok, f"status={r.status_code}")
    except Exception as e:
        record("DELETE /businesses/{id} cleanup", False, f"exception={e}")

    # confirm deletion
    try:
        r = requests.get(f"{BASE_URL}/businesses/{created_id}", timeout=20)
        ok = r.status_code == 404
        record("GET deleted biz → 404", ok, f"status={r.status_code}")
    except Exception as e:
        record("GET deleted biz → 404", False, f"exception={e}")

    return summarise()


def summarise():
    print("\n========= SUMMARY =========")
    passed = sum(1 for r in results if r["ok"])
    failed = [r for r in results if not r["ok"]]
    print(f"Passed: {passed}/{len(results)}")
    if failed:
        print("Failures:")
        for r in failed:
            print(f"  - {r['test']} :: {r['detail']}")
    return 0 if not failed else 1


if __name__ == "__main__":
    sys.exit(main())
