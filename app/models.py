"""Core data models and schemas for GoldenGrid."""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Any, Optional
from pydantic import BaseModel, Field


class VerificationLevel(str, Enum):
    UNVERIFIED = "UNVERIFIED"
    CORROBORATED = "CORROBORATED"
    VERIFIED = "VERIFIED"
    FALSE_ALERT = "FALSE_ALERT"


class IncidentStatus(str, Enum):
    DETECTED = "DETECTED"
    VERIFYING = "VERIFYING"
    TRIAGED = "TRIAGED"
    DISPATCHED = "DISPATCHED"
    EN_ROUTE = "EN_ROUTE"
    ON_SCENE = "ON_SCENE"
    TRANSPORTING = "TRANSPORTING"
    HANDED_OVER = "HANDED_OVER"
    CLOSED = "CLOSED"
    CANCELLED = "CANCELLED"
    FALSE_ALERT = "FALSE_ALERT"


class NetworkMode(str, Enum):
    ONLINE = "ONLINE"
    DEGRADED = "DEGRADED"
    OFFLINE = "OFFLINE"


class ResourceType(str, Enum):
    ALS_AMBULANCE = "ALS_AMBULANCE"
    BLS_AMBULANCE = "BLS_AMBULANCE"
    COMMUNITY_RESPONDER = "COMMUNITY_RESPONDER"


class ResourceStatus(str, Enum):
    AVAILABLE = "AVAILABLE"
    ASSIGNED = "ASSIGNED"
    EN_ROUTE = "EN_ROUTE"
    ON_SCENE = "ON_SCENE"
    TRANSPORTING = "TRANSPORTING"


class ReadinessStatus(str, Enum):
    READY = "READY"
    LIMITED = "LIMITED"
    UNAVAILABLE = "UNAVAILABLE"
    UNKNOWN = "UNKNOWN"


class JunctionState(str, Enum):
    NORMAL = "NORMAL"
    PRE_ALERT = "PRE_ALERT"
    ACKNOWLEDGED = "ACKNOWLEDGED"
    GREEN_CORRIDOR = "GREEN_CORRIDOR"
    RELEASED = "RELEASED"


class SignalFactor(BaseModel):
    name: str
    value: str
    weight: int
    contribution: int
    source: str
    verified: bool = False
    is_synthetic: bool = True


class SeveritySignals(BaseModel):
    deceleration_g: float = 0.0
    orientation_tilt_deg: float = 0.0
    immobility_sec: int = 0
    airbag_deployed: bool = False
    on_highway_blackspot: bool = False
    voice_response: str = "NO_RESPONSE"
    bystander_corroborations: int = 0


class TriageIndicators(BaseModel):
    victim_count: int = 1
    conscious: Optional[bool] = None
    severe_bleeding: Optional[bool] = None
    entrapment: Optional[bool] = None
    fire_hazard: Optional[bool] = None
    suspected_head_trauma: bool = False
    mechanism_of_injury: str = "High-speed two-wheeler/vehicle impact (synthetic)"
    disclaimer: str = "Decision support only — not an autonomous medical diagnosis."


class TimelineEntry(BaseModel):
    id: str
    timestamp: datetime
    stage: str
    actor: str
    role: str
    action: str
    details: str
    source: str
    verification_level: str
    is_synthetic: bool = True


class SourceReport(BaseModel):
    report_id: str
    source_type: str
    source_label: str
    received_at: datetime
    lat: float
    lng: float
    km_marker: float
    confidence_delta: int
    summary: str
    is_synthetic: bool = True


class GeoPoint(BaseModel):
    lat: float
    lng: float
    km_marker: float
    label: str = ""


class ResponderAssessment(BaseModel):
    acknowledged: bool = False
    acknowledged_at: Optional[datetime] = None
    arrived_at: Optional[datetime] = None
    observed_victims: Optional[int] = None
    observed_hazards: list[str] = Field(default_factory=list)
    scene_notes: str = ""
    support_requested: bool = False
    completed: bool = False


