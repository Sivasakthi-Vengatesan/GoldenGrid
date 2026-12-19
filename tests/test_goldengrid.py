"""Comprehensive end-to-end backend, RBAC, lifecycle and asset verification tests for GoldenGrid."""

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_routes_and_static_assets():
    assert client.get("/api/health").status_code == 200
    for route in (
        "/",
        "/platform",
        "/command-centre",
        "/intake",
        "/victim",
        "/simulation",
        "/responder",
        "/ambulance",
        "/hospital",
        "/traffic-control",
        "/intelligence",
        "/audit",
        "/network",
        "/settings",
    ):
        res = client.get(route)
        assert res.status_code == 200
        assert "GoldenGrid" in res.text

    for img in (
        "hero-highway.webp",
        "connected-response.webp",
        "command-centre.webp",
        "dispatch-centre.webp",
        "trauma-capability.webp",
        "rural-connectivity.webp",
        "rural-highway.webp",
        "green-corridor.webp",
        "trauma-handover.webp",
        "handover-team.webp",
    ):
        img_res = client.get(f"/static/images/{img}")
        assert img_res.status_code == 200
        assert len(img_res.content) > 5000


def test_scenarios_a_through_i():
    # Scenario I (Empty state): Reset cleanly, verify no fake 100% delivery on empty packet list
    res = client.post("/api/demo/reset?seed_incident=false")
    assert res.status_code == 200
    empty_state = res.json()
    assert empty_state["incident"] is None
    assert empty_state["analytics"]["targets"]["current_packet_delivery_pct"] is None

    # Scenario B: False alert cannot be dispatched
    res = client.post("/api/demo/crash", json={"scenario": "pothole_false_alert", "km_marker": 41.0})
    assert res.status_code == 200
    assert res.json()["incident"]["confidence_score"] < 40
    res = client.post("/api/incident/verify-voice", json={"response": "CANCEL_OK"})
    assert res.status_code == 200
    assert res.json()["incident"]["verification_level"] == "FALSE_ALERT"
    assert client.post("/api/dispatch/confirm", json={"ambulance_id": "AMB-ALS-104", "is_override": False}).status_code == 400

    # Scenario A & C: Start highway collision + idempotent duplicate bystander merge
    res = client.post("/api/demo/crash", json={"scenario": "highway_crash", "km_marker": 40.5})
    assert res.status_code == 200
    # Verify passport clinical fields are NOT exposed in general state snapshot
    assert "blood_group" not in (res.json().get("passport_meta") or {})
    assert res.json()["passport_meta"]["restricted"] is True

    byst_payload = {
        "km_marker": 40.6,
        "victim_count": 2,
        "conscious": False,
        "severe_bleeding": True,
        "entrapment": False,
        "fire_hazard": False,
        "notes": "Two riders down",
        "idempotency_key": "idem-byst-1",
    }
    res = client.post("/api/incident/bystander-report", json=byst_payload)
    assert res.status_code == 200
    assert len(res.json()["incident"]["sources"]) == 2
    # Idempotent retry does not add duplicate source
    res_dup = client.post("/api/incident/bystander-report", json=byst_payload)
    assert len(res_dup.json()["incident"]["sources"]) == 2

    # Scenario G (Unauthorized & Validation): Override without reason fails; handover without hospital fails
    assert client.post("/api/dispatch/confirm", json={"ambulance_id": "AMB-BLS-209", "is_override": True, "override_reason": ""}).status_code == 400
    assert client.post("/api/handover", json={"resource_id": "AMB-ALS-104"}).status_code == 400
    assert client.post("/api/passport/access?actor=Bystander&role=BYSTANDER").status_code == 403

    # Dispatch ALS-104 + RESP-07
    res = client.post("/api/dispatch/confirm", json={"ambulance_id": "AMB-ALS-104", "responder_id": "RESP-07", "is_override": False})
    assert res.status_code == 200
    assert res.json()["incident"]["assigned_ambulance_id"] == "AMB-ALS-104"

    # Dedicated First Responder lifecycle (cannot complete before arriving on scene)
    assert client.post("/api/responder/action", json={"resource_id": "RESP-07", "action": "COMPLETE"}).status_code == 400
    assert client.post("/api/responder/action", json={"resource_id": "RESP-07", "action": "ACKNOWLEDGE"}).status_code == 200
    assert client.post("/api/responder/action", json={"resource_id": "RESP-07", "action": "ON_SCENE"}).status_code == 200
    assert client.post("/api/responder/action", json={"resource_id": "RESP-07", "action": "SCENE_UPDATE", "observed_victims": 2, "scene_notes": "Bleed control applied"}).status_code == 200
    assert client.post("/api/responder/action", json={"resource_id": "RESP-07", "action": "COMPLETE"}).status_code == 200

    # Scenario D: Hospital Expiry -> Unknown -> Confirm
    exp_res = client.post("/api/hospital/expire?hospital_id=HOSP-2")
    assert exp_res.status_code == 200
    h2_rank = next(h for h in exp_res.json()["hospital_rankings"] if h["hospital_id"] == "HOSP-2")
    assert len(h2_rank["stale_fields"]) >= 1
    assert client.post("/api/hospital/heartbeat", json={"hospital_id": "HOSP-2", "capability_key": "neurosurgery", "status": "READY", "ttl_seconds": 120}).status_code == 200

    # Select Hospital B (Acceptance stays PENDING until hospital responds!)
    sel_res = client.post("/api/hospital/select", json={"hospital_id": "HOSP-2", "is_override": False})
    assert sel_res.status_code == 200
    assert sel_res.json()["incident"]["hospital_acceptance"] == "PENDING"

    # Redirect without reason fails
    assert client.post("/api/hospital/respond", json={"hospital_id": "HOSP-2", "decision": "REDIRECTED", "reason": ""}).status_code == 400

    # Scenario E & F: Offline queuing + Transporting + Corridor + Recovery
    assert client.post("/api/network/mode", json={"mode": "OFFLINE"}).status_code == 200
    mov_res = client.post("/api/ambulance/status", json={"resource_id": "AMB-ALS-104", "status": "TRANSPORTING"})
    assert mov_res.status_code == 200
    assert any(p["status"] == "QUEUED" for p in mov_res.json()["packets"])
    assert any(j["state"] in ("GREEN_CORRIDOR", "PRE_ALERT") for j in mov_res.json()["junctions"])

    # Traffic acknowledge & release
    assert client.post("/api/traffic/override", json={"junction_id": "JUNC-2", "state": "ACKNOWLEDGED", "reason": "Officer ready"}).status_code == 200

    # Reconnect flushes queued packets
    rec_res = client.post("/api/network/mode", json={"mode": "ONLINE"})
    assert rec_res.status_code == 200
    assert all(p["status"] in ("DELIVERED", "ACKNOWLEDGED") for p in rec_res.json()["packets"])

    # Authorised passport access & Digital Trauma Handover (duplicate prevented)
    p_res = client.post("/api/passport/access?actor=Dr.Arvind&role=HOSPITAL")
    assert p_res.status_code == 200
    assert p_res.json()["accessed_passport"]["blood_group"] == "O Negative (O-)"

    assert client.post("/api/handover", json={"resource_id": "AMB-ALS-104", "vitals_bp": "92/58 mmHg"}).status_code == 200
    assert client.post("/api/handover", json={"resource_id": "AMB-ALS-104"}).status_code == 400

    assert client.post("/api/hospital/respond", json={"hospital_id": "HOSP-2", "decision": "ACCEPTED"}).status_code == 200
    assert client.post("/api/ambulance/status", json={"resource_id": "AMB-ALS-104", "status": "AVAILABLE"}).status_code == 200

    # Close incident -> closed incident cannot be re-dispatched or green-corridor triggered
    close_res = client.post("/api/incident/close")
    assert close_res.status_code == 200
    assert close_res.json()["incident"]["status"] == "CLOSED"
    assert client.post("/api/dispatch/confirm", json={"ambulance_id": "AMB-ALS-104", "is_override": False}).status_code == 400
    assert client.post("/api/traffic/override", json={"junction_id": "JUNC-2", "state": "GREEN_CORRIDOR", "reason": "Test"}).status_code == 400

    # Simulation Lab pause/speed controls
    ctrl = client.post("/api/demo/control", json={"paused": True, "speed": 2.0})
    assert ctrl.status_code == 200
    assert ctrl.json()["simulation"]["paused"] is True
    assert ctrl.json()["simulation"]["speed"] == 2.0


