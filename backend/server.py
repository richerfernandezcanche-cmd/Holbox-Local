from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import uuid
import logging
from datetime import datetime, timezone, timedelta
from typing import List, Optional

import bcrypt
import jwt
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr

# -------- Config --------
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGORITHM = "HS256"
ADMIN_EMAIL = os.environ['ADMIN_EMAIL']
ADMIN_PASSWORD = os.environ['ADMIN_PASSWORD']

CATEGORIES = {"taxis", "tours", "restaurants", "hotels", "shops", "professional", "beauty"}
ZONES = {"holbox", "chiquila", "solferino", "san_angel", "kantunilkin"}

# -------- Logging --------
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# -------- App --------
app = FastAPI(title="Holbox API")
api_router = APIRouter(prefix="/api")
security = HTTPBearer(auto_error=False)


# -------- Models --------
class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class LoginResponse(BaseModel):
    access_token: str
    user: dict

class BusinessIn(BaseModel):
    name: str
    description: str = ""
    category: str
    image: str = ""  # main image (base64 data URI or URL)
    images: List[str] = Field(default_factory=list)  # gallery images
    whatsapp: str = ""
    instagram: str = ""
    facebook: str = ""
    maps: str = ""
    zone: str = "holbox"
    type: str = ""  # food type / hotel type / service type
    price: str = ""
    featured: bool = False
    order: int = 0
    # Weekly hours: keys = mon|tue|wed|thu|fri|sat|sun, value = "HH:MM-HH:MM" or "closed" or "" (unset)
    hours: dict = Field(default_factory=dict)

class Business(BusinessIn):
    id: str
    created_at: datetime
    loves: int = 0
    clicks: dict = Field(default_factory=lambda: {"whatsapp": 0, "instagram": 0, "facebook": 0, "maps": 0})


class ClickAction(BaseModel):
    action: str  # whatsapp | instagram | facebook | maps


# -------- Auth helpers --------
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))

def create_access_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "access",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(creds: Optional[HTTPAuthorizationCredentials] = Depends(security)) -> dict:
    if creds is None:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(creds.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"id": payload.get("sub")}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

async def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


# -------- Auth routes --------
@api_router.post("/auth/login", response_model=LoginResponse)
async def login(payload: LoginRequest):
    email = payload.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(user["id"], user["email"], user["role"])
    user_out = {"id": user["id"], "email": user["email"], "name": user.get("name", ""), "role": user["role"]}
    return {"access_token": token, "user": user_out}

@api_router.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user


# -------- Business routes --------
@api_router.get("/businesses")
async def list_businesses(
    category: Optional[str] = Query(None),
    zone: Optional[str] = Query(None),
    featured: Optional[bool] = Query(None),
):
    q: dict = {}
    if category:
        q["category"] = category
    if zone:
        q["zone"] = zone
    if featured is not None:
        q["featured"] = featured
    items = await db.businesses.find(q, {"_id": 0}).sort([("featured", -1), ("order", 1), ("created_at", -1)]).to_list(1000)
    return items

@api_router.get("/businesses/featured")
async def featured_list():
    items = await db.businesses.find({"featured": True}, {"_id": 0}).sort([("order", 1), ("created_at", -1)]).to_list(100)
    return items

@api_router.get("/businesses/{biz_id}")
async def get_business(biz_id: str):
    item = await db.businesses.find_one({"id": biz_id}, {"_id": 0})
    if not item:
        raise HTTPException(status_code=404, detail="Business not found")
    return item

@api_router.post("/businesses")
async def create_business(payload: BusinessIn, _: dict = Depends(require_admin)):
    if payload.category not in CATEGORIES:
        raise HTTPException(status_code=400, detail=f"Invalid category. Must be one of {sorted(CATEGORIES)}")
    if payload.zone not in ZONES:
        raise HTTPException(status_code=400, detail=f"Invalid zone. Must be one of {sorted(ZONES)}")
    doc = payload.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["created_at"] = datetime.now(timezone.utc)
    await db.businesses.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.put("/businesses/{biz_id}")
