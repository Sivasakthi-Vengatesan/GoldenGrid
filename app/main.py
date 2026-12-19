"""FastAPI application and WebSocket real-time hub for GoldenGrid."""

from __future__ import annotations

import asyncio
from contextlib import asynccontextmanager
from datetime import timedelta
from pathlib import Path
from typing import Any, Optional

from fastapi import FastAPI, HTTPException, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from .engines import RightHospitalEngine
from .geo import geo_service
from .models import (
    AmbulanceStatusRequest,
    BystanderReportRequest,
    CrashTriggerRequest,
    DispatchDecisionRequest,
    GeoPoint,
    HandoverRequest,
    HospitalDecisionRequest,
    HospitalPrepRequest,
    HospitalResponseRequest,
    Incident,
    JunctionOverrideRequest,
    NetworkModeRequest,
    ReadinessHeartbeatRequest,
    ReadinessStatus,
    ResponderActionRequest,
    SeveritySignals,
    SimulationControlRequest,
    TriageIndicators,
    TriageUpdateRequest,
    VoiceVerifyRequest,
)
from .seed import build_initial_facilities, utc_now
from .store import GoldenGridStore

BASE_DIR = Path(__file__).resolve().parent.parent
STATIC_DIR = BASE_DIR / "static"
FRONTEND_DIST = BASE_DIR / "frontend" / "dist"

store = GoldenGridStore()


async def _broadcast_state() -> None:
    await store.ws_manager.broadcast({"type": "state", "data": store.snapshot()})


async def _simulation_loop() -> None:
    while True:
        await asyncio.sleep(1.0)
        async with store.lock:
            changed = store.tick_simulation()
        if changed:
            await _broadcast_state()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    task = asyncio.create_task(_simulation_loop())
    try:
        yield
    finally:
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass


