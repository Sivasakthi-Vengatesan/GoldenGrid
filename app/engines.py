"""Core intelligence, matching, corridor, and offline-mesh engines for GoldenGrid."""

from __future__ import annotations

import hashlib
from datetime import datetime, timezone
from typing import Optional

from .models import (
    AmbulanceRank,
    Facility,
    FacilityRank,
    Incident,
    IncidentStatus,
    JunctionState,
    NetworkMode,
    ReadinessStatus,
    Resource,
    ResourceStatus,
    ResourceType,
    SeveritySignals,
    SignalFactor,
    SmsPacket,
    TrafficJunction,
    TriageIndicators,
    VerificationLevel,
)


def _clamp(val: int, lo: int = 0, hi: int = 100) -> int:
    return max(lo, min(hi, val))


class CrashSenseEngine:
    """Multi-signal explainable crash confidence scoring (Page 5 & 7)."""

    @staticmethod
    def evaluate(signals: SeveritySignals, source_count: int = 1) -> tuple[int, list[SignalFactor], list[str], VerificationLevel]:
        factors: list[SignalFactor] = []
        missing: list[str] = []
        score = 0

        # 1. Sudden deceleration
        if signals.deceleration_g >= 4.5:
            pts = 30
            factors.append(
                SignalFactor(
                    name="Sudden Deceleration",
                    value=f"{signals.deceleration_g:.1f}g impact spike",
                    weight=30,
                    contribution=pts,
                    source="Phone/Vehicle Accelerometer (Synthetic)",
                    verified=True,
                )
            )
            score += pts
        elif signals.deceleration_g >= 2.2:
            pts = 14
            factors.append(
                SignalFactor(
                    name="Moderate Braking / Bump",
                    value=f"{signals.deceleration_g:.1f}g (below severe crash threshold)",
                    weight=30,
                    contribution=pts,
                    source="Phone Accelerometer (Synthetic)",
                    verified=False,
                )
            )
            score += pts

        # 2. Orientation / tilt change
        if signals.orientation_tilt_deg >= 55:
            pts = 18
            factors.append(
                SignalFactor(
                    name="Orientation / Rollover Shift",
                    value=f"{signals.orientation_tilt_deg:.0f}° tilt sustained",
                    weight=18,
                    contribution=pts,
                    source="Gyroscope Sensor (Synthetic)",
                    verified=True,
                )
            )
            score += pts
        elif signals.orientation_tilt_deg >= 25:
            pts = 8
            factors.append(
                SignalFactor(
                    name="Minor Tilt Shift",
                    value=f"{signals.orientation_tilt_deg:.0f}° tilt",
                    weight=18,
                    contribution=pts,
                    source="Gyroscope Sensor (Synthetic)",
                    verified=False,
                )
            )
            score += pts

        # 3. Post-impact immobility
        if signals.immobility_sec >= 20:
            pts = 22
            factors.append(
                SignalFactor(
                    name="Post-Impact Immobility",
                    value=f"{signals.immobility_sec}s stationary on road",
                    weight=22,
                    contribution=pts,
                    source="Motion + GPS Dwell (Synthetic)",
                    verified=True,
                )
            )
            score += pts
        elif signals.immobility_sec > 0:
            pts = 5
            factors.append(
                SignalFactor(
                    name="Brief Pause / Continuing Motion",
                    value=f"{signals.immobility_sec}s pause (vehicle/phone still moving)",
                    weight=22,
                    contribution=pts,
                    source="Motion + GPS Dwell (Synthetic)",
                    verified=False,
                )
            )
            score += pts

        # 4. Highway / blackspot context
        if signals.on_highway_blackspot:
            pts = 8
            factors.append(
                SignalFactor(
                    name="Highway Blackspot Context",
                    value="NH-48 Rural Curve KM 40–42",
                    weight=8,
                    contribution=pts,
                    source="Road Blackspot Registry (Synthetic)",
                    verified=True,
                )
            )
            score += pts

        # 5. Airbag / vehicle eCall
        if signals.airbag_deployed:
            pts = 12
            factors.append(
                SignalFactor(
                    name="Vehicle Airbag / eCall",
                    value="Deployed / AIS-140 Panic Trigger",
                    weight=12,
                    contribution=pts,
                    source="Simulated AIS-140 eCall",
                    verified=True,
                )
            )
            score += pts
        else:
            missing.append("No connected vehicle airbag telemetry (two-wheeler / legacy vehicle)")

        # 6. Voice response check
        if signals.voice_response == "NO_RESPONSE":
            pts = 10
            factors.append(
                SignalFactor(
                    name="Voice / Countdown Check",
                    value="No response after 20s prompt",
                    weight=10,
                    contribution=pts,
                    source="Voice Check Flow",
                    verified=True,
                )
            )
            score += pts
        elif signals.voice_response == "DISTRESS":
            pts = 16
            factors.append(
                SignalFactor(
                    name="Voice / Help Trigger",
                    value="Distress / Send Help confirmed",
                    weight=16,
                    contribution=pts,
                    source="Victim/Bystander Input",
                    verified=True,
                )
            )
            score += pts
        elif signals.voice_response == "OK_FALSE_ALARM":
            pts = -60
            factors.append(
                SignalFactor(
                    name="User Cancelled / OK",
                    value="Rider tapped 'I am OK' within cancellation window",
                    weight=60,
                    contribution=pts,
                    source="Victim Cancellation Flow",
                    verified=True,
                )
            )
            score += pts
        else:
            missing.append("Voice verification pending")

        # 7. Corroboration / Incident Merge
        if signals.bystander_corroborations > 0 or source_count > 1:
            extra = min(18, 12 + (max(signals.bystander_corroborations, source_count - 1) - 1) * 6)
            factors.append(
                SignalFactor(
                    name="Corroborating Reports (Incident Merge)",
                    value=f"{max(source_count, 1 + signals.bystander_corroborations)} independent sources merged",
                    weight=18,
                    contribution=extra,
                    source="Incident Merge Engine",
                    verified=True,
                )
            )
            score += extra
        else:
            missing.append("Awaiting second-source corroboration (bystander/toll/police)")

        score = _clamp(score, 0, 99)

        if signals.voice_response == "OK_FALSE_ALARM" or score < 35:
            v_level = VerificationLevel.FALSE_ALERT if signals.voice_response == "OK_FALSE_ALARM" else VerificationLevel.UNVERIFIED
        elif source_count >= 2 and score >= 80:
            v_level = VerificationLevel.VERIFIED
        elif signals.voice_response == "DISTRESS" and score >= 75:
            v_level = VerificationLevel.VERIFIED
        elif score >= 60:
            v_level = VerificationLevel.CORROBORATED
        else:
            v_level = VerificationLevel.UNVERIFIED

        return score, factors, missing, v_level