async def update_business(biz_id: str, payload: BusinessIn, _: dict = Depends(require_admin)):
    if payload.category not in CATEGORIES:
        raise HTTPException(status_code=400, detail="Invalid category")
    if payload.zone not in ZONES:
        raise HTTPException(status_code=400, detail="Invalid zone")
    res = await db.businesses.update_one({"id": biz_id}, {"$set": payload.model_dump()})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Business not found")
    item = await db.businesses.find_one({"id": biz_id}, {"_id": 0})
    return item

@api_router.delete("/businesses/{biz_id}")
async def delete_business(biz_id: str, _: dict = Depends(require_admin)):
    res = await db.businesses.delete_one({"id": biz_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Business not found")
    return {"ok": True}


# -------- Engagement (public) --------
VALID_CLICK_ACTIONS = {"whatsapp", "instagram", "facebook", "maps"}

@api_router.post("/businesses/{biz_id}/love")
async def love_business(biz_id: str):
    res = await db.businesses.find_one_and_update(
        {"id": biz_id},
        {"$inc": {"loves": 1}},
        projection={"_id": 0, "loves": 1, "id": 1},
        return_document=True,
    )
    if not res:
        raise HTTPException(status_code=404, detail="Business not found")
    return {"id": biz_id, "loves": res.get("loves", 1)}

@api_router.post("/businesses/{biz_id}/click")
async def click_business(biz_id: str, payload: ClickAction):
    action = payload.action
    if action not in VALID_CLICK_ACTIONS:
        raise HTTPException(status_code=400, detail=f"Invalid action. Must be one of {sorted(VALID_CLICK_ACTIONS)}")
    res = await db.businesses.find_one_and_update(
        {"id": biz_id},
        {"$inc": {f"clicks.{action}": 1}},
        projection={"_id": 0, "clicks": 1, "id": 1},
        return_document=True,
    )
    if not res:
        raise HTTPException(status_code=404, detail="Business not found")
    return {"id": biz_id, "clicks": res.get("clicks", {})}

@api_router.get("/businesses/{biz_id}/stats")
async def business_stats(biz_id: str, _: dict = Depends(require_admin)):
    item = await db.businesses.find_one(
        {"id": biz_id},
        {"_id": 0, "id": 1, "name": 1, "loves": 1, "clicks": 1},
    )
    if not item:
        raise HTTPException(status_code=404, detail="Business not found")
    item.setdefault("loves", 0)
    item.setdefault("clicks", {"whatsapp": 0, "instagram": 0, "facebook": 0, "maps": 0})
    return item


@api_router.get("/")
async def root():
    return {"message": "Holbox API", "status": "ok"}


# -------- Seed --------
async def seed_admin():
    existing = await db.users.find_one({"email": ADMIN_EMAIL.lower()})
    if not existing:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": ADMIN_EMAIL.lower(),
            "password_hash": hash_password(ADMIN_PASSWORD),
            "name": "Admin",
            "role": "admin",
            "created_at": datetime.now(timezone.utc),
        })
        logger.info("Seeded admin user: %s", ADMIN_EMAIL)
    elif not verify_password(ADMIN_PASSWORD, existing["password_hash"]):
        await db.users.update_one(
            {"email": ADMIN_EMAIL.lower()},
            {"$set": {"password_hash": hash_password(ADMIN_PASSWORD)}},
        )
        logger.info("Updated admin password")


