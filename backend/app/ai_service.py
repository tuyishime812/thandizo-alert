"""
Lightweight AI/ML service for Thandizo Alert (no external ML dependencies).

Provides:
- Incident text triage (category + urgency + recommended department) using a
  pure-Python Multinomial Naive Bayes classifier trained on synthetic examples.
- Safety-critical rule boosts (weapons, fire, severe injury, etc.) so obvious
  emergencies are never under-triaged.
- Data-driven insights (hotspots / risk signals) from stored alerts & reports.

Design notes:
- Human-in-the-loop: outputs are suggestions, not automated dispatch decisions.
- No PII is required; only incident text/metadata is used.
- Deterministic, offline, and auditable for demo/government evaluation.
"""
from __future__ import annotations

import math
import re
from collections import Counter, defaultdict
from dataclasses import dataclass
from typing import Iterable

# ---------------------------------------------------------------------------
# Canonical labels
# ---------------------------------------------------------------------------

CANONICAL_KINDS = [
    "Theft / robbery",
    "Break-in",
    "Assault",
    "Gender-based violence",
    "Suspicious activity",
    "Missing person",
    "Traffic incident",
    "Fire / hazard",
    "Flood / weather",
    "Medical emergency",
    "Other",
]

KIND_TO_DEPARTMENT = {
    "Theft / robbery": "Police",
    "Break-in": "Police",
    "Assault": "Police",
    "Gender-based violence": "Police",
    "Suspicious activity": "Police",
    "Missing person": "Police",
    "Traffic incident": "Police",
    "Fire / hazard": "Fire and rescue",
    "Flood / weather": "District admin",
    "Medical emergency": "Hospital",
    "Other": "District admin",
}

# Map free-form/legacy labels to canonical labels
KIND_ALIASES = {
    "theft": "Theft / robbery",
    "theft / robbery": "Theft / robbery",
    "robbery": "Theft / robbery",
    "break-in": "Break-in",
    "break in": "Break-in",
    "burglary": "Break-in",
    "assault": "Assault",
    "gender-based violence": "Gender-based violence",
    "gbv": "Gender-based violence",
    "suspicious activity": "Suspicious activity",
    "missing person": "Missing person",
    "traffic incident": "Traffic incident",
    "accident": "Traffic incident",
    "fire / hazard": "Fire / hazard",
    "fire": "Fire / hazard",
    "flood or weather": "Flood / weather",
    "flood / weather": "Flood / weather",
    "medical emergency": "Medical emergency",
    "ambulance": "Medical emergency",
    "other": "Other",
}

URGENCY_LEVELS = ["Low", "Medium", "High", "Critical"]


def normalize_kind(kind: str | None) -> str | None:
    if not kind:
        return None
    k = kind.strip().lower()
    return KIND_ALIASES.get(k, None)


# ---------------------------------------------------------------------------
# Text processing
# ---------------------------------------------------------------------------

_STOPWORDS = {
    "the", "a", "an", "and", "or", "to", "of", "in", "on", "at", "for", "is", "are", "was",
    "were", "be", "been", "it", "its", "this", "that", "with", "by", "as", "from", "we",
    "they", "he", "she", "my", "our", "their", "me", "us", "them", "i", "you", "your", "has",
    "have", "had", "do", "did", "but", "not", "no", "so", "if", "up", "out", "about", "into",
    "there", "here", "very", "just", "than", "then", "also", "please", "help",
}

_TOKEN_RE = re.compile(r"[a-zA-Z0-9']+")


def tokenize(text: str) -> list[str]:
    tokens = [t.lower().strip("'") for t in _TOKEN_RE.findall(text.lower())]
    return [t for t in tokens if len(t) > 2 and t not in _STOPWORDS]


# ---------------------------------------------------------------------------
# Simple Multinomial Naive Bayes
# ---------------------------------------------------------------------------

@dataclass
class NBModel:
    classes: list[str]
    class_log_prior: dict[str, float]
    token_log_prob: dict[str, dict[str, float]]  # class -> token -> log prob
    vocab: set[str]