class AmbulanceDispatchEngine:
    """Recommends ambulance class and nearby verified responder with explainability."""

    @staticmethod
    def rank_ambulances(incident: Incident, resources: dict[str, Resource]) -> tuple[list[AmbulanceRank], Optional[Resource]]:
        needs_als = bool(
            incident.triage.conscious is False
            or incident.triage.severe_bleeding
            or incident.triage.entrapment
            or incident.triage.suspected_head_trauma
            or incident.triage.victim_count >= 2
            or incident.confidence_score >= 75
        )

        ranks: list[AmbulanceRank] = []
        best_responder: Optional[Resource] = None
        best_resp_dist = 999.0

        for res in resources.values():
            dist_km = abs(res.location.km_marker - incident.location.km_marker)
            eta_min = round(max(1.5, (dist_km / max(res.speed_kmh, 25.0)) * 60.0 + 1.2), 1)

            if res.resource_type == ResourceType.COMMUNITY_RESPONDER:
                if dist_km < best_resp_dist:
                    best_resp_dist = dist_km
                    best_responder = res
                continue

            score = 100
            reasons: list[str] = []
            uncertainties: list[str] = []

            if res.resource_type == ResourceType.ALS_AMBULANCE:
                if needs_als:
                    score += 25
                    reasons.append("ALS equipped (Airway, Ventilator, IV/TXA, Paramedic) matches high-severity / unconscious victim risk.")
                else:
                    reasons.append("ALS unit available; higher capability margin.")
            else:
                if needs_als:
                    score -= 35
                    reasons.append("BLS unit is closer, but lacks advanced airway/trauma resuscitation for suspected severe injury.")
                else:
                    score += 10
                    reasons.append("BLS unit sufficient for low-acuity stabilisation.")

            # Subtract travel time penalty
            score -= int(eta_min * 2.5)
            reasons.append(f"Distance {dist_km:.1f} km along NH-48 (Estimated ETA {eta_min:.1f} min).")

            if res.status not in (ResourceStatus.AVAILABLE, ResourceStatus.ASSIGNED):
                score -= 20
                uncertainties.append(f"Unit currently {res.status.value}")

            age_sec = int((datetime.now(timezone.utc) - res.last_updated).total_seconds())
            if age_sec > 45:
                uncertainties.append(f"GPS telemetry {age_sec}s old")

            ranks.append(
                AmbulanceRank(
                    resource_id=res.id,
                    callsign=res.callsign,
                    resource_type=res.resource_type,
                    distance_km=round(dist_km, 1),
                    eta_min=eta_min,
                    score=score,
                    recommended=False,
                    reasons=reasons,
                    uncertainties=uncertainties,
                )
            )

        ranks.sort(key=lambda r: r.score, reverse=True)
        if ranks:
            ranks[0].recommended = True
        return ranks, best_responder


