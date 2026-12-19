"""Idempotent importer for verified AC-096 Tiruchengode local bodies, wards, villages, and bounded OSM streets."""

from datetime import datetime, timezone
import re
import sys
from pathlib import Path
from typing import Any

import requests
from shapely.geometry import Point, shape
from sqlalchemy import select
from sqlalchemy.orm import Session

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.db.seed import seed_baseline_data  # noqa: E402
from app.db.session import SessionLocal  # noqa: E402
from app.models.geography import (  # noqa: E402
    Constituency,
    DataSource,
    LocalBody,
    Street,
    Village,
    Ward,
)

OVERPASS_MIRRORS = [
    "https://overpass.private.coffee/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    "https://overpass-api.de/api/interpreter",
]
# Bounded box around Tiruchengode town & immediate surroundings
TIRUCHENGODE_BBOX = (11.355, 77.875, 11.405, 77.925)

TIRUCHENGODE_PANCHAYAT_UNION_VILLAGES = [
    ("A. Erayamangalam", "ஏ. எரையமங்கலம்"),
    ("Anangoor", "அனங்கூர்"),
    ("Andipalayam", "ஆண்டிபாளையம்"),
    ("Animoor", "அனிமூர்"),
    ("Chikkanaickanpalayam", "சிக்கநாயக்கன்பாளையம்"),
    ("Chitalandur", "சித்தாலந்தூர்"),
    ("Devanankurichi", "தேவானங்குறிச்சி"),
    ("Emapalli", "ஏமப்பள்ளி"),
    ("Karumapuram", "கருமாபுரம்"),
    ("Karuveppampatti", "கருவேப்பம்பட்டி"),
    ("Modamangalam", "மோடமங்கலம்"),
    ("Molasi", "மொளசி"),
    ("O. Rajapalayam", "ஓ. இராஜபாளையம்"),
    ("Patlur", "பட்லூர்"),
    ("Pirithi", "பிரிதி"),
    ("Pudupuliampatti", "புதுப்புளியம்பட்டி"),
    ("S. Erayamangalam", "எஸ். எரையமங்கலம்"),
    ("Sirumolasi", "சிறுமொளசி"),
    ("T. Goundampalayam", "டி. கவுண்டம்பாளையம்"),
    ("T. Kailasampalayam", "டி. கைலாசம்பாளையம்"),
    ("T. Pudupalayam", "டி. புதுப்பாளையம்"),
    ("Thanneerpandalpalayam", "தண்ணீர்பந்தல்பாளையம்"),
    ("Thirumangalam", "திருமங்கலம்"),
    ("Thokkavadi", "தொக்கவாடி"),
]


def _upsert_source(
    db: Session,
    *,
    name: str,
    source_url: str,
    license_name: str,
    license_url: str | None = None,
    attribution_text: str | None = None,
    notes: str | None = None,
) -> DataSource:
    now = datetime.now(timezone.utc)
    src = db.scalar(select(DataSource).where(DataSource.name == name))
    if src is None:
        src = DataSource(
            name=name,
            source_url=source_url,
            license_name=license_name,
            license_url=license_url,
            attribution_text=attribution_text,
            last_verified_at=now,
            notes=notes,
        )
        db.add(src)
        db.flush()
    else:
        src.last_verified_at = now
    return src


def _normalize_street_name(raw: str) -> str:
    return re.sub(r"\s+", " ", raw.strip())