def train_nb(examples: list[tuple[str, str]]) -> NBModel:
    """Train a Multinomial Naive Bayes text classifier."""
    class_counts: Counter[str] = Counter()
    token_counts: dict[str, Counter[str]] = defaultdict(Counter)
    total_tokens: dict[str, int] = defaultdict(int)
    vocab: set[str] = set()

    for text, label in examples:
        class_counts[label] += 1
        toks = tokenize(text)
        for tok in toks:
            token_counts[label][tok] += 1
            total_tokens[label] += 1
            vocab.add(tok)

    total_docs = sum(class_counts.values())
    classes = sorted(class_counts.keys())
    class_log_prior = {c: math.log(class_counts[c] / total_docs) for c in classes}

    # Laplace smoothing
    vsize = max(len(vocab), 1)
    token_log_prob: dict[str, dict[str, float]] = {}
    for c in classes:
        denom = total_tokens[c] + vsize
        token_log_prob[c] = {tok: math.log((token_counts[c].get(tok, 0) + 1) / denom) for tok in vocab}

    return NBModel(classes=classes, class_log_prior=class_log_prior, token_log_prob=token_log_prob, vocab=vocab)


def predict_nb(model: NBModel, text: str) -> tuple[str, dict[str, float]]:
    toks = tokenize(text)
    scores: dict[str, float] = {}
    for c in model.classes:
        score = model.class_log_prior[c]
        probs = model.token_log_prob[c]
        # unseen token penalty
        unseen = math.log(1 / (sum(1 for _ in probs) + len(model.vocab) + 1))
        for tok in toks:
            if tok in probs:
                score += probs[tok]
            else:
                score += unseen
        scores[c] = score
    # softmax to probabilities
    max_s = max(scores.values())
    exps = {c: math.exp(s - max_s) for c, s in scores.items()}
    z = sum(exps.values()) or 1.0
    probs = {c: exps[c] / z for c in model.classes}
    best = max(probs, key=probs.get)
    return best, probs


# ---------------------------------------------------------------------------
# Synthetic training data (Malawi-relevant demo data)
# ---------------------------------------------------------------------------

_KIND_EXAMPLES: list[tuple[str, str]] = [
    # Theft / robbery
    ("someone stole my phone at the market", "Theft / robbery"),
    ("my bag was snatched by thieves near the bus station", "Theft / robbery"),
    ("robbers took my money and wallet", "Theft / robbery"),
    ("a man stole a bicycle from the shop", "Theft / robbery"),
    ("pickpocket stole cash from my pocket", "Theft / robbery"),
    ("armed robbers attacked a shop and stole goods", "Theft / robbery"),
    ("my laptop was stolen from the office", "Theft / robbery"),
    # Break-in
    ("someone broke into my house at night", "Break-in"),
    ("burglars forced the door and entered the home", "Break-in"),
    ("break in at our shop window smashed", "Break-in"),
    ("house burglary while we were away", "Break-in"),
    ("intruder entered compound by breaking gate", "Break-in"),
    # Assault
    ("a person was beaten badly and injured", "Assault"),
    ("fight broke out and someone was attacked", "Assault"),
    ("man assaulted a woman on the road", "Assault"),
    ("someone was stabbed during an argument", "Assault"),
    ("violent attack with injuries", "Assault"),
    ("physical assault near the bar", "Assault"),
    # Gender-based violence
    ("domestic violence husband beating wife", "Gender-based violence"),
    ("gender based violence abuse at home", "Gender-based violence"),
    ("woman raped and needs help", "Gender-based violence"),
    ("sexual assault reported", "Gender-based violence"),
    ("domestic abuse survivor needs protection", "Gender-based violence"),
    # Suspicious activity
    ("suspicious people loitering near the school", "Suspicious activity"),
    ("unknown person watching houses at night", "Suspicious activity"),
    ("strange vehicle parked for hours acting suspicious", "Suspicious activity"),
    ("group gathering suspiciously planning something", "Suspicious activity"),
    ("someone trying door handles on street", "Suspicious activity"),
    # Missing person
    ("my child is missing since morning", "Missing person"),
    ("missing person last seen near kawale market", "Missing person"),
    ("elderly man disappeared from home", "Missing person"),
    ("cannot find my sister she did not return home", "Missing person"),
    ("lost child please help find", "Missing person"),
    # Traffic incident
    ("road accident two cars collided", "Traffic incident"),
    ("hit and run accident on the main road", "Traffic incident"),
    ("minibus crash with injuries", "Traffic incident"),
    ("motorcycle accident traffic collision", "Traffic incident"),
    ("car overturned on highway", "Traffic incident"),
    # Fire / hazard
    ("fire burning house smoke everywhere", "Fire / hazard"),
    ("electrical fire in the building", "Fire / hazard"),
    ("bush fire spreading near homes", "Fire / hazard"),
    ("gas leak dangerous hazard", "Fire / hazard"),
    ("market stall on fire", "Fire / hazard"),
    # Flood / weather
    ("flood water entering houses heavy rain", "Flood / weather"),
    ("storm damaged roofs and flooding", "Flood / weather"),
    ("heavy rains causing flood in area", "Flood / weather"),
    ("river overflowing flood risk", "Flood / weather"),
    # Medical emergency
    ("person collapsed unconscious needs ambulance", "Medical emergency"),
    ("woman in labour needs urgent medical help", "Medical emergency"),
    ("severe bleeding injury needs hospital", "Medical emergency"),
    ("someone having difficulty breathing medical emergency", "Medical emergency"),
    ("child convulsing needs ambulance quickly", "Medical emergency"),
    # Other
    ("noise complaint from neighbour", "Other"),
    ("lost property found", "Other"),
    ("community dispute about land", "Other"),
    ("request information", "Other"),
]