class RightHospitalEngine:
    """Ranks hospitals by Time to Appropriate Treatment, honoring Readiness Heartbeat expiry."""

    @staticmethod
    def refresh_expiry(facilities: dict[str, Facility], now: datetime) -> list[str]:
        """Mark any expired capability heartbeat as UNKNOWN (never trust stale data)."""
        newly_expired: list[str] = []
        for fac in facilities.values():
            for cap in fac.capabilities.values():
                if cap.status != ReadinessStatus.UNKNOWN and now >= cap.expires_at:
                    cap.status = ReadinessStatus.UNKNOWN
                    cap.notes = "Heartbeat expired — confirmation required"
                    newly_expired.append(f"{fac.name}: {cap.name}")
        return newly_expired

    @staticmethod
    def rank_hospitals(
        incident: Incident,
        facilities: dict[str, Facility],
        now: datetime,
    ) -> list[FacilityRank]:
        needs_neuro = bool(
            incident.triage.suspected_head_trauma
            or incident.triage.conscious is False
            or incident.severity_signals.deceleration_g >= 5.0
        )
        needs_ct = needs_neuro or bool(incident.triage.severe_bleeding or incident.triage.entrapment)
        needs_blood = bool(incident.triage.severe_bleeding or incident.triage.victim_count >= 2)

        ranked: list[FacilityRank] = []
        for fac in facilities.values():
            dist_km = abs(fac.location.km_marker - incident.location.km_marker)
            # Highway ambulance average speed ~56 km/h including junction clearance
            travel_min = round(max(4.0, (dist_km / 56.2) * 60.0), 1)
            accept_delay = fac.acceptance_delay_min

            stale_fields: list[str] = []
            missing_caps: list[str] = []
            reasons: list[str] = []
            uncertainties: list[str] = []

            for key, cap in fac.capabilities.items():
                if cap.status == ReadinessStatus.UNKNOWN or now >= cap.expires_at:
                    stale_fields.append(cap.name)
                elif cap.status == ReadinessStatus.UNAVAILABLE:
                    missing_caps.append(cap.name)

            transfer_penalty = 0.0
            stale_penalty = 0.0
            eligible = True

            # Check critical clinical capability match
            neuro_status = fac.capabilities["neurosurgery"].status
            ct_status = fac.capabilities["ct_scan"].status
            trauma_status = fac.capabilities["trauma_bay"].status
            blood_status = fac.capabilities["blood_bank"].status

            if needs_neuro and neuro_status == ReadinessStatus.UNAVAILABLE:
                transfer_penalty += fac.transfer_penalty_min
                eligible = False
                reasons.append(
                    f"REJECTED as primary destination: Lacks Neurosurgery for suspected head/unconscious trauma (+{fac.transfer_penalty_min:.0f} min secondary transfer risk)."
                )
            elif needs_neuro and neuro_status == ReadinessStatus.READY:
                reasons.append("Capable: On-call Neurosurgery & Neuro ICU verified READY.")

            if needs_ct and ct_status == ReadinessStatus.UNAVAILABLE:
                if transfer_penalty == 0:
                    transfer_penalty += 22.0
                eligible = False
                reasons.append("Missing 24x7 CT Scan required for acute trauma workup.")
            elif needs_ct and ct_status == ReadinessStatus.READY:
                reasons.append("24x7 CT Scan immediate slot verified.")

            if needs_blood and blood_status == ReadinessStatus.READY:
                reasons.append("Blood Bank (O-Neg) stocked & verified.")

            if trauma_status == ReadinessStatus.UNAVAILABLE:
                eligible = False
                transfer_penalty += 30.0
                reasons.append("Emergency Trauma Bay currently UNAVAILABLE.")

            if stale_fields:
                stale_penalty = round(14.0 + 4.0 * len(stale_fields), 1)
                uncertainties.append(
                    f"Stale/expired heartbeat ({', '.join(stale_fields)}) — marked UNKNOWN until hospital confirms."
                )

            if not reasons:
                reasons.append(f"Travel {travel_min:.1f} min ({dist_km:.1f} km); basic trauma stabilisation only.")
            else:
                reasons.append(f"Estimated travel time {travel_min:.1f} min ({dist_km:.1f} km) + {accept_delay:.1f} min acceptance.")

            total_delay = round(travel_min + accept_delay + transfer_penalty + stale_penalty, 1)

            ranked.append(
                FacilityRank(
                    hospital_id=fac.id,
                    hospital_name=fac.name,
                    tier=fac.tier,
                    km_marker=fac.location.km_marker,
                    distance_km=round(dist_km, 1),
                    travel_time_min=travel_min,
                    acceptance_delay_min=accept_delay,
                    transfer_risk_penalty_min=round(transfer_penalty, 1),
                    stale_uncertainty_penalty_min=stale_penalty,
                    total_treatment_delay_min=total_delay,
                    eligible=eligible,
                    recommended=False,
                    stale_fields=stale_fields,
                    missing_capabilities=missing_caps,
                    reasons=reasons,
                    uncertainties=uncertainties,
                )
            )

        ranked.sort(key=lambda h: (0 if h.eligible else 1, h.total_treatment_delay_min))
        if ranked:
            ranked[0].recommended = True
        return ranked


