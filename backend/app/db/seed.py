from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.geography import Constituency, LocalBody, Ward
from app.models.grievance import Category, RequestType
from app.models.user import Role, RoleName

NEED_CATEGORIES = [
    {
        "slug": "need_basic_needs",
        "name_en": "Basic Needs",
        "name_ta": "அடிப்படைத் தேவைகள்",
        "sub_types": [
            {"slug": "ration_essential_supplies", "name_en": "Ration & Essential Supplies", "name_ta": "ரேஷன் மற்றும் அத்தியாவசியப் பொருட்கள்"},
            {"slug": "drinking_water_access", "name_en": "Drinking Water Access", "name_ta": "குடிநீர் வசதி"},
            {"slug": "sanitation_access", "name_en": "Sanitation Access", "name_ta": "சுகாதார வசதி"},
            {"slug": "other", "name_en": "Other", "name_ta": "பிற"},
        ],
    },
    {
        "slug": "need_electricity_related",
        "name_en": "Electricity Related",
        "name_ta": "மின்சாரம் தொடர்பானவை",
        "sub_types": [
            {"slug": "new_eb_connection", "name_en": "New Service Connection", "name_ta": "புதிய மின் இணைப்பு"},
            {"slug": "meter_tariff_support", "name_en": "Meter / Tariff Support", "name_ta": "மீட்டர் / கட்டண உதவி"},
            {"slug": "transformer_voltage", "name_en": "Transformer / Voltage Upgrade", "name_ta": "மின்மாற்றி / மின்னழுத்த மேம்பாடு"},
            {"slug": "other", "name_en": "Other", "name_ta": "பிற"},
        ],
    },
    {
        "slug": "need_education_related",
        "name_en": "Education Related",
        "name_ta": "கல்வி தொடர்பானவை",
        "sub_types": [
            {"slug": "scholarship_aid", "name_en": "Scholarship & Fee Aid", "name_ta": "கல்வி உதவித்தொகை"},
            {"slug": "school_college_admission", "name_en": "School / College Admission", "name_ta": "பள்ளி / கல்லூரி சேர்க்கை"},
            {"slug": "books_learning_materials", "name_en": "Books & Learning Materials", "name_ta": "புத்தகங்கள் மற்றும் கல்வி உபகரணங்கள்"},
            {"slug": "other", "name_en": "Other", "name_ta": "பிற"},
        ],
    },
    {
        "slug": "need_medical_assistance",
        "name_en": "Medical Assistance",
        "name_ta": "மருத்துவ உதவி",
        "sub_types": [
            {"slug": "treatment_surgery_aid", "name_en": "Treatment / Surgery Aid", "name_ta": "சிகிச்சை / அறுவை சிகிச்சை உதவி"},
            {"slug": "health_insurance_card", "name_en": "Health Insurance Card", "name_ta": "மருத்துவக் காப்பீட்டு அட்டை"},
            {"slug": "medicines_equipment", "name_en": "Medicines / Equipment", "name_ta": "மருந்துகள் / உபகரணங்கள்"},
            {"slug": "other", "name_en": "Other", "name_ta": "பிற"},
        ],
    },
    {
        "slug": "need_welfare_schemes",
        "name_en": "Welfare Schemes",
        "name_ta": "நலத்திட்டங்கள்",
        "sub_types": [
            {"slug": "old_age_widow_pension", "name_en": "Old Age / Widow Pension", "name_ta": "முதியோர் / விதவை ஓய்வூதியம்"},
            {"slug": "differently_abled_welfare", "name_en": "Differently Abled Welfare", "name_ta": "மாற்றுத்திறனாளி நல உதவி"},
            {"slug": "marriage_maternity_scheme", "name_en": "Marriage / Maternity Scheme", "name_ta": "திருமண / மகப்பேறு நலத்திட்டம்"},
            {"slug": "other", "name_en": "Other", "name_ta": "பிற"},
        ],
    },
    {
        "slug": "need_housing_assistance",
        "name_en": "Housing Assistance",
        "name_ta": "வீட்டுவசதி உதவி",
        "sub_types": [
            {"slug": "house_site_patta", "name_en": "House Site Patta", "name_ta": "வீட்டுமனைப் பட்டா"},
            {"slug": "housing_grant", "name_en": "Housing Construction Grant", "name_ta": "வீடு கட்டும் மானியம்"},
            {"slug": "home_repair_support", "name_en": "Home Repair Support", "name_ta": "வீடு பழுதுபார்ப்பு உதவி"},
            {"slug": "other", "name_en": "Other", "name_ta": "பிற"},
        ],
    },
    {
        "slug": "need_employment_business",
        "name_en": "Employment & Business",
        "name_ta": "வேலைவாய்ப்பு மற்றும் தொழில்",
        "sub_types": [
            {"slug": "skill_training_placement", "name_en": "Skill Training & Job Placement", "name_ta": "திறன் பயிற்சி மற்றும் வேலைவாய்ப்பு"},
            {"slug": "self_employment_loan", "name_en": "Self-Employment / MSME Loan", "name_ta": "சுயதொழில் / சிறுதொழில் கடன்"},
            {"slug": "shg_livelihood", "name_en": "Women SHG Support", "name_ta": "மகளிர் சுயஉதவிக்குழு உதவி"},
            {"slug": "other", "name_en": "Other", "name_ta": "பிற"},
        ],
    },
    {
        "slug": "need_legal_document_assistance",
        "name_en": "Legal & Document Assistance",
        "name_ta": "சட்டம் மற்றும் ஆவண உதவி",
        "sub_types": [
            {"slug": "revenue_certificates", "name_en": "Community / Income / Nativity Certificate", "name_ta": "சாதி / வருமான / இருப்பிடச் சான்றிதழ்"},
            {"slug": "aadhaar_voter_correction", "name_en": "Aadhaar / Voter ID Correction", "name_ta": "ஆதார் / வாக்காளர் அட்டை திருத்தம்"},
            {"slug": "legal_aid_guidance", "name_en": "Free Legal Aid Guidance", "name_ta": "இலவச சட்ட உதவி"},
            {"slug": "other", "name_en": "Other", "name_ta": "பிற"},
        ],
    },
    {
        "slug": "need_emergency_assistance",
        "name_en": "Emergency Assistance",
        "name_ta": "அவசர உதவி",
        "sub_types": [
            {"slug": "disaster_fire_relief", "name_en": "Disaster / Fire / Flood Relief", "name_ta": "பேரிடர் / தீ / வெள்ள நிவாரணம்"},
            {"slug": "urgent_medical_blood", "name_en": "Urgent Medical / Blood Support", "name_ta": "அவசர மருத்துவ / இரத்த உதவி"},
            {"slug": "other", "name_en": "Other", "name_ta": "பிற"},
        ],
    },
    {
        "slug": "need_community_service",
        "name_en": "Community Service",
        "name_ta": "சமூக சேவை",
        "sub_types": [
            {"slug": "community_hall_library", "name_en": "Community Hall / Library", "name_ta": "சமுதாய கூடம் / நூலகம்"},
            {"slug": "bus_shelter_amenity", "name_en": "Bus Shelter / Public Amenity", "name_ta": "பேருந்து நிழற்குடை / பொது வசதி"},
            {"slug": "other", "name_en": "Other", "name_ta": "பிற"},
        ],
    },
    {
        "slug": "need_other",
        "name_en": "Other",
        "name_ta": "பிற",
        "sub_types": [
            {"slug": "other", "name_en": "Other", "name_ta": "பிற"},
        ],
    },
]

