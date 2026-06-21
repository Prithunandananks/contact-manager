import math
import calendar
import io
import csv
from datetime import datetime, timedelta, timezone
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from fastapi.responses import StreamingResponse
from sqlalchemy import or_, func
from sqlalchemy.orm import Session

from app.dependencies import get_db, get_current_user
from app.models.user import User
from app.models.contact import Contact
from app.models.activity import ContactActivity
from app.schemas.contact import ContactResponse, ContactPaginatedResponse, ContactStats
from app.schemas.activity import ContactActivityResponse
from app.utils.uploads import save_profile_image, delete_profile_image

router = APIRouter(prefix="/api/contacts", tags=["contacts"])

def log_activity(db: Session, contact_id: int, activity_type: str, description: str):
    """Log an activity for a contact using timezone-aware UTC datetime."""
    activity = ContactActivity(
        contact_id=contact_id,
        activity_type=activity_type,
        description=description,
        created_at=datetime.now(timezone.utc)
    )
    db.add(activity)
    db.commit()

@router.get("", response_model=ContactPaginatedResponse)
def get_contacts(
    page: int = 1,
    limit: int = 10,
    search: Optional[str] = None,
    category: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get paginated and filtered list of contacts for the authenticated user."""
    query = db.query(Contact).filter(Contact.user_id == current_user.id)

    # Search filter using indexed name and email columns
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            or_(
                Contact.name.ilike(search_filter),
                Contact.email.ilike(search_filter),
                Contact.phone.ilike(search_filter),
                Contact.address.ilike(search_filter)
            )
        )

    # Category filter using indexed category column
    if category and category != "All":
        query = query.filter(Contact.category == category)

    total = query.count()
    pages = math.ceil(total / limit) if total > 0 else 1
    
    # Bound the page
    if page < 1:
        page = 1
    elif page > pages:
        page = pages

    items = query.order_by(Contact.name.asc()).offset((page - 1) * limit).limit(limit).all()

    return {
        "items": items,
        "total": total,
        "page": page,
        "pages": pages,
        "limit": limit
    }

@router.get("/export")
def export_contacts(
    search: Optional[str] = None,
    category: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Export filtered contacts as a CSV stream."""
    query = db.query(Contact).filter(Contact.user_id == current_user.id)

    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            or_(
                Contact.name.ilike(search_filter),
                Contact.email.ilike(search_filter),
                Contact.phone.ilike(search_filter),
                Contact.address.ilike(search_filter)
            )
        )

    if category and category != "All":
        query = query.filter(Contact.category == category)

    # Use execution streaming for large datasets (yield query rows)
    contacts = query.order_by(Contact.name.asc()).all()

    # Generate CSV in memory
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Header row
    writer.writerow(["Name", "Email", "Phone", "Address", "Category", "Notes", "Favorite", "Created At"])
    
    for c in contacts:
        # Convert datetime to UTC string representation
        created_str = ""
        if c.created_at:
            # If naive, localize to UTC, else just format
            dt = c.created_at if c.created_at.tzinfo else c.created_at.replace(tzinfo=timezone.utc)
            created_str = dt.strftime("%Y-%m-%d %H:%M:%S UTC")

        writer.writerow([
            c.name,
            c.email or "",
            c.phone or "",
            c.address or "",
            c.category,
            c.notes or "",
            "Yes" if c.is_favorite else "No",
            created_str
        ])

    output.seek(0)
    
    response = StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv"
    )
    response.headers["Content-Disposition"] = "attachment; filename=contacts_export.csv"
    return response