class Incident(BaseModel):
    id: str
    code: str
    title: str
    location: GeoPoint
    highway_name: str
    status: IncidentStatus = IncidentStatus.DETECTED
    verification_level: VerificationLevel = VerificationLevel.UNVERIFIED
    confidence_score: int = 0
    confidence_factors: list[SignalFactor] = Field(default_factory=list)
    missing_data: list[str] = Field(default_factory=list)
    sources: list[SourceReport] = Field(default_factory=list)
    severity_signals: SeveritySignals = Field(default_factory=SeveritySignals)
    triage: TriageIndicators = Field(default_factory=TriageIndicators)
    responder_assessment: ResponderAssessment = Field(default_factory=ResponderAssessment)
    created_at: datetime
    updated_at: datetime
    verified_at: Optional[datetime] = None
    dispatched_at: Optional[datetime] = None
    on_scene_at: Optional[datetime] = None
    transporting_at: Optional[datetime] = None
    handed_over_at: Optional[datetime] = None
    closed_at: Optional[datetime] = None
    verification_deadline_sec: int = 30
    verification_remaining_sec: int = 20
    dispatch_deadline_sec: int = 60
    assigned_ambulance_id: Optional[str] = None
    assigned_responder_id: Optional[str] = None
    selected_hospital_id: Optional[str] = None
    hospital_acceptance: str = "PENDING"
    hospital_prep_checklist: dict[str, bool] = Field(
        default_factory=lambda: {
            "trauma_bay_cleared": False,
            "neuro_team_paged": False,
            "ct_scanner_held": False,
            "o_neg_blood_ready": False,
        }
    )
    handover_submitted: bool = False
    handover_delivery_state: str = "DRAFT"  # DRAFT | QUEUED | SENT | DELIVERED | ACKNOWLEDGED
    handover_notes: Optional[dict[str, Any]] = None
    timeline: list[TimelineEntry] = Field(default_factory=list)
    is_synthetic: bool = True


class Resource(BaseModel):
    id: str
    name: str
    callsign: str
    resource_type: ResourceType
    capabilities: list[str]
    location: GeoPoint
    status: ResourceStatus = ResourceStatus.AVAILABLE
    speed_kmh: float = 65.0
    eta_to_scene_min: Optional[float] = None
    eta_to_hospital_min: Optional[float] = None
    route_progress: float = 0.0
    active_leg: Optional[str] = None
    last_updated: datetime
    source: str = "GPS Telemetry (Synthetic)"
    is_synthetic: bool = True


class CapabilityHeartbeat(BaseModel):
    name: str
    key: str
    status: ReadinessStatus
    source: str
    updated_at: datetime
    expires_at: datetime
    ttl_seconds: int = 90
    notes: str = ""


class Facility(BaseModel):
    id: str
    name: str
    tier: str
    location: GeoPoint
    capabilities: dict[str, CapabilityHeartbeat]
    acceptance_delay_min: float = 2.0
    transfer_penalty_min: float = 38.0
    is_synthetic: bool = True


class FacilityRank(BaseModel):
    hospital_id: str
    hospital_name: str
    tier: str
    km_marker: float
    distance_km: float
    travel_time_min: float
    acceptance_delay_min: float
    transfer_risk_penalty_min: float
    stale_uncertainty_penalty_min: float
    total_treatment_delay_min: float
    eligible: bool
    recommended: bool
    stale_fields: list[str] = Field(default_factory=list)
    missing_capabilities: list[str] = Field(default_factory=list)
    reasons: list[str] = Field(default_factory=list)
    uncertainties: list[str] = Field(default_factory=list)


class AmbulanceRank(BaseModel):
    resource_id: str
    callsign: str
    resource_type: ResourceType
    distance_km: float
    eta_min: float
    score: int
    recommended: bool
    reasons: list[str] = Field(default_factory=list)
    uncertainties: list[str] = Field(default_factory=list)


class PatientEpisode(BaseModel):
    episode_id: str
    incident_id: str
    temp_patient_tag: str
    blood_group: str
    allergies: list[str]
    chronic_conditions: list[str]
    emergency_contact_masked: str
    consent_granted: bool
    consent_expires_at: datetime
    access_count: int = 0
    last_accessed_by: Optional[str] = None
    vitals: dict[str, str] = Field(default_factory=dict)
    interventions: list[str] = Field(default_factory=list)
    is_synthetic: bool = True


class DecisionRecord(BaseModel):
    id: str
    incident_id: str
    decision_type: str
    recommended_id: str
    recommended_label: str
    chosen_id: str
    chosen_label: str
    confidence: int
    supporting_factors: list[str]
    uncertainties: list[str]
    human_action: str
    override_reason: Optional[str] = None
    actor: str
    role: str
    timestamp: datetime


class TrafficJunction(BaseModel):
    id: str
    name: str
    km_marker: float
    lat: float
    lng: float
    state: JunctionState = JunctionState.NORMAL
    priority_reason: str = ""
    manual_override: bool = False
    requested_at: Optional[datetime] = None
    acknowledged_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    updated_at: datetime
    is_synthetic: bool = True