COMPLAINT_CATEGORIES = [
    {
        "slug": "complaint_road_maintenance",
        "name_en": "Road Maintenance",
        "name_ta": "சாலை பராமரிப்பு",
        "sub_types": [
            {"slug": "potholes_damaged_road", "name_en": "Potholes / Damaged Road", "name_ta": "சாலை குழிகள் / சேதமடைந்த சாலை"},
            {"slug": "road_relaying", "name_en": "Road Relaying", "name_ta": "புதிய சாலை அமைத்தல்"},
            {"slug": "culvert_bridge_repair", "name_en": "Culvert / Bridge Repair", "name_ta": "பாலம் / சிறுபாலம் பழுது"},
            {"slug": "other", "name_en": "Other", "name_ta": "பிற"},
        ],
    },
    {
        "slug": "complaint_garbage_collection",
        "name_en": "Garbage Collection",
        "name_ta": "குப்பை சேகரிப்பு",
        "sub_types": [
            {"slug": "missed_door_collection", "name_en": "Missed Door-to-Door Collection", "name_ta": "குப்பை சேகரிப்பு தாமதம்"},
            {"slug": "overflowing_bin", "name_en": "Overflowing Garbage Bin", "name_ta": "நிரம்பி வழியும் குப்பைத் தொட்டி"},
            {"slug": "illegal_dumping", "name_en": "Illegal Waste Dumping", "name_ta": "பொது இடத்தில் குப்பை கொட்டுதல்"},
            {"slug": "other", "name_en": "Other", "name_ta": "பிற"},
        ],
    },
    {
        "slug": "complaint_street_light_failure",
        "name_en": "Street Light Failure",
        "name_ta": "தெருவிளக்கு பழுது",
        "sub_types": [
            {"slug": "light_not_working", "name_en": "Light Not Working", "name_ta": "எரியாத தெருவிளக்கு"},
            {"slug": "new_pole_light", "name_en": "New Street Light Required", "name_ta": "புதிய தெருவிளக்கு தேவை"},
            {"slug": "timer_fault", "name_en": "Daytime Burning / Timer Fault", "name_ta": "டைமர் பழுது"},
            {"slug": "other", "name_en": "Other", "name_ta": "பிற"},
        ],
    },
    {
        "slug": "complaint_rainwater_stagnation",
        "name_en": "Rainwater Stagnation",
        "name_ta": "மழைநீர் தேக்கம்",
        "sub_types": [
            {"slug": "street_waterlogging", "name_en": "Street Waterlogging", "name_ta": "தெருவில் மழைநீர் தேக்கம்"},
            {"slug": "blocked_stormwater_drain", "name_en": "Blocked Stormwater Drain", "name_ta": "மழைநீர் வடிகால் அடைப்பு"},
            {"slug": "desilting_needed", "name_en": "Drain Desilting Needed", "name_ta": "வடிகால் தூர்வாருதல்"},
            {"slug": "other", "name_en": "Other", "name_ta": "பிற"},
        ],
    },
    {
        "slug": "complaint_water_supply",
        "name_en": "Water Supply",
        "name_ta": "குடிநீர் விநியோகம்",
        "sub_types": [
            {"slug": "no_water_supply", "name_en": "No Water Supply", "name_ta": "குடிநீர் விநியோகம் இல்லை"},
            {"slug": "water_leakage", "name_en": "Pipeline Leakage", "name_ta": "குழாய் நீர் கசிவு"},
            {"slug": "contaminated_water", "name_en": "Contaminated Water", "name_ta": "மாசுபட்ட குடிநீர்"},
            {"slug": "low_pressure", "name_en": "Low Water Pressure", "name_ta": "குறைந்த நீர் அழுத்தம்"},
            {"slug": "other", "name_en": "Other", "name_ta": "பிற"},
        ],
    },
    {
        "slug": "complaint_road_safety",
        "name_en": "Road Safety",
        "name_ta": "சாலை பாதுகாப்பு",
        "sub_types": [
            {"slug": "speed_breaker", "name_en": "Speed Breaker Needed", "name_ta": "வேகத்தடை தேவை"},
            {"slug": "junction_signal_signage", "name_en": "Signal / Warning Signage", "name_ta": "சிக்னல் / எச்சரிக்கை பலகை"},
            {"slug": "footpath_encroachment", "name_en": "Footpath / Road Encroachment", "name_ta": "நடைபாதை / சாலை ஆக்கிரமிப்பு"},
            {"slug": "other", "name_en": "Other", "name_ta": "பிற"},
        ],
    },
    {
        "slug": "complaint_educational_facility",
        "name_en": "Educational Facility",
        "name_ta": "கல்வி நிலைய வசதி",
        "sub_types": [
            {"slug": "school_building_repair", "name_en": "School Building Repair", "name_ta": "பள்ளி கட்டிடப் பராமரிப்பு"},
            {"slug": "school_water_toilet", "name_en": "School Drinking Water / Toilets", "name_ta": "பள்ளி குடிநீர் / கழிப்பறை"},
            {"slug": "teacher_shortage", "name_en": "Teacher / Staff Shortage", "name_ta": "ஆசிரியர் பற்றாக்குறை"},
            {"slug": "other", "name_en": "Other", "name_ta": "பிற"},
        ],
    },
    {
        "slug": "complaint_power_outage",
        "name_en": "Power Outage",
        "name_ta": "மின்தடை",
        "sub_types": [
            {"slug": "frequent_power_cut", "name_en": "Frequent Power Cut", "name_ta": "அடிக்கடி மின்தடை"},
            {"slug": "low_voltage", "name_en": "Low Voltage Fluctuation", "name_ta": "குறைந்த மின்னழுத்தம்"},
            {"slug": "damaged_pole_wire", "name_en": "Damaged Pole / Hanging Wire", "name_ta": "சேதமடைந்த மின்கம்பம் / கம்பி"},
            {"slug": "other", "name_en": "Other", "name_ta": "பிற"},
        ],
    },
    {
        "slug": "complaint_health_and_sanitation",
        "name_en": "Health and Sanitation",
        "name_ta": "சுகாதாரம் மற்றும் தூய்மை",
        "sub_types": [
            {"slug": "blocked_sewage_drain", "name_en": "Blocked / Overflowing Sewage", "name_ta": "வழிந்தோடும் கழிவுநீர்"},
            {"slug": "public_toilet_hygiene", "name_en": "Public Toilet Hygiene", "name_ta": "பொதுக் கழிப்பறை தூய்மை"},
            {"slug": "phc_hospital_service", "name_en": "PHC / Hospital Service", "name_ta": "ஆரம்ப சுகாதார நிலைய சேவை"},
            {"slug": "other", "name_en": "Other", "name_ta": "பிற"},
        ],
    },
    {
        "slug": "complaint_fire_safety",
        "name_en": "Fire Safety",
        "name_ta": "தீயணைப்பு பாதுகாப்பு",
        "sub_types": [
            {"slug": "fire_hazard_zone", "name_en": "Fire Hazard / Blocked Access", "name_ta": "தீ விபத்து அபாயம்"},
            {"slug": "hydrant_safety_check", "name_en": "Public Building Safety Check", "name_ta": "பொது கட்டிட தீ பாதுகாப்பு"},
            {"slug": "other", "name_en": "Other", "name_ta": "பிற"},
        ],
    },
    {
        "slug": "complaint_mosquito_nuisance",
        "name_en": "Mosquito Nuisance",
        "name_ta": "கொசுத் தொல்லை",
        "sub_types": [
            {"slug": "fogging_request", "name_en": "Fogging / Spraying Request", "name_ta": "கொசு மருந்து புகை அடித்தல்"},
            {"slug": "stagnant_breeding_site", "name_en": "Stagnant Water Breeding Site", "name_ta": "தேங்கிய நீர் கொசு உற்பத்தி"},
            {"slug": "other", "name_en": "Other", "name_ta": "பிற"},
        ],
    },
    {
        "slug": "complaint_other",
        "name_en": "Other",
        "name_ta": "பிற",
        "sub_types": [
            {"slug": "other", "name_en": "Other", "name_ta": "பிற"},
        ],
    },
]