class RuralRescueMesh:
    """Compact SMS-style packet encoding & store-and-forward fallback (Page 5 & 12)."""

    @staticmethod
    def encode_packet(incident: Incident, event_tag: str, network_mode: NetworkMode, now: datetime) -> SmsPacket:
        hosp_short = incident.selected_hospital_id or "NONE"
        amb_short = (incident.assigned_ambulance_id or "NONE").replace("AMB-", "")
        triage_flags = (
            f"V{incident.triage.victim_count}"
            f"{'U' if incident.triage.conscious is False else 'C'}"
            f"{'B' if incident.triage.severe_bleeding else ''}"
            f"{'E' if incident.triage.entrapment else ''}"
        )
        core = (
            f"GG1|{incident.code}|{event_tag}|C{incident.confidence_score}|"
            f"{triage_flags}|{incident.status.value[:4]}|{amb_short}|{hosp_short}|"
            f"{incident.location.lat:.4f},{incident.location.lng:.4f}"
        )
        chk = hashlib.sha1(core.encode("utf-8")).hexdigest()[:4].upper()
        payload = f"{core}|{chk}"

        if network_mode == NetworkMode.ONLINE:
            channel = "PRIMARY_IP"
            status = "ACKNOWLEDGED"
            delivered_at = now
            acknowledged_at = now
        elif network_mode == NetworkMode.DEGRADED:
            channel = "SMS_FALLBACK"
            status = "DELIVERED"
            delivered_at = now
            acknowledged_at = None
        else:
            channel = "MESH_RELAY"
            status = "QUEUED"
            delivered_at = None
            acknowledged_at = None

        idem = hashlib.sha1(f"{incident.code}:{event_tag}:{int(now.timestamp())}".encode("utf-8")).hexdigest()[:10]
        return SmsPacket(
            packet_id=f"PKT-{int(now.timestamp() * 1000) % 100000}",
            incident_code=incident.code,
            payload=payload,
            byte_size=len(payload.encode("utf-8")),
            json_equivalent_bytes=4280,
            channel=channel,
            status=status,
            attempts=1 if status != "QUEUED" else 0,
            retried=False,
            idempotency_key=idem,
            created_at=now,
            delivered_at=delivered_at,
            acknowledged_at=acknowledged_at,
        )


