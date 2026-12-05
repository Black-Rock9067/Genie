import json
import logging

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

from app.api.deps import DbDep, HttpDep, SettingsDep, UserDep
from app.core.errors import ApiError
from app.db.postgrest import DatabaseError, eq
from app.services import billing
from app.services.plans import get_plan

router = APIRouter(prefix="/razorpay")
log = logging.getLogger("app.razorpay")


@router.post("/subscribe")
async def subscribe(user: UserDep, db: DbDep, http: HttpDep, settings: SettingsDep):
    s = settings
    if not (s.razorpay_key_id and s.razorpay_key_secret and s.razorpay_plan_id):
        raise ApiError("UPSTREAM", "Payments are not configured yet.", 503)
    if await get_plan(db, user.id) == "pro":
        raise ApiError("BAD_REQUEST", "You're already on Pro.", 409)

    sub_id = await billing.create_subscription(http, s, user.id)
    await db.update("profiles", {"razorpay_subscription_id": sub_id}, where={"id": eq(user.id)})
    # Only the public key id goes to the browser.
    return {"subscriptionId": sub_id, "keyId": s.razorpay_key_id, "email": user.email}


@router.post("/webhook")
async def webhook(request: Request, db: DbDep, settings: SettingsDep):
    if not settings.razorpay_webhook_secret:
        return JSONResponse({"error": "Webhook not configured"}, status_code=503)

    # The signature is computed over the raw body, so verify before parsing.
    raw = await request.body()
    if not billing.valid_signature(raw, request.headers.get("x-razorpay-signature"), settings.razorpay_webhook_secret):
        return JSONResponse({"error": "Invalid signature"}, status_code=400)
    try:
        event = json.loads(raw)
    except ValueError:
        return JSONResponse({"error": "Invalid JSON"}, status_code=400)

    try:
        result = await billing.apply_webhook_event(db, settings, event)
    except DatabaseError as e:
        log.error("Webhook DB update failed: %s", e)
        return JSONResponse({"error": "DB error"}, status_code=500)  # Razorpay will retry
    return {"ok": True, **({"ignored": True} if result == "ignored" else {})}