def import_official_geography(db: Session) -> dict[str, int]:
    seed_baseline_data(db)
    now = datetime.now(timezone.utc)

    src_urban = _upsert_source(
        db,
        name="Tamil Nadu Urban Tree — Tiruchengode Municipality",
        source_url="https://www.tnurbantree.tn.gov.in/thiruchengode/population-2/",
        license_name="Public Government Portal",
        attribution_text="Tiruchengode Municipality (33 Wards)",
    )
    src_namakkal = _upsert_source(
        db,
        name="Namakkal District Official Portal",
        source_url="https://namakkal.nic.in/elections-2026/",
        license_name="Public Government Portal",
        attribution_text="Namakkal District Administration / ECI AC-096",
    )
    _upsert_source(
        db,
        name="TNGIS Tamil Nadu",
        source_url="https://tngis.tn.gov.in/",
        license_name="Public Government GIS Portal",
        attribution_text="Tamil Nadu Geographical Information System",
    )
    src_osm = _upsert_source(
        db,
        name="OpenStreetMap",
        source_url="https://www.openstreetmap.org/",
        license_name="ODbL 1.0",
        license_url="https://opendatacommons.org/licenses/odbl/",
        attribution_text="© OpenStreetMap contributors",
        notes="Bounded Overpass API road extraction around Tiruchengode.",
    )

    constituency = db.scalar(select(Constituency).where(Constituency.code == "AC-096"))
    assert constituency is not None

    # Tag Tiruchengode Municipality & 33 wards with official source
    municipality = db.scalar(
        select(LocalBody).where(
            LocalBody.constituency_id == constituency.id,
            LocalBody.name_en == "Tiruchengode Municipality",
        )
    )
    if municipality:
        municipality.source_id = src_urban.id
        municipality.verified_at = now
        for ward in db.scalars(select(Ward).where(Ward.local_body_id == municipality.id)).all():
            ward.source_id = src_urban.id
            ward.verified_at = now

    # Ensure Tiruchengode Panchayat Union & Mallasamudram Town Panchayat exist separately
    for body_type, name_en, name_ta in (
        ("panchayat_union", "Tiruchengode Panchayat Union", "திருச்செங்கோடு ஊராட்சி ஒன்றியம்"),
        ("town_panchayat", "Mallasamudram Town Panchayat", "மல்லசமுத்திரம் பேரூராட்சி"),
    ):
        lb = db.scalar(
            select(LocalBody).where(
                LocalBody.constituency_id == constituency.id,
                LocalBody.name_en == name_en,
            )
        )
        if lb is None:
            lb = LocalBody(
                constituency_id=constituency.id,
                body_type=body_type,
                name_en=name_en,
                name_ta=name_ta,
                source_id=src_namakkal.id,
                verified_at=now,
            )
            db.add(lb)
            db.flush()

    pu = db.scalar(
        select(LocalBody).where(
            LocalBody.constituency_id == constituency.id,
            LocalBody.name_en == "Tiruchengode Panchayat Union",
        )
    )
    villages_added = 0
    if pu:
        existing_villages = {
            v.name_en
            for v in db.scalars(select(Village).where(Village.local_body_id == pu.id)).all()
        }
        for name_en, name_ta in TIRUCHENGODE_PANCHAYAT_UNION_VILLAGES:
            if name_en not in existing_villages:
                db.add(
                    Village(
                        local_body_id=pu.id,
                        name_en=name_en,
                        name_ta=name_ta,
                        source_id=src_namakkal.id,
                        verified_at=now,
                    )
                )
                villages_added += 1

    db.commit()

    # Load any verified ward polygons for Shapely containment mapping
    ward_polygons: list[tuple[int, Any]] = []
    if municipality:
        for w in db.scalars(select(Ward).where(Ward.local_body_id == municipality.id)).all():
            if w.boundary_geojson:
                ward_polygons.append((w.id, shape(w.boundary_geojson)))

    # Bounded Overpass API query for named roads in Tiruchengode
    south, west, north, east = TIRUCHENGODE_BBOX
    query = (
        f"[out:json][timeout:25];"
        f'(way["highway"]["name"]({south},{west},{north},{east}););'
        f"out center tags;"
    )
    streets_added = 0
    elements: list[dict[str, Any]] = []
    for mirror_url in OVERPASS_MIRRORS:
        try:
            resp = requests.post(
                mirror_url,
                data={"data": query},
                headers={
                    "User-Agent": "TVK-Makkal-Sevai-Tiruchengode/1.0",
                    "Accept": "application/json",
                },
                timeout=45,
            )
            resp.raise_for_status()
            elements = resp.json().get("elements", [])
            print(f"Fetched {len(elements)} OSM road elements from {mirror_url}")
            break
        except Exception as exc:
            print(f"Overpass mirror {mirror_url} failed: {exc}")

    existing_ext_ids = {
        s.external_id
        for s in db.scalars(select(Street).where(Street.external_id.is_not(None))).all()
    }
    seen_names: set[str] = {
        s.name_en.lower() for s in db.scalars(select(Street)).all()
    }

    for el in elements:
        tags = el.get("tags", {})
        raw_name = tags.get("name:en") or tags.get("name")
        if not raw_name:
            continue
        name_en = _normalize_street_name(raw_name)[:180]
        ext_id = f"osm:way/{el.get('id')}"
        if ext_id in existing_ext_ids or name_en.lower() in seen_names:
            continue

        name_ta = tags.get("name:ta")
        if name_ta:
            name_ta = _normalize_street_name(name_ta)[:180]

        center = el.get("center") or {}
        lat = center.get("lat")
        lon = center.get("lon")

        matched_ward_id: int | None = None
        if lat is not None and lon is not None and ward_polygons:
            pt = Point(lon, lat)
            for w_id, poly in ward_polygons:
                if poly.contains(pt):
                    matched_ward_id = w_id
                    break

        db.add(
            Street(
                ward_id=matched_ward_id,
                name_en=name_en,
                name_ta=name_ta,
                locality_name=tags.get("addr:suburb") or tags.get("addr:place"),
                latitude=lat,
                longitude=lon,
                is_verified=matched_ward_id is not None,
                source_id=src_osm.id,
                external_id=ext_id,
                verified_at=now if matched_ward_id is not None else None,
            )
        )
        existing_ext_ids.add(ext_id)
        seen_names.add(name_en.lower())
        streets_added += 1

    db.commit()
    return {"villages_added": villages_added, "osm_streets_added": streets_added}


if __name__ == "__main__":
    with SessionLocal() as session:
        summary = import_official_geography(session)
        print("Import summary:", summary)
