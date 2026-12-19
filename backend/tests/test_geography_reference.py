from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.db.seed import seed_baseline_data


def test_geography_and_reference_endpoints(
    client: TestClient, db_session: Session
) -> None:
    seed_baseline_data(db_session)

    lb = client.get("/api/v1/geography/local-bodies")
    assert lb.status_code == 200
    assert len(lb.json()) >= 1

    wards = client.get("/api/v1/geography/wards")
    assert wards.status_code == 200
    assert len(wards.json()) == 33

    need_cats = client.get("/api/v1/reference/need-categories")
    assert need_cats.status_code == 200
    assert len(need_cats.json()) == 11
    first_need_id = need_cats.json()[0]["id"]

    need_types = client.get(f"/api/v1/reference/need-types?category_id={first_need_id}")
    assert need_types.status_code == 200
    assert len(need_types.json()) >= 1

    grievances = client.get("/api/v1/reference/grievances")
    assert grievances.status_code == 200
    assert len(grievances.json()) == 12
    first_grievance_id = grievances.json()[0]["id"]

    comp_cats = client.get(
        f"/api/v1/reference/complaint-categories?grievance_id={first_grievance_id}"
    )
    assert comp_cats.status_code == 200
    assert len(comp_cats.json()) >= 1