_URGENCY_EXAMPLES: list[tuple[str, str]] = [
    ("person unconscious not breathing", "Critical"),
    ("severe bleeding heavy blood loss", "Critical"),
    ("armed robbers with gun shooting", "Critical"),
    ("house on fire people trapped inside", "Critical"),
    ("child drowning in water", "Critical"),
    ("woman raped needs urgent help now", "Critical"),
    ("stabbed badly life threatening", "Critical"),
    ("building collapse people trapped", "Critical"),
    ("someone attacked with knife serious injury", "High"),
    ("accident with injuries people hurt", "High"),
    ("break in happening right now", "High"),
    ("domestic violence happening now", "High"),
    ("missing child young vulnerable", "High"),
    ("fire spreading fast", "High"),
    ("flood water rising people need rescue", "High"),
    ("robbery just happened suspect nearby", "High"),
    ("suspicious person trying to enter house now", "Medium"),
    ("theft happened earlier today", "Medium"),
    ("suspicious vehicle in area", "Medium"),
    ("minor accident no serious injuries", "Medium"),
    ("missing adult last seen yesterday", "Medium"),
    ("flooding reported but people safe", "Medium"),
    ("lost phone stolen yesterday", "Low"),
    ("noise complaint", "Low"),
    ("suspicious activity last week", "Low"),
    ("minor dispute no violence", "Low"),
    ("information request", "Low"),
    ("property found", "Low"),
]

# Critical keyword rules (safety-critical boosts)
_CRITICAL_TERMS = {
    "gun", "knife", "weapon", "shooting", "shot", "stabbed", "stabbing", "blood", "bleeding",
    "unconscious", "not breathing", "dead", "killed", "murder", "rape", "raped", "fire",
    "burning", "trapped", "drowning", "collapse", "collapsed", "poison", "suicide",
}
_HIGH_TERMS = {
    "injured", "injury", "hurt", "attack", "attacked", "assault", "violent", "robbery",
    "robbers", "break-in", "burglary", "accident", "crash", "flood", "missing child",
    "kidnapped", "abduction", "emergency", "urgent", "now", "happening now",
}


