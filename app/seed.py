"""Deterministic synthetic dataset for GoldenGrid (Page 10 Demo Dataset).

Every synthetic coordinate, facility status, responder, and patient record is
explicitly labeled as synthetic so simulated data can never be mistaken for live
verified clinical or government telemetry.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from .geo import km_to_nh48_latlng
from .models import (
    CapabilityHeartbeat,
    Facility,
    GeoPoint,
    JunctionState,
    PatientEpisode,
    ReadinessStatus,
    Resource,
    ResourceStatus,
    ResourceType,
    TrafficJunction,
)


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def km_to_latlng(km_marker: float, lateral_offset: float = 0.0) -> tuple[float, float]:
    """Map highway KM marker (35..58) onto verified NH-48 road geometry."""
    return km_to_nh48_latlng(km_marker, lateral_offset)


def build_initial_resources(now: datetime) -> dict[str, Resource]:
    r1_lat, r1_lng = km_to_latlng(35.6)
    r2_lat, r2_lng = km_to_latlng(38.4)
    r3_lat, r3_lng = km_to_latlng(39.7)

    return {
        "AMB-ALS-104": Resource(
            id="AMB-ALS-104",
            name="ALS Highway Unit 104 (Synthetic)",
            callsign="ALS-104",
            resource_type=ResourceType.ALS_AMBULANCE,
            capabilities=["Trauma Airway", "Ventilator", "Defibrillator", "IV/Tranexamic", "Paramedic Crew"],
            location=GeoPoint(lat=r1_lat, lng=r1_lng, km_marker=35.6, label="KM 35.6 Highway Base"),
            status=ResourceStatus.AVAILABLE,
            speed_kmh=68.0,
            last_updated=now - timedelta(seconds=6),
            source="Simulated AIS-140 GPS Feed",
            is_synthetic=True,
        ),
        "AMB-BLS-209": Resource(
            id="AMB-BLS-209",
            name="BLS Rural Unit 209 (Synthetic)",
            callsign="BLS-209",
            resource_type=ResourceType.BLS_AMBULANCE,
            capabilities=["Basic Oxygen", "Splints", "Stretcher", "EMT Driver"],
            location=GeoPoint(lat=r2_lat, lng=r2_lng, km_marker=38.4, label="KM 38.4 Toll Layby"),
            status=ResourceStatus.AVAILABLE,
            speed_kmh=58.0,
            last_updated=now - timedelta(seconds=9),
            source="Simulated AIS-140 GPS Feed",
            is_synthetic=True,
        ),
        "RESP-07": Resource(
            id="RESP-07",
            name="Verified Responder Arun K. (Synthetic)",
            callsign="RESP-07",
            resource_type=ResourceType.COMMUNITY_RESPONDER,
            capabilities=["Trauma Bleed Kit", "C-Spine Brace", "Scene Triage", "Trained First Responder"],
            location=GeoPoint(lat=r3_lat, lng=r3_lng, km_marker=39.7, label="KM 39.7 Village Patrol"),
            status=ResourceStatus.AVAILABLE,
            speed_kmh=42.0,
            last_updated=now - timedelta(seconds=4),
            source="Simulated Responder Beacon",
            is_synthetic=True,
        ),
    }


def _hb(
    key: str,
    name: str,
    status: ReadinessStatus,
    now: datetime,
    ttl_seconds: int = 90,
    notes: str = "",
    source: str = "Hospital Heartbeat (Synthetic)",
) -> CapabilityHeartbeat:
    return CapabilityHeartbeat(
        key=key,
        name=name,
        status=status,
        source=source,
        updated_at=now,
        expires_at=now + timedelta(seconds=ttl_seconds),
        ttl_seconds=ttl_seconds,
        notes=notes,
    )


def build_initial_facilities(now: datetime) -> dict[str, Facility]:
    h1_lat, h1_lng = km_to_latlng(48.0, lateral_offset=0.8)
    h2_lat, h2_lng = km_to_latlng(53.6, lateral_offset=0.4)
    h3_lat, h3_lng = km_to_latlng(50.8, lateral_offset=-0.7)

    return {
        "HOSP-1": Facility(
            id="HOSP-1",
            name="Hospital A — Sub-District Care Centre",
            tier="Level III Stabilisation (Nearest)",
            location=GeoPoint(lat=h1_lat, lng=h1_lng, km_marker=48.0, label="KM 48.0 (Nearest · 8 min)"),
            acceptance_delay_min=2.0,
            transfer_penalty_min=38.0,
            capabilities={
                "trauma_bay": _hb("trauma_bay", "Emergency Trauma Bay", ReadinessStatus.READY, now, 110, "2 beds free"),
                "neurosurgery": _hb("neurosurgery", "Neurosurgery & Neuro ICU", ReadinessStatus.UNAVAILABLE, now, 180, "No neurosurgeon on roster"),
                "ct_scan": _hb("ct_scan", "24x7 CT Scan", ReadinessStatus.UNAVAILABLE, now, 180, "CT under maintenance"),
                "icu_bed": _hb("icu_bed", "ICU Bed", ReadinessStatus.LIMITED, now, 80, "1 step-down bed only"),
                "blood_bank": _hb("blood_bank", "Blood Bank (O-Neg)", ReadinessStatus.LIMITED, now, 100, "Whole blood only"),
            },
            is_synthetic=True,
        ),
        "HOSP-2": Facility(
            id="HOSP-2",
            name="Hospital B — Apex Trauma & Neuro Institute",
            tier="Level I Apex Trauma",
            location=GeoPoint(lat=h2_lat, lng=h2_lng, km_marker=53.6, label="KM 53.6 (Apex · 14 min)"),
            acceptance_delay_min=3.0,
            transfer_penalty_min=0.0,
            capabilities={
                "trauma_bay": _hb("trauma_bay", "Emergency Trauma Bay", ReadinessStatus.READY, now, 120, "Bay 2 pre-clearable"),
                "neurosurgery": _hb("neurosurgery", "Neurosurgery & Neuro ICU", ReadinessStatus.READY, now, 120, "On-call neuro team in-house"),
                "ct_scan": _hb("ct_scan", "24x7 CT Scan", ReadinessStatus.READY, now, 120, "CT-1 immediate slot"),
                "icu_bed": _hb("icu_bed", "ICU Bed", ReadinessStatus.READY, now, 120, "3 trauma ICU beds open"),
                "blood_bank": _hb("blood_bank", "Blood Bank (O-Neg)", ReadinessStatus.READY, now, 120, "O-Neg & PRBC stocked"),
            },
            is_synthetic=True,
        ),
        "HOSP-3": Facility(
            id="HOSP-3",
            name="Hospital C — District General Hospital",
            tier="Level II Trauma",
            location=GeoPoint(lat=h3_lat, lng=h3_lng, km_marker=50.8, label="KM 50.8 (District · 11 min)"),
            acceptance_delay_min=15.0,
            transfer_penalty_min=18.0,
            capabilities={
                "trauma_bay": _hb("trauma_bay", "Emergency Trauma Bay", ReadinessStatus.READY, now, 75, "1 bay active"),
                "neurosurgery": _hb("neurosurgery", "Neurosurgery & Neuro ICU", ReadinessStatus.UNAVAILABLE, now, 180, "Refers severe neuro cases"),
                "ct_scan": _hb("ct_scan", "24x7 CT Scan", ReadinessStatus.READY, now, 75, "CT operational"),
                "icu_bed": _hb("icu_bed", "ICU Bed", ReadinessStatus.READY, now, 75, "1 ICU bed remaining"),
                "blood_bank": _hb("blood_bank", "Blood Bank (O-Neg)", ReadinessStatus.READY, now, 75, "Stock verified"),
            },
            is_synthetic=True,
        ),
    }


def build_initial_junctions(now: datetime) -> dict[str, TrafficJunction]:
    specs = [
        ("JUNC-1", "J1: KM 42.0 Toll Approach", 42.0),
        ("JUNC-2", "J2: KM 45.2 Market Cross", 45.2),
        ("JUNC-3", "J3: KM 48.8 Flyover Ramp", 48.8),
        ("JUNC-4", "J4: KM 52.4 Ring Road North", 52.4),
        ("JUNC-5", "J5: KM 55.6 Hospital Gate", 55.6),
    ]
    out: dict[str, TrafficJunction] = {}
    for jid, name, km in specs:
        lat, lng = km_to_latlng(km)
        out[jid] = TrafficJunction(
            id=jid,
            name=name,
            km_marker=km,
            lat=lat,
            lng=lng,
            state=JunctionState.NORMAL,
            priority_reason="",
            manual_override=False,
            updated_at=now,
            is_synthetic=True,
        )
    return out


def build_initial_patient_passport(incident_id: str, now: datetime) -> PatientEpisode:
    return PatientEpisode(
        episode_id="EP-2041-A",
        incident_id=incident_id,
        temp_patient_tag="PT-2041-A (Rider 1 - Synthetic)",
        blood_group="O Negative (O-)",
        allergies=["Penicillin (Anaphylaxis risk)"],
        chronic_conditions=["Mild Asthma"],
        emergency_contact_masked="+91-98XXX-XX412 (Pre-consented Spouse)",
        consent_granted=True,
        consent_expires_at=now + timedelta(minutes=45),
        access_count=0,
        last_accessed_by=None,
        vitals={
            "bp": "Pending paramedic assessment",
            "hr": "Pending",
            "spo2": "Pending",
            "gcs": "Unresponsive on bystander check",
        },
        interventions=[],
        is_synthetic=True,
    )
