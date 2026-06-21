import pytest
import os
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.main import app
from app.dependencies import get_db
from app.database import Base

TEST_DB_FILE = "./test_crm.db"
SQLALCHEMY_DATABASE_URL = f"sqlite:///{TEST_DB_FILE}"

engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

client = TestClient(app)

@pytest.fixture(scope="module", autouse=True)
def setup_database():
    # Remove database file if it exists from previous run failures
    if os.path.exists(TEST_DB_FILE):
        try:
            os.remove(TEST_DB_FILE)
        except Exception:
            pass
            
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)
    if os.path.exists(TEST_DB_FILE):
        try:
            os.remove(TEST_DB_FILE)
        except Exception:
            pass

def test_auth_and_contacts_workflow():
    # 1. Test registration
    reg_response = client.post(
        "/api/auth/register",
        json={"email": "test@crm.com", "password": "password123"}
    )
    assert reg_response.status_code == 201
    assert reg_response.json()["email"] == "test@crm.com"
    assert "id" in reg_response.json()

    # 2. Test duplicate registration failure
    dup_response = client.post(
        "/api/auth/register",
        json={"email": "test@crm.com", "password": "differentpassword"}
    )
    assert dup_response.status_code == 400
    assert "exists" in dup_response.json()["detail"]

    # 3. Test login success
    login_response = client.post(
        "/api/auth/login",
        json={"email": "test@crm.com", "password": "password123"}
    )
    assert login_response.status_code == 200
    token_data = login_response.json()
    assert token_data["token_type"] == "bearer"
    assert "access_token" in token_data
    token = token_data["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 4. Test login failure
    fail_login = client.post(
        "/api/auth/login",
        json={"email": "test@crm.com", "password": "wrongpassword"}
    )
    assert fail_login.status_code == 401

    # 5. Test contact creation
    # For file upload endpoints we use multipart forms (data argument instead of json)
    contact_data = {
        "name": "Jane Doe",
        "email": "jane@doe.com",
        "phone": "+1234567890",
        "address": "123 Main St, New York",
        "category": "Work",
        "notes": "Met at developer conference",
        "is_favorite": "true"  # Form fields parse strings/booleans
    }
    
    # Send request without file
    contact_res = client.post("/api/contacts", data=contact_data, headers=headers)
    assert contact_res.status_code == 201
    contact = contact_res.json()
    assert contact["name"] == "Jane Doe"
    assert contact["category"] == "Work"
    assert contact["is_favorite"] is True
    contact_id = contact["id"]

    # 6. Test getting contacts (paginated)
    list_res = client.get("/api/contacts?page=1&limit=10", headers=headers)
    assert list_res.status_code == 200
    contacts_list = list_res.json()
    assert contacts_list["total"] == 1
    assert len(contacts_list["items"]) == 1
    assert contacts_list["items"][0]["name"] == "Jane Doe"

    # 7. Test get single contact details
    detail_res = client.get(f"/api/contacts/{contact_id}", headers=headers)
    assert detail_res.status_code == 200
    assert detail_res.json()["name"] == "Jane Doe"

    # 8. Test toggle favorite status
    fav_res = client.patch(f"/api/contacts/{contact_id}/favorite", headers=headers)
    assert fav_res.status_code == 200
    assert fav_res.json()["is_favorite"] is False  # Toggled from True to False

    # 9. Test get contact activities
    act_res = client.get(f"/api/contacts/{contact_id}/activities", headers=headers)
    assert act_res.status_code == 200
    activities = act_res.json()
    activity_types = [a["activity_type"] for a in activities]
    assert "created" in activity_types
    assert "favorite_toggled" in activity_types

    # 10. Test dashboard statistics
    stats_res = client.get("/api/contacts/stats", headers=headers)
    assert stats_res.status_code == 200
    stats = stats_res.json()
    assert stats["total_contacts"] == 1
    assert stats["favorite_contacts"] == 0  # We toggled it off
    assert stats["category_distribution"]["Work"] == 1

    # 11. Test CSV Export
    csv_res = client.get("/api/contacts/export", headers=headers)
    assert csv_res.status_code == 200
    assert csv_res.headers["Content-Disposition"] == "attachment; filename=contacts_export.csv"
    assert "Jane Doe" in csv_res.text
    assert "jane@doe.com" in csv_res.text

    # 12. Test contact update
    update_data = {
        "name": "Jane Smith",
        "email": "jane@smith.com",
        "phone": "+1234567890",
        "address": "123 Main St, New York",
        "category": "Personal",
        "notes": "Updated contact info",
        "is_favorite": "true"
    }
    update_res = client.put(f"/api/contacts/{contact_id}", data=update_data, headers=headers)
    assert update_res.status_code == 200
    assert update_res.json()["name"] == "Jane Smith"
    assert update_res.json()["category"] == "Personal"

    # 13. Test delete contact
    del_res = client.delete(f"/api/contacts/{contact_id}", headers=headers)
    assert del_res.status_code == 204
    
    # Confirm it is gone
    check_res = client.get(f"/api/contacts/{contact_id}", headers=headers)
    assert check_res.status_code == 404