SEED_BUSINESSES = [
    # Taxis (5)
    {"name": "Carlos Taxi Holbox", "category": "taxis", "zone": "holbox", "type": "Carrito de golf",
     "description": "Servicio de taxi 24/7 en toda la isla. Conductor amable y puntual.",
     "image": "https://images.pexels.com/photos/24863470/pexels-photo-24863470.jpeg",
     "whatsapp": "https://wa.me/529841234567", "featured": True, "order": 1},
    {"name": "Miguel Express", "category": "taxis", "zone": "holbox", "type": "Taxi local",
     "description": "Traslados rápidos al embarcadero y dentro del pueblo.",
     "image": "https://images.pexels.com/photos/24863470/pexels-photo-24863470.jpeg",
     "whatsapp": "https://wa.me/529841234568"},
    {"name": "Taxi Pancho", "category": "taxis", "zone": "holbox",
     "description": "Confiable servicio de taxis en carrito eléctrico.",
     "image": "https://images.pexels.com/photos/24863470/pexels-photo-24863470.jpeg",
     "whatsapp": "https://wa.me/529841234569"},
    {"name": "Taxi Chiquilá", "category": "taxis", "zone": "chiquila",
     "description": "Conexión Chiquilá - Cancún. Disponible todo el día.",
     "image": "https://images.pexels.com/photos/24863470/pexels-photo-24863470.jpeg",
     "whatsapp": "https://wa.me/529841234570"},
    {"name": "Lucy Tours Taxi", "category": "taxis", "zone": "holbox",
     "description": "Tours en taxi y traslados privados.",
     "image": "https://images.pexels.com/photos/24863470/pexels-photo-24863470.jpeg",
     "whatsapp": "https://wa.me/529841234571"},

    # Tours (5)
    {"name": "Whale Shark Tour", "category": "tours", "zone": "holbox", "price": "$2,500 MXN",
     "description": "Nada con tiburones ballena (Jul-Sep). Incluye snorkel, lunch y guía certificado.",
     "image": "https://images.pexels.com/photos/23499239/pexels-photo-23499239.jpeg",
     "whatsapp": "https://wa.me/529841230001",
     "instagram": "https://instagram.com/whalesharkholbox",
     "facebook": "https://facebook.com/whalesharkholbox",
     "maps": "https://maps.google.com/?q=Holbox+pier",
     "featured": True, "order": 2},
    {"name": "Tour 3 Islas", "category": "tours", "zone": "holbox", "price": "$800 MXN",
     "description": "Visita Isla Pájaros, Cenote Yalahau y Punta Mosquito. 5 horas inolvidables.",
     "image": "https://images.pexels.com/photos/23499239/pexels-photo-23499239.jpeg",
     "whatsapp": "https://wa.me/529841230002",
     "instagram": "https://instagram.com/3islasholbox",
     "facebook": "https://facebook.com/3islasholbox",
     "maps": "https://maps.google.com/?q=Holbox+pier"},
    {"name": "Bioluminiscencia Night", "category": "tours", "zone": "holbox", "price": "$600 MXN",
     "description": "Tour nocturno para ver el mar brillar. Magia natural única.",
     "image": "https://images.pexels.com/photos/23499239/pexels-photo-23499239.jpeg",
     "whatsapp": "https://wa.me/529841230003",
     "instagram": "https://instagram.com/biolumholbox",
     "facebook": "",
     "maps": "https://maps.google.com/?q=Punta+Coco+Holbox"},
    {"name": "Kayak Sunset Tour", "category": "tours", "zone": "holbox", "price": "$500 MXN",
     "description": "Recorrido en kayak por los manglares al atardecer.",
     "image": "https://images.pexels.com/photos/23499239/pexels-photo-23499239.jpeg",
     "whatsapp": "https://wa.me/529841230004",
     "instagram": "https://instagram.com/kayakholbox",
     "facebook": "https://facebook.com/kayakholbox",
     "maps": "https://maps.google.com/?q=Holbox+manglares"},
    {"name": "Pesca Deportiva", "category": "tours", "zone": "holbox", "price": "$3,000 MXN",
     "description": "Excursión de pesca con capitán experimentado. Equipo incluido.",
     "image": "https://images.pexels.com/photos/23499239/pexels-photo-23499239.jpeg",
     "whatsapp": "https://wa.me/529841230005",
     "instagram": "",
     "facebook": "https://facebook.com/pescaholbox",
     "maps": "https://maps.google.com/?q=Holbox+pier"},

    # Restaurants (5)
    {"name": "Mandarina Beach Club", "category": "restaurants", "zone": "holbox", "type": "Mariscos / Internacional",
     "description": "Pescado fresco y vista al mar. Ambiente relajado.",
     "image": "https://images.pexels.com/photos/18574186/pexels-photo-18574186.jpeg",
     "whatsapp": "https://wa.me/529842000001",
     "instagram": "https://instagram.com/mandarinaholbox",
     "facebook": "https://facebook.com/mandarinaholbox",
     "maps": "https://maps.google.com/?q=Mandarina+Holbox",
     "featured": True, "order": 3},
    {"name": "Painapol", "category": "restaurants", "zone": "holbox", "type": "Desayunos / Smoothie Bowls",
     "description": "Los mejores desayunos saludables y bowls de fruta.",
     "image": "https://images.pexels.com/photos/18574186/pexels-photo-18574186.jpeg",
     "whatsapp": "https://wa.me/529842000002",
     "instagram": "https://instagram.com/painapol",
     "facebook": "",
     "maps": "https://maps.google.com/?q=Painapol+Holbox"},
    {"name": "Roots Pizza", "category": "restaurants", "zone": "holbox", "type": "Pizza italiana",
     "description": "Pizza al horno de leña con ingredientes frescos.",
     "image": "https://images.pexels.com/photos/18574186/pexels-photo-18574186.jpeg",
     "whatsapp": "https://wa.me/529842000003",
     "instagram": "https://instagram.com/rootspizza",
     "facebook": "https://facebook.com/rootspizza",
     "maps": "https://maps.google.com/?q=Roots+Holbox"},
    {"name": "Tacos El Pescador", "category": "restaurants", "zone": "holbox", "type": "Tacos / Mariscos",
     "description": "Tacos de pescado y camarón a la mexicana.",
     "image": "https://images.pexels.com/photos/18574186/pexels-photo-18574186.jpeg",
     "whatsapp": "https://wa.me/529842000004",
     "instagram": "https://instagram.com/tacospescador",
     "facebook": "https://facebook.com/tacospescador",
     "maps": "https://maps.google.com/?q=Tacos+Holbox"},
    {"name": "Luuma", "category": "restaurants", "zone": "holbox", "type": "Cocina de autor",
     "description": "Experiencia culinaria con ingredientes locales.",
     "image": "https://images.pexels.com/photos/18574186/pexels-photo-18574186.jpeg",
     "whatsapp": "https://wa.me/529842000005",
     "instagram": "https://instagram.com/luumaholbox",
     "facebook": "",
     "maps": "https://maps.google.com/?q=Luuma+Holbox"},

    # Hotels (5)
    {"name": "Casa Las Tortugas", "category": "hotels", "zone": "holbox", "type": "Boutique frente al mar", "price": "$4,500 MXN/noche",
     "description": "Hotel boutique con spa, frente al mar caribe.",
     "image": "https://images.pexels.com/photos/30169370/pexels-photo-30169370.jpeg",
     "whatsapp": "https://wa.me/529843000001",
     "instagram": "https://instagram.com/casatortugasholbox",
     "facebook": "https://facebook.com/casatortugasholbox",
     "maps": "https://maps.google.com/?q=Casa+Las+Tortugas+Holbox",
     "featured": True, "order": 4},
    {"name": "Villas HM Palapas del Mar", "category": "hotels", "zone": "holbox", "type": "Resort", "price": "$3,200 MXN/noche",
     "description": "Villas con palapa, alberca y acceso a la playa.",
     "image": "https://images.pexels.com/photos/30169370/pexels-photo-30169370.jpeg",
     "whatsapp": "https://wa.me/529843000002",
     "instagram": "https://instagram.com/hmpalapas",
     "facebook": "https://facebook.com/hmpalapas",
     "maps": "https://maps.google.com/?q=HM+Palapas+Holbox"},
    {"name": "Hotel Mawimbi", "category": "hotels", "zone": "holbox", "type": "Eco-hotel", "price": "$2,800 MXN/noche",
     "description": "Cabañas ecológicas a orilla del mar.",
     "image": "https://images.pexels.com/photos/30169370/pexels-photo-30169370.jpeg",
     "whatsapp": "https://wa.me/529843000003",
     "instagram": "https://instagram.com/mawimbiholbox",
     "facebook": "https://facebook.com/mawimbi",
     "maps": "https://maps.google.com/?q=Mawimbi+Holbox"},
    {"name": "Hotel Mayahau", "category": "hotels", "zone": "holbox", "type": "Hotel familiar", "price": "$1,900 MXN/noche",
     "description": "Cómodo y accesible, en el centro del pueblo.",
     "image": "https://images.pexels.com/photos/30169370/pexels-photo-30169370.jpeg",
     "whatsapp": "https://wa.me/529843000004",
     "instagram": "https://instagram.com/mayahau",
     "facebook": "",
     "maps": "https://maps.google.com/?q=Mayahau+Holbox"},
    {"name": "Posada Mawimbi Solferino", "category": "hotels", "zone": "solferino", "type": "Posada rural", "price": "$900 MXN/noche",
     "description": "Estancia natural rodeada de selva.",
     "image": "https://images.pexels.com/photos/30169370/pexels-photo-30169370.jpeg",
     "whatsapp": "https://wa.me/529843000005",
     "instagram": "",
     "facebook": "https://facebook.com/posadasolferino",
     "maps": "https://maps.google.com/?q=Solferino+Quintana+Roo"},

    # Shops & Services (4)
    {"name": "Farmacia La Isla", "category": "shops", "zone": "holbox", "type": "Farmacia",
     "description": "Medicamentos y artículos de primera necesidad.",
     "image": "https://images.unsplash.com/photo-1607646868593-c50b8bb3143c",
     "whatsapp": "https://wa.me/529844000001",
     "instagram": "",
     "facebook": "https://facebook.com/farmacialaisla",
     "maps": "https://maps.google.com/?q=Farmacia+Holbox"},
    {"name": "Boutique Casa Mar", "category": "shops", "zone": "holbox", "type": "Ropa de playa",
     "description": "Ropa de lino, accesorios y souvenirs.",
     "image": "https://images.unsplash.com/photo-1607646868593-c50b8bb3143c",
     "whatsapp": "https://wa.me/529844000002",
     "instagram": "https://instagram.com/casamarboutique",
     "facebook": "https://facebook.com/casamarboutique",
     "maps": "https://maps.google.com/?q=Casa+Mar+Holbox"},
    {"name": "Clínica Holbox", "category": "shops", "zone": "holbox", "type": "Clínica médica",
     "description": "Atención médica 24/7 en la isla.",
     "image": "https://images.unsplash.com/photo-1607646868593-c50b8bb3143c",
     "whatsapp": "https://wa.me/529844000003",
     "instagram": "",
     "facebook": "",
     "maps": "https://maps.google.com/?q=Clinica+Holbox"},
    {"name": "Souvenirs Caribe", "category": "shops", "zone": "kantunilkin", "type": "Souvenirs",
     "description": "Artesanías mayas y recuerdos.",
     "image": "https://images.unsplash.com/photo-1607646868593-c50b8bb3143c",
     "whatsapp": "https://wa.me/529844000004",
     "instagram": "https://instagram.com/souvenirscaribe",
     "facebook": "",
     "maps": "https://maps.google.com/?q=Kantunilkin"},

    # Professional Services (3)
    {"name": "Sofía Photography", "category": "professional", "zone": "holbox",
     "description": "Fotografía profesional de bodas y eventos en la playa.",
     "image": "https://images.pexels.com/photos/31234760/pexels-photo-31234760.jpeg",
     "whatsapp": "https://wa.me/529845000001",
     "instagram": "https://instagram.com/sofiaphoto",
     "facebook": "https://facebook.com/sofiaphoto",
     "maps": "https://maps.google.com/?q=Holbox",
     "featured": True, "order": 5},
    {"name": "Eventos Holbox", "category": "professional", "zone": "holbox",
     "description": "Organización de bodas y eventos privados en la isla.",
     "image": "https://images.pexels.com/photos/31234760/pexels-photo-31234760.jpeg",
     "whatsapp": "https://wa.me/529845000002",
     "instagram": "https://instagram.com/eventosholbox",
     "facebook": "https://facebook.com/eventosholbox",
     "maps": "https://maps.google.com/?q=Holbox"},
    {"name": "Drone Caribe", "category": "professional", "zone": "holbox",
     "description": "Tomas aéreas profesionales de tu evento o viaje.",
     "image": "https://images.pexels.com/photos/31234760/pexels-photo-31234760.jpeg",
     "whatsapp": "https://wa.me/529845000003",
     "instagram": "https://instagram.com/dronecaribe",
     "facebook": "",
     "maps": "https://maps.google.com/?q=Holbox"},

    # Beauty & Spa (3)
    {"name": "Holbox Spa", "category": "beauty", "zone": "holbox", "type": "Masajes / Spa",
     "description": "Masajes relajantes y faciales con productos naturales.",
     "image": "https://images.pexels.com/photos/31234760/pexels-photo-31234760.jpeg",
     "whatsapp": "https://wa.me/529846000001",
     "instagram": "https://instagram.com/holboxspa",
     "facebook": "https://facebook.com/holboxspa",
     "maps": "https://maps.google.com/?q=Holbox+Spa"},
    {"name": "Nails by Ana", "category": "beauty", "zone": "holbox", "type": "Manicure / Pedicure",
     "description": "Uñas acrílicas, gel y arte personalizado.",
     "image": "https://images.pexels.com/photos/31234760/pexels-photo-31234760.jpeg",
     "whatsapp": "https://wa.me/529846000002",
     "instagram": "https://instagram.com/nailsbyana",
     "facebook": "",
     "maps": "https://maps.google.com/?q=Holbox+nails"},
    {"name": "Barbería El Caribe", "category": "beauty", "zone": "holbox", "type": "Barbería",
     "description": "Cortes clásicos y modernos para caballero.",
     "image": "https://images.pexels.com/photos/31234760/pexels-photo-31234760.jpeg",
     "whatsapp": "https://wa.me/529846000003",
     "instagram": "https://instagram.com/barberiacaribe",
     "facebook": "https://facebook.com/barberiacaribe",
     "maps": "https://maps.google.com/?q=Barberia+Holbox"},
]