@router.get("/activities", response_model=List[ContactActivityResponse])
def get_all_recent_activities(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Retrieve the recent contact activities for the authenticated user's dashboard feed."""
    activities = db.query(ContactActivity)\
        .join(Contact)\
        .filter(Contact.user_id == current_user.id)\
        .order_by(ContactActivity.created_at.desc(), ContactActivity.id.desc())\
        .limit(10)\
        .all()
    return activities

@router.get("/stats", response_model=ContactStats)
def get_contact_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Compute aggregated dashboard statistics efficiently."""
    base_query = db.query(Contact).filter(Contact.user_id == current_user.id)
    
    total_contacts = base_query.count()
    
    # Optimize by using database-level filtering on indexes
    favorite_contacts = base_query.filter(Contact.is_favorite == True).count()
    
    # Timezone-aware UTC dates for calculations
    now = datetime.now(timezone.utc)
    start_of_month = datetime(now.year, now.month, 1, tzinfo=timezone.utc)
    added_this_month = base_query.filter(Contact.created_at >= start_of_month).count()
    
    # Category Distribution
    cat_counts = db.query(Contact.category, func.count(Contact.id))\
        .filter(Contact.user_id == current_user.id)\
        .group_by(Contact.category).all()
    
    category_distribution = {cat: count for cat, count in cat_counts}
    
    # Monthly additions last 6 months (optimized to query only created_at to avoid full model loads)
    months_data = {}
    for i in range(5, -1, -1):
        m_date = now - timedelta(days=30 * i)
        key = (m_date.year, m_date.month)
        month_label = calendar.month_abbr[m_date.month] + f" {m_date.year}"
        months_data[key] = {"month": month_label, "count": 0}

    # Pull ONLY the created_at column to avoid memory bloat
    six_months_ago = now - timedelta(days=180)
    recent_dates = db.query(Contact.created_at)\
        .filter(Contact.user_id == current_user.id, Contact.created_at >= six_months_ago)\
        .all()
    
    for row in recent_dates:
        c_date = row[0]
        if c_date:
            key = (c_date.year, c_date.month)
            if key in months_data:
                months_data[key]["count"] += 1
            
    monthly_additions = list(months_data.values())

    return {
        "total_contacts": total_contacts,
        "favorite_contacts": favorite_contacts,
        "added_this_month": added_this_month,
        "category_distribution": category_distribution,
        "monthly_additions": monthly_additions
    }

@router.get("/{contact_id}", response_model=ContactResponse)
def get_contact(
    contact_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Retrieve details for a single contact."""
    contact = db.query(Contact).filter(Contact.id == contact_id, Contact.user_id == current_user.id).first()
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found.")
    return contact

@router.get("/{contact_id}/activities", response_model=List[ContactActivityResponse])
def get_contact_activities(
    contact_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get the activity timeline logs for a specific contact."""
    contact = db.query(Contact).filter(Contact.id == contact_id, Contact.user_id == current_user.id).first()
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found.")
        
    activities = db.query(ContactActivity)\
        .filter(ContactActivity.contact_id == contact_id)\
        .order_by(ContactActivity.created_at.desc(), ContactActivity.id.desc()).all()
    return activities

@router.post("", response_model=ContactResponse, status_code=status.HTTP_201_CREATED)
def create_contact(
    name: str = Form(...),
    email: Optional[str] = Form(None),
    phone: Optional[str] = Form(None),
    address: Optional[str] = Form(None),
    category: str = Form("Other"),
    notes: Optional[str] = Form(None),
    is_favorite: bool = Form(False),
    profile_image: Optional[UploadFile] = File(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new contact."""
    email_val = email if email and email.strip() != "" else None
    phone_val = phone if phone and phone.strip() != "" else None
    address_val = address if address and address.strip() != "" else None
    notes_val = notes if notes and notes.strip() != "" else None

    # Handle image upload
    img_path = None
    if profile_image and profile_image.filename != "":
        img_path = save_profile_image(profile_image)

    new_contact = Contact(
        user_id=current_user.id,
        name=name,
        email=email_val,
        phone=phone_val,
        address=address_val,
        category=category,
        notes=notes_val,
        is_favorite=is_favorite,
        profile_image=img_path,
        created_at=datetime.now(timezone.utc)
    )
    
    db.add(new_contact)
    db.commit()
    db.refresh(new_contact)

    # Log activities
    log_activity(db, new_contact.id, "created", f"Contact '{new_contact.name}' was created.")
    
    if img_path:
        log_activity(db, new_contact.id, "image_uploaded", f"Profile image of '{new_contact.name}' was uploaded.")
        
    if is_favorite:
        log_activity(db, new_contact.id, "favorite_toggled", f"Contact '{new_contact.name}' was added to favorites.")

    return new_contact

@router.put("/{contact_id}", response_model=ContactResponse)
def update_contact(
    contact_id: int,
    name: str = Form(...),
    email: Optional[str] = Form(None),
    phone: Optional[str] = Form(None),
    address: Optional[str] = Form(None),
    category: str = Form("Other"),
    notes: Optional[str] = Form(None),
    is_favorite: bool = Form(False),
    profile_image: Optional[UploadFile] = File(None),
    remove_image: bool = Form(False),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update details of an existing contact."""
    contact = db.query(Contact).filter(Contact.id == contact_id, Contact.user_id == current_user.id).first()
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found.")

    email_val = email if email and email.strip() != "" else None
    phone_val = phone if phone and phone.strip() != "" else None
    address_val = address if address and address.strip() != "" else None
    notes_val = notes if notes and notes.strip() != "" else None

    # Track changes for activity logging
    changes = []
    
    if contact.name != name:
        changes.append("name")
        contact.name = name
        
    if contact.email != email_val:
        changes.append("email")
        contact.email = email_val
        
    if contact.phone != phone_val:
        changes.append("phone")
        contact.phone = phone_val
        
    if contact.address != address_val:
        changes.append("address")
        contact.address = address_val

    if contact.category != category:
        old_cat = contact.category
        contact.category = category
        log_activity(db, contact.id, "category_changed", f"Category of '{contact.name}' changed from '{old_cat}' to '{category}'.")

    if contact.notes != notes_val:
        contact.notes = notes_val
        log_activity(db, contact.id, "notes_updated", f"Notes for '{contact.name}' were updated.")

    if contact.is_favorite != is_favorite:
        contact.is_favorite = is_favorite
        status_str = "added to" if is_favorite else "removed from"
        log_activity(db, contact.id, "favorite_toggled", f"Contact '{contact.name}' was {status_str} favorites.")

    # Handle profile image updates
    if remove_image:
        if contact.profile_image:
            delete_profile_image(contact.profile_image)
            contact.profile_image = None
            log_activity(db, contact.id, "image_uploaded", f"Profile image of '{contact.name}' was removed.")
            
    elif profile_image and profile_image.filename != "":
        if contact.profile_image:
            delete_profile_image(contact.profile_image)
            
        img_path = save_profile_image(profile_image)
        contact.profile_image = img_path
        log_activity(db, contact.id, "image_uploaded", f"Profile image of '{contact.name}' was updated.")

    if changes:
        log_activity(db, contact.id, "updated", f"Updated details ({', '.join(changes)}) for '{contact.name}'.")

    db.commit()
    db.refresh(contact)
    return contact

@router.patch("/{contact_id}/favorite", response_model=ContactResponse)
def toggle_favorite(
    contact_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Toggle contact favorite status."""
    contact = db.query(Contact).filter(Contact.id == contact_id, Contact.user_id == current_user.id).first()
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found.")

    contact.is_favorite = not contact.is_favorite
    db.commit()
    db.refresh(contact)

    status_str = "added to" if contact.is_favorite else "removed from"
    log_activity(db, contact.id, "favorite_toggled", f"Contact '{contact.name}' was {status_str} favorites.")
    return contact

@router.delete("/{contact_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_contact(
    contact_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a contact and clean up their profile image."""
    contact = db.query(Contact).filter(Contact.id == contact_id, Contact.user_id == current_user.id).first()
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found.")

    # Clean up file
    if contact.profile_image:
        delete_profile_image(contact.profile_image)

    db.delete(contact)
    db.commit()
    return
