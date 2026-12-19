"""Server-authoritative state store, SQLite audit log, WebSocket broadcaster, and demo director."""

from __future__ import annotations

import asyncio
import sqlite3
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Optional

from fastapi import WebSocket

from .engines import (
    AmbulanceDispatchEngine,
    AnalyticsEngine,
    CrashSenseEngine,
    MovingGreenCorridorEngine,
    RightHospitalEngine,
    RuralRescueMesh,
)
from .models import (
    AmbulanceRank,
    AmbulanceStatusRequest,
    AuditEntry,
    BystanderReportRequest,
    CrashTriggerRequest,
    DecisionRecord,
    DispatchDecisionRequest,
    Facility,
    FacilityRank,
    GeoPoint,
    HandoverRequest,
    HospitalDecisionRequest,
    HospitalPrepRequest,
    HospitalResponseRequest,
    Incident,
    IncidentStatus,
    JunctionOverrideRequest,
    JunctionState,
    NetworkMode,
    NetworkModeRequest,
    PatientEpisode,
    ReadinessHeartbeatRequest,
    ReadinessStatus,
    Resource,
    ResourceStatus,
    ResponderActionRequest,
    SeveritySignals,
    SimulationControlRequest,
    SmsPacket,
    SourceReport,
    TimelineEntry,
    TrafficJunction,
    TriageIndicators,
    TriageUpdateRequest,
    VerificationLevel,
    VoiceVerifyRequest,
)
from .seed import (
    build_initial_facilities,
    build_initial_junctions,
    build_initial_patient_passport,
    build_initial_resources,
    km_to_latlng,
    utc_now,
)


class ConnectionManager:
    def __init__(self) -> None:
        self.active: list[WebSocket] = []

    async def connect(self, ws: WebSocket) -> None:
        await ws.accept()
        self.active.append(ws)

    def disconnect(self, ws: WebSocket) -> None:
        if ws in self.active:
            self.active.remove(ws)

    async def broadcast(self, payload: dict[str, Any]) -> None:
        dead: list[WebSocket] = []
        for ws in list(self.active):
            try:
                await ws.send_json(payload)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(ws)


TERMINAL_STATUSES = {
    IncidentStatus.FALSE_ALERT,
    IncidentStatus.CANCELLED,
    IncidentStatus.CLOSED,
}