def seed_baseline_data(db: Session) -> None:
    """Idempotently seed roles, AC-096 Tiruchengode, 33 municipal wards, and active categories."""
    for role_name in (RoleName.CITIZEN.value, RoleName.STAFF.value, RoleName.ADMIN.value):
        if db.scalar(select(Role).where(Role.name == role_name)) is None:
            db.add(Role(name=role_name, description=f"{role_name.title()} role"))
    db.flush()

    constituency = db.scalar(select(Constituency).where(Constituency.code == "AC-096"))
    if constituency is None:
        constituency = Constituency(
            code="AC-096",
            name_en="Tiruchengode",
            name_ta="திருச்செங்கோடு",
            district_en="Namakkal",
            district_ta="நாமக்கல்",
        )
        db.add(constituency)
        db.flush()

    municipality = db.scalar(
        select(LocalBody).where(
            LocalBody.constituency_id == constituency.id,
            LocalBody.name_en == "Tiruchengode Municipality",
        )
    )
    if municipality is None:
        municipality = LocalBody(
            constituency_id=constituency.id,
            body_type="municipality",
            name_en="Tiruchengode Municipality",
            name_ta="திருச்செங்கோடு நகராட்சி",
        )
        db.add(municipality)
        db.flush()

    existing_wards = {
        w.ward_number
        for w in db.scalars(select(Ward).where(Ward.local_body_id == municipality.id)).all()
    }
    for num in range(1, 34):
        ward_num = str(num)
        if ward_num not in existing_wards:
            db.add(
                Ward(
                    local_body_id=municipality.id,
                    ward_number=ward_num,
                    name_en=f"Ward {num}",
                    name_ta=f"வார்டு {num}",
                )
            )

    target_slugs: set[str] = set()
    for req_type, items in (
        (RequestType.NEED.value, NEED_CATEGORIES),
        (RequestType.COMPLAINT.value, COMPLAINT_CATEGORIES),
    ):
        for item in items:
            target_slugs.add(item["slug"])
            existing_cat = db.scalar(select(Category).where(Category.slug == item["slug"]))
            if existing_cat is None:
                db.add(
                    Category(
                        slug=item["slug"],
                        request_type=req_type,
                        name_en=item["name_en"],
                        name_ta=item["name_ta"],
                        sub_types=item["sub_types"],
                        is_active=True,
                    )
                )
            else:
                existing_cat.request_type = req_type
                existing_cat.name_en = item["name_en"]
                existing_cat.name_ta = item["name_ta"]
                existing_cat.sub_types = item["sub_types"]
                existing_cat.is_active = True

    for cat in db.scalars(select(Category)).all():
        if cat.slug not in target_slugs:
            cat.is_active = False

    db.commit()
