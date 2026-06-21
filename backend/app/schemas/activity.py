from datetime import datetime
from pydantic import BaseModel, ConfigDict

class ContactActivityBase(BaseModel):
    activity_type: str
    description: str

class ContactActivityResponse(ContactActivityBase):
    id: int
    contact_id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
