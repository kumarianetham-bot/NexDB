# Collaboration Pydantic schemas

from pydantic import BaseModel
from pydantic.types import UUID4
from typing import List, Optional

class CollaborationBase(BaseModel):
    title: str
    description: Optional[str]