class MovingGreenCorridorEngine:
    """Prioritizes only intersections immediately ahead of the moving ambulance (Page 5 & 8)."""

    @staticmethod
    def update_corridor(
        ambulance: Optional[Resource],
        incident: Optional[Incident],
        junctions: dict[str, TrafficJunction],
        now: datetime,
    ) -> list[str]:
        events: list[str] = []
        if not ambulance or not incident or incident.status not in (
            IncidentStatus.DISPATCHED,
            IncidentStatus.EN_ROUTE,
            IncidentStatus.ON_SCENE,
            IncidentStatus.TRANSPORTING,
        ):
            for j in junctions.values():
                if not j.manual_override and j.state != JunctionState.NORMAL:
                    j.state = JunctionState.NORMAL
                    j.priority_reason = ""
                    j.updated_at = now
            return events

        # Only activate green corridor when ambulance is moving toward scene or hospital
        amb_km = ambulance.location.km_marker
        target_km = incident.location.km_marker
        if ambulance.status == ResourceStatus.TRANSPORTING and incident.selected_hospital_id:
            # Moving along corridor toward hospital (e.g. KM 40.5 -> 53.6+)
            target_km = 56.0

        direction = 1.0 if target_km >= amb_km else -1.0

        for j in sorted(junctions.values(), key=lambda x: x.km_marker):
            if j.manual_override:
                continue

            if ambulance.status != ResourceStatus.TRANSPORTING and incident.status != IncidentStatus.TRANSPORTING:
                # Before transport starts, keep corridor idle or pre-alert first junction only
                if j.id == "JUNC-1" and incident.status in (IncidentStatus.DISPATCHED, IncidentStatus.EN_ROUTE, IncidentStatus.ON_SCENE):
                    if j.state != JunctionState.PRE_ALERT:
                        j.state = JunctionState.PRE_ALERT
                        j.priority_reason = f"Pre-alert: {ambulance.callsign} staging for outbound corridor"
                        j.updated_at = now
                elif j.state != JunctionState.NORMAL:
                    j.state = JunctionState.NORMAL
                    j.priority_reason = ""
                    j.updated_at = now
                continue

            # During TRANSPORTING: signed distance ahead along corridor
            ahead_km = (j.km_marker - amb_km) * direction
            new_state = j.state
            reason = j.priority_reason

            if -0.4 <= ahead_km <= 3.6:
                new_state = JunctionState.GREEN_CORRIDOR
                eta_j = max(0.3, (max(0.0, ahead_km) / max(ambulance.speed_kmh, 40.0)) * 60.0)
                reason = f"ACTIVE GREEN: {ambulance.callsign} {max(0.0, ahead_km):.1f} km ahead (~{eta_j:.1f} min)"
            elif 3.6 < ahead_km <= 6.5:
                new_state = JunctionState.PRE_ALERT
                reason = f"NEXT UP: {ambulance.callsign} approaching ({ahead_km:.1f} km)"
            elif ahead_km < -0.4:
                new_state = JunctionState.RELEASED
                reason = f"Released: {ambulance.callsign} cleared junction"
            else:
                new_state = JunctionState.NORMAL
                reason = ""

            if new_state != j.state:
                j.state = new_state
                j.priority_reason = reason
                j.updated_at = now
                if new_state == JunctionState.PRE_ALERT:
                    j.requested_at = now
                    j.expires_at = datetime.fromtimestamp(now.timestamp() + 180, tz=timezone.utc)
                elif new_state == JunctionState.GREEN_CORRIDOR:
                    j.requested_at = j.requested_at or now
                    j.acknowledged_at = now
                    j.expires_at = datetime.fromtimestamp(now.timestamp() + 180, tz=timezone.utc)
                    events.append(f"Green corridor activated at {j.name}")
                elif new_state == JunctionState.RELEASED:
                    events.append(f"Corridor released behind ambulance at {j.name}")
            else:
                j.priority_reason = reason

        return events


