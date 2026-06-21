from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, ConfigDict, Field

class ContactBase(BaseModel):
    name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    category: str = "Other"
    notes: Optional[str] = None
    is_favorite: bool = False

class ContactCreate(ContactBase):
    pass

class ContactUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    category: Optional[str] = None
    notes: Optional[str] = None
    is_favorite: Optional[bool] = None

class ContactResponse(ContactBase):
    id: int
    user_id: int
    profile_image: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class ContactPaginatedResponse(BaseModel):
    items: List[ContactResponse]
    total: int
    page: int
    pages: int
    limit: int

class MonthlyAddition(BaseModel):
    month: str
    count: int

class ContactStats(BaseModel):
    total_contacts: int
    favorite_contacts: int
    added_this_month: int
    category_distribution: Dict[str, int]
    monthly_additions: List[MonthlyAddition]