app = FastAPI(
    title="GoldenGrid API",
    description="Intelligent, offline-resilient Golden Hour coordination platform (Synthetic Hackathon Prototype)",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")
if (FRONTEND_DIST / "assets").exists():
    app.mount("/assets", StaticFiles(directory=str(FRONTEND_DIST / "assets")), name="assets")


@app.get("/api/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "service": "GoldenGrid", "mode": "synthetic-prototype"}


@app.get("/api/geo/config")
async def get_geo_config() -> dict[str, Any]:
    return geo_service.get_config()


@app.get("/api/geo/hospitals")
async def get_geo_hospitals() -> dict[str, Any]:
    return await geo_service.get_overpass_hospitals()


@app.get("/api/geo/infrastructure")
async def get_geo_infrastructure() -> dict[str, Any]:
    return await geo_service.get_overpass_infrastructure()


@app.get("/api/geo/route")
async def get_geo_route(
    origin_lat: float = Query(...),
    origin_lng: float = Query(...),
    dest_lat: float = Query(...),
    dest_lng: float = Query(...),
    alternatives: bool = Query(default=True),
) -> dict[str, Any]:
    return await geo_service.get_osrm_route(origin_lat, origin_lng, dest_lat, dest_lng, alternatives)


@app.get("/api/state")
async def get_state() -> dict[str, Any]:
    async with store.lock:
        return store.snapshot()


@app.post("/api/demo/reset")
async def reset_demo(seed_incident: bool = Query(default=False)) -> dict[str, Any]:
    async with store.lock:
        store.reset_state(seed_active_demo=seed_incident)
        snap = store.snapshot()
    await _broadcast_state()
    return snap


@app.post("/api/demo/control")
async def simulation_control(req: SimulationControlRequest) -> dict[str, Any]:
    async with store.lock:
        try:
            store.set_simulation_control(req)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
        snap = store.snapshot()
    await _broadcast_state()
    return snap


@app.post("/api/demo/crash")
async def trigger_crash(req: CrashTriggerRequest) -> dict[str, Any]:
    async with store.lock:
        store.trigger_crash_sync(req)
        snap = store.snapshot()
    await _broadcast_state()
    return snap


@app.post("/api/incident/verify-voice")
async def verify_voice(req: VoiceVerifyRequest) -> dict[str, Any]:
    async with store.lock:
        try:
            store.verify_voice(req)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
        snap = store.snapshot()
    await _broadcast_state()
    return snap


@app.post("/api/incident/bystander-report")
async def bystander_report(req: BystanderReportRequest) -> dict[str, Any]:
    async with store.lock:
        store.add_bystander_report(req)
        snap = store.snapshot()
    await _broadcast_state()
    return snap


@app.post("/api/incident/triage")
async def update_triage(req: TriageUpdateRequest) -> dict[str, Any]:
    async with store.lock:
        try:
            store.update_triage(req)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
        snap = store.snapshot()
    await _broadcast_state()
    return snap


@app.post("/api/dispatch/confirm")
async def confirm_dispatch(req: DispatchDecisionRequest) -> dict[str, Any]:
    async with store.lock:
        try:
            store.confirm_dispatch(req)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
        snap = store.snapshot()
    await _broadcast_state()
    return snap


@app.post("/api/hospital/select")
async def select_hospital(req: HospitalDecisionRequest) -> dict[str, Any]:
    async with store.lock:
        try:
            store.confirm_hospital(req)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
        snap = store.snapshot()
    await _broadcast_state()
    return snap


@app.post("/api/hospital/respond")
async def hospital_respond(req: HospitalResponseRequest) -> dict[str, Any]:
    async with store.lock:
        try:
            store.hospital_respond(req)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
        snap = store.snapshot()
    await _broadcast_state()
    return snap


@app.post("/api/hospital/prep")
async def hospital_prep(req: HospitalPrepRequest) -> dict[str, Any]:
    async with store.lock:
        try:
            store.update_hospital_prep(req)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
        snap = store.snapshot()
    await _broadcast_state()
    return snap


@app.post("/api/hospital/heartbeat")
async def hospital_heartbeat(req: ReadinessHeartbeatRequest) -> dict[str, Any]:
    async with store.lock:
        try:
            store.update_readiness_heartbeat(req)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
        snap = store.snapshot()
    await _broadcast_state()
    return snap


@app.post("/api/hospital/expire")
async def expire_hospital(hospital_id: str = Query(default="HOSP-2")) -> dict[str, Any]:
    async with store.lock:
        try:
            store.expire_hospital_readiness(hospital_id)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
        snap = store.snapshot()
    await _broadcast_state()
    return snap


@app.post("/api/ambulance/status")
async def ambulance_status(req: AmbulanceStatusRequest) -> dict[str, Any]:
    async with store.lock:
        try:
            store.update_ambulance_status(req)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
        snap = store.snapshot()
    await _broadcast_state()
    return snap


@app.post("/api/responder/action")
async def responder_action(req: ResponderActionRequest) -> dict[str, Any]:
    async with store.lock:
        try:
            store.responder_action(req)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
        snap = store.snapshot()
    await _broadcast_state()
    return snap


@app.post("/api/incident/close")
async def close_incident(actor: str = Query(default="Dispatcher Meera (112/Control)")) -> dict[str, Any]:
    async with store.lock:
        try:
            store.close_incident(actor)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
        snap = store.snapshot()
    await _broadcast_state()
    return snap


@app.post("/api/handover")
async def submit_handover(req: HandoverRequest) -> dict[str, Any]:
    async with store.lock:
        try:
            store.submit_handover(req)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
        snap = store.snapshot()
    await _broadcast_state()
    return snap


@app.post("/api/passport/access")
async def access_passport(actor: str = Query(default="Dr. Arvind (ED)"), role: str = Query(default="HOSPITAL")) -> dict[str, Any]:
    async with store.lock:
        try:
            ep = store.access_passport(actor, role)
        except PermissionError as e:
            raise HTTPException(status_code=403, detail=str(e))
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
        snap = store.snapshot()
        snap["accessed_passport"] = ep.model_dump(mode="json")
    await _broadcast_state()
    return snap


@app.post("/api/traffic/override")
async def override_junction(req: JunctionOverrideRequest) -> dict[str, Any]:
    async with store.lock:
        try:
            store.override_junction(req)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
        snap = store.snapshot()
    await _broadcast_state()
    return snap


@app.post("/api/network/mode")
async def network_mode(req: NetworkModeRequest) -> dict[str, Any]:
    async with store.lock:
        store.set_network_mode(req)
        snap = store.snapshot()
    await _broadcast_state()
    return snap


class SimulateHospitalRankRequest(BaseModel):
    suspected_head_trauma: bool = True
    hosp_a_neuro_ready: bool = False
    hosp_b_prep_delay_min: float = 3.0
    hosp_c_prep_delay_min: float = 15.0
    hosp_b_stale: bool = False


@app.post("/api/hospitals/simulate-rank")
async def simulate_hospital_rank(req: SimulateHospitalRankRequest) -> dict[str, Any]:
    """Pure deterministic RightHospitalEngine endpoint for the landing-page interactive demo."""
    now = utc_now()
    facs = build_initial_facilities(now)
    if req.hosp_a_neuro_ready:
        facs["HOSP-1"].capabilities["neurosurgery"].status = ReadinessStatus.READY
        facs["HOSP-1"].capabilities["ct_scan"].status = ReadinessStatus.READY
        facs["HOSP-1"].transfer_penalty_min = 0.0
    facs["HOSP-2"].acceptance_delay_min = req.hosp_b_prep_delay_min
    facs["HOSP-3"].acceptance_delay_min = req.hosp_c_prep_delay_min
    if req.hosp_b_stale:
        facs["HOSP-2"].capabilities["neurosurgery"].expires_at = now - timedelta(seconds=10)
        facs["HOSP-2"].capabilities["neurosurgery"].status = ReadinessStatus.UNKNOWN
    dummy = Incident(
        id="SIM",
        code="SIM-RANK",
        title="Landing Page Interactive Simulation",
        location=GeoPoint(lat=12.8541, lng=77.4929, km_marker=40.5),
        highway_name="NH-48",
        triage=TriageIndicators(
            conscious=not req.suspected_head_trauma,
            severe_bleeding=True,
            suspected_head_trauma=req.suspected_head_trauma,
        ),
        severity_signals=SeveritySignals(deceleration_g=6.4 if req.suspected_head_trauma else 3.2),
        created_at=now,
        updated_at=now,
    )
    ranks = RightHospitalEngine.rank_hospitals(dummy, facs, now)
    return {"rankings": [r.model_dump(mode="json") for r in ranks], "is_synthetic": True}


@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket) -> None:
    await store.ws_manager.connect(ws)
    try:
        async with store.lock:
            await ws.send_json({"type": "state", "data": store.snapshot()})
        while True:
            # Keep connection alive; ignore client pings
            await ws.receive_text()
    except WebSocketDisconnect:
        store.ws_manager.disconnect(ws)
    except Exception:
        store.ws_manager.disconnect(ws)


def _serve_spa() -> FileResponse | HTMLResponse:
    no_cache = {
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        "Pragma": "no-cache",
    }
    dist_index = FRONTEND_DIST / "index.html"
    if dist_index.exists():
        return FileResponse(dist_index, headers=no_cache)
    static_index = STATIC_DIR / "index.html"
    if static_index.exists():
        return FileResponse(static_index, headers=no_cache)
    return HTMLResponse("<h1>GoldenGrid</h1><p>Frontend build pending.</p>", headers=no_cache)


@app.get("/")
async def serve_landing():
    return _serve_spa()


@app.get("/platform")
@app.get("/command-centre")
@app.get("/intake")
@app.get("/victim")
@app.get("/simulation")
@app.get("/responder")
@app.get("/ambulance")
@app.get("/hospital")
@app.get("/traffic-control")
@app.get("/intelligence")
@app.get("/analytics")
@app.get("/audit")
@app.get("/network")
@app.get("/settings")
async def serve_platform_routes():
    return _serve_spa()