def _rule_urgency(text: str) -> tuple[str | None, list[str]]:
    t = text.lower()
    matched_critical = sorted({term for term in _CRITICAL_TERMS if term in t})
    matched_high = sorted({term for term in _HIGH_TERMS if term in t})
    if matched_critical:
        return "Critical", matched_critical
    if matched_high:
        return "High", matched_high
    return None, []


# ---------------------------------------------------------------------------
# Public service
# ---------------------------------------------------------------------------

class AIService:
    def __init__(self) -> None:
        self.kind_model = train_nb(_KIND_EXAMPLES)
        self.urgency_model = train_nb(_URGENCY_EXAMPLES)

    def analyze_incident(self, text: str, kind_hint: str | None = None, area: str | None = None) -> dict:
        text = (text or "").strip()
        if not text:
            # fall back to kind hint only
            canonical = normalize_kind(kind_hint) or "Other"
            return {
                "suggested_kind": canonical,
                "urgency": "Medium",
                "urgency_score": 50,
                "recommended_department": KIND_TO_DEPARTMENT.get(canonical, "District admin"),
                "confidence": 0.3,
                "tags": [],
                "rationale": "No description provided; suggestion based on selected type only.",
                "recommended_action": "Collect more details and dispatch according to local protocol.",
                "disclaimer": "AI suggestion for decision support only. A human dispatcher must verify.",
            }

        # ML predictions
        pred_kind, kind_probs = predict_nb(self.kind_model, text)
        pred_urgency, urg_probs = predict_nb(self.urgency_model, text)

        # Apply kind hint (soft): if user selected a kind, bias toward it when close
        hinted = normalize_kind(kind_hint)
        if hinted and hinted in kind_probs:
            # boost hinted kind modestly
            kind_probs[hinted] = min(0.99, kind_probs[hinted] + 0.15)
            z = sum(kind_probs.values()) or 1.0
            kind_probs = {k: v / z for k, v in kind_probs.items()}
            pred_kind = max(kind_probs, key=kind_probs.get)

        # Safety-critical rule boost
        rule_urg, matched = _rule_urgency(text)
        if rule_urg:
            order = {"Low": 0, "Medium": 1, "High": 2, "Critical": 3}
            if order[rule_urg] > order.get(pred_urgency, 0):
                pred_urgency = rule_urg
            urg_probs[pred_urgency] = max(urg_probs.get(pred_urgency, 0.0), 0.85)
            # renormalize
            z = sum(urg_probs.values()) or 1.0
            urg_probs = {k: v / z for k, v in urg_probs.items()}

        confidence = round((kind_probs.get(pred_kind, 0.0) + urg_probs.get(pred_urgency, 0.0)) / 2, 3)
        urgency_score = {"Low": 20, "Medium": 50, "High": 75, "Critical": 95}[pred_urgency]
        recommended_department = KIND_TO_DEPARTMENT.get(pred_kind, "District admin")

        tags = [t for t, _ in Counter(tokenize(text)).most_common(6)]

        rationale_parts = [
            f"Classified as '{pred_kind}' with {kind_probs.get(pred_kind, 0):.0%} model confidence.",
            f"Urgency assessed as '{pred_urgency}'.",
        ]
        if matched:
            rationale_parts.append(f"Safety-critical keywords detected: {', '.join(matched[:5])}.")
        if area:
            rationale_parts.append(f"Reported area: {area}.")

        recommended_action = _recommended_action(pred_kind, pred_urgency)

        return {
            "suggested_kind": pred_kind,
            "urgency": pred_urgency,
            "urgency_score": urgency_score,
            "recommended_department": recommended_department,
            "confidence": confidence,
            "tags": tags,
            "rationale": " ".join(rationale_parts),
            "recommended_action": recommended_action,
            "disclaimer": "AI suggestion for decision support only. A human dispatcher must verify before action.",
        }

    def detect_duplicates(self, text: str, candidates: list[dict], threshold: float = 0.35) -> list[dict]:
        """Simple duplicate/near-duplicate detection using token Jaccard similarity."""
        base = set(tokenize(text or ""))
        if not base:
            return []
        results = []
        for c in candidates:
            other = set(tokenize((c.get("description") or "") + " " + (c.get("kind") or "")))
            if not other:
                continue
            inter = len(base & other)
            union = len(base | other) or 1
            score = inter / union
            if score >= threshold:
                results.append({
                    "id": c.get("id"),
                    "kind": c.get("kind"),
                    "area": c.get("area"),
                    "similarity": round(score, 3),
                    "created_at": c.get("created_at"),
                })
        results.sort(key=lambda x: x["similarity"], reverse=True)
        return results[:5]

    def compute_insights(self, alerts: list[dict], reports: list[dict]) -> dict:
        """Compute simple data-driven insights (hotspots, type mix, risk flags)."""
        area_counts: Counter[str] = Counter()
        kind_counts: Counter[str] = Counter()
        urgent_areas: Counter[str] = Counter()

        for r in reports:
            area = (r.get("area") or "Unknown").strip()
            kind = (r.get("kind") or "Other").strip()
            desc = (r.get("description") or "").strip()
            area_counts[area] += 1
            kind_counts[kind] += 1
            urg, _ = _rule_urgency(desc)
            if urg in ("High", "Critical"):
                urgent_areas[area] += 1

        for a in alerts:
            area = (a.get("location") or "Unknown").strip()
            area_counts[area] += 1
            if a.get("status") == "New":
                urgent_areas[area] += 1

        top_hotspots = [
            {"area": area, "count": count, "urgent_signals": urgent_areas.get(area, 0)}
            for area, count in area_counts.most_common(5)
        ]
        top_kinds = [{"kind": k, "count": c} for k, c in kind_counts.most_common(5)]

        # Simple risk level per top area
        risk_flags = []
        for h in top_hotspots:
            score = h["count"] + (h["urgent_signals"] * 2)
            level = "Low"
            if score >= 10:
                level = "High"
            elif score >= 4:
                level = "Medium"
            risk_flags.append({"area": h["area"], "risk_level": level, "score": score})

        return {
            "top_hotspots": top_hotspots,
            "top_report_types": top_kinds,
            "risk_flags": risk_flags,
            "summary": _insight_summary(top_hotspots, top_kinds),
            "disclaimer": "Insights are based on reported demo data and are for planning support only.",
        }