class AnalyticsEngine:
    """Computes Golden Hour stage comparison: Simulated Fragmented Baseline vs GoldenGrid (Page 10 & 12)."""

    @staticmethod
    def compute_comparison(incident: Optional[Incident], packets: list[SmsPacket]) -> dict:
        # Synthetic baseline times (minutes) representing typical fragmented rural highway care
        # including secondary transfer when routed to nearest non-neuro hospital
        baseline = {
            "detection_min": 4.5,
            "verification_min": 3.5,
            "dispatch_min": 5.0,
            "responder_arrival_min": 14.0,
            "transit_to_first_hospital_min": 11.0,
            "secondary_transfer_avoidable_min": 38.0,  # Nearest hospital lacks neurosurgery!
            "handover_prep_min": 7.0,
        }
        baseline_total = round(
            baseline["detection_min"]
            + baseline["verification_min"]
            + baseline["dispatch_min"]
            + baseline["transit_to_first_hospital_min"]
            + baseline["secondary_transfer_avoidable_min"]
            + baseline["handover_prep_min"],
            1,
        )

        # GoldenGrid live/simulated metrics
        if incident and incident.status not in (IncidentStatus.FALSE_ALERT, IncidentStatus.CANCELLED):
            gg = {
                "detection_min": 0.2,
                "verification_min": 0.4,  # < 30s target
                "dispatch_min": 0.8,      # < 60s target
                "responder_arrival_min": 4.0,
                "transit_to_capable_hospital_min": 17.5,
                "secondary_transfer_avoidable_min": 0.0 if incident.selected_hospital_id == "HOSP-2" else 26.0,
                "handover_prep_min": 0.0 if incident.hospital_acceptance == "ACCEPTED" else 2.0,
            }
        else:
            gg = {
                "detection_min": 0.2,
                "verification_min": 0.4,
                "dispatch_min": 0.8,
                "responder_arrival_min": 4.0,
                "transit_to_capable_hospital_min": 17.5,
                "secondary_transfer_avoidable_min": 0.0,
                "handover_prep_min": 0.0,
            }

        gg_total = round(
            gg["detection_min"]
            + gg["verification_min"]
            + gg["dispatch_min"]
            + gg["transit_to_capable_hospital_min"]
            + gg["secondary_transfer_avoidable_min"]
            + gg["handover_prep_min"],
            1,
        )
        time_saved_min = round(max(0.0, baseline_total - gg_total), 1)
        reduction_pct = round((time_saved_min / baseline_total) * 100.0, 1) if baseline_total > 0 else 0.0

        total_pkts = len(packets)
        delivered_pkts = sum(1 for p in packets if p.status in ("DELIVERED", "ACKNOWLEDGED"))
        queued_pkts = sum(1 for p in packets if p.status == "QUEUED")
        retried_pkts = sum(1 for p in packets if p.retried)
        failed_pkts = sum(1 for p in packets if p.status == "FAILED_RETRY")
        delivery_rate = round((delivered_pkts / total_pkts) * 100.0, 1) if total_pkts > 0 else None

        # Actual incident stage durations from timestamps
        stage_durations: dict[str, Optional[float]] = {
            "detect_to_verify_sec": None,
            "verify_to_dispatch_sec": None,
            "dispatch_to_scene_sec": None,
            "scene_to_transport_sec": None,
            "transport_to_handover_sec": None,
        }
        if incident:
            if incident.verified_at:
                stage_durations["detect_to_verify_sec"] = round((incident.verified_at - incident.created_at).total_seconds(), 1)
            if incident.dispatched_at and (incident.verified_at or incident.created_at):
                ref = incident.verified_at or incident.created_at
                stage_durations["verify_to_dispatch_sec"] = round((incident.dispatched_at - ref).total_seconds(), 1)
            if incident.on_scene_at and incident.dispatched_at:
                stage_durations["dispatch_to_scene_sec"] = round((incident.on_scene_at - incident.dispatched_at).total_seconds(), 1)
            if incident.transporting_at and incident.on_scene_at:
                stage_durations["scene_to_transport_sec"] = round((incident.transporting_at - incident.on_scene_at).total_seconds(), 1)
            if incident.handed_over_at and incident.transporting_at:
                stage_durations["transport_to_handover_sec"] = round((incident.handed_over_at - incident.transporting_at).total_seconds(), 1)

        return {
            "is_synthetic": True,
            "label": "SYNTHETIC SIMULATION COMPARISON — NOT CLINICAL OUTCOME DATA",
            "baseline": {**baseline, "total_crash_to_appropriate_care_min": baseline_total},
            "goldengrid": {**gg, "total_crash_to_appropriate_care_min": gg_total},
            "avoidable_delay_saved_min": time_saved_min,
            "delay_reduction_pct": reduction_pct,
            "stage_durations": stage_durations,
            "targets": {
                "verification_target_sec": 30,
                "dispatch_target_sec": 60,
                "fallback_delivery_target_pct": 90,
                "current_packet_delivery_pct": delivery_rate,
                "packets_total": total_pkts,
                "packets_delivered": delivered_pkts,
                "packets_queued": queued_pkts,
                "packets_retried": retried_pkts,
                "packets_failed": failed_pkts,
            },
        }