class GoldenGridStore:
    """Thread-safe / async-safe server-authoritative GoldenGrid state."""

    def __init__(self, db_path: Optional[Path] = None) -> None:
        self.lock = asyncio.Lock()
        self.ws_manager = ConnectionManager()
        self.db_path = db_path or (Path(__file__).resolve().parent.parent / "goldengrid_audit.db")
        self._init_db()

        self.incident: Optional[Incident] = None
        self.resources: dict[str, Resource] = {}
        self.facilities: dict[str, Facility] = {}
        self.junctions: dict[str, TrafficJunction] = {}
        self.passport: Optional[PatientEpisode] = None
        self.decisions: list[DecisionRecord] = []
        self.packets: list[SmsPacket] = []
        self.audit_log: list[AuditEntry] = self._load_audit_log()
        self.network_mode: NetworkMode = NetworkMode.ONLINE
        self.last_sync_at: datetime = utc_now()
        self.last_merge_event: Optional[dict[str, Any]] = None
        self.simulation_paused: bool = False
        self.simulation_speed: float = 1.0
        self._seen_idempotency_keys: set[str] = set()
        self._seq = len(self.audit_log)
        self.reset_state(seed_active_demo=False)

    def _init_db(self) -> None:
        with sqlite3.connect(self.db_path) as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS audit_log (
                    id TEXT PRIMARY KEY,
                    timestamp TEXT NOT NULL,
                    actor TEXT NOT NULL,
                    role TEXT NOT NULL,
                    action TEXT NOT NULL,
                    target_id TEXT NOT NULL,
                    details TEXT NOT NULL,
                    reason TEXT,
                    category TEXT DEFAULT 'OPERATIONS',
                    incident_code TEXT,
                    previous_state TEXT,
                    new_state TEXT,
                    source TEXT DEFAULT 'GoldenGrid Server'
                )
                """
            )
            # Safe schema migration for existing DB files
            existing_cols = {row[1] for row in conn.execute("PRAGMA table_info(audit_log)").fetchall()}
            for col, col_def in (
                ("category", "TEXT DEFAULT 'OPERATIONS'"),
                ("incident_code", "TEXT"),
                ("previous_state", "TEXT"),
                ("new_state", "TEXT"),
                ("source", "TEXT DEFAULT 'GoldenGrid Server'"),
            ):
                if col not in existing_cols:
                    conn.execute(f"ALTER TABLE audit_log ADD COLUMN {col} {col_def}")
            conn.commit()

    def _load_audit_log(self) -> list[AuditEntry]:
        out: list[AuditEntry] = []
        try:
            with sqlite3.connect(self.db_path) as conn:
                rows = conn.execute(
                    "SELECT id, timestamp, actor, role, action, target_id, details, reason, category, incident_code, previous_state, new_state, source FROM audit_log ORDER BY timestamp DESC LIMIT 120"
                ).fetchall()
                for r in rows:
                    out.append(
                        AuditEntry(
                            id=r[0],
                            timestamp=datetime.fromisoformat(r[1]),
                            actor=r[2],
                            role=r[3],
                            action=r[4],
                            target_id=r[5],
                            details=r[6],
                            reason=r[7],
                            category=r[8] or "OPERATIONS",
                            incident_code=r[9],
                            previous_state=r[10],
                            new_state=r[11],
                            source=r[12] or "GoldenGrid Server",
                        )
                    )
        except Exception:
            pass
        return out

    def _next_id(self, prefix: str) -> str:
        self._seq += 1
        return f"{prefix}-{self._seq:04d}"

    def _record_audit(
        self,
        actor: str,
        role: str,
        action: str,
        target_id: str,
        details: str,
        reason: Optional[str] = None,
        now: Optional[datetime] = None,
        category: str = "OPERATIONS",
        previous_state: Optional[str] = None,
        new_state: Optional[str] = None,
        source: str = "GoldenGrid Server",
    ) -> AuditEntry:
        ts = now or utc_now()
        entry = AuditEntry(
            id=self._next_id("AUD"),
            timestamp=ts,
            actor=actor,
            role=role,
            category=category,
            action=action,
            target_id=target_id,
            incident_code=self.incident.code if self.incident else None,
            previous_state=previous_state,
            new_state=new_state,
            source=source,
            details=details,
            reason=reason,
        )
        self.audit_log.insert(0, entry)
        self.audit_log = self.audit_log[:200]
        try:
            with sqlite3.connect(self.db_path) as conn:
                conn.execute(
                    """
                    INSERT OR REPLACE INTO audit_log
                    (id, timestamp, actor, role, action, target_id, details, reason, category, incident_code, previous_state, new_state, source)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        entry.id,
                        entry.timestamp.isoformat(),
                        entry.actor,
                        entry.role,
                        entry.action,
                        entry.target_id,
                        entry.details,
                        entry.reason,
                        entry.category,
                        entry.incident_code,
                        entry.previous_state,
                        entry.new_state,
                        entry.source,
                    ),
                )
                conn.commit()
        except Exception:
            pass
        return entry

    def _add_timeline(
        self,
        stage: str,
        actor: str,
        role: str,
        action: str,
        details: str,
        source: str,
        verification_level: str,
        now: Optional[datetime] = None,
    ) -> None:
        if not self.incident:
            return
        ts = now or utc_now()
        entry = TimelineEntry(
            id=self._next_id("TL"),
            timestamp=ts,
            stage=stage,
            actor=actor,
            role=role,
            action=action,
            details=details,
            source=source,
            verification_level=verification_level,
            is_synthetic=True,
        )
        self.incident.timeline.insert(0, entry)
        self.incident.updated_at = ts

    def _emit_mesh_packet(self, event_tag: str, now: datetime) -> None:
        if not self.incident:
            return
        pkt = RuralRescueMesh.encode_packet(self.incident, event_tag, self.network_mode, now)
        self.packets.insert(0, pkt)
        self.packets = self.packets[:50]
        if self.network_mode != NetworkMode.OFFLINE:
            self.last_sync_at = now

    def _require_active_incident(self, allow_closed: bool = False) -> Incident:
        if not self.incident:
            raise ValueError("No active incident")
        if self.incident.status in (IncidentStatus.FALSE_ALERT, IncidentStatus.CANCELLED):
            raise ValueError(f"Incident is {self.incident.status.value} and cannot accept operational actions")
        if not allow_closed and self.incident.status == IncidentStatus.CLOSED:
            raise ValueError("Closed incident cannot be modified or restarted")
        return self.incident

    def reset_state(self, seed_active_demo: bool = False) -> None:
        now = utc_now()
        self.resources = build_initial_resources(now)
        self.facilities = build_initial_facilities(now)
        self.junctions = build_initial_junctions(now)
        self.decisions = []
        self.packets = []
        self.network_mode = NetworkMode.ONLINE
        self.last_sync_at = now
        self.last_merge_event = None
        self.simulation_paused = False
        self.simulation_speed = 1.0
        self._seen_idempotency_keys.clear()
        self.incident = None
        self.passport = None
        self._record_audit(
            "Simulation Lab",
            "SYSTEM",
            "RESET_SCENARIO",
            "GLOBAL",
            "Deterministic synthetic dataset restored (audit history preserved)",
            category="SYSTEM",
            new_state="STANDBY",
            now=now,
        )
        if seed_active_demo:
            self.trigger_crash_sync(
                CrashTriggerRequest(scenario="highway_crash", km_marker=40.5, source_type="PHONE_CRASHSENSE")
            )

    def set_simulation_control(self, req: SimulationControlRequest) -> dict[str, Any]:
        if req.paused is not None:
            self.simulation_paused = req.paused
        if req.speed is not None:
            if req.speed not in (1.0, 2.0):
                raise ValueError("Simulation speed must be 1.0 or 2.0")
            self.simulation_speed = req.speed
        self._record_audit(
            "Simulation Lab",
            "SYSTEM",
            "SIMULATION_CONTROL",
            "SIM_LOOP",
            f"paused={self.simulation_paused}, speed={self.simulation_speed}x",
            category="SYSTEM",
        )
        return {"paused": self.simulation_paused, "speed": self.simulation_speed}

    def trigger_crash_sync(self, req: CrashTriggerRequest) -> Incident:
        now = utc_now()
        km = req.km_marker
        lat, lng = km_to_latlng(km)

        if req.scenario == "pothole_false_alert":
            signals = SeveritySignals(
                deceleration_g=req.deceleration_g or 2.8,
                orientation_tilt_deg=req.orientation_tilt_deg or 18.0,
                immobility_sec=req.immobility_sec or 3,
                airbag_deployed=False,
                on_highway_blackspot=False,
                voice_response="NOT_TESTED",
                bystander_corroborations=0,
            )
            title = "Potential Road Shock / Pothole Event (Synthetic)"
            summary = "Brief deceleration spike; vehicle appears in motion."
            src_label = "Phone CrashSense (Synthetic)"
        else:
            signals = SeveritySignals(
                deceleration_g=req.deceleration_g or 6.4,
                orientation_tilt_deg=req.orientation_tilt_deg or 78.0,
                immobility_sec=req.immobility_sec or 28,
                airbag_deployed=bool(req.airbag_deployed) if req.airbag_deployed is not None else False,
                on_highway_blackspot=True,
                voice_response="NO_RESPONSE",
                bystander_corroborations=0,
            )
            title = "NH-48 Rural Curve Severe Impact (Synthetic)"
            summary = "6.4g deceleration + 78° rollover tilt + 28s immobility; no voice response."
            src_label = "Phone CrashSense + Highway Context (Synthetic)"

        src_report = SourceReport(
            report_id=self._next_id("SRC"),
            source_type=req.source_type,
            source_label=src_label,
            received_at=now,
            lat=lat,
            lng=lng,
            km_marker=km,
            confidence_delta=78 if req.scenario != "pothole_false_alert" else 27,
            summary=summary,
            is_synthetic=True,
        )

        score, factors, missing, v_level = CrashSenseEngine.evaluate(signals, source_count=1)
        inc_id = "INC-GG-2041"
        init_status = IncidentStatus.VERIFYING if req.scenario == "pothole_false_alert" else IncidentStatus.TRIAGED
        self.incident = Incident(
            id=inc_id,
            code="GG-2041",
            title=title,
            location=GeoPoint(lat=lat, lng=lng, km_marker=km, label=f"NH-48 KM {km:.1f} Blackspot Curve"),
            highway_name="NH-48 Rural Corridor (Synthetic)",
            status=init_status,
            verification_level=v_level,
            confidence_score=score,
            confidence_factors=factors,
            missing_data=missing,
            sources=[src_report],
            severity_signals=signals,
            triage=TriageIndicators(
                victim_count=1,
                conscious=False if req.scenario != "pothole_false_alert" else True,
                severe_bleeding=None,
                entrapment=None,
                fire_hazard=False,
                suspected_head_trauma=req.scenario != "pothole_false_alert",
            ),
            created_at=now,
            updated_at=now,
            verified_at=None if req.scenario == "pothole_false_alert" else now,
            verification_deadline_sec=30,
            verification_remaining_sec=20 if req.scenario == "pothole_false_alert" else 0,
            is_synthetic=True,
        )
        self.passport = build_initial_patient_passport(inc_id, now)
        self._add_timeline(
            "DETECT",
            "CrashSense Engine",
            "SYSTEM",
            "CRASH_SIGNAL_DETECTED",
            f"Confidence {score}% ({v_level.value}) from {src_label}",
            src_label,
            v_level.value,
            now,
        )
        self._record_audit(
            "CrashSense Engine",
            "SYSTEM",
            "INCIDENT_CREATED",
            inc_id,
            f"Scenario={req.scenario}, Confidence={score}%",
            category="DETECTION",
            new_state=init_status.value,
            source=src_label,
            now=now,
        )
        self._emit_mesh_packet("DET", now)
        return self.incident

    def verify_voice(self, req: VoiceVerifyRequest) -> Incident:
        inc = self._require_active_incident()
        now = utc_now()
        prev_status = inc.status.value
        inc.severity_signals.voice_response = req.response
        score, factors, missing, v_level = CrashSenseEngine.evaluate(inc.severity_signals, len(inc.sources))
        inc.confidence_score = score
        inc.confidence_factors = factors
        inc.missing_data = missing
        inc.verification_level = v_level

        if req.response == "CANCEL_OK":
            inc.severity_signals.voice_response = "OK_FALSE_ALARM"
            score, factors, missing, v_level = CrashSenseEngine.evaluate(inc.severity_signals, len(inc.sources))
            inc.confidence_score = score
            inc.confidence_factors = factors
            inc.missing_data = missing
            inc.verification_level = VerificationLevel.FALSE_ALERT
            inc.status = IncidentStatus.FALSE_ALERT
            inc.verification_remaining_sec = 0
            self._add_timeline("VERIFY", "Rider / User", "VICTIM", "FALSE_ALERT_CANCELLED", "User confirmed safety during countdown — false alert dismissed.", "Victim Cancellation Flow", "FALSE_ALERT", now)
            self._record_audit("Rider / User", "VICTIM", "FALSE_ALERT_CANCELLED", inc.id, "Cancelled inside verification window", category="VERIFICATION", previous_state=prev_status, new_state=inc.status.value, now=now)
        elif req.response == "NEED_HELP":
            inc.severity_signals.voice_response = "DISTRESS"
            score, factors, missing, v_level = CrashSenseEngine.evaluate(inc.severity_signals, len(inc.sources))
            inc.confidence_score = score
            inc.confidence_factors = factors
            inc.missing_data = missing
            inc.verification_level = v_level
            inc.status = IncidentStatus.TRIAGED
            inc.verified_at = inc.verified_at or now
            inc.verification_remaining_sec = 0
            self._add_timeline("VERIFY", "Rider / Bystander", "VICTIM", "HELP_CONFIRMED", f"Distress confirmed; confidence updated to {score}%.", "Voice / Tap Verify", v_level.value, now)
            self._record_audit("Rider / Bystander", "VICTIM", "HELP_CONFIRMED", inc.id, f"Confidence={score}%", category="VERIFICATION", previous_state=prev_status, new_state=inc.status.value, now=now)
        else:
            inc.verification_remaining_sec = 0
            inc.status = IncidentStatus.TRIAGED
            inc.verified_at = inc.verified_at or now
            self._add_timeline("VERIFY", "Verification Timer", "SYSTEM", "NO_VOICE_RESPONSE", "20s window expired with no user response — escalated for dispatch review.", "Voice Check Flow", v_level.value, now)
            self._record_audit("Verification Timer", "SYSTEM", "NO_VOICE_RESPONSE", inc.id, "Verification timer elapsed", category="VERIFICATION", previous_state=prev_status, new_state=inc.status.value, now=now)

        self._emit_mesh_packet("VER", now)
        return inc

    def add_bystander_report(self, req: BystanderReportRequest) -> Incident:
        if req.idempotency_key and req.idempotency_key in self._seen_idempotency_keys:
            if self.incident:
                return self.incident
        if req.idempotency_key:
            self._seen_idempotency_keys.add(req.idempotency_key)

        now = utc_now()
        if not self.incident or self.incident.status in TERMINAL_STATUSES:
            self.trigger_crash_sync(CrashTriggerRequest(scenario="highway_crash", km_marker=req.km_marker, source_type=req.reporter_channel))

        assert self.incident is not None
        lat, lng = km_to_latlng(req.km_marker)
        prev_conf = self.incident.confidence_score
        prev_status = self.incident.status.value
        src_report = SourceReport(
            report_id=self._next_id("SRC"),
            source_type=req.reporter_channel,
            source_label="No-Login Bystander Web Report (Synthetic)",
            received_at=now,
            lat=lat,
            lng=lng,
            km_marker=req.km_marker,
            confidence_delta=18,
            summary=req.notes or "Bystander emergency observation submitted.",
            is_synthetic=True,
        )
        self.incident.sources.append(src_report)
        self.incident.severity_signals.bystander_corroborations += 1
        self.incident.triage.victim_count = max(self.incident.triage.victim_count, req.victim_count)
        if req.conscious is not None:
            self.incident.triage.conscious = req.conscious
            self.incident.triage.suspected_head_trauma = not req.conscious
        if req.severe_bleeding is not None:
            self.incident.triage.severe_bleeding = req.severe_bleeding
        if req.entrapment is not None:
            self.incident.triage.entrapment = req.entrapment
        if req.fire_hazard is not None:
            self.incident.triage.fire_hazard = req.fire_hazard

        score, factors, missing, v_level = CrashSenseEngine.evaluate(
            self.incident.severity_signals,
            source_count=len(self.incident.sources),
        )
        self.incident.confidence_score = score
        self.incident.confidence_factors = factors
        self.incident.missing_data = missing
        self.incident.verification_level = v_level
        self.incident.verified_at = self.incident.verified_at or now
        if self.incident.status in (IncidentStatus.DETECTED, IncidentStatus.VERIFYING):
            self.incident.status = IncidentStatus.TRIAGED

        self.last_merge_event = {
            "merged_at": now.isoformat(),
            "incident_code": self.incident.code,
            "sources_count": len(self.incident.sources),
            "previous_confidence": prev_conf,
            "new_confidence": score,
            "new_source": src_report.source_label,
        }
        self._add_timeline(
            "VERIFY",
            "Incident Merge Engine",
            "BYSTANDER",
            "INCIDENT_MERGED",
            f"Linked bystander report ({req.victim_count} people) within corridor threshold. Confidence {prev_conf}% -> {score}%.",
            src_report.source_label,
            v_level.value,
            now,
        )
        self._record_audit(
            "Bystander Web",
            "BYSTANDER",
            "INCIDENT_MERGED",
            self.incident.id,
            f"Sources={len(self.incident.sources)}, Confidence={score}%",
            category="DETECTION",
            previous_state=prev_status,
            new_state=self.incident.status.value,
            source=src_report.source_label,
            now=now,
        )
        self._emit_mesh_packet("MRG", now)
        return self.incident

    def update_triage(self, req: TriageUpdateRequest) -> Incident:
        inc = self._require_active_incident()
        now = utc_now()
        inc.triage.victim_count = req.victim_count
        inc.triage.conscious = req.conscious
        inc.triage.severe_bleeding = req.severe_bleeding
        inc.triage.entrapment = req.entrapment
        inc.triage.fire_hazard = req.fire_hazard
        inc.triage.suspected_head_trauma = req.suspected_head_trauma or (req.conscious is False)
        if inc.status in (IncidentStatus.DETECTED, IncidentStatus.VERIFYING):
            inc.status = IncidentStatus.TRIAGED
            inc.verified_at = inc.verified_at or now
        self._add_timeline(
            "TRIAGE",
            req.actor,
            req.role,
            "SILENT_TRIAGE_UPDATED",
            f"Victims={req.victim_count}, Conscious={req.conscious}, Bleeding={req.severe_bleeding}, Entrapment={req.entrapment}, Fire={req.fire_hazard}",
            "Silent Triage Flow",
            inc.verification_level.value,
            now,
        )
        self._record_audit(req.actor, req.role, "TRIAGE_UPDATED", inc.id, f"Victims={req.victim_count}, HeadTrauma={inc.triage.suspected_head_trauma}", category="OPERATIONS", now=now)
        self._emit_mesh_packet("TRG", now)
        return inc

    def confirm_dispatch(self, req: DispatchDecisionRequest) -> Incident:
        inc = self._require_active_incident()
        if inc.status == IncidentStatus.HANDED_OVER:
            raise ValueError("Incident has already completed hospital handover")
        if inc.verification_level == VerificationLevel.UNVERIFIED and inc.confidence_score < 55:
            raise ValueError("Incident must be verified or corroborated before dispatch")
        if req.is_override and not (req.override_reason and req.override_reason.strip()):
            raise ValueError("Override reason is mandatory for human override")
        if req.ambulance_id not in self.resources:
            raise ValueError("Unknown ambulance ID")

        now = utc_now()
        prev_status = inc.status.value
        ranks, best_resp = AmbulanceDispatchEngine.rank_ambulances(inc, self.resources)
        rec = ranks[0] if ranks else None
        chosen = self.resources[req.ambulance_id]
        chosen.status = ResourceStatus.EN_ROUTE
        chosen.active_leg = "TO_SCENE"
        chosen.route_progress = 0.1
        chosen.eta_to_scene_min = next((r.eta_min for r in ranks if r.resource_id == chosen.id), 6.5)

        resp_id = req.responder_id or (best_resp.id if best_resp else None)
        if resp_id and resp_id in self.resources:
            resp = self.resources[resp_id]
            resp.status = ResourceStatus.ASSIGNED
            resp.eta_to_scene_min = 3.5
            inc.assigned_responder_id = resp.id

        inc.assigned_ambulance_id = chosen.id
        inc.status = IncidentStatus.DISPATCHED
        inc.dispatched_at = inc.dispatched_at or now

        decision = DecisionRecord(
            id=self._next_id("DEC"),
            incident_id=inc.id,
            decision_type="AMBULANCE_DISPATCH",
            recommended_id=rec.resource_id if rec else chosen.id,
            recommended_label=rec.callsign if rec else chosen.callsign,
            chosen_id=chosen.id,
            chosen_label=chosen.callsign,
            confidence=inc.confidence_score,
            supporting_factors=rec.reasons if rec else [],
            uncertainties=rec.uncertainties if rec else [],
            human_action="OVERRIDDEN" if req.is_override else "CONFIRMED",
            override_reason=req.override_reason,
            actor=req.actor,
            role="DISPATCHER",
            timestamp=now,
        )
        self.decisions.insert(0, decision)
        action_word = "OVERRIDDEN" if req.is_override else "CONFIRMED"
        self._add_timeline(
            "DISPATCH",
            req.actor,
            "DISPATCHER",
            f"DISPATCH_{action_word}",
            f"Assigned {chosen.callsign} + Responder {resp_id or 'None'}" + (f" | Override reason: {req.override_reason}" if req.is_override else ""),
            "Dispatcher Authority",
            inc.verification_level.value,
            now,
        )
        self._record_audit(
            req.actor,
            "DISPATCHER",
            f"DISPATCH_{action_word}",
            chosen.id,
            f"Incident={inc.code}",
            req.override_reason,
            category="DISPATCH",
            previous_state=prev_status,
            new_state=inc.status.value,
            now=now,
        )
        MovingGreenCorridorEngine.update_corridor(chosen, inc, self.junctions, now)
        self._emit_mesh_packet("DSP", now)
        return inc

    def responder_action(self, req: ResponderActionRequest) -> Incident:
        inc = self._require_active_incident()
        res = self.resources.get(req.resource_id)
        if not res:
            raise ValueError("Responder not found")
        if inc.assigned_responder_id != res.id:
            raise ValueError("Unassigned responder cannot act on or complete this assignment")

        now = utc_now()
        act = req.action.upper()
        ra = inc.responder_assessment
        prev_state = res.status.value

        if act == "ACKNOWLEDGE":
            ra.acknowledged = True
            ra.acknowledged_at = now
        elif act == "EN_ROUTE":
            ra.acknowledged = True
            ra.acknowledged_at = ra.acknowledged_at or now
            res.status = ResourceStatus.EN_ROUTE
        elif act == "ON_SCENE":
            ra.acknowledged = True
            ra.arrived_at = now
            res.status = ResourceStatus.ON_SCENE
            res.location.km_marker = inc.location.km_marker
            res.location.lat, res.location.lng = inc.location.lat, inc.location.lng
            res.eta_to_scene_min = 0.0
            inc.on_scene_at = inc.on_scene_at or now
        elif act == "SCENE_UPDATE":
            if res.status not in (ResourceStatus.ON_SCENE, ResourceStatus.EN_ROUTE):
                raise ValueError("Responder must acknowledge or arrive before submitting scene observations")
            if req.observed_victims is not None:
                ra.observed_victims = req.observed_victims
                inc.triage.victim_count = max(inc.triage.victim_count, req.observed_victims)
            if req.observed_hazards:
                ra.observed_hazards = req.observed_hazards
            if req.scene_notes.strip():
                ra.scene_notes = req.scene_notes.strip()
        elif act == "REQUEST_SUPPORT":
            ra.support_requested = True
            if req.scene_notes.strip():
                ra.scene_notes = req.scene_notes.strip()
        elif act == "COMPLETE":
            if res.status != ResourceStatus.ON_SCENE:
                raise ValueError("Responder must arrive at scene before completing assignment")
            ra.completed = True
            res.status = ResourceStatus.AVAILABLE
        else:
            raise ValueError(f"Unsupported responder action: {req.action}")

        res.last_updated = now
        self._add_timeline(
            "COORDINATE",
            req.actor,
            "FIRST_RESPONDER",
            f"RESPONDER_{act}",
            req.scene_notes.strip() or f"{res.callsign} -> {act}",
            "First Responder Workspace",
            inc.verification_level.value,
            now,
        )
        self._record_audit(
            req.actor,
            "FIRST_RESPONDER",
            f"RESPONDER_{act}",
            res.id,
            f"Incident={inc.code}",
            category="RESPONSE",
            previous_state=prev_state,
            new_state=res.status.value,
            now=now,
        )
        return inc

    def confirm_hospital(self, req: HospitalDecisionRequest) -> Incident:
        inc = self._require_active_incident()
        if inc.status == IncidentStatus.HANDED_OVER:
            raise ValueError("Incident has already completed hospital handover")
        if req.is_override and not (req.override_reason and req.override_reason.strip()):
            raise ValueError("Override reason is mandatory for hospital override")
        if req.hospital_id not in self.facilities:
            raise ValueError("Unknown hospital ID")

        now = utc_now()
        ranks = RightHospitalEngine.rank_hospitals(inc, self.facilities, now)
        rec = ranks[0] if ranks else None
        chosen = self.facilities[req.hospital_id]
        prev_hosp = inc.selected_hospital_id
        inc.selected_hospital_id = chosen.id
        # Hospital acceptance is NEVER inferred from recommendation/selection
        inc.hospital_acceptance = "PENDING"

        decision = DecisionRecord(
            id=self._next_id("DEC"),
            incident_id=inc.id,
            decision_type="HOSPITAL_MATCH",
            recommended_id=rec.hospital_id if rec else chosen.id,
            recommended_label=rec.hospital_name if rec else chosen.name,
            chosen_id=chosen.id,
            chosen_label=chosen.name,
            confidence=inc.confidence_score,
            supporting_factors=rec.reasons if rec else [],
            uncertainties=rec.uncertainties if rec else [],
            human_action="OVERRIDDEN" if req.is_override else "CONFIRMED",
            override_reason=req.override_reason,
            actor=req.actor,
            role="DISPATCHER",
            timestamp=now,
        )
        self.decisions.insert(0, decision)
        action_word = "OVERRIDDEN" if req.is_override else "CONFIRMED"
        self._add_timeline(
            "MATCH",
            req.actor,
            "DISPATCHER",
            f"HOSPITAL_{action_word}",
            f"Selected {chosen.name} — pre-alert transmitted (awaiting hospital acceptance)." + (f" | Override: {req.override_reason}" if req.is_override else ""),
            "Right Hospital Engine + Dispatcher",
            inc.verification_level.value,
            now,
        )
        self._record_audit(
            req.actor,
            "DISPATCHER",
            f"HOSPITAL_{action_word}",
            chosen.id,
            f"Incident={inc.code}",
            req.override_reason,
            category="HOSPITAL",
            previous_state=prev_hosp,
            new_state=chosen.id,
            now=now,
        )
        self._emit_mesh_packet("HSP", now)
        return inc

    def hospital_respond(self, req: HospitalResponseRequest) -> Incident:
        inc = self._require_active_incident()
        now = utc_now()
        fac = self.facilities.get(req.hospital_id)
        if not fac:
            raise ValueError("Hospital not found")
        if req.decision not in ("ACCEPTED", "REDIRECTED"):
            raise ValueError("Decision must be ACCEPTED or REDIRECTED")
        if req.decision == "REDIRECTED" and not (req.reason and req.reason.strip()):
            raise ValueError("Redirect reason is required")

        prev_acc = inc.hospital_acceptance
        inc.hospital_acceptance = req.decision
        if req.decision == "ACCEPTED":
            inc.selected_hospital_id = fac.id
            inc.hospital_prep_checklist["trauma_bay_cleared"] = True
            if inc.handover_submitted:
                inc.handover_delivery_state = "ACKNOWLEDGED"
            self._add_timeline("COORDINATE", req.actor, "HOSPITAL", "HOSPITAL_ACCEPTED", f"{fac.name} confirmed acceptance and initiated trauma bay prep.", fac.name, inc.verification_level.value, now)
        else:
            self._add_timeline("COORDINATE", req.actor, "HOSPITAL", "HOSPITAL_REDIRECTED", f"{fac.name} requested redirect: {req.reason}", fac.name, inc.verification_level.value, now)
        self._record_audit(
            req.actor,
            "HOSPITAL",
            f"HOSPITAL_{req.decision}",
            fac.id,
            f"Incident={inc.code}",
            req.reason,
            category="HOSPITAL",
            previous_state=prev_acc,
            new_state=req.decision,
            now=now,
        )
        self._emit_mesh_packet("HOK" if req.decision == "ACCEPTED" else "HRD", now)
        return inc

    def update_hospital_prep(self, req: HospitalPrepRequest) -> Incident:
        inc = self._require_active_incident()
        now = utc_now()
        if req.checklist_key not in inc.hospital_prep_checklist:
            raise ValueError("Unknown checklist item")
        inc.hospital_prep_checklist[req.checklist_key] = req.value
        self._add_timeline("COORDINATE", req.actor, "HOSPITAL", "PREP_CHECKLIST_UPDATED", f"{req.checklist_key} -> {'READY' if req.value else 'PENDING'}", "Hospital Prep Console", inc.verification_level.value, now)
        self._record_audit(req.actor, "HOSPITAL", "PREP_CHECKLIST", req.hospital_id, f"{req.checklist_key}={req.value}", category="HOSPITAL", now=now)
        return inc

    def update_readiness_heartbeat(self, req: ReadinessHeartbeatRequest) -> Facility:
        fac = self.facilities.get(req.hospital_id)
        if not fac:
            raise ValueError("Facility not found")
        cap = fac.capabilities.get(req.capability_key)
        if not cap:
            raise ValueError("Capability not found")
        now = utc_now()
        prev = cap.status.value
        cap.status = req.status
        cap.updated_at = now
        cap.ttl_seconds = req.ttl_seconds
        cap.expires_at = now + timedelta(seconds=req.ttl_seconds)
        cap.notes = "Expired manually for simulation" if req.ttl_seconds <= 0 or req.status == ReadinessStatus.UNKNOWN else "Confirmed by hospital duty officer"
        if req.ttl_seconds <= 0:
            cap.status = ReadinessStatus.UNKNOWN
        self._record_audit(
            req.actor,
            "HOSPITAL",
            "READINESS_HEARTBEAT",
            f"{fac.id}:{cap.key}",
            f"Status={cap.status.value}, TTL={req.ttl_seconds}s",
            category="HOSPITAL",
            previous_state=prev,
            new_state=cap.status.value,
            now=now,
        )
        if self.incident and self.incident.status not in TERMINAL_STATUSES:
            self._add_timeline("MATCH", req.actor, "HOSPITAL", "READINESS_UPDATED", f"{fac.name} {cap.name} -> {cap.status.value}", "Readiness Heartbeat", self.incident.verification_level.value, now)
        return fac

    def expire_hospital_readiness(self, hospital_id: str = "HOSP-2") -> Facility:
        fac = self.facilities.get(hospital_id)
        if not fac:
            raise ValueError("Facility not found")
        now = utc_now()
        for key in ("trauma_bay", "neurosurgery", "icu_bed"):
            if key in fac.capabilities:
                cap = fac.capabilities[key]
                cap.expires_at = now - timedelta(seconds=5)
                cap.status = ReadinessStatus.UNKNOWN
                cap.notes = "Confirmation expired (>TTL)"
        self._record_audit("Simulation Lab", "SYSTEM", "SIMULATE_STALE_EXPIRY", fac.id, f"{fac.name} readiness expired -> UNKNOWN", category="HOSPITAL", new_state="UNKNOWN", now=now)
        if self.incident and self.incident.status not in TERMINAL_STATUSES:
            self._add_timeline("MATCH", "Readiness Monitor", "SYSTEM", "HOSPITAL_HEARTBEAT_EXPIRED", f"{fac.name} confirmation expired; marked Unknown and ranking updated.", "Hospital Readiness Heartbeat", self.incident.verification_level.value, now)
        return fac

    def update_ambulance_status(self, req: AmbulanceStatusRequest) -> Incident:
        inc = self._require_active_incident()
        res = self.resources.get(req.resource_id)
        if not res:
            raise ValueError("Resource not found")
        if inc.assigned_ambulance_id and inc.assigned_ambulance_id != res.id:
            raise ValueError("Only the assigned ambulance can update incident transport status")

        now = utc_now()
        prev = res.status.value
        res.status = req.status
        res.last_updated = now

        if req.status == ResourceStatus.ON_SCENE:
            res.location.km_marker = inc.location.km_marker
            res.location.lat, res.location.lng = inc.location.lat, inc.location.lng
            res.route_progress = 1.0
            res.eta_to_scene_min = 0.0
            inc.status = IncidentStatus.ON_SCENE
            inc.on_scene_at = inc.on_scene_at or now
        elif req.status == ResourceStatus.TRANSPORTING:
            if not inc.selected_hospital_id:
                raise ValueError("Select a receiving hospital before initiating transport")
            res.active_leg = "TO_HOSPITAL"
            res.route_progress = 0.12
            inc.status = IncidentStatus.TRANSPORTING
            inc.transporting_at = inc.transporting_at or now
        elif req.status == ResourceStatus.AVAILABLE:
            inc.status = IncidentStatus.HANDED_OVER
            inc.handed_over_at = inc.handed_over_at or now

        MovingGreenCorridorEngine.update_corridor(res, inc, self.junctions, now)
        self._add_timeline("COORDINATE", req.actor, "AMBULANCE", f"AMBULANCE_{req.status.value}", f"{res.callsign} status -> {req.status.value}", "Fleet Operations", inc.verification_level.value, now)
        self._record_audit(req.actor, "AMBULANCE", f"STATUS_{req.status.value}", res.id, f"Incident={inc.code}", category="FLEET", previous_state=prev, new_state=req.status.value, now=now)
        self._emit_mesh_packet("MOV", now)
        return inc

    def submit_handover(self, req: HandoverRequest) -> Incident:
        inc = self._require_active_incident()
        if not inc.selected_hospital_id:
            raise ValueError("Cannot transmit handover without a selected receiving hospital")
        if inc.handover_submitted:
            raise ValueError("Handover has already been transmitted for this incident")

        now = utc_now()
        inc.handover_submitted = True
        inc.handover_delivery_state = "QUEUED" if self.network_mode == NetworkMode.OFFLINE else "DELIVERED"
        inc.handover_notes = {
            "submitted_at": now.isoformat(),
            "submitted_by": req.actor,
            "resource_id": req.resource_id,
            "destination_hospital_id": inc.selected_hospital_id,
            "vitals_bp": req.vitals_bp or "Unknown",
            "vitals_hr": req.vitals_hr or "Unknown",
            "vitals_spo2": req.vitals_spo2 or "Unknown",
            "gcs_score": req.gcs_score or "Unknown",
            "interventions": req.interventions,
            "voice_note_transcript": req.voice_note_transcript or "None recorded",
            "is_synthetic": True,
        }
        if self.passport:
            self.passport.vitals = {
                "bp": inc.handover_notes["vitals_bp"],
                "hr": inc.handover_notes["vitals_hr"],
                "spo2": inc.handover_notes["vitals_spo2"],
                "gcs": inc.handover_notes["gcs_score"],
            }
            self.passport.interventions = req.interventions
        self._add_timeline("HAND OVER", req.actor, "AMBULANCE", "DIGITAL_TRAUMA_HANDOVER", f"Structured pre-arrival handover transmitted ({inc.handover_notes['gcs_score']}, BP {inc.handover_notes['vitals_bp']}).", "Digital Trauma Handover", inc.verification_level.value, now)
        self._record_audit(req.actor, "AMBULANCE", "HANDOVER_SUBMITTED", inc.id, f"Dest={inc.selected_hospital_id}", category="HANDOVER", previous_state="DRAFT", new_state=inc.handover_delivery_state, now=now)
        self._emit_mesh_packet("HND", now)
        return inc

    def close_incident(self, actor: str = "Dispatcher Meera (112/Control)") -> Incident:
        inc = self._require_active_incident()
        if inc.status not in (IncidentStatus.HANDED_OVER, IncidentStatus.TRANSPORTING):
            raise ValueError("Incident must complete handover before closure")
        now = utc_now()
        prev = inc.status.value
        inc.status = IncidentStatus.CLOSED
        inc.closed_at = now
        for res in self.resources.values():
            res.status = ResourceStatus.AVAILABLE
            res.eta_to_scene_min = None
            res.eta_to_hospital_min = None
        for j in self.junctions.values():
            if not j.manual_override and j.state != JunctionState.NORMAL:
                j.state = JunctionState.RELEASED
                j.priority_reason = "Incident closed"
                j.updated_at = now
        self._add_timeline("LEARN", actor, "DISPATCHER", "INCIDENT_CLOSED", "Incident formally closed after handover.", "Command Centre", inc.verification_level.value, now)
        self._record_audit(actor, "DISPATCHER", "INCIDENT_CLOSED", inc.id, "Incident lifecycle completed", category="OPERATIONS", previous_state=prev, new_state=IncidentStatus.CLOSED.value, now=now)
        return inc

    def access_passport(self, actor: str, role: str) -> PatientEpisode:
        if not self.passport:
            raise ValueError("No active patient episode")
        if role not in ("DISPATCHER", "HOSPITAL", "AMBULANCE", "FIRST_RESPONDER"):
            raise PermissionError("Unauthorised role for Emergency Medical Passport access")
        now = utc_now()
        if now >= self.passport.consent_expires_at:
            raise PermissionError("Emergency Medical Passport consent window expired")
        self.passport.access_count += 1
        self.passport.last_accessed_by = f"{actor} ({role})"
        self._record_audit(actor, role, "PASSPORT_ACCESSED", self.passport.episode_id, f"Audited time-limited access #{self.passport.access_count}", category="PRIVACY", now=now)
        if self.incident:
            self._add_timeline("COORDINATE", actor, role, "MEDICAL_PASSPORT_VIEWED", f"Audited access to pre-consented emergency record ({self.passport.temp_patient_tag}).", "Emergency Medical Passport", self.incident.verification_level.value, now)
        return self.passport

    def override_junction(self, req: JunctionOverrideRequest) -> TrafficJunction:
        j = self.junctions.get(req.junction_id)
        if not j:
            raise ValueError("Junction not found")
        if req.state == JunctionState.GREEN_CORRIDOR and (not self.incident or self.incident.status in TERMINAL_STATUSES):
            raise ValueError("Cannot activate green corridor without an active incident")
        now = utc_now()
        prev = j.state.value
        j.state = req.state
        j.manual_override = req.state not in (JunctionState.NORMAL, JunctionState.RELEASED)
        j.priority_reason = f"Traffic control: {req.reason}"
        if req.state == JunctionState.ACKNOWLEDGED:
            j.acknowledged_at = now
        elif req.state == JunctionState.GREEN_CORRIDOR:
            j.requested_at = j.requested_at or now
            j.acknowledged_at = now
            j.expires_at = now + timedelta(seconds=180)
        j.updated_at = now
        self._record_audit(req.actor, "TRAFFIC_CONTROL", "JUNCTION_OVERRIDE", j.id, f"State={req.state.value}", req.reason, category="TRAFFIC", previous_state=prev, new_state=req.state.value, now=now)
        if self.incident and self.incident.status not in TERMINAL_STATUSES:
            self._add_timeline("COORDINATE", req.actor, "TRAFFIC", "JUNCTION_UPDATED", f"{j.name} -> {req.state.value} ({req.reason})", "Traffic Coordination", self.incident.verification_level.value, now)
        return j

    def set_network_mode(self, req: NetworkModeRequest) -> NetworkMode:
        now = utc_now()
        prev = self.network_mode
        if prev == req.mode:
            return self.network_mode
        self.network_mode = req.mode
        flushed = 0
        if req.mode in (NetworkMode.ONLINE, NetworkMode.DEGRADED):
            self.last_sync_at = now
            for p in self.packets:
                if p.status == "QUEUED":
                    p.status = "ACKNOWLEDGED" if req.mode == NetworkMode.ONLINE else "DELIVERED"
                    p.retried = True
                    p.attempts += 1
                    p.delivered_at = now
                    p.acknowledged_at = now if req.mode == NetworkMode.ONLINE else None
                    p.channel = "SMS_FALLBACK" if req.mode == NetworkMode.DEGRADED else "PRIMARY_IP"
                    flushed += 1
            if self.incident and self.incident.handover_delivery_state == "QUEUED":
                self.incident.handover_delivery_state = "DELIVERED"

        self._record_audit(
            req.actor,
            "SYSTEM",
            "NETWORK_MODE_CHANGED",
            "RESCUE_MESH",
            f"{prev.value} -> {req.mode.value} (retried {flushed} queued packets)",
            category="NETWORK",
            previous_state=prev.value,
            new_state=req.mode.value,
            now=now,
        )
        if self.incident and self.incident.status not in TERMINAL_STATUSES:
            detail = f"Network switched {prev.value} -> {req.mode.value}."
            if req.mode == NetworkMode.OFFLINE:
                detail += " Store-and-forward queue active."
            elif flushed > 0:
                detail += f" Retried and synchronised {flushed} queued packets."
            self._add_timeline("COORDINATE", req.actor, "MESH", "NETWORK_CONDITION_CHANGED", detail, "Rural Rescue Mesh", self.incident.verification_level.value, now)
            self._emit_mesh_packet("NET", now)
        return self.network_mode

    def tick_simulation(self) -> bool:
        now = utc_now()
        changed = False

        expired_list = RightHospitalEngine.refresh_expiry(self.facilities, now)
        if expired_list:
            changed = True
            self._record_audit("Readiness Monitor", "SYSTEM", "HEARTBEAT_EXPIRED", "FACILITIES", "; ".join(expired_list), category="HOSPITAL", new_state="UNKNOWN", now=now)
            if self.incident and self.incident.status not in TERMINAL_STATUSES:
                self._add_timeline("MATCH", "Readiness Monitor", "SYSTEM", "HEARTBEAT_EXPIRED", f"Confirmation expired -> Unknown: {', '.join(expired_list)}", "Hospital Readiness Heartbeat", self.incident.verification_level.value, now)

        if self.simulation_paused:
            return changed

        if self.incident and self.incident.status == IncidentStatus.VERIFYING and self.incident.verification_remaining_sec > 0:
            dec = int(self.simulation_speed)
            self.incident.verification_remaining_sec = max(0, self.incident.verification_remaining_sec - dec)
            changed = True
            if self.incident.verification_remaining_sec == 0:
                self.verify_voice(VoiceVerifyRequest(response="NO_RESPONSE"))

        if self.incident and self.incident.status not in TERMINAL_STATUSES and self.incident.assigned_ambulance_id:
            amb = self.resources.get(self.incident.assigned_ambulance_id)
            if amb and amb.status == ResourceStatus.EN_ROUTE:
                target_km = self.incident.location.km_marker
                step = 0.25 * self.simulation_speed
                diff = target_km - amb.location.km_marker
                if abs(diff) <= step:
                    amb.location.km_marker = target_km
                    amb.location.lat, amb.location.lng = self.incident.location.lat, self.incident.location.lng
                    amb.status = ResourceStatus.ON_SCENE
                    amb.eta_to_scene_min = 0.0
                    self.incident.status = IncidentStatus.ON_SCENE
                    self.incident.on_scene_at = self.incident.on_scene_at or now
                    self._add_timeline("COORDINATE", amb.callsign, "AMBULANCE", "ARRIVED_AT_SCENE", f"{amb.callsign} arrived at scene KM {target_km:.1f}.", "Simulated GPS", self.incident.verification_level.value, now)
                else:
                    amb.location.km_marker = round(amb.location.km_marker + (step if diff > 0 else -step), 2)
                    amb.location.lat, amb.location.lng = km_to_latlng(amb.location.km_marker)
                    amb.eta_to_scene_min = round(abs(target_km - amb.location.km_marker) / 1.1, 1)
                amb.last_updated = now
                MovingGreenCorridorEngine.update_corridor(amb, self.incident, self.junctions, now)
                changed = True

            elif amb and amb.status == ResourceStatus.TRANSPORTING:
                hosp = self.facilities.get(self.incident.selected_hospital_id or "HOSP-2")
                target_km = hosp.location.km_marker if hosp else 53.6
                step = 0.30 * self.simulation_speed
                diff = target_km - amb.location.km_marker
                if abs(diff) <= step:
                    amb.location.km_marker = target_km
                    amb.location.lat, amb.location.lng = km_to_latlng(target_km)
                    amb.status = ResourceStatus.AVAILABLE
                    amb.eta_to_hospital_min = 0.0
                    self.incident.status = IncidentStatus.HANDED_OVER
                    self.incident.handed_over_at = self.incident.handed_over_at or now
                    self._add_timeline("HAND OVER", amb.callsign, "AMBULANCE", "ARRIVED_AT_HOSPITAL", f"{amb.callsign} arrived at {hosp.name if hosp else 'Hospital'}.", "Simulated GPS", self.incident.verification_level.value, now)
                else:
                    amb.location.km_marker = round(amb.location.km_marker + (step if diff > 0 else -step), 2)
                    amb.location.lat, amb.location.lng = km_to_latlng(amb.location.km_marker)
                    amb.eta_to_hospital_min = round(abs(target_km - amb.location.km_marker) / 0.94, 1)
                amb.last_updated = now
                MovingGreenCorridorEngine.update_corridor(amb, self.incident, self.junctions, now)
                changed = True

        return changed

    def snapshot(self) -> dict[str, Any]:
        now = utc_now()
        RightHospitalEngine.refresh_expiry(self.facilities, now)

        hosp_ranks: list[FacilityRank] = []
        amb_ranks: list[AmbulanceRank] = []
        if self.incident:
            hosp_ranks = RightHospitalEngine.rank_hospitals(self.incident, self.facilities, now)
            amb_ranks, _ = AmbulanceDispatchEngine.rank_ambulances(self.incident, self.resources)
        else:
            dummy_inc = Incident(
                id="PREVIEW",
                code="PREVIEW",
                title="Preview",
                location=GeoPoint(lat=12.8541, lng=77.4929, km_marker=40.5),
                highway_name="NH-48",
                triage=TriageIndicators(conscious=False, severe_bleeding=True, suspected_head_trauma=True),
                severity_signals=SeveritySignals(deceleration_g=6.4),
                created_at=now,
                updated_at=now,
            )
            hosp_ranks = RightHospitalEngine.rank_hospitals(dummy_inc, self.facilities, now)

        analytics = AnalyticsEngine.compute_comparison(self.incident, self.packets)

        # Redacted passport metadata ONLY — clinical fields require POST /api/passport/access
        passport_meta = None
        if self.passport:
            passport_meta = {
                "episode_id": self.passport.episode_id,
                "temp_patient_tag": self.passport.temp_patient_tag,
                "consent_granted": self.passport.consent_granted,
                "consent_expires_at": self.passport.consent_expires_at.isoformat(),
                "access_count": self.passport.access_count,
                "last_accessed_by": self.passport.last_accessed_by,
                "restricted": True,
            }

        return {
            "server_time": now.isoformat(),
            "last_sync_at": self.last_sync_at.isoformat(),
            "network_mode": self.network_mode.value,
            "simulation": {
                "paused": self.simulation_paused,
                "speed": self.simulation_speed,
            },
            "incident": self.incident.model_dump(mode="json") if self.incident else None,
            "resources": [r.model_dump(mode="json") for r in self.resources.values()],
            "facilities": [f.model_dump(mode="json") for f in self.facilities.values()],
            "hospital_rankings": [h.model_dump(mode="json") for h in hosp_ranks],
            "ambulance_rankings": [a.model_dump(mode="json") for a in amb_ranks],
            "junctions": [j.model_dump(mode="json") for j in sorted(self.junctions.values(), key=lambda x: x.km_marker)],
            "passport_meta": passport_meta,
            "decisions": [d.model_dump(mode="json") for d in self.decisions],
            "packets": [p.model_dump(mode="json") for p in self.packets],
            "audit_log": [a.model_dump(mode="json") for a in self.audit_log[:100]],
            "last_merge_event": self.last_merge_event,
            "analytics": analytics,
            "safety_boundary": "GoldenGrid supports authorised emergency responders; it does not replace 112, dispatchers, clinicians or clinical verification.",
        }
