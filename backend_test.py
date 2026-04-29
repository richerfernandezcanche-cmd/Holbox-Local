"""
Backend tests for Holbox API – focus on multi-image business support.
Uses public EXPO backend URL with /api prefix.
"""
import os
import sys
import json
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

    # 1) Login
    try:
        r = session.post(f"{BASE_URL}/auth/login",
                         json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=20)
        ok = r.status_code == 200 and "access_token" in r.json()
        token = r.json().get("access_token") if ok else None
        record("POST /auth/login admin", ok, f"status={r.status_code} body_keys={list(r.json().keys()) if r.headers.get('content-type','').startswith('application/json') else r.text[:200]}")
    except Exception as e:
        record("POST /auth/login admin", False, f"exception={e}")
        token = None

    if not token:
        print("Cannot continue without admin token.")
        return summarise()

    auth_headers = {"Authorization": f"Bearer {token}"}

    # 2) Featured (no auth)
    try:
        r = requests.get(f"{BASE_URL}/businesses/featured", timeout=20)
        data = r.json() if r.headers.get("content-type","").startswith("application/json") else None
        ok = r.status_code == 200 and isinstance(data, list)
        sample_keys = list(data[0].keys()) if ok and data else []
        has_image = ("image" in sample_keys) if ok and data else None
        has_images = ("images" in sample_keys) if ok and data else None
        record("GET /businesses/featured", ok,
               f"status={r.status_code} count={len(data) if ok else 'NA'} sample_has_image={has_image} sample_has_images={has_images}")
    except Exception as e:
        record("GET /businesses/featured", False, f"exception={e}")

    # 3a) GET /businesses (no auth)
    try:
        r = requests.get(f"{BASE_URL}/businesses", timeout=20)
        data = r.json() if r.headers.get("content-type","").startswith("application/json") else None
        ok = r.status_code == 200 and isinstance(data, list) and len(data) > 0
        any_id = data[0]["id"] if ok else None
        record("GET /businesses (no auth)", ok,
               f"status={r.status_code} count={len(data) if ok else 'NA'}")
    except Exception as e:
        record("GET /businesses (no auth)", False, f"exception={e}")
        any_id = None

    # 3b) ?category=taxis
    try:
        r = requests.get(f"{BASE_URL}/businesses", params={"category": "taxis"}, timeout=20)
        data = r.json()
        ok = r.status_code == 200 and isinstance(data, list) and all(b.get("category") == "taxis" for b in data)
        record("GET /businesses?category=taxis", ok,
               f"status={r.status_code} count={len(data)} all_taxis={all(b.get('category')=='taxis' for b in data)}")
    except Exception as e:
        record("GET /businesses?category=taxis", False, f"exception={e}")

    # 3c) ?zone=holbox
    try:
        r = requests.get(f"{BASE_URL}/businesses", params={"zone": "holbox"}, timeout=20)
        data = r.json()
        ok = r.status_code == 200 and isinstance(data, list) and all(b.get("zone") == "holbox" for b in data)
        record("GET /businesses?zone=holbox", ok,
               f"status={r.status_code} count={len(data)}")
    except Exception as e:
        record("GET /businesses?zone=holbox", False, f"exception={e}")

    # 4) GET /businesses/{id} (existing one)
    if any_id:
        try:
            r = requests.get(f"{BASE_URL}/businesses/{any_id}", timeout=20)
            data = r.json()
            ok = r.status_code == 200 and "images" in data and isinstance(data.get("images"), list)
            record("GET /businesses/{existing_id} has images list", ok,
                   f"status={r.status_code} keys={list(data.keys())[:10]}")
        except Exception as e:
            record("GET /businesses/{existing_id}", False, f"exception={e}")

    # 5) POST /businesses with images array (admin)
    new_biz = {
        "name": "Holbox Multi-Image Test Co.",
        "description": "Negocio creado para validar el soporte de galería multi-imagen.",
        "category": "tours",
        "image": "data:image/jpeg;base64,AAA1MAINIMAGEBASE64==",
        "images": [
            "data:image/jpeg;base64,AAAimage1base64==",
            "data:image/jpeg;base64,BBBimage2base64==",
            "data:image/jpeg;base64,CCCimage3base64==",
        ],
        "whatsapp": "https://wa.me/529998765432",
        "instagram": "https://instagram.com/holbox_multi",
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
        ok_status = r.status_code in (200, 201)
        body = r.json() if r.headers.get("content-type","").startswith("application/json") else {}
        created_id = body.get("id")
        images_match = body.get("images") == new_biz["images"]
        ok = ok_status and bool(created_id) and images_match
        record("POST /businesses with images[] (admin)", ok,
               f"status={r.status_code} id={created_id} images_match={images_match} returned_images_len={len(body.get('images', []) or [])}")
    except Exception as e:
        record("POST /businesses with images[] (admin)", False, f"exception={e}")

    # 6) PUT /businesses/{id} updating images
    if created_id:
        updated = dict(new_biz)
        updated["images"] = [
            "data:image/jpeg;base64,UPDATED1==",
            "data:image/jpeg;base64,UPDATED2==",
        ]
        try:
            r = requests.put(f"{BASE_URL}/businesses/{created_id}", headers=auth_headers, json=updated, timeout=20)
            body = r.json() if r.headers.get("content-type","").startswith("application/json") else {}
            ok = r.status_code == 200 and body.get("images") == updated["images"]
            record("PUT /businesses/{id} update images[] (admin)", ok,
                   f"status={r.status_code} returned_images={body.get('images')}")
        except Exception as e:
            record("PUT /businesses/{id} update images[] (admin)", False, f"exception={e}")

        # 7) GET again to confirm persistence
        try:
            r = requests.get(f"{BASE_URL}/businesses/{created_id}", timeout=20)
            body = r.json()
            ok = r.status_code == 200 and body.get("images") == updated["images"]
            record("GET /businesses/{id} after PUT (persisted)", ok,
                   f"status={r.status_code} matches={body.get('images') == updated['images']}")
        except Exception as e:
            record("GET /businesses/{id} after PUT (persisted)", False, f"exception={e}")

        # 8) DELETE
        try:
            r = requests.delete(f"{BASE_URL}/businesses/{created_id}", headers=auth_headers, timeout=20)
            ok = r.status_code in (200, 204)
            record("DELETE /businesses/{id} (admin)", ok, f"status={r.status_code} body={r.text[:120]}")
        except Exception as e:
            record("DELETE /businesses/{id} (admin)", False, f"exception={e}")

        # 8b) Confirm deletion
        try:
            r = requests.get(f"{BASE_URL}/businesses/{created_id}", timeout=20)
            ok = r.status_code == 404
            record("GET /businesses/{id} after DELETE (404)", ok, f"status={r.status_code}")
        except Exception as e:
            record("GET /businesses/{id} after DELETE", False, f"exception={e}")

    # 9) Negative: POST without auth
    try:
        r = requests.post(f"{BASE_URL}/businesses", json=new_biz, timeout=20)
        ok = r.status_code in (401, 403)
        record("POST /businesses without auth → 401/403", ok, f"status={r.status_code}")
    except Exception as e:
        record("POST /businesses without auth", False, f"exception={e}")

    # Bonus: invalid creds
    try:
        r = requests.post(f"{BASE_URL}/auth/login",
                          json={"email": ADMIN_EMAIL, "password": "WrongPassword!"}, timeout=20)
        ok = r.status_code == 401
        record("POST /auth/login wrong password → 401", ok, f"status={r.status_code}")
    except Exception as e:
        record("POST /auth/login wrong password", False, f"exception={e}")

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