def _recommended_action(kind: str, urgency: str) -> str:
    base = {
        "Theft / robbery": "Notify Police dispatch; preserve evidence and witness details.",
        "Break-in": "Notify Police; advise caller to stay safe and avoid disturbing scene.",
        "Assault": "Notify Police; if injured, also request medical assistance.",
        "Gender-based violence": "Notify Police and GBV support services; prioritize victim safety and confidentiality.",
        "Suspicious activity": "Notify Police/Security for patrol check; advise caller to keep distance.",
        "Missing person": "Notify Police; collect last-seen details, photo, and contacts.",
        "Traffic incident": "Notify Police; request ambulance if injuries reported.",
        "Fire / hazard": "Notify Fire and Rescue immediately; advise evacuation to safe distance.",
        "Flood / weather": "Notify District admin/DRR responders; advise move to higher ground.",
        "Medical emergency": "Dispatch ambulance/medical team immediately; provide first-aid guidance if trained.",
        "Other": "Route to District admin for triage and appropriate referral.",
    }.get(kind, "Route to the appropriate department for triage.")
    if urgency == "Critical":
        return "CRITICAL: " + base + " Escalate immediately."
    if urgency == "High":
        return "HIGH PRIORITY: " + base
    return base


def _insight_summary(hotspots: list[dict], kinds: list[dict]) -> str:
    if not hotspots and not kinds:
        return "Not enough data yet to generate insights."
    parts = []
    if hotspots:
        top = hotspots[0]
        parts.append(f"Highest activity area: {top['area']} ({top['count']} reports/alerts).")
    if kinds:
        parts.append(f"Most common report type: {kinds[0]['kind']} ({kinds[0]['count']}).")
    return " ".join(parts)


# Singleton (trained once at import)
ai_service = AIService()