def test_geo_endpoints_and_corridor_config():
    cfg_res = client.get("/api/geo/config")
    assert cfg_res.status_code == 200
    cfg = cfg_res.json()
    assert cfg["corridor"]["highway"] == "NH-48"
    assert cfg["corridor"]["km_start"] == 35
    assert cfg["corridor"]["km_end"] == 58
    assert cfg["corridor_geojson"]["type"] == "FeatureCollection"
    assert len(cfg["corridor_geojson"]["bounds"]) == 2

    hosp_res = client.get("/api/geo/hospitals")
    assert hosp_res.status_code == 200
    hosp_data = hosp_res.json()
    assert hosp_data["status"] in ("ok", "unavailable")
    for h in hosp_data.get("hospitals", []):
        assert h["emergency_readiness"] == "UNKNOWN"
        assert h["verification_status"] == "UNVERIFIED"
        assert h["patient_acceptance"] == "UNKNOWN"

    route_res = client.get(
        "/api/geo/route",
        params={"origin_lat": 13.1166, "origin_lng": 77.3727, "dest_lat": 13.2345, "dest_lng": 77.2412},
    )
    assert route_res.status_code == 200
    route_data = route_res.json()
    assert route_data["status"] in ("ok", "unavailable")
    assert route_data["is_live_traffic"] is False