class SmsPacket(BaseModel):
    packet_id: str
    incident_code: str
    payload: str
    byte_size: int
    json_equivalent_bytes: int
    channel: str
    status: str  # QUEUED | DELIVERED | ACKNOWLEDGED | FAILED_RETRY
    attempts: int = 1
    retried: bool = False
    idempotency_key: str = ""
    created_at: datetime
    delivered_at: Optional[datetime] = None
    acknowledged_at: Optional[datetime] = None


class AuditEntry(BaseModel):
    id: str
    timestamp: datetime
    actor: str
    role: str
    category: str = "OPERATIONS"
    action: str
    target_id: str
    incident_code: Optional[str] = None
    previous_state: Optional[str] = None
    new_state: Optional[str] = None
    source: str = "GoldenGrid Server"
    details: str
    reason: Optional[str] = None


class CrashTriggerRequest(BaseModel):
    scenario: str = "highway_crash"
    deceleration_g: Optional[float] = None
    orientation_tilt_deg: Optional[float] = None
    immobility_sec: Optional[int] = None
    airbag_deployed: Optional[bool] = None
    km_marker: float = 40.5
    source_type: str = "PHONE_CRASHSENSE"


class VoiceVerifyRequest(BaseModel):
    response: str


class BystanderReportRequest(BaseModel):
    km_marker: float = 40.6
    victim_count: int = 2
    conscious: Optional[bool] = None
    severe_bleeding: Optional[bool] = None
    entrapment: Optional[bool] = None
    fire_hazard: Optional[bool] = None
    notes: str = ""
    reporter_channel: str = "BYSTANDER_WEB"
    idempotency_key: Optional[str] = None


class TriageUpdateRequest(BaseModel):
    victim_count: int
    conscious: Optional[bool] = None
    severe_bleeding: Optional[bool] = None
    entrapment: Optional[bool] = None
    fire_hazard: Optional[bool] = None
    suspected_head_trauma: bool = False
    actor: str = "Bystander / Responder"
    role: str = "VICTIM_BYSTANDER"


class DispatchDecisionRequest(BaseModel):
    ambulance_id: str
    responder_id: Optional[str] = None
    is_override: bool = False
    override_reason: Optional[str] = None
    actor: str = "Dispatcher Meera (112/Control)"


class HospitalDecisionRequest(BaseModel):
    hospital_id: str
    is_override: bool = False
    override_reason: Optional[str] = None
    actor: str = "Dispatcher Meera (112/Control)"


class HospitalResponseRequest(BaseModel):
    hospital_id: str
    decision: str
    reason: Optional[str] = None
    actor: str = "Dr. Arvind (ED Duty Officer)"


class HospitalPrepRequest(BaseModel):
    hospital_id: str
    checklist_key: str
    value: bool
    actor: str = "Trauma Nurse Priya"


class ReadinessHeartbeatRequest(BaseModel):
    hospital_id: str
    capability_key: str
    status: ReadinessStatus
    ttl_seconds: int = 90
    actor: str = "Hospital Bed Manager"


class AmbulanceStatusRequest(BaseModel):
    resource_id: str
    status: ResourceStatus
    actor: str = "Paramedic Kiran (ALS-104)"


class ResponderActionRequest(BaseModel):
    resource_id: str = "RESP-07"
    action: str  # ACKNOWLEDGE | EN_ROUTE | ON_SCENE | SCENE_UPDATE | REQUEST_SUPPORT | COMPLETE
    observed_victims: Optional[int] = None
    observed_hazards: list[str] = Field(default_factory=list)
    scene_notes: str = ""
    actor: str = "First Responder Arun K."


class HandoverRequest(BaseModel):
    resource_id: str
    vitals_bp: Optional[str] = None
    vitals_hr: Optional[str] = None
    vitals_spo2: Optional[str] = None
    gcs_score: Optional[str] = None
    interventions: list[str] = Field(default_factory=list)
    voice_note_transcript: str = ""
    actor: str = "Paramedic Kiran (ALS-104)"


class JunctionOverrideRequest(BaseModel):
    junction_id: str
    state: JunctionState
    reason: str = "Traffic officer corridor control"
    actor: str = "Inspector Rao (Traffic Control)"


class NetworkModeRequest(BaseModel):
    mode: NetworkMode
    actor: str = "System / Demo Operator"


class SimulationControlRequest(BaseModel):
    paused: Optional[bool] = None
    speed: Optional[float] = None