async def seed_businesses():
    count = await db.businesses.count_documents({})
    if count > 0:
        return
    docs = []
    for i, b in enumerate(SEED_BUSINESSES):
        doc = {
            "id": str(uuid.uuid4()),
            "name": b.get("name", ""),
            "description": b.get("description", ""),
            "category": b.get("category", ""),
            "image": b.get("image", ""),
            "images": b.get("images", []),
            "whatsapp": b.get("whatsapp", ""),
            "instagram": b.get("instagram", ""),
            "facebook": b.get("facebook", ""),
            "maps": b.get("maps", ""),
            "zone": b.get("zone", "holbox"),
            "type": b.get("type", ""),
            "price": b.get("price", ""),
            "featured": b.get("featured", False),
            "order": b.get("order", i + 10),
            "hours": b.get("hours", {}),
            "created_at": datetime.now(timezone.utc),
        }
        docs.append(doc)
    if docs:
        await db.businesses.insert_many(docs)
        logger.info("Seeded %d businesses", len(docs))


@app.on_event("startup")
async def on_startup():
    await db.users.create_index("email", unique=True)
    await db.businesses.create_index("category")
    await db.businesses.create_index("zone")
    await db.businesses.create_index("featured")
    await seed_admin()
    await seed_businesses()


@app.on_event("shutdown")
async def on_shutdown():
    client.close()


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)